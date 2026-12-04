"""add product image metadata

Revision ID: 4d2d0e8b7a61
Revises: c18b4a7e2d91
Create Date: 2026-12-03
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
import sqlmodel


revision: str = "4d2d0e8b7a61"
down_revision: Union[str, None] = "c18b4a7e2d91"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "product_image",
        sa.Column(
            "created_at",
            sqlmodel.sql.sqltypes.UTCDateTime(),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sqlmodel.sql.sqltypes.UTCDateTime(),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column("id", sa.BigInteger(), nullable=False),
        sa.Column("product_id", sa.BigInteger(), nullable=False),
        sa.Column("cloudinary_public_id", sqlmodel.sql.sqltypes.AutoString(length=255), nullable=False),
        sa.Column("secure_url", sa.Text(), nullable=False),
        sa.Column("content_type", sqlmodel.sql.sqltypes.AutoString(length=32), nullable=False),
        sa.Column("width", sa.Integer(), nullable=False),
        sa.Column("height", sa.Integer(), nullable=False),
        sa.Column("size_bytes", sa.Integer(), nullable=False),
        sa.Column("display_order", sa.Integer(), nullable=False),
        sa.Column("is_primary", sa.Boolean(), nullable=False),
        sa.CheckConstraint(
            "display_order >= 0", name="ck_product_image_order_nonnegative"
        ),
        sa.CheckConstraint(
            "width > 0 AND height > 0",
            name="ck_product_image_dimensions_positive",
        ),
        sa.CheckConstraint("size_bytes > 0", name="ck_product_image_size_positive"),
        sa.ForeignKeyConstraint(
            ["product_id"], ["product.id"], ondelete="RESTRICT"
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("cloudinary_public_id", name="uq_product_image_cloudinary_public_id"),
    )
    op.create_index(
        "ix_product_image_product_order",
        "product_image",
        ["product_id", "display_order"],
        unique=False,
    )
    op.create_index(
        "uq_product_image_one_primary",
        "product_image",
        ["product_id"],
        unique=True,
        postgresql_where=sa.text("is_primary"),
    )


def downgrade() -> None:
    op.drop_index("uq_product_image_one_primary", table_name="product_image")
    op.drop_index("ix_product_image_product_order", table_name="product_image")
    op.drop_table("product_image")
