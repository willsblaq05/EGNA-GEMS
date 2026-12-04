"""Product image upload orchestration across PostgreSQL and Cloudinary."""

import logging
from uuid import uuid4

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy import update
from sqlmodel import Session, select

from app.core.exceptions import (
    ImageMetadataSaveError,
    ImageUploadFailedError,
    InvalidImageOrderError,
    ResourceNotFoundError,
    ResourceConflictError,
)
from app.integrations.cloudinary import (
    CloudinaryConfigurationError,
    CloudinaryOperationError,
    delete_image,
    upload_image,
)
from app.models import CloudinaryCleanupTask, Product, ProductImage
from app.services.image_validation import ValidatedImage

logger = logging.getLogger("ministore.product_images")


def upload_product_images(
    session: Session,
    product_id: int,
    files: list[tuple[bytes, ValidatedImage]],
) -> list[ProductImage]:
    """Upload validated assets, then persist their metadata atomically.

    Cloudinary operations cannot participate in the SQL transaction. Assets
    are uploaded first; a failure triggers best-effort deletion of every
    attempted public ID. If metadata persistence fails, the same compensation
    runs. Failed compensation leaves IDs in logs for operational cleanup.
    """
    product = session.get(Product, product_id)
    if product is None:
        raise ResourceNotFoundError("Product", product_id)
    session.rollback()  # release the read transaction before remote I/O

    attempted_ids: list[str] = []
    assets = []
    try:
        for data, _validated in files:
            public_id = f"products/{product_id}/{uuid4().hex}"
            # Track before the request: a timeout can happen after Cloudinary
            # created the asset but before the SDK received its response.
            attempted_ids.append(public_id)
            assets.append((upload_image(data, public_id=public_id), _validated))
    except CloudinaryConfigurationError:
        if assets:
            _compensate(session, [asset.public_id for asset, _ in assets])
        raise ImageUploadFailedError() from None
    except CloudinaryOperationError:
        _compensate(session, attempted_ids)
        raise ImageUploadFailedError() from None

    try:
        product = session.exec(
            select(Product).where(Product.id == product_id).with_for_update()
        ).first()
        if product is None:
            session.rollback()
            _compensate(attempted_ids)
            raise ResourceNotFoundError("Product", product_id)

        existing_images = session.exec(
            select(ProductImage)
            .where(ProductImage.product_id == product_id)
            .order_by(ProductImage.display_order)
        ).all()
        next_order = max((image.display_order for image in existing_images), default=-1) + 1
        already_has_primary = any(image.is_primary for image in existing_images)

        records: list[ProductImage] = []
        for offset, (asset, validated) in enumerate(assets):
            record = ProductImage(
                product_id=product_id,
                cloudinary_public_id=asset.public_id,
                secure_url=asset.secure_url,
                content_type=validated.content_type,
                width=asset.width,
                height=asset.height,
                size_bytes=validated.size_bytes,
                display_order=next_order + offset,
                is_primary=not already_has_primary and offset == 0,
            )
            session.add(record)
            records.append(record)
        session.flush()
        for record in records:
            session.refresh(record)
        session.commit()
    except ResourceNotFoundError:
        raise
    except SQLAlchemyError:
        session.rollback()
        _compensate(session, attempted_ids)
        raise ImageMetadataSaveError() from None
    return records


def list_product_images(session: Session, product_id: int) -> list[ProductImage]:
    """Return a product gallery in its stable display order."""
    _ensure_product_exists(session, product_id)
    return list(
        session.exec(
            select(ProductImage)
            .where(ProductImage.product_id == product_id)
            .order_by(ProductImage.display_order, ProductImage.id)
        ).all()
    )


def get_product_image(
    session: Session, product_id: int, image_id: int
) -> ProductImage:
    """Get metadata only when the image belongs to the requested product."""
    _ensure_product_exists(session, product_id)
    image = session.exec(
        select(ProductImage).where(
            ProductImage.id == image_id,
            ProductImage.product_id == product_id,
        )
    ).first()
    if image is None:
        raise ResourceNotFoundError("Product image", image_id)
    return image


def replace_product_image(
    session: Session,
    product_id: int,
    image_id: int,
    data: bytes,
    validated: ValidatedImage,
) -> tuple[ProductImage, str]:
    """Replace the bytes, persist new metadata, and queue old asset cleanup."""
    current = get_product_image(session, product_id, image_id)
    previous_public_id = current.cloudinary_public_id
    session.rollback()

    new_public_id = f"products/{product_id}/{uuid4().hex}"
    try:
        asset = upload_image(data, public_id=new_public_id)
    except CloudinaryConfigurationError:
        _schedule_cleanup(session, new_public_id, "replace_compensation")
        raise ImageUploadFailedError() from None
    except CloudinaryOperationError:
        # The request may have timed out after Cloudinary created the asset.
        _schedule_cleanup(session, new_public_id, "replace_compensation")
        raise ImageUploadFailedError() from None

    try:
        product = session.exec(
            select(Product).where(Product.id == product_id).with_for_update()
        ).first()
        current = session.exec(
            select(ProductImage)
            .where(
                ProductImage.id == image_id,
                ProductImage.product_id == product_id,
            )
            .with_for_update()
        ).first()
        if product is None:
            session.rollback()
            _schedule_cleanup(session, new_public_id, "replace_compensation")
            raise ResourceNotFoundError("Product", product_id)
        if current is None:
            session.rollback()
            _schedule_cleanup(session, new_public_id, "replace_compensation")
            raise ResourceNotFoundError("Product image", image_id)
        if current.cloudinary_public_id != previous_public_id:
            session.rollback()
            _schedule_cleanup(session, new_public_id, "replace_compensation")
            raise ResourceConflictError()

        cleanup_task = CloudinaryCleanupTask(
            public_id=previous_public_id,
            reason="image_replace",
        )
        session.add(cleanup_task)
        current.cloudinary_public_id = asset.public_id
        current.secure_url = asset.secure_url
        current.content_type = validated.content_type
        current.width = asset.width
        current.height = asset.height
        current.size_bytes = validated.size_bytes
        session.commit()
    except (ResourceNotFoundError, ResourceConflictError):
        raise
    except SQLAlchemyError:
        session.rollback()
        _schedule_cleanup(session, new_public_id, "replace_compensation")
        raise ImageMetadataSaveError() from None

    cleanup_status = _run_cleanup_task(session, cleanup_task.id)
    return current, cleanup_status


def delete_product_image(
    session: Session, product_id: int, image_id: int
) -> str:
    """Remove metadata, preserve an old asset's cleanup task, then try deletion."""
    product = _get_product_for_update(session, product_id)
    image = session.exec(
        select(ProductImage)
        .where(
            ProductImage.id == image_id,
            ProductImage.product_id == product_id,
        )
        .with_for_update()
    ).first()
    if image is None:
        raise ResourceNotFoundError("Product image", image_id)

    cleanup_task = CloudinaryCleanupTask(
        public_id=image.cloudinary_public_id,
        reason="image_delete",
    )
    was_primary = image.is_primary
    session.add(cleanup_task)

    if was_primary:
        session.exec(
            update(ProductImage)
            .where(ProductImage.product_id == product_id)
            .values(is_primary=False)
        )
        session.flush()
        next_image = session.exec(
            select(ProductImage)
            .where(
                ProductImage.product_id == product_id,
                ProductImage.id != image_id,
            )
            .order_by(ProductImage.display_order, ProductImage.id)
        ).first()
        if next_image is not None:
            next_image.is_primary = True

    session.delete(image)
    try:
        session.commit()
    except SQLAlchemyError:
        session.rollback()
        raise ImageMetadataSaveError() from None
    return _run_cleanup_task(session, cleanup_task.id)


def delete_product_and_assets(session: Session, product_id: int) -> int:
    """Delete product/gallery metadata and durably queue every asset cleanup.

    Database records and cleanup tasks commit together. Cloudinary deletion is
    attempted afterward, so a remote failure never loses the public IDs needed
    for retry. Returns the number of tasks still pending after synchronous tries.
    """
    product = _get_product_for_update(session, product_id)
    images = list(
        session.exec(
            select(ProductImage)
            .where(ProductImage.product_id == product_id)
            .order_by(ProductImage.display_order, ProductImage.id)
            .with_for_update()
        ).all()
    )

    tasks = [
        CloudinaryCleanupTask(
            public_id=image.cloudinary_public_id,
            reason="product_delete",
        )
        for image in images
    ]
    session.add_all(tasks)
    for image in images:
        session.delete(image)
    session.delete(product)

    try:
        session.flush()
        task_ids = [task.id for task in tasks]
        session.commit()
    except SQLAlchemyError:
        session.rollback()
        raise ImageMetadataSaveError(
            "The product and its image metadata could not be deleted."
        ) from None

    pending = 0
    for task_id in task_ids:
        if _run_cleanup_task(session, task_id) == "pending":
            pending += 1
    return pending


def reorder_product_images(
    session: Session, product_id: int, image_ids: list[int]
) -> list[ProductImage]:
    """Apply a complete client-provided order to exactly this product's images."""
    _get_product_for_update(session, product_id)
    images = list(
        session.exec(
            select(ProductImage)
            .where(ProductImage.product_id == product_id)
            .order_by(ProductImage.display_order, ProductImage.id)
            .with_for_update()
        ).all()
    )
    current_ids = {image.id for image in images}
    if len(image_ids) != len(images) or set(image_ids) != current_ids:
        raise InvalidImageOrderError()

    by_id = {image.id: image for image in images}
    for order, requested_id in enumerate(image_ids):
        by_id[requested_id].display_order = order
    session.commit()
    return [by_id[requested_id] for requested_id in image_ids]


def set_primary_product_image(
    session: Session, product_id: int, image_id: int
) -> ProductImage:
    """Select a primary image while the product row serializes gallery writes."""
    _get_product_for_update(session, product_id)
    image = session.exec(
        select(ProductImage)
        .where(
            ProductImage.id == image_id,
            ProductImage.product_id == product_id,
        )
        .with_for_update()
    ).first()
    if image is None:
        raise ResourceNotFoundError("Product image", image_id)

    session.exec(
        update(ProductImage)
        .where(ProductImage.product_id == product_id)
        .values(is_primary=False)
    )
    session.flush()
    image.is_primary = True
    session.commit()
    return image


def retry_pending_asset_cleanup(session: Session, *, limit: int = 100) -> tuple[int, int]:
    """Retry a bounded batch of durable cleanup tasks; return done/pending counts."""
    task_ids = list(session.exec(
        select(CloudinaryCleanupTask)
        .order_by(CloudinaryCleanupTask.created_at, CloudinaryCleanupTask.id)
        .limit(limit)
    ).all())
    task_ids = [task.id for task in task_ids]
    completed = pending = 0
    for task_id in task_ids:
        if _run_cleanup_task(session, task_id) == "complete":
            completed += 1
        else:
            pending += 1
    return completed, pending


def _ensure_product_exists(session: Session, product_id: int) -> None:
    if session.get(Product, product_id) is None:
        raise ResourceNotFoundError("Product", product_id)


def _get_product_for_update(session: Session, product_id: int) -> Product:
    product = session.exec(
        select(Product).where(Product.id == product_id).with_for_update()
    ).first()
    if product is None:
        raise ResourceNotFoundError("Product", product_id)
    return product


def _schedule_cleanup(session: Session, public_id: str, reason: str) -> None:
    """Persist uncertain/compensating asset cleanup for later retry."""
    try:
        existing = session.exec(
            select(CloudinaryCleanupTask).where(
                CloudinaryCleanupTask.public_id == public_id
            )
        ).first()
        if existing is None:
            task = CloudinaryCleanupTask(public_id=public_id, reason=reason)
            session.add(task)
            session.commit()
            task_id = task.id
        else:
            task_id = existing.id
        _run_cleanup_task(session, task_id)
    except SQLAlchemyError:
        session.rollback()
        logger.critical("cloudinary_cleanup_task_persist_failed public_id=%s", public_id)


def _run_cleanup_task(session: Session, task_id: int | None) -> str:
    """Attempt one task; retain it and an error code if Cloudinary is unavailable."""
    if task_id is None:
        return "pending"
    task = session.get(CloudinaryCleanupTask, task_id)
    if task is None:
        return "complete"
    public_id = task.public_id
    session.rollback()  # do not hold a database transaction during network I/O
    try:
        delete_image(public_id)
    except (CloudinaryConfigurationError, CloudinaryOperationError):
        task = session.get(CloudinaryCleanupTask, task_id)
        if task is None:
            return "complete"
        task.attempt_count += 1
        task.last_error_code = "cloudinary_delete_failed"
        try:
            session.commit()
        except SQLAlchemyError:
            session.rollback()
        logger.warning(
            "cloudinary_asset_cleanup_pending task_id=%s public_id=%s",
            task_id,
            public_id,
        )
        return "pending"

    task = session.get(CloudinaryCleanupTask, task_id)
    if task is None:
        return "complete"
    session.delete(task)
    try:
        session.commit()
    except SQLAlchemyError:
        session.rollback()
        logger.warning("cloudinary_cleanup_task_remove_failed task_id=%s", task_id)
        return "pending"
    return "complete"


def _compensate(session: Session, public_ids: list[str]) -> None:
    """Try immediate compensation and persist cleanup tasks for failures."""
    for public_id in public_ids:
        try:
            delete_image(public_id)
        except (CloudinaryConfigurationError, CloudinaryOperationError):
            _schedule_cleanup(session, public_id, "upload_compensation")
