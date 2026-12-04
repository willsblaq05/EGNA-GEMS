from datetime import UTC, datetime
from decimal import Decimal

import pytest
from pydantic import ValidationError

from app.models import Category, Product
from app.schemas import (
    CategoryCreate,
    CategoryRead,
    CategoryUpdate,
    PaginatedProducts,
    ProductCreate,
    ProductRead,
    ProductUpdate,
)


def test_category_create_strips_name_and_accepts_retained_fields():
    category = CategoryCreate(
        name="  Rings  ",
        slug="rings",
        image_url="/images/ring.svg",
        position=2,
    )

    assert category.name == "Rings"
    assert category.image_url == "/images/ring.svg"
    assert category.position == 2


def test_category_slug_must_be_lowercase_url_safe_text():
    with pytest.raises(ValidationError):
        CategoryCreate(name="Rings", slug="Rings & Bands")

    with pytest.raises(ValidationError):
        CategoryCreate(name="Rings", slug="rings", description="x" * 2001)


def test_category_image_reference_allows_local_path_and_rejects_unsafe_scheme():
    assert CategoryCreate(
        name="Rings", slug="rings", image_url="/images/ring.svg"
    ).image_url == "/images/ring.svg"
    with pytest.raises(ValidationError, match=r"HTTP\(S\) URL"):
        CategoryCreate(name="Rings", slug="rings", image_url="javascript:alert(1)")


def test_create_schemas_reject_server_managed_fields():
    with pytest.raises(ValidationError, match="id"):
        CategoryCreate(name="Rings", slug="rings", id=10)

    with pytest.raises(ValidationError, match="created_at"):
        ProductCreate(
            name="Gold Ring",
            slug="gold-ring",
            description="A ring",
            price="12.50",
            category_id=1,
            created_at=datetime.now(UTC),
        )


def test_product_create_uses_decimal_and_limits_precision():
    product = ProductCreate(
        name=" Gold Ring ",
        slug="gold-ring",
        description="  A gold ring.  ",
        price="125.40",
        category_id=1,
    )

    assert product.name == "Gold Ring"
    assert product.description == "A gold ring."
    assert product.price == Decimal("125.40")

    with pytest.raises(ValidationError, match="decimal places"):
        ProductCreate(
            name="Gold Ring",
            slug="gold-ring",
            description="A gold ring.",
            price="125.405",
            category_id=1,
        )

    with pytest.raises(ValidationError):
        ProductCreate(
            name="Gold Ring",
            slug="gold-ring",
            description="x" * 5001,
            price="125.40",
            category_id=1,
        )


@pytest.mark.parametrize("price", ["0", "-1", "10000000000"])
def test_product_create_rejects_invalid_prices(price):
    with pytest.raises(ValidationError):
        ProductCreate(
            name="Gold Ring",
            slug="gold-ring",
            description="A gold ring.",
            price=price,
            category_id=1,
        )


def test_update_schemas_preserve_partial_update_semantics():
    category_update = CategoryUpdate(description=None, position=3)
    product_update = ProductUpdate(is_featured=True)

    assert category_update.model_dump(exclude_unset=True) == {
        "description": None,
        "position": 3,
    }
    assert product_update.model_dump(exclude_unset=True) == {"is_featured": True}

    with pytest.raises(ValidationError, match="name cannot be null"):
        CategoryUpdate(name=None)
    with pytest.raises(ValidationError, match="price cannot be null"):
        ProductUpdate(price=None)
    with pytest.raises(ValidationError, match="At least one product field"):
        ProductUpdate()
    with pytest.raises(ValidationError, match="At least one category field"):
        CategoryUpdate()


def test_read_schemas_serialize_nested_category_and_decimal_price():
    now = datetime.now(UTC)
    category = Category(
        id=1,
        name="Rings",
        slug="rings",
        description=None,
        image_url="/images/ring.svg",
        position=0,
        created_at=now,
        updated_at=now,
    )
    product = Product(
        id=4,
        name="Gold Ring",
        slug="gold-ring",
        description="A gold ring.",
        price=Decimal("125.40"),
        category_id=1,
        category=category,
        is_available=True,
        is_featured=False,
        created_at=now,
        updated_at=now,
    )

    response = ProductRead.model_validate(product)
    payload = response.model_dump(mode="json")

    assert response.price == Decimal("125.40")
    assert payload["price"] == "125.40"
    assert payload["category"]["name"] == "Rings"
    assert payload["category"]["image_url"] == "/images/ring.svg"
    assert CategoryRead.model_validate(category).id == 1


def test_paginated_product_response_enforces_bounds():
    page = PaginatedProducts(items=[], total=0, limit=20, offset=0)

    assert page.model_dump() == {"items": [], "total": 0, "limit": 20, "offset": 0}
    with pytest.raises(ValidationError):
        PaginatedProducts(items=[], total=0, limit=101, offset=0)
