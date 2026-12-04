"""Category queries and business operations."""

from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from app.core.exceptions import (
    DuplicateSlugError,
    ResourceConflictError,
    ResourceNotFoundError,
)
from app.models import Category, Product
from app.schemas.category import CategoryCreate, CategoryUpdate


def list_categories(session: Session) -> list[Category]:
    """Return categories in their configured display order."""
    statement = select(Category).order_by(Category.position, Category.name, Category.id)
    return list(session.exec(statement).all())


def get_category_by_slug(session: Session, slug: str) -> Category:
    category = session.exec(select(Category).where(Category.slug == slug)).first()
    if category is None:
        raise ResourceNotFoundError("Category", slug)
    return category


def get_category_by_id(session: Session, category_id: int) -> Category:
    category = session.get(Category, category_id)
    if category is None:
        raise ResourceNotFoundError("Category", category_id)
    return category


def create_category(session: Session, payload: CategoryCreate) -> Category:
    category = Category(**payload.model_dump())
    session.add(category)
    _commit(session, slug_conflict=True)
    session.refresh(category)
    return category


def update_category(
    session: Session,
    category_id: int,
    payload: CategoryUpdate,
) -> Category:
    category = get_category_by_id(session, category_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(category, field, value)
    _commit(session, slug_conflict=True)
    session.refresh(category)
    return category


def delete_category(session: Session, category_id: int) -> None:
    category = get_category_by_id(session, category_id)
    product_exists = session.exec(
        select(Product.id).where(Product.category_id == category_id).limit(1)
    ).first()
    if product_exists is not None:
        raise ResourceConflictError(
            "This category still contains products. Reassign or delete them first."
        )

    session.delete(category)
    try:
        session.commit()
    except IntegrityError as exc:
        # A product could be inserted after the check above; the FK is
        # the final authority in that race, so translate its rejection.
        session.rollback()
        raise ResourceConflictError(
            "This category still contains products. Reassign or delete them first."
        ) from exc


def _commit(session: Session, *, slug_conflict: bool = False) -> None:
    try:
        session.commit()
    except IntegrityError as exc:
        session.rollback()
        constraint = getattr(getattr(exc.orig, "diag", None), "constraint_name", "")
        if slug_conflict and constraint and "slug" in constraint:
            raise DuplicateSlugError() from exc
        raise ResourceConflictError() from exc
