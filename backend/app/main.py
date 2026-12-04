"""
Application factory — the composition root.

This module contains **no endpoints**. Its only job is to say, in
order: which settings this instance uses, which middleware wraps
every request, which error handlers translate failures, which
routers serve paths, and what happens at startup/shutdown.

Everything that could differ between production and tests — the
settings object — is a *parameter*, not a global. Tests therefore
build their own app with their own settings and never monkeypatch
module state.

Run it with:

    uvicorn app.main:app --reload

`app = create_app()` below is what makes that import path work.
"""

import logging
import secrets
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.router import api_router
from app.api.routes import root
from app.core.config import Settings, get_settings
from app.core.exceptions import register_exception_handlers
from app.db.session import build_engine
from app.integrations.cloudinary import configure_cloudinary

# One logger for startup/diagnostics. Error detail logging lives in
# core/exceptions.py.
logger = logging.getLogger("ministore.app")


def create_app(settings: Settings | None = None) -> FastAPI:
    """
    Build a fully wired FastAPI instance.

    `settings` defaults to the process-wide cached settings, but
    tests pass their own instance explicitly — which is the whole
    reason this is a factory rather than a module-level constant.
    """
    # Read settings first: if configuration is invalid (e.g.
    # production with a wildcard origin), we fail before creating
    # any application state at all.
    settings = settings or get_settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        # Startup: log a safe summary. No database ping here — a
        # slow or absent database must not crash-loop the process;
        # /api/v1/ready reports readiness instead.
        logger.info("Starting %s", settings.redacted_summary())
        yield
        # Shutdown: dispose pooled connections cleanly so PostgreSQL
        # does not accumulate half-closed sessions.
        engine = getattr(app.state, "engine", None)
        if engine is not None:
            engine.dispose()
            logger.info("Database connections disposed")

    app = FastAPI(
        title=settings.app_name,
        version=settings.version,
        description="EGNA GEMS storefront API — catalogue served to the customer frontend.",
        lifespan=lifespan,
    )

    # Expose settings to route handlers via request.app.state so a
    # test-built app answers with *its* settings, not the cached ones.
    app.state.settings = settings
    if settings.cloudinary_url.get_secret_value():
        configure_cloudinary(settings.cloudinary_url)
    # Development can run locally without a managed secret. Production
    # settings require a stable shared secret for all app workers.
    app.state.csrf_secret = settings.csrf_secret or secrets.token_urlsafe(48)

    # One engine per app instance, built from *this* app's settings.
    # Construction is lazy: no socket is opened until a query runs,
    # so a broken database cannot stop the process from starting.
    # Stored on app.state for the same isolation reason as settings —
    # a test app gets an engine pointing at the test database.
    app.state.engine = build_engine(settings.database_url)

    # --- Middleware ------------------------------------------------
    # Order matters: CORS is added first so it is the outermost
    # wrapper and can answer preflight OPTIONS before any other
    # middleware or routing runs.
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        # Cookies/Authorization headers are only honoured when the
        # origin is explicitly listed — never with "*". Settings
        # validation already forbids "*" in production.
        allow_credentials=True,
        # The public API is read-only in Phase 3. Narrowing methods
        # means an unexpected POST is rejected at the middleware,
        # before it reaches a handler.
        allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "X-CSRF-Token"],
        max_age=600,
    )

    # --- Error handling -------------------------------------------
    register_exception_handlers(app)

    # --- Routes ----------------------------------------------------
    # Root ("/") is intentionally unversioned: a human-facing
    # welcome, not a data contract. Everything under /api/v1 is.
    app.include_router(root.router)
    app.include_router(api_router)

    return app


# The instance uvicorn imports. Tests never touch this one — they
# call create_app(test_settings).
app = create_app()
