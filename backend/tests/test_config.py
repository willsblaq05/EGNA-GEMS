import pytest

from pydantic import ValidationError

from app.core.config import Settings

TEST_CLOUDINARY_URL = "cloudinary://test-key:test-secret@test-cloud"


def test_production_rejects_wildcard_cors():
    with pytest.raises(ValidationError, match="ALLOWED_ORIGINS"):
        Settings(
            environment="production",
            database_url="postgresql+psycopg://user:password@db.example/ministore",
            allowed_origins="*",
            cloudinary_url=TEST_CLOUDINARY_URL,
        )


def test_production_rejects_empty_cors_origins():
    with pytest.raises(ValidationError, match="at least one frontend origin"):
        Settings(
            environment="production",
            database_url="postgresql+psycopg://user:password@db.example/ministore",
            allowed_origins="",
            cloudinary_url=TEST_CLOUDINARY_URL,
        )


def test_production_session_cookie_uses_secure_host_prefix():
    settings = Settings(
        environment="production",
        database_url="postgresql+psycopg://user:password@db.example/ministore",
        allowed_origins="https://admin.egnagems.com",
        csrf_secret="a production csrf secret that is longer than 32 chars",
        cloudinary_url=TEST_CLOUDINARY_URL,
    )

    assert settings.admin_session_cookie_name == "__Host-egna_admin_session"
    assert settings.admin_session_cookie_secure is True
    assert settings.admin_session_cookie_samesite == "lax"


def test_development_session_cookie_supports_local_http():
    settings = Settings(environment="development")

    assert settings.admin_session_cookie_name == "egna_admin_session"
    assert settings.admin_session_cookie_secure is False
    assert settings.admin_session_cookie_samesite == "lax"


def test_session_lifetime_is_bounded():
    with pytest.raises(ValidationError):
        Settings(admin_session_ttl_minutes=5)


def test_production_requires_csrf_secret():
    with pytest.raises(ValidationError, match="CSRF_SECRET"):
        Settings(
            environment="production",
            database_url="postgresql+psycopg://user:password@db.example/ministore",
            allowed_origins="https://admin.egnagems.com",
            cloudinary_url=TEST_CLOUDINARY_URL,
        )


def test_redacted_summary_hides_database_password():
    settings = Settings(
        database_url="postgresql+psycopg://store_user:top-secret@db.example/ministore"
    )

    summary = settings.redacted_summary()

    assert summary["database_url"] == (
        "postgresql+psycopg://store_user:***@db.example/ministore"
    )
    assert "top-secret" not in str(summary)


def test_cloudinary_credentials_are_hidden_from_settings_and_summary():
    settings = Settings(cloudinary_url=TEST_CLOUDINARY_URL)

    assert "test-secret" not in repr(settings)
    assert settings.redacted_summary()["cloudinary_configured"] is True
    assert "test-secret" not in str(settings.redacted_summary())


def test_malformed_cloudinary_url_is_rejected():
    with pytest.raises(ValidationError, match="CLOUDINARY_URL"):
        Settings(cloudinary_url="https://not-cloudinary.example/secret")


def test_configured_cors_origin_is_allowed(client):
    response = client.options(
        "/api/v1/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://localhost:5173"


def test_cors_allows_csrf_header_for_mutating_requests(client):
    response = client.options(
        "/api/v1/products",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "PATCH",
            "Access-Control-Request-Headers": "content-type,x-csrf-token",
        },
    )

    assert response.status_code == 200
    assert "x-csrf-token" in response.headers["access-control-allow-headers"].lower()
