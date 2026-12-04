"""Validated product request and response shapes."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.schemas.category import CategoryRead, SLUG_PATTERN
from app.schemas.product_image import ProductImagePublic


class ProductCreate(BaseModel):
    """Fields clients may provide when creating a product."""

    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=200)
    slug: str = Field(min_length=1, max_length=100, pattern=SLUG_PATTERN)
    description: str = Field(min_length=1, max_length=5000)
    price: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    category_id: int = Field(gt=0)
    is_available: bool = True
    is_featured: bool = False

    @field_validator("name", "slug", "description", mode="before")
    @classmethod
    def strip_text(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value


class ProductUpdate(BaseModel):
    """Partial product update; fields omitted by the client stay unchanged."""

    model_config = ConfigDict(extra="forbid")

    name: str | None = Field(default=None, min_length=1, max_length=200)
    slug: str | None = Field(
        default=None,
        min_length=1,
        max_length=100,
        pattern=SLUG_PATTERN,
    )
    description: str | None = Field(default=None, min_length=1, max_length=5000)
    price: Decimal | None = Field(
        default=None,
        gt=0,
        max_digits=12,
        decimal_places=2,
    )
    category_id: int | None = Field(default=None, gt=0)
    is_available: bool | None = None
    is_featured: bool | None = None

    @field_validator("name", "slug", "description", mode="before")
    @classmethod
    def strip_text(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @model_validator(mode="after")
    def required_fields_cannot_be_cleared(self) -> "ProductUpdate":
        if not self.model_fields_set:
            raise ValueError("At least one product field must be provided")
        for field_name in ("name", "slug", "description", "price", "category_id"):
            if field_name in self.model_fields_set and getattr(self, field_name) is None:
                raise ValueError(f"{field_name} cannot be null")
        for field_name in ("is_available", "is_featured"):
            if field_name in self.model_fields_set and getattr(self, field_name) is None:
                raise ValueError(f"{field_name} cannot be null")
        return self


class ProductRead(BaseModel):
    """Public product data with its category and ordered public image gallery."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    slug: str
    description: str
    price: Decimal
    is_available: bool
    is_featured: bool
    category_id: int
    category: CategoryRead
    images: list[ProductImagePublic] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime


class PaginatedProducts(BaseModel):
    """A bounded page of catalogue results and its count metadata."""

    items: list[ProductRead]
    total: int = Field(ge=0)
    limit: int = Field(ge=1, le=100)
    offset: int = Field(ge=0)
