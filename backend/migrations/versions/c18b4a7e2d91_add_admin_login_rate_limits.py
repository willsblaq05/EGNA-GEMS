"""add persistent administrator login rate limits

Revision ID: c18b4a7e2d91
Revises: e74ad3d306dd
Create Date: 2026-12-03
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "c18b4a7e2d91"
down_revision: Union[str, None] = "e74ad3d306dd"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "auth_rate_limit",
        sa.Column("key", sa.String(length=64), nullable=False),
        sa.Column("window_started_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("attempts", sa.Integer(), nullable=False),
        sa.PrimaryKeyConstraint("key"),
        sa.CheckConstraint("attempts >= 1", name="ck_auth_rate_limit_attempts_positive"),
    )
    op.create_index(
        "ix_auth_rate_limit_window_started_at",
        "auth_rate_limit",
        ["window_started_at"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(
        "ix_auth_rate_limit_window_started_at", table_name="auth_rate_limit"
    )
    op.drop_table("auth_rate_limit")
