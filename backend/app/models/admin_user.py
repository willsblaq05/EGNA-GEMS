"""Administrator account persistence; password values are hashes only."""

from typing import Optional

from sqlalchemy import BigInteger, Boolean, CheckConstraint, Column, UniqueConstraint, true
from sqlmodel import Field, SQLModel

from app.db.base import TimestampMixin


class AdminUser(TimestampMixin, SQLModel, table=True):
    __tablename__ = "admin_user"
    __table_args__ = (
        UniqueConstraint("email", name="uq_admin_user_email"),
        CheckConstraint("email = lower(email)", name="ck_admin_user_email_lowercase"),
    )

    id: Optional[int] = Field(default=None, primary_key=True, sa_type=BigInteger)
    email: str = Field(max_length=320, nullable=False)

    # This column stores an Argon2 encoded hash, never a plaintext password.
    password_hash: str = Field(max_length=255, nullable=False, repr=False)

    is_active: bool = Field(
        default=True,
        sa_column=Column(Boolean, nullable=False, server_default=true()),
    )
