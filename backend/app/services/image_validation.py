"""Validate product image bytes before passing them to an external service."""

from dataclasses import dataclass
from io import BytesIO
import warnings

from PIL import Image, UnidentifiedImageError

from app.core.config import Settings
from app.core.exceptions import ImageTooLargeError, InvalidImageError


SUPPORTED_FORMATS = ("JPEG", "PNG", "WEBP")
_CONTENT_TYPES = {
    "JPEG": "image/jpeg",
    "PNG": "image/png",
    "WEBP": "image/webp",
}
_MIME_ALIASES = {"image/jpg": "image/jpeg", "image/pjpeg": "image/jpeg"}


@dataclass(frozen=True)
class ValidatedImage:
    """Safe metadata determined from decoded content, never the filename."""

    format: str
    content_type: str
    width: int
    height: int
    size_bytes: int


def validate_product_image(
    data: bytes,
    *,
    settings: Settings,
    declared_content_type: str | None = None,
) -> ValidatedImage:
    """Validate size, detected format, dimensions and full image decoding.

    Client filenames are intentionally not accepted or used. Pillow reads the
    format signature and decoder output from bytes. Limits are supplied from
    Settings by the eventual upload route.
    """
    if not isinstance(data, bytes) or not data:
        raise InvalidImageError("The uploaded file is empty or invalid.")
    if len(data) > settings.product_image_max_upload_bytes:
        raise ImageTooLargeError()

    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            with Image.open(BytesIO(data), formats=list(SUPPORTED_FORMATS)) as image:
                image_format = image.format
                if image_format not in SUPPORTED_FORMATS:
                    raise InvalidImageError()

                width, height = image.size
                if width < 1 or height < 1:
                    raise InvalidImageError("Image dimensions must be positive.")
                if (
                    width > settings.product_image_max_dimension
                    or height > settings.product_image_max_dimension
                ):
                    raise InvalidImageError(
                        "Image width and height must not exceed "
                        f"{settings.product_image_max_dimension} pixels."
                    )
                if width * height > settings.product_image_max_pixels:
                    raise InvalidImageError(
                        "Image must not exceed "
                        f"{settings.product_image_max_pixels:,} total pixels."
                    )
                if getattr(image, "is_animated", False) or getattr(image, "n_frames", 1) > 1:
                    raise InvalidImageError("Animated images are not supported.")

                image.verify()

            # verify() checks structure without fully decoding pixel data. Reopen
            # and load to catch truncated or malformed data before upload.
            with Image.open(BytesIO(data), formats=list(SUPPORTED_FORMATS)) as image:
                image.load()
                image_format = image.format
                width, height = image.size
    except (Image.DecompressionBombWarning, Image.DecompressionBombError) as exc:
        raise InvalidImageError("Image exceeds safe processing limits.") from exc
    except (UnidentifiedImageError, OSError, SyntaxError, ValueError) as exc:
        raise InvalidImageError("The file contents are not a valid supported image.") from exc

    content_type = _CONTENT_TYPES[image_format]
    if declared_content_type:
        normalized_type = declared_content_type.split(";", 1)[0].strip().lower()
        normalized_type = _MIME_ALIASES.get(normalized_type, normalized_type)
        if normalized_type != content_type:
            raise InvalidImageError(
                "The declared content type does not match the image contents."
            )

    return ValidatedImage(
        format=image_format,
        content_type=content_type,
        width=width,
        height=height,
        size_bytes=len(data),
    )
