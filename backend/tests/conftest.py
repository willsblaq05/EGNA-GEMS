"""Shared fixtures for isolated backend tests."""

import os
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.engine import make_url
from sqlalchemy.pool import NullPool
from sqlmodel import Session, create_engine

import app.models  # noqa: F401
from app.core.config import Settings, get_settings
from app.db.base import metadata
from app.main import create_app


def _test_database_url():
    settings = get_settings()
    if settings.environment == "production":
        raise RuntimeError("Tests cannot run with production application settings")

    configured_url = make_url(settings.database_url)
    explicit_test_url = os.getenv("TEST_DATABASE_URL")
    if explicit_test_url:
        test_url = make_url(explicit_test_url)
    elif configured_url.database and configured_url.database.endswith("_dev"):
        test_url = configured_url.set(
            database=f"{configured_url.database[:-4]}_test"
        )
    else:
        raise RuntimeError(
            "Set TEST_DATABASE_URL to a dedicated PostgreSQL database ending in _test"
        )

    if (
        not test_url.drivername.startswith("postgresql")
        or not test_url.database
        or not test_url.database.endswith("_test")
        or test_url.database == configured_url.database
    ):
        raise RuntimeError("Tests require a separate PostgreSQL database ending in _test")
    return test_url


@pytest.fixture
def app():
    """Build an app with test settings and a URL that cannot reach production."""
    settings = Settings(
        app_name="MiniStore Test API",
        version="test",
        environment="test",
        database_url=str(_test_database_url()),
        allowed_origins="http://localhost:5173",
    )
    application = create_app(settings)
    yield application
    application.state.engine.dispose()


@pytest.fixture
def client(app):
    """Run requests through the real FastAPI middleware and lifespan."""
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def db_session():
    """Use a disposable schema inside a dedicated PostgreSQL test database."""
    database_url = _test_database_url()
    bootstrap_engine = create_engine(database_url, poolclass=NullPool)
    schema = f"test_{uuid4().hex}"

    with bootstrap_engine.connect().execution_options(
        isolation_level="AUTOCOMMIT"
    ) as connection:
        connection.execute(text(f'CREATE SCHEMA "{schema}"'))

    engine = create_engine(
        database_url,
        poolclass=NullPool,
        connect_args={"options": f"-csearch_path={schema}"},
    )
    try:
        metadata.create_all(engine)
        with Session(engine) as session:
            yield session
    finally:
        metadata.drop_all(engine)
        engine.dispose()
        with bootstrap_engine.connect().execution_options(
            isolation_level="AUTOCOMMIT"
        ) as connection:
            connection.execute(text(f'DROP SCHEMA "{schema}" CASCADE'))
        bootstrap_engine.dispose()
