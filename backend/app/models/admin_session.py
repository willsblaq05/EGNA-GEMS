"""Revocable server-side sessions for administrator authentication."""

from datetime import datetime
from typing import Optional

from sqlalchemy import BigInteger, Column, DateTime, ForeignKey, Index, UniqueConstraint
from sqlmodel import Field, SQLModel

from app.db.base import TimestampMixin


class AdminSession(TimestampMixin, SQLModel, table=True):
    __tablename__ = "admin_session"
    __table_args__ = (
        UniqueConstraint("token_hash", name="uq_admin_session_token_hash"),
        Index("ix_admin_session_admin_id", "admin_id"),
        Index("ix_admin_session_expires_at", "expires_at"),
    )

    id: Optional[int] = Field(default=None, primary_key=True, sa_type=BigInteger)
    admin_id: int = Field(
        sa_column=Column(
            "admin_id",
            BigInteger,
            ForeignKey("admin_user.id", ondelete="CASCADE"),
            nullable=False,
        )
    )
    # Only a SHA-256 digest is stored; the random cookie token is returned once.
    token_hash: str = Field(max_length=64, nullable=False, repr=False)
    expires_at: datetime = Field(sa_type=DateTime(timezone=True), nullable=False)
    revoked_at: Optional[datetime] = Field(
        default=None,
        sa_column=Column(DateTime(timezone=True), nullable=True),
    )
