"""Validated category request and response shapes."""

from datetime import datetime
from urllib.parse import urlsplit

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


SLUG_PATTERN = r"^[a-z0-9]+(?:-[a-z0-9]+)*$"


def _validate_image_reference(value: object) -> object:
    if value is None or not isinstance(value, str):
        return value

    reference = value.strip()
    if not reference:
        raise ValueError("image_url cannot be empty")
    if any(character.isspace() for character in reference):
        raise ValueError("image_url cannot contain whitespace")
    if reference.startswith("/images/") and not reference.startswith("//"):
        return reference

    parsed = urlsplit(reference)
    if (
        parsed.scheme not in {"http", "https"}
        or not parsed.hostname
        or parsed.username is not None
        or parsed.password is not None
    ):
        raise ValueError("image_url must be an /images/ path or an HTTP(S) URL")
    try:
        parsed.port
    except ValueError as exc:
        raise ValueError("image_url has an invalid port") from exc
    return reference


class CategoryCreate(BaseModel):
    """Fields clients may provide when creating a category."""

    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=100)
    slug: str = Field(min_length=1, max_length=64, pattern=SLUG_PATTERN)
    description: str | None = Field(default=None, max_length=2000)
    image_url: str | None = Field(default=None, max_length=500)
    position: int = Field(default=0, ge=0)

    @field_validator("name", "slug", mode="before")
    @classmethod
    def strip_required_text(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @field_validator("image_url", mode="before")
    @classmethod
    def validate_image_url(cls, value: object) -> object:
        return _validate_image_reference(value)


class CategoryUpdate(BaseModel):
    """Fields clients may change; omitted fields remain unchanged."""

    model_config = ConfigDict(extra="forbid")

    name: str | None = Field(default=None, min_length=1, max_length=100)
    slug: str | None = Field(
        default=None,
        min_length=1,
        max_length=64,
        pattern=SLUG_PATTERN,
    )
    description: str | None = Field(default=None, max_length=2000)
    image_url: str | None = Field(default=None, max_length=500)
    position: int | None = Field(default=None, ge=0)

    @field_validator("name", "slug", mode="before")
    @classmethod
    def strip_required_text(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @field_validator("image_url", mode="before")
    @classmethod
    def validate_image_url(cls, value: object) -> object:
        return _validate_image_reference(value)

    @model_validator(mode="after")
    def required_fields_cannot_be_cleared(self) -> "CategoryUpdate":
        if not self.model_fields_set:
            raise ValueError("At least one category field must be provided")
        for field_name in ("name", "slug"):
            if field_name in self.model_fields_set and getattr(self, field_name) is None:
                raise ValueError(f"{field_name} cannot be null")
        return self


class CategoryRead(BaseModel):
    """Public category representation, including server-managed fields."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    slug: str
    description: str | None
    image_url: str | None
    position: int
    created_at: datetime
    updated_at: datetime
