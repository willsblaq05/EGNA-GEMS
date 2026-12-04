"""align catalogue model fields and decimal prices

Revision ID: 83de88533c56
Revises: 2be7b9cfaa52
Create Date: 2026-12-03 13:00:21.862673
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
import sqlmodel


revision: str = '83de88533c56'
down_revision: Union[str, None] = '2be7b9cfaa52'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Alembic saw these as add/drop pairs. They are renames, so use
    # alter_column to preserve any existing category data.
    op.alter_column(
        'category',
        'label',
        new_column_name='name',
        existing_type=sqlmodel.sql.sqltypes.AutoString(length=100),
        existing_nullable=False,
    )
    op.alter_column(
        'category',
        'blurb',
        new_column_name='description',
        existing_type=sa.Text(),
        existing_nullable=True,
    )
    op.alter_column('product', 'price',
               existing_type=sa.INTEGER(),
               type_=sa.Numeric(precision=12, scale=2),
               existing_nullable=False)
    op.create_check_constraint(
        'ck_product_price_positive', 'product', 'price > 0'
    )


def downgrade() -> None:
    # Integer prices cannot represent fractional values. Refuse a
    # downgrade that would silently round any prices entered since upgrade.
    bind = op.get_bind()
    has_fractional_prices = bind.scalar(
        sa.text(
            'SELECT EXISTS '
            '(SELECT 1 FROM product WHERE price <> trunc(price))'
        )
    )
    if has_fractional_prices:
        raise RuntimeError(
            'Cannot downgrade product.price to INTEGER while fractional prices exist.'
        )

    op.drop_constraint('ck_product_price_positive', 'product', type_='check')
    op.alter_column('product', 'price',
               existing_type=sa.Numeric(precision=12, scale=2),
               type_=sa.INTEGER(),
               existing_nullable=False)
    op.alter_column(
        'category',
        'description',
        new_column_name='blurb',
        existing_type=sa.Text(),
        existing_nullable=True,
    )
    op.alter_column(
        'category',
        'name',
        new_column_name='label',
        existing_type=sqlmodel.sql.sqltypes.AutoString(length=100),
        existing_nullable=False,
    )
