"""Cloudinary SDK configuration and credential validation."""

from dataclasses import dataclass, field
from io import BytesIO
from typing import Literal
from urllib.parse import unquote, urlsplit

from pydantic import SecretStr


@dataclass(frozen=True)
class CloudinaryCredentials:
    """Parsed credentials; the API secret is excluded from representations."""

    cloud_name: str
    api_key: str
    api_secret: str = field(repr=False)


class CloudinaryConfigurationError(RuntimeError):
    """Raised when the Cloudinary integration cannot be configured safely."""


class CloudinaryOperationError(RuntimeError):
    """Raised when an asset operation fails without exposing SDK details."""


@dataclass(frozen=True)
class CloudinaryAsset:
    public_id: str
    secure_url: str
    width: int
    height: int


ImageDeliveryPreset = Literal["thumbnail", "detail"]
_DELIVERY_SIZES: dict[ImageDeliveryPreset, int] = {
    "thumbnail": 600,
    "detail": 2000,
}


def validate_cloudinary_url(value: str) -> CloudinaryCredentials:
    """Parse CLOUDINARY_URL without including credentials in validation errors."""
    try:
        parsed = urlsplit(value)
        cloud_name = parsed.hostname or ""
        api_key = unquote(parsed.username or "")
        api_secret = unquote(parsed.password or "")
        valid = (
            parsed.scheme == "cloudinary"
            and bool(cloud_name)
            and bool(api_key)
            and bool(api_secret)
            and not parsed.path
            and not parsed.query
            and not parsed.fragment
        )
    except (ValueError, UnicodeError):
        valid = False

    if not valid:
        raise ValueError("Invalid Cloudinary URL")
    return CloudinaryCredentials(
        cloud_name=cloud_name,
        api_key=api_key,
        api_secret=api_secret,
    )


def configure_cloudinary(cloudinary_url: SecretStr) -> None:
    """Initialize the official SDK once from validated server-side settings."""
    raw_url = cloudinary_url.get_secret_value()
    try:
        credentials = validate_cloudinary_url(raw_url)
        import cloudinary

        cloudinary.config(
            cloud_name=credentials.cloud_name,
            api_key=credentials.api_key,
            api_secret=credentials.api_secret,
            secure=True,
        )
    except (ImportError, ValueError) as exc:
        raise CloudinaryConfigurationError(
            "Cloudinary could not be configured; check the server environment"
        ) from exc


def build_product_image_url(
    public_id: str,
    *,
    preset: ImageDeliveryPreset,
) -> str:
    """Build a bounded, aspect-preserving optimized delivery URL.

    The original asset stays unchanged in Cloudinary. `limit` fits within a
    square bound without cropping or enlarging; CSS can manage consistent
    storefront containers independently. Presets are fixed to keep generated
    transformations predictable and cacheable.
    """
    if not public_id or not public_id.strip():
        raise ValueError("Cloudinary public ID is required")
    if preset not in _DELIVERY_SIZES:
        raise ValueError("Unsupported product image delivery preset")

    import cloudinary

    if not cloudinary.config().cloud_name:
        raise CloudinaryConfigurationError(
            "Cloudinary is not configured; set CLOUDINARY_URL on the server"
        )
    size = _DELIVERY_SIZES[preset]
    return cloudinary.CloudinaryImage(public_id).build_url(
        transformation=[
            {
                "crop": "limit",
                "width": size,
                "height": size,
                "quality": "auto:best" if preset == "detail" else "auto",
                "fetch_format": "auto",
            }
        ],
        secure=True,
    )


def upload_image(data: bytes, *, public_id: str) -> CloudinaryAsset:
    """Upload original validated bytes and return safe asset metadata."""
    import cloudinary
    import cloudinary.uploader

    sdk_config = cloudinary.config()
    if not sdk_config.cloud_name or not sdk_config.api_key or not sdk_config.api_secret:
        raise CloudinaryConfigurationError(
            "Cloudinary is not configured; set CLOUDINARY_URL on the server"
        )

    try:
        result = cloudinary.uploader.upload(
            BytesIO(data),
            public_id=public_id,
            overwrite=False,
            unique_filename=False,
            use_filename=False,
            resource_type="image",
            allowed_formats=["jpg", "jpeg", "png", "webp"],
        )
    except Exception:
        # SDK exceptions can include remote response details. Do not chain or log
        # them; callers receive a safe integration-level error instead.
        raise CloudinaryOperationError("Cloudinary upload failed") from None

    returned_id = result.get("public_id")
    secure_url = result.get("secure_url")
    width = result.get("width")
    height = result.get("height")
    if (
        returned_id != public_id
        or not isinstance(secure_url, str)
        or not secure_url.startswith("https://")
        or not isinstance(width, int)
        or not isinstance(height, int)
        or width <= 0
        or height <= 0
    ):
        raise CloudinaryOperationError("Cloudinary returned incomplete image metadata")

    return CloudinaryAsset(
        public_id=returned_id,
        secure_url=secure_url,
        width=width,
        height=height,
    )


def delete_image(public_id: str) -> None:
    """Delete an asset; a missing asset is already-cleaned success."""
    import cloudinary
    import cloudinary.uploader

    try:
        result = cloudinary.uploader.destroy(
            public_id,
            invalidate=True,
            resource_type="image",
        )
    except Exception:
        raise CloudinaryOperationError("Cloudinary deletion failed") from None

    if result.get("result") not in {"ok", "not found"}:
        raise CloudinaryOperationError("Cloudinary deletion did not complete")
