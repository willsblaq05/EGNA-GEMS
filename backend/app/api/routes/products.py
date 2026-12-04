"""Versioned product catalogue endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from starlette.concurrency import run_in_threadpool
from starlette.datastructures import UploadFile as StarletteUploadFile
from starlette.formparsers import MultiPartException
from sqlmodel import Session

from app.dependencies.auth import require_admin_write
from app.db.session import get_session
from app.core.exceptions import InvalidImageError
from app.integrations.cloudinary import (
    CloudinaryConfigurationError,
    build_product_image_url,
)
from app.models import Product, ProductImage
from app.schemas.product_image import (
    ProductImageDeleteResult,
    ProductImageMutationResult,
    ProductImageOrderUpdate,
    ProductImagePublic,
    ProductImageRead,
    ProductDeleteResult,
)
from app.schemas.product import (
    PaginatedProducts,
    ProductCreate,
    ProductRead,
    ProductUpdate,
)
from app.services import products as product_service
from app.services.products import ProductSort
from app.services.image_validation import ValidatedImage, validate_product_image
from app.services import product_images as image_service

router = APIRouter(prefix="/products", tags=["products"])


@router.post(
    "/{product_id}/images",
    response_model=list[ProductImageRead],
    status_code=status.HTTP_201_CREATED,
    summary="Upload images for a product (administrator only)",
    description=(
        "Send repeated `files` parts as multipart/form-data. Each image is "
        "validated before upload. Defaults: 5 files per batch and 10 MiB per file; "
        "the byte, dimension, pixel, and count limits are configurable. "
        "Requires an active administrator session, allowed Origin, and valid "
        "X-CSRF-Token."
    ),
    openapi_extra={
        "requestBody": {
            "required": True,
            "content": {
                "multipart/form-data": {
                    "schema": {
                        "type": "object",
                        "required": ["files"],
                        "properties": {
                            "files": {
                                "type": "array",
                                "items": {"type": "string", "format": "binary"},
                            }
                        },
                    }
                }
            },
        }
    },
    responses={413: {"description": "An image exceeds the configured upload size."},
               422: {"description": "The multipart request or image is invalid."},
               502: {"description": "Cloudinary upload failed."},
               503: {"description": "Image metadata could not be saved."}},
    dependencies=[Depends(require_admin_write)],
)
async def upload_product_images_route(
    product_id: int,
    request: Request,
    session: Session = Depends(get_session),
) -> list[ProductImageRead]:
    settings = request.app.state.settings
    validated_files: list[tuple[bytes, ValidatedImage]] = []
    try:
        async with request.form(
            max_files=settings.product_image_max_files_per_request,
            max_fields=0,
            max_part_size=settings.product_image_max_upload_bytes,
        ) as form:
            files = form.getlist("files")
            if not files or len(form) != 1:
                raise InvalidImageError(
                    "Provide one or more image files in repeated 'files' parts."
                )
            for uploaded in files:
                if not isinstance(uploaded, StarletteUploadFile):
                    raise InvalidImageError("Each 'files' part must be an uploaded file.")
                data = await uploaded.read(settings.product_image_max_upload_bytes + 1)
                validated = validate_product_image(
                    data,
                    settings=settings,
                    declared_content_type=uploaded.content_type,
                )
                validated_files.append((data, validated))
    except (HTTPException, MultiPartException):
        raise InvalidImageError(
            "The multipart request is malformed or contains too many files."
        ) from None

    return await run_in_threadpool(
        image_service.upload_product_images, session, product_id, validated_files
    )


@router.get(
    "/{product_id}/images",
    response_model=list[ProductImagePublic],
    summary="List product images",
    description="Public gallery data ordered by display order, with detail and thumbnail URLs.",
)
def list_product_images_route(
    product_id: int,
    session: Session = Depends(get_session),
) -> list[ProductImagePublic]:
    return [
        _public_image(image)
        for image in image_service.list_product_images(session, product_id)
    ]


@router.get(
    "/{product_id}/images/{image_id}",
    response_model=ProductImagePublic,
    summary="Get image metadata for a product",
)
def get_product_image_route(
    product_id: int,
    image_id: int,
    session: Session = Depends(get_session),
) -> ProductImagePublic:
    return _public_image(
        image_service.get_product_image(session, product_id, image_id)
    )


@router.patch(
    "/{product_id}/images/{image_id}",
    response_model=ProductImageMutationResult,
    summary="Replace a product image (administrator only)",
    description=(
        "Send one `file` part as multipart/form-data. The old asset is queued "
        "for cleanup after the replacement metadata commits. A 202 response "
        "means Cloudinary cleanup is pending."
    ),
    openapi_extra={
        "requestBody": {
            "required": True,
            "content": {
                "multipart/form-data": {
                    "schema": {
                        "type": "object",
                        "required": ["file"],
                        "properties": {
                            "file": {"type": "string", "format": "binary"}
                        },
                    }
                }
            },
        }
    },
    responses={202: {"description": "Image replaced; old asset cleanup is pending."}},
    dependencies=[Depends(require_admin_write)],
)
async def replace_product_image_route(
    product_id: int,
    image_id: int,
    request: Request,
    response: Response,
    session: Session = Depends(get_session),
) -> ProductImageMutationResult:
    data, validated = await _read_one_image(request)
    image, cleanup_status = await run_in_threadpool(
        image_service.replace_product_image,
        session,
        product_id,
        image_id,
        data,
        validated,
    )
    if cleanup_status == "pending":
        response.status_code = status.HTTP_202_ACCEPTED
    return ProductImageMutationResult(
        image=image,
        old_asset_cleanup=cleanup_status,
    )


@router.delete(
    "/{product_id}/images/{image_id}",
    response_model=ProductImageDeleteResult,
    summary="Delete a product image (administrator only)",
    description=(
        "Image metadata is removed only after a cleanup task is saved. A 202 "
        "response means the Cloudinary asset deletion is still pending."
    ),
    responses={202: {"description": "Image removed; Cloudinary cleanup is pending."}},
    dependencies=[Depends(require_admin_write)],
)
def delete_product_image_route(
    product_id: int,
    image_id: int,
    response: Response,
    session: Session = Depends(get_session),
) -> ProductImageDeleteResult:
    cleanup_status = image_service.delete_product_image(session, product_id, image_id)
    if cleanup_status == "pending":
        response.status_code = status.HTTP_202_ACCEPTED
    return ProductImageDeleteResult(
        image_id=image_id,
        deleted=True,
        asset_cleanup=cleanup_status,
    )


@router.put(
    "/{product_id}/images/reorder",
    response_model=list[ProductImageRead],
    summary="Reorder product images (administrator only)",
    description="Provide every image ID belonging to the product in its new display order.",
    dependencies=[Depends(require_admin_write)],
)
def reorder_product_images_route(
    product_id: int,
    payload: ProductImageOrderUpdate,
    session: Session = Depends(get_session),
) -> list[ProductImageRead]:
    return image_service.reorder_product_images(
        session, product_id, payload.image_ids
    )


@router.put(
    "/{product_id}/images/{image_id}/primary",
    response_model=ProductImageRead,
    summary="Set the primary product image (administrator only)",
    description="Each product can have at most one primary image.",
    dependencies=[Depends(require_admin_write)],
)
def set_primary_product_image_route(
    product_id: int,
    image_id: int,
    session: Session = Depends(get_session),
) -> ProductImageRead:
    return image_service.set_primary_product_image(session, product_id, image_id)


async def _read_one_image(request: Request) -> tuple[bytes, ValidatedImage]:
    """Read and validate the single multipart file used for replacement."""
    settings = request.app.state.settings
    try:
        async with request.form(
            max_files=1,
            max_fields=0,
            max_part_size=settings.product_image_max_upload_bytes,
        ) as form:
            files = form.getlist("file")
            if len(files) != 1 or len(form) != 1:
                raise InvalidImageError("Provide exactly one image in a 'file' part.")
            uploaded = files[0]
            if not isinstance(uploaded, StarletteUploadFile):
                raise InvalidImageError("The 'file' part must be an uploaded file.")
            data = await uploaded.read(settings.product_image_max_upload_bytes + 1)
            validated = validate_product_image(
                data,
                settings=settings,
                declared_content_type=uploaded.content_type,
            )
            return data, validated
    except (HTTPException, MultiPartException):
        raise InvalidImageError(
            "The multipart request is malformed or contains too many files."
        ) from None


@router.get(
    "",
    response_model=PaginatedProducts,
    summary="List products",
    description=(
        "Public catalogue results include ordered image gallery metadata, "
        "a detail URL, and a thumbnail URL for each image."
    ),
)
def list_products(
    category: str | None = Query(default=None, min_length=1, max_length=64),
    available: bool | None = None,
    featured: bool | None = None,
    search: str | None = Query(default=None, max_length=100),
    sort: ProductSort = "newest",
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    session: Session = Depends(get_session),
) -> PaginatedProducts:
    items, total = product_service.list_products(
        session,
        category_slug=category,
        available=available,
        featured=featured,
        search=search,
        sort=sort,
        limit=limit,
        offset=offset,
    )
    return PaginatedProducts(
        items=[_public_product(item) for item in items],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get(
    "/{slug}",
    response_model=ProductRead,
    summary="Get a product by slug",
    description="Public product details include its ordered image gallery.",
)
def get_product(slug: str, session: Session = Depends(get_session)) -> ProductRead:
    return _public_product(product_service.get_product_by_slug(session, slug))


@router.post(
    "",
    response_model=ProductRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create a product (administrator only)",
    description=(
        "Requires an active administrator session, an allowed Origin, and a valid "
        "X-CSRF-Token header."
    ),
    dependencies=[Depends(require_admin_write)],
)
def create_product(
    payload: ProductCreate,
    session: Session = Depends(get_session),
) -> ProductRead:
    return _public_product(product_service.create_product(session, payload))


@router.patch(
    "/{product_id}",
    response_model=ProductRead,
    summary="Update a product (administrator only)",
    description=(
        "Requires an active administrator session, an allowed Origin, and a valid "
        "X-CSRF-Token header."
    ),
    dependencies=[Depends(require_admin_write)],
)
def update_product(
    product_id: int,
    payload: ProductUpdate,
    session: Session = Depends(get_session),
) -> ProductRead:
    return _public_product(product_service.update_product(session, product_id, payload))


@router.delete(
    "/{product_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_model=None,
    summary="Delete a product (administrator only)",
    description=(
        "Requires an active administrator session, an allowed Origin, and a valid "
        "X-CSRF-Token header. Image metadata and cleanup tasks commit atomically. "
        "Returns 202 if Cloudinary asset deletion remains pending."
    ),
    responses={202: {"model": ProductDeleteResult, "description": "Product deleted; image cleanup is pending."}},
    dependencies=[Depends(require_admin_write)],
)
def delete_product(
    product_id: int,
    response: Response,
    session: Session = Depends(get_session),
) -> Response | ProductDeleteResult:
    cleanup_pending = product_service.delete_product(session, product_id)
    if cleanup_pending:
        response.status_code = status.HTTP_202_ACCEPTED
        return ProductDeleteResult(
            product_id=product_id,
            deleted=True,
            cleanup_pending=cleanup_pending,
        )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


def _public_image(image: ProductImage) -> ProductImagePublic:
    """Expose optimized delivery URLs without returning storage identifiers."""
    try:
        detail_url = build_product_image_url(
            image.cloudinary_public_id, preset="detail"
        )
        thumbnail_url = build_product_image_url(
            image.cloudinary_public_id, preset="thumbnail"
        )
    except CloudinaryConfigurationError:
        # Keep catalogue reads available if configuration is temporarily absent;
        # stored Cloudinary URLs still deliver the original secure asset.
        detail_url = image.secure_url
        thumbnail_url = image.secure_url
    return ProductImagePublic(
        id=image.id,
        secure_url=detail_url,
        thumbnail_url=thumbnail_url,
        content_type=image.content_type,
        width=image.width,
        height=image.height,
        display_order=image.display_order,
        is_primary=image.is_primary,
    )


def _public_product(product: Product) -> ProductRead:
    """Build the public product DTO with an eagerly loaded ordered gallery."""
    return ProductRead(
        id=product.id,
        name=product.name,
        slug=product.slug,
        description=product.description,
        price=product.price,
        is_available=product.is_available,
        is_featured=product.is_featured,
        category_id=product.category_id,
        category=product.category,
        images=[_public_image(image) for image in product.images],
        created_at=product.created_at,
        updated_at=product.updated_at,
    )
