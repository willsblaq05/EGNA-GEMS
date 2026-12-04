"""Safe API representation of product image metadata."""

from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ProductImageRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    secure_url: str
    content_type: str
    width: int
    height: int
    size_bytes: int
    display_order: int
    is_primary: bool
    created_at: datetime
    updated_at: datetime


class ProductImagePublic(BaseModel):
    """Minimal gallery data exposed by public catalogue endpoints."""

    id: int
    secure_url: str
    thumbnail_url: str
    content_type: str
    width: int
    height: int
    display_order: int
    is_primary: bool


class ProductImageOrderUpdate(BaseModel):
    image_ids: list[Annotated[int, Field(gt=0)]] = Field(min_length=1, max_length=50)

    @field_validator("image_ids")
    @classmethod
    def image_ids_must_be_unique(cls, value: list[int]) -> list[int]:
        if len(value) != len(set(value)):
            raise ValueError("Image IDs must not be repeated")
        return value


class ProductImageMutationResult(BaseModel):
    image: ProductImageRead
    old_asset_cleanup: Literal["complete", "pending"]


class ProductImageDeleteResult(BaseModel):
    image_id: int
    deleted: Literal[True] = True
    asset_cleanup: Literal["complete", "pending"]


class ProductDeleteResult(BaseModel):
    product_id: int
    deleted: Literal[True] = True
    cleanup_pending: int = Field(ge=0)
