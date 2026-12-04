"""Product queries and business operations."""

from typing import Literal

from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import selectinload
from sqlmodel import Session, select

from app.core.exceptions import (
    DuplicateSlugError,
    ResourceConflictError,
    ResourceNotFoundError,
)
from app.models import Category, Product
from app.schemas.product import ProductCreate, ProductUpdate
from app.services.product_images import delete_product_and_assets

ProductSort = Literal["newest", "price_asc", "price_desc", "name_asc"]
_SORT_ORDERS = {
    "newest": (Product.created_at.desc(), Product.id.desc()),
    "price_asc": (Product.price.asc(), Product.id.asc()),
    "price_desc": (Product.price.desc(), Product.id.desc()),
    "name_asc": (Product.name.asc(), Product.id.asc()),
}


def list_products(
    session: Session,
    *,
    category_slug: str | None = None,
    available: bool | None = None,
    featured: bool | None = None,
    search: str | None = None,
    sort: ProductSort = "newest",
    limit: int = 20,
    offset: int = 0,
) -> tuple[list[Product], int]:
    """Return one bounded product page and the total matching count."""
    if sort not in _SORT_ORDERS:
        raise ValueError(f"Unsupported product sort: {sort}")
    if not 1 <= limit <= 100 or offset < 0:
        raise ValueError("limit must be 1..100 and offset must be non-negative")

    filters = []
    if category_slug:
        category_id = select(Category.id).where(Category.slug == category_slug).scalar_subquery()
        filters.append(Product.category_id == category_id)
    if available is not None:
        filters.append(Product.is_available == available)
    if featured is not None:
        filters.append(Product.is_featured == featured)
    if search and search.strip():
        filters.append(Product.name.icontains(search.strip(), autoescape=True))

    total = session.exec(
        select(func.count(Product.id)).where(*filters)
    ).one()
    statement = (
        select(Product)
        .options(selectinload(Product.category), selectinload(Product.images))
        .where(*filters)
        .order_by(*_SORT_ORDERS[sort])
        .offset(offset)
        .limit(limit)
    )
    return list(session.exec(statement).all()), total


def get_product_by_slug(session: Session, slug: str) -> Product:
    statement = (
        select(Product)
        .options(selectinload(Product.category), selectinload(Product.images))
        .where(Product.slug == slug)
    )
    product = session.exec(statement).first()
    if product is None:
        raise ResourceNotFoundError("Product", slug)
    return product


def get_product_by_id(session: Session, product_id: int) -> Product:
    statement = (
        select(Product)
        .options(selectinload(Product.category), selectinload(Product.images))
        .where(Product.id == product_id)
    )
    product = session.exec(statement).first()
    if product is None:
        raise ResourceNotFoundError("Product", product_id)
    return product


def create_product(session: Session, payload: ProductCreate) -> Product:
    _ensure_category_exists(session, payload.category_id)
    product = Product(**payload.model_dump())
    session.add(product)
    _commit(session, slug_conflict=True)
    return get_product_by_id(session, product.id)


def update_product(
    session: Session,
    product_id: int,
    payload: ProductUpdate,
) -> Product:
    product = get_product_by_id(session, product_id)
    updates = payload.model_dump(exclude_unset=True)
    if "category_id" in updates:
        _ensure_category_exists(session, updates["category_id"])
    for field, value in updates.items():
        setattr(product, field, value)
    _commit(session, slug_conflict=True)
    return get_product_by_id(session, product_id)


def delete_product(session: Session, product_id: int) -> int:
    """Delete product metadata and return pending external cleanup count."""
    return delete_product_and_assets(session, product_id)


def _ensure_category_exists(session: Session, category_id: int) -> None:
    if session.get(Category, category_id) is None:
        raise ResourceNotFoundError("Category", category_id)


def _commit(session: Session, *, slug_conflict: bool = False) -> None:
    try:
        session.commit()
    except IntegrityError as exc:
        session.rollback()
        constraint = getattr(getattr(exc.orig, "diag", None), "constraint_name", "")
        if slug_conflict and constraint and "slug" in constraint:
            raise DuplicateSlugError() from exc
        raise ResourceConflictError() from exc
