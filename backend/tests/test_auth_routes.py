from fastapi.testclient import TestClient

from app.core.security import hash_password
from app.db.session import get_session
from app.main import create_app
from app.models import AdminUser
from app.schemas.auth import AdminLoginRequest


ORIGIN = "http://localhost:5173"
PASSWORD = "a sufficiently long admin passphrase"


def _session_override(session):
    def override():
        yield session

    return override


def _create_admin(db_session, *, email="owner@example.com", password=PASSWORD, active=True):
    admin = AdminUser(
        email=email,
        password_hash=hash_password(password),
        is_active=active,
    )
    db_session.add(admin)
    db_session.commit()
    db_session.refresh(admin)
    return admin


def test_login_me_and_logout_lifecycle(client, app, db_session):
    _create_admin(db_session)
    app.dependency_overrides[get_session] = _session_override(db_session)
    try:
        login = client.post(
            "/api/v1/auth/login",
            headers={"Origin": ORIGIN},
            json={"email": " OWNER@example.com ", "password": PASSWORD},
        )

        assert login.status_code == 200
        assert login.headers["cache-control"] == "no-store"
        body = login.json()
        assert body["admin"]["email"] == "owner@example.com"
        assert set(body["admin"]) == {"id", "email"}
        assert body["csrf_token"]
        assert "password_hash" not in login.text

        cookie = login.headers["set-cookie"].lower()
        assert "egna_admin_session=" in cookie
        assert "httponly" in cookie
        assert "samesite=lax" in cookie
        assert "max-age=28800" in cookie
        raw_session_token = client.cookies.get("egna_admin_session")
        assert raw_session_token
        assert body["csrf_token"] != raw_session_token

        current = client.get("/api/v1/auth/me")
        assert current.status_code == 200
        assert current.headers["cache-control"] == "no-store"
        assert current.json()["admin"] == body["admin"]
        csrf_token = current.json()["csrf_token"]

        logout = client.post(
            "/api/v1/auth/logout",
            headers={"Origin": ORIGIN, "X-CSRF-Token": csrf_token},
        )
        assert logout.status_code == 204
        assert "max-age=0" in logout.headers["set-cookie"].lower()
        assert client.get("/api/v1/auth/me").status_code == 401
    finally:
        app.dependency_overrides.clear()


def test_invalid_credentials_share_generic_response(client, app, db_session, caplog):
    _create_admin(db_session)
    _create_admin(
        db_session,
        email="inactive@example.com",
        password="another sufficiently long passphrase",
        active=False,
    )
    app.dependency_overrides[get_session] = _session_override(db_session)
    try:
        outcomes = []
        for email, password in (
            ("owner@example.com", "incorrect sufficiently long password"),
            ("missing@example.com", PASSWORD),
            ("inactive@example.com", "another sufficiently long passphrase"),
        ):
            response = client.post(
                "/api/v1/auth/login",
                headers={"Origin": ORIGIN},
                json={"email": email, "password": password},
            )
            outcomes.append((response.status_code, response.json()))

        assert all(status == 401 for status, _ in outcomes)
        assert outcomes[0][1] == outcomes[1][1] == outcomes[2][1]
        assert outcomes[0][1]["error"]["message"] == "Invalid email or password."
        assert response.headers["cache-control"] == "no-store"
        assert "admin_login_failure" in caplog.text
        assert "owner@example.com" not in caplog.text
        assert "incorrect sufficiently long password" not in caplog.text
    finally:
        app.dependency_overrides.clear()


def test_login_rate_limit_returns_retry_after_and_is_case_normalized(
    client, app, db_session
):
    app.dependency_overrides[get_session] = _session_override(db_session)
    try:
        for index in range(app.state.settings.admin_login_email_attempts):
            response = client.post(
                "/api/v1/auth/login",
                headers={"Origin": ORIGIN},
                json={
                    "email": "Missing@example.com" if index % 2 else "missing@example.com",
                    "password": PASSWORD,
                },
            )
            assert response.status_code == 401

        limited = client.post(
            "/api/v1/auth/login",
            headers={"Origin": ORIGIN},
            json={"email": "MISSING@example.com", "password": PASSWORD},
        )

        assert limited.status_code == 429
        assert limited.json()["error"]["code"] == "rate_limited"
        assert int(limited.headers["retry-after"]) > 0
        assert limited.headers["cache-control"] == "no-store"
    finally:
        app.dependency_overrides.clear()


def test_missing_or_malformed_credentials_are_validation_errors(client):
    missing = client.post("/api/v1/auth/login", headers={"Origin": ORIGIN}, json={})
    malformed = client.post(
        "/api/v1/auth/login",
        headers={"Origin": ORIGIN},
        json={"email": "not-an-email", "password": PASSWORD},
    )

    assert missing.status_code == 422
    assert malformed.status_code == 422
    assert AdminLoginRequest(email=" Owner@example.com ", password=PASSWORD).email == (
        "owner@example.com"
    )


def test_auth_mutations_require_configured_origin(client):
    response = client.post(
        "/api/v1/auth/login",
        headers={"Origin": "https://attacker.example"},
        json={"email": "owner@example.com", "password": PASSWORD},
    )

    assert response.status_code == 403
    assert response.json()["error"]["code"] == "origin_not_allowed"


def test_logout_requires_csrf_for_valid_session_and_is_idempotent_without_one(
    client, app, db_session
):
    _create_admin(db_session)
    app.dependency_overrides[get_session] = _session_override(db_session)
    try:
        login = client.post(
            "/api/v1/auth/login",
            headers={"Origin": ORIGIN},
            json={"email": "owner@example.com", "password": PASSWORD},
        )
        assert login.status_code == 200

        rejected = client.post("/api/v1/auth/logout", headers={"Origin": ORIGIN})
        assert rejected.status_code == 403
        assert client.get("/api/v1/auth/me").status_code == 200

        accepted = client.post(
            "/api/v1/auth/logout",
            headers={
                "Origin": ORIGIN,
                "X-CSRF-Token": login.json()["csrf_token"],
            },
        )
        assert accepted.status_code == 204

        no_session = client.post("/api/v1/auth/logout", headers={"Origin": ORIGIN})
        assert no_session.status_code == 204
    finally:
        app.dependency_overrides.clear()


def test_me_rejects_missing_cookie(client):
    response = client.get("/api/v1/auth/me")

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "not_authenticated"
