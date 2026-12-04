"""Product image metadata; image bytes remain in Cloudinary."""

from typing import Optional

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    Column,
    ForeignKey,
    Index,
    Text,
    UniqueConstraint,
    text,
)
from sqlmodel import Field, Relationship, SQLModel

from app.db.base import TimestampMixin


class ProductImage(TimestampMixin, SQLModel, table=True):
    __tablename__ = "product_image"
    __table_args__ = (
        UniqueConstraint(
            "cloudinary_public_id", name="uq_product_image_cloudinary_public_id"
        ),
        CheckConstraint("display_order >= 0", name="ck_product_image_order_nonnegative"),
        CheckConstraint("width > 0 AND height > 0", name="ck_product_image_dimensions_positive"),
        CheckConstraint("size_bytes > 0", name="ck_product_image_size_positive"),
        Index(
            "uq_product_image_one_primary",
            "product_id",
            unique=True,
            postgresql_where=text("is_primary"),
        ),
        Index("ix_product_image_product_order", "product_id", "display_order"),
    )

    id: Optional[int] = Field(default=None, primary_key=True, sa_type=BigInteger)
    product_id: int = Field(
        sa_column=Column(
            "product_id",
            BigInteger,
            ForeignKey("product.id", ondelete="RESTRICT"),
            nullable=False,
        )
    )
    cloudinary_public_id: str = Field(max_length=255, nullable=False)
    secure_url: str = Field(sa_type=Text, nullable=False)
    content_type: str = Field(max_length=32, nullable=False)
    width: int = Field(gt=0, nullable=False)
    height: int = Field(gt=0, nullable=False)
    size_bytes: int = Field(gt=0, nullable=False)
    display_order: int = Field(default=0, ge=0, nullable=False)
    is_primary: bool = Field(default=False, nullable=False)

    product: "Product" = Relationship(back_populates="images")
