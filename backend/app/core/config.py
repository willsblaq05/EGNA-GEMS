"""
Centralised application configuration.

This module is the ONLY place in the backend that reads environment
variables. Everything else imports `get_settings()` — if a value is
needed, it is declared here as a typed, validated field.

Design rules:
  * Environment variables are always strings; complex values (lists)
    are parsed explicitly rather than left to implicit coercion.
  * Production is validated at load time, so a misconfigured deploy
    fails immediately at boot instead of at the first customer request.
  * Nothing in this module ever prints or returns a raw secret — use
    `redacted_summary()` for logs and diagnostics.
"""

from functools import lru_cache
from pathlib import Path
from typing import Literal, Self

from pydantic import Field, SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

from app.integrations.cloudinary import validate_cloudinary_url

# backend/ — resolved from this file's location, NOT from the current
# working directory, so .env is found whether uvicorn is started from
# backend/ or from the repository root.
BACKEND_DIR = Path(__file__).resolve().parents[2]

# The three modes the application can run in. `test` is separate from
# `development` so automated tests can behave differently from a
# developer's laptop without pretending to be production.
EnvironmentName = Literal["development", "test", "production"]


def _redact_database_url(url: str) -> str:
    """
    Replace the password in a database URL with `***`.

    'postgresql+psycopg://ministore:pg123@localhost:5432/ministore_dev'
     → 'postgresql+psycopg://ministore:***@localhost:5432/ministore_dev'

    Used by redacted_summary() so a log line can identify which
    database an instance is talking to without leaking credentials.
    """
    if "://" not in url:
        return url
    scheme, rest = url.split("://", 1)
    if "@" not in rest:
        return url
    credentials, host = rest.rsplit("@", 1)
    user = credentials.split(":", 1)[0]
    return f"{scheme}://{user}:***@{host}"


class Settings(BaseSettings):
    """Typed, validated view of the environment."""

    # `env_file` is a Path so the file is located relative to the
    # project, not the shell. `extra="ignore"` means unrelated system
    # variables (PATH, TEMP, ...) are never mistaken for settings.
    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # --- Application identity -----------------------------------
    # Used by the OpenAPI document, the health payload and logs.
    app_name: str = "EGNA-GEMS API"
    version: str = "1.0.0"
    environment: EnvironmentName = "development"
    admin_session_ttl_minutes: int = Field(default=480, ge=30, le=720)
    admin_login_email_attempts: int = Field(default=5, ge=1, le=100)
    admin_login_ip_attempts: int = Field(default=20, ge=1, le=500)
    admin_login_window_seconds: int = Field(default=900, ge=60, le=86400)
    product_image_max_upload_bytes: int = Field(
        default=10 * 1024 * 1024, ge=1024, le=50 * 1024 * 1024
    )
    product_image_max_dimension: int = Field(default=8000, ge=512, le=16000)
    product_image_max_pixels: int = Field(
        default=40_000_000, ge=1_000_000, le=200_000_000
    )
    product_image_max_files_per_request: int = Field(default=5, ge=1, le=10)

    # --- Database ------------------------------------------------
    # `postgresql+psycopg://` names the driver explicitly. SQLAlchemy
    # would otherwise guess psycopg2, which is not installed — an
    # implicit choice that only fails at connection time.
    database_url: str = (
        "postgresql+psycopg://ministore:your_password@localhost:5432/ministore_dev"
    )

    # --- CORS ----------------------------------------------------
    # Comma-separated in .env, split by the cors_origins property.
    # Kept as a raw string: pydantic-settings requires JSON syntax for
    # list-typed fields, which is awkward and error-prone in a .env.
    allowed_origins: str = "http://localhost:5173"

    # --- Integrations --------------------------------------------
    # Cloudinary credentials are kept as a secret and never included in
    # settings representations or the redacted startup summary.
    cloudinary_url: SecretStr = Field(default=SecretStr(""))
    admin_bootstrap_password: str = Field(default="")
    csrf_secret: str = Field(default="")

    @property
    def admin_session_cookie_name(self) -> str:
        """Use the host-only Secure prefix in production HTTPS deployments."""
        if self.environment == "production":
            return "__Host-egna_admin_session"
        return "egna_admin_session"

    @property
    def admin_session_cookie_secure(self) -> bool:
        """Local HTTP is allowed only in development; production requires Secure."""
        return self.environment == "production"

    @property
    def admin_session_cookie_samesite(self) -> Literal["lax"]:
        """Production frontend and API should share a site for Lax cookies."""
        return "lax"

    @property
    def cors_origins(self) -> list[str]:
        """`http://a, http://b` → ['http://a', 'http://b']."""
        return [
            origin.strip()
            for origin in self.allowed_origins.split(",")
            if origin.strip()
        ]

    @model_validator(mode="after")
    def _validate_production(self) -> Self:
        """
        Fail fast when the environment claims to be production but the
        configuration is not production-ready.

        Raising ValueError here surfaces as a pydantic ValidationError
        at construction time — i.e. the process refuses to start,
        rather than starting and failing later on a customer request.
        """
        if self.environment != "production":
            return self

        problems: list[str] = []

        if len(self.csrf_secret) < 32 or self.csrf_secret.startswith("change-me"):
            problems.append(
                "CSRF_SECRET must be at least 32 characters and not a placeholder in production"
            )

        if not self.cors_origins:
            problems.append(
                "ALLOWED_ORIGINS must list at least one frontend origin in production"
            )
        elif "*" in self.cors_origins:
            problems.append(
                "ALLOWED_ORIGINS must list explicit origins in production "
                "(wildcards are ignored by browsers when credentials are used)"
            )

        if not self.database_url.startswith(("postgresql://", "postgresql+psycopg://")):
            problems.append(
                "DATABASE_URL must be a PostgreSQL URL in production "
                "(SQLite is not an acceptable production database)"
            )

        cloudinary_url = self.cloudinary_url.get_secret_value()
        if not cloudinary_url:
            problems.append("CLOUDINARY_URL must be configured in production")
        else:
            try:
                validate_cloudinary_url(cloudinary_url)
            except ValueError:
                problems.append(
                    "CLOUDINARY_URL must contain valid Cloudinary credentials"
                )

        if problems:
            raise ValueError("; ".join(problems))

        return self

    @model_validator(mode="after")
    def _validate_optional_cloudinary_url(self) -> Self:
        """Reject malformed Cloudinary URLs in every environment when supplied."""
        cloudinary_url = self.cloudinary_url.get_secret_value()
        if cloudinary_url:
            try:
                validate_cloudinary_url(cloudinary_url)
            except ValueError as exc:
                raise ValueError("CLOUDINARY_URL is malformed") from exc
        return self

    def redacted_summary(self) -> dict[str, object]:
        """
        A view of the configuration that is safe to log or return.

        Booleans report *whether* a secret exists without revealing it;
        the database URL keeps host and database name (useful when
        diagnosing "why is this instance talking to the wrong database")
        while the password is masked.
        """
        return {
            "app_name": self.app_name,
            "version": self.version,
            "environment": self.environment,
            "database_url": _redact_database_url(self.database_url),
            "allowed_origins": self.cors_origins,
            "cloudinary_configured": bool(self.cloudinary_url.get_secret_value()),
            "csrf_secret_set": bool(self.csrf_secret),
        }


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """
    Process-wide settings, parsed once.

    lru_cache avoids re-reading .env on every call — cheap, but the
    point is that every consumer shares ONE instance, so configuration
    cannot silently differ between two call sites.

    Tests deliberately do NOT use this: they construct `Settings(...)`
    directly with explicit values, which sidesteps the cache entirely.
    """
    return Settings()
