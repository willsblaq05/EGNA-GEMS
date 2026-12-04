import pytest

from app.api.routes import health as health_routes
from app.core.exceptions import DatabaseNotReadyError
from app.db.session import get_session


def test_health_reports_instance_settings(client):
    response = client.get("/api/v1/health")

    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "service": "MiniStore Test API",
        "version": "test",
        "environment": "test",
    }


@pytest.fixture
def ready_client(app, monkeypatch):
    """Override session creation so readiness tests never connect to PostgreSQL."""
    def test_session():
        yield object()

    app.dependency_overrides[get_session] = test_session
    monkeypatch.setattr(health_routes, "ping", lambda session: None)
    from fastapi.testclient import TestClient

    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def test_ready_reports_database_success(ready_client):
    response = ready_client.get("/api/v1/ready")

    assert response.status_code == 200
    assert response.json() == {
        "status": "ready",
        "database": "ok",
        "version": "test",
    }


def test_ready_maps_database_failure_to_503(app, monkeypatch):
    def test_session():
        yield object()

    app.dependency_overrides[get_session] = test_session

    def fail_ping(session):
        raise DatabaseNotReadyError()

    monkeypatch.setattr(health_routes, "ping", fail_ping)
    from fastapi.testclient import TestClient

    with TestClient(app) as client:
        response = client.get("/api/v1/ready")

    app.dependency_overrides.clear()
    assert response.status_code == 503
    assert response.json() == {
        "error": {
            "code": "database_unavailable",
            "message": "The database is temporarily unavailable.",
            "detail": None,
        }
    }
