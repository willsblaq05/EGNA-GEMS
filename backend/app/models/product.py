"""
Product — the core catalogue row.

Field contract mirrors `frontend/src/data/mockProducts.js` exactly,
because Phase 7 swaps the mock service for HTTP calls against this
table without changing a single frontend component:

    id, name, slug, description, price, category, images, featured,
    available, createdAt

Two names differ on purpose: the frontend's `category` (an object)
is `category_id` here, and `featured`/`available` are `is_featured`/
`is_available` — the `is_` prefix reads correctly in SQL
(`WHERE is_featured`) and marks them as booleans at a glance.
"""

from decimal import Decimal
from typing import Optional

from sqlalchemy import BigInteger, CheckConstraint, Column, ForeignKey, Index, Numeric, Text
from sqlmodel import Field, Relationship, SQLModel

from app.db.base import TimestampMixin


class Product(TimestampMixin, SQLModel, table=True):
    __tablename__ = "product"

    id: Optional[int] = Field(default=None, primary_key=True, sa_type=BigInteger)

    slug: str = Field(max_length=100, unique=True)
    name: str = Field(max_length=200)

    description: str = Field(sa_type=Text)

    # Decimal + NUMERIC keeps fractional naira exact; a binary float
    # can introduce rounding errors in prices. The DB constraint below
    # independently rejects zero and negative prices.
    price: Decimal = Field(
        sa_type=Numeric(12, 2),
        gt=0,
        max_digits=12,
        decimal_places=2,
    )

    # ON DELETE RESTRICT, not CASCADE: deleting a category must not
    # silently delete every product in it. The operator has to move
    # the products first — an explicit decision instead of silent
    # data loss. SET NULL is impossible because the column is
    # NOT NULL.
    #
    # Declared via sa_column rather than foreign_key= because
    # SQLModel's `foreign_key` string cannot express ON DELETE (it
    # builds a bare ForeignKey("category.id")), and ondelete is a
    # ForeignKey argument, not a Column one — passing it through
    # sa_column_kwargs raises TypeError.
    #
    # index=True: PostgreSQL does NOT index foreign keys automatically,
    # so every join or filter on category_id would otherwise
    # seq-scan the whole table.
    category_id: int = Field(
        sa_column=Column(
            "category_id",
            BigInteger,
            ForeignKey("category.id", ondelete="RESTRICT"),
            nullable=False,
            index=True,
        )
    )

    # No DEFAULT and no index: is_featured is highly selective in
    # the wrong direction (mostly false), so a plain index would be
    # nearly useless. If it ever matters, the right tool is a
    # partial index `WHERE is_featured` — a decision to make with
    # real numbers, not guesses.
    is_featured: bool = Field(default=False)

    # DEFAULT true: a product is purchasable unless someone says
    # otherwise, so inserting a row without specifying availability
    # does not accidentally hide it.
    is_available: bool = Field(default=True)

    category: Optional["Category"] = Relationship(back_populates="products")
    images: list["ProductImage"] = Relationship(
        back_populates="product",
        sa_relationship_kwargs={
            "order_by": "ProductImage.display_order",
            "passive_deletes": "all",
        },
    )

    # Index budget: exactly two beyond the UNIQUE constraints.
    #   category_id — see Column comment above.
    #   created_at — powers "newest first" catalogue ordering, which
    #                the shop page performs on every visit.
    # Everything else is deliberately unindexed.
    __table_args__ = (
        CheckConstraint("price > 0", name="ck_product_price_positive"),
        Index("ix_product_created_at", "created_at"),
    )
