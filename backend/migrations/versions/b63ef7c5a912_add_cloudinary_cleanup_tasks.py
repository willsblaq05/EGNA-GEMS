"""add durable Cloudinary cleanup tasks

Revision ID: b63ef7c5a912
Revises: 4d2d0e8b7a61
Create Date: 2026-12-03
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
import sqlmodel


revision: str = "b63ef7c5a912"
down_revision: Union[str, None] = "4d2d0e8b7a61"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "cloudinary_cleanup_task",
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
        sa.Column("public_id", sqlmodel.sql.sqltypes.AutoString(length=255), nullable=False),
        sa.Column("reason", sqlmodel.sql.sqltypes.AutoString(length=32), nullable=False),
        sa.Column("attempt_count", sa.Integer(), nullable=False),
        sa.Column("last_error_code", sqlmodel.sql.sqltypes.AutoString(length=64), nullable=True),
        sa.CheckConstraint(
            "attempt_count >= 0",
            name="ck_cloudinary_cleanup_task_attempts_nonnegative",
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("public_id", name="uq_cloudinary_cleanup_task_public_id"),
    )
    op.create_index(
        "ix_cloudinary_cleanup_task_created_at",
        "cloudinary_cleanup_task",
        ["created_at"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(
        "ix_cloudinary_cleanup_task_created_at", table_name="cloudinary_cleanup_task"
    )
    op.drop_table("cloudinary_cleanup_task")
