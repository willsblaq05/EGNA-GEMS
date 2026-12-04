from decimal import Decimal

import pytest

from app.core.exceptions import (
    DuplicateSlugError,
    ResourceConflictError,
    ResourceNotFoundError,
)
from app.schemas.category import CategoryCreate, CategoryUpdate
from app.schemas.product import ProductCreate, ProductUpdate
from app.services import categories, products


def make_category(name: str, slug: str | None = None) -> CategoryCreate:
    return CategoryCreate(name=name, slug=slug or name.lower().replace(" ", "-"))


def make_product(
    name: str,
    slug: str,
    category_id: int,
    *,
    price: str = "100.00",
    available: bool = True,
    featured: bool = False,
) -> ProductCreate:
    return ProductCreate(
        name=name,
        slug=slug,
        description=f"Description for {name}.",
        price=price,
        category_id=category_id,
        is_available=available,
        is_featured=featured,
    )


def test_category_create_retrieve_update_and_delete(db_session):
    created = categories.create_category(db_session, make_category("Rings"))
    assert categories.get_category_by_slug(db_session, "rings").id == created.id
    assert categories.get_category_by_id(db_session, created.id).name == "Rings"

    updated = categories.update_category(
        db_session,
        created.id,
        CategoryUpdate(name="Bands", slug="bands", image_url="/images/bands.svg"),
    )
    assert (updated.name, updated.slug, updated.image_url) == (
        "Bands",
        "bands",
        "/images/bands.svg",
    )

    categories.delete_category(db_session, created.id)
    with pytest.raises(ResourceNotFoundError):
        categories.get_category_by_id(db_session, created.id)


def test_category_duplicate_slug_is_conflict(db_session):
    categories.create_category(db_session, make_category("Rings"))

    with pytest.raises(DuplicateSlugError):
        categories.create_category(db_session, CategoryCreate(name="Bands", slug="rings"))


def test_product_create_retrieve_update_and_delete(db_session):
    category = categories.create_category(db_session, make_category("Rings"))
    created = products.create_product(
        db_session,
        make_product("Gold Ring", "gold-ring", category.id, price="125.40"),
    )
    assert created.price == Decimal("125.40")
    assert created.category.name == "Rings"
    assert products.get_product_by_slug(db_session, "gold-ring").id == created.id

    updated = products.update_product(
        db_session,
        created.id,
        ProductUpdate(price=Decimal("130.25"), is_featured=True),
    )
    assert updated.price == Decimal("130.25")
    assert updated.is_featured is True

    products.delete_product(db_session, created.id)
    with pytest.raises(ResourceNotFoundError):
        products.get_product_by_id(db_session, created.id)


def test_product_duplicate_slug_and_missing_category(db_session):
    category = categories.create_category(db_session, make_category("Rings"))
    products.create_product(
        db_session,
        make_product("Gold Ring", "gold-ring", category.id),
    )

    with pytest.raises(DuplicateSlugError):
        products.create_product(
            db_session,
            make_product("Silver Ring", "gold-ring", category.id),
        )

    with pytest.raises(ResourceNotFoundError, match="Category"):
        products.create_product(
            db_session,
            make_product("Pearl Ring", "pearl-ring", 999999),
        )


def test_category_delete_is_blocked_while_products_reference_it(db_session):
    category = categories.create_category(db_session, make_category("Rings"))
    products.create_product(
        db_session,
        make_product("Gold Ring", "gold-ring", category.id),
    )

    with pytest.raises(ResourceConflictError, match="still contains products"):
        categories.delete_category(db_session, category.id)

    assert categories.get_category_by_id(db_session, category.id).name == "Rings"


def test_product_filters_sorting_and_pagination(db_session):
    rings = categories.create_category(db_session, make_category("Rings"))
    earrings = categories.create_category(db_session, make_category("Earrings"))
    products.create_product(
        db_session,
        make_product("Gold Ring", "gold-ring", rings.id, price="50.00", featured=True),
    )
    products.create_product(
        db_session,
        make_product("Silver Ring", "silver-ring", rings.id, price="25.00", available=False),
    )
    products.create_product(
        db_session,
        make_product("Pearl Earrings", "pearl-earrings", earrings.id, price="75.00"),
    )

    page, total = products.list_products(
        db_session,
        category_slug="rings",
        available=True,
        featured=True,
        search="gold",
        sort="price_asc",
        limit=1,
    )
    assert total == 1
    assert [item.slug for item in page] == ["gold-ring"]

    first_page, all_count = products.list_products(
        db_session, sort="price_asc", limit=2, offset=0
    )
    second_page, _ = products.list_products(
        db_session, sort="price_asc", limit=2, offset=2
    )
    assert all_count == 3
    assert [item.price for item in first_page] == [Decimal("25.00"), Decimal("50.00")]
    assert [item.price for item in second_page] == [Decimal("75.00")]
