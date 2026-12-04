"""Durable retry records for Cloudinary assets awaiting deletion."""

from typing import Optional

from sqlalchemy import BigInteger, CheckConstraint, Index, UniqueConstraint
from sqlmodel import Field, SQLModel

from app.db.base import TimestampMixin


class CloudinaryCleanupTask(TimestampMixin, SQLModel, table=True):
    __tablename__ = "cloudinary_cleanup_task"
    __table_args__ = (
        UniqueConstraint("public_id", name="uq_cloudinary_cleanup_task_public_id"),
        CheckConstraint("attempt_count >= 0", name="ck_cloudinary_cleanup_task_attempts_nonnegative"),
        Index("ix_cloudinary_cleanup_task_created_at", "created_at"),
    )

    id: Optional[int] = Field(default=None, primary_key=True, sa_type=BigInteger)
    public_id: str = Field(max_length=255, nullable=False)
    reason: str = Field(max_length=32, nullable=False)
    attempt_count: int = Field(default=0, ge=0, nullable=False)
    last_error_code: str | None = Field(default=None, max_length=64)
