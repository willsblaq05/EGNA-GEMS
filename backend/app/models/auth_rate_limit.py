"""Persistent counters used to throttle administrator login attempts."""

from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, Index
from sqlmodel import Field, SQLModel


class AuthRateLimit(SQLModel, table=True):
    __tablename__ = "auth_rate_limit"
    __table_args__ = (
        Index("ix_auth_rate_limit_window_started_at", "window_started_at"),
        CheckConstraint("attempts >= 1", name="ck_auth_rate_limit_attempts_positive"),
    )

    # This is an HMAC digest of the scope and identifier, never a raw email or IP.
    key: str = Field(primary_key=True, max_length=64)
    window_started_at: datetime = Field(
        sa_type=DateTime(timezone=True), nullable=False
    )
    attempts: int = Field(nullable=False, ge=1)
