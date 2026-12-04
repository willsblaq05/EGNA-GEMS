"""Administrator authentication request and response schemas."""

import re

from pydantic import BaseModel, ConfigDict, Field, field_validator


_EMAIL_PATTERN = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


class AdminLoginRequest(BaseModel):
    """Credentials submitted to the login endpoint."""

    model_config = ConfigDict(extra="forbid")

    email: str = Field(min_length=3, max_length=320)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: object) -> object:
        if not isinstance(value, str):
            return value
        normalized = value.strip().lower()
        if not _EMAIL_PATTERN.fullmatch(normalized):
            raise ValueError("Enter a valid email address")
        return normalized


class AdminSafeResponse(BaseModel):
    """Only non-sensitive information exposed to the admin dashboard."""

    id: int
    email: str


class AdminAuthResponse(BaseModel):
    """Safe account information plus the CSRF token held by the SPA in memory."""

    admin: AdminSafeResponse
    csrf_token: str
