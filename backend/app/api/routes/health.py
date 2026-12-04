"""
Liveness and readiness probes.

Two endpoints that look similar and answer genuinely different
questions — conflating them is a classic operational mistake.

* GET /api/v1/health  — "is this process alive?" Touches nothing.
                        Failure should trigger a RESTART.

* GET /api/v1/ready   — "can this instance serve traffic now?"
                        Performs a real database round-trip. Failure
                        should stop traffic being routed here, and
                        must NOT trigger a restart: restarting cannot
                        fix a database, and a 3-second PostgreSQL
                        blip would otherwise kill the whole service
                        in a crash loop.
"""

from typing import Literal

from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel
from sqlmodel import Session

from app.db.session import get_session, ping

router = APIRouter(tags=["health"])


class HealthResponse(BaseModel):
    """
    Contract for the response.

    Declaring response_model means FastAPI serialises through this
    class: an accidental extra field (a secret, a setting that leaked
    into the payload) is dropped rather than sent to the client.
    """

    status: Literal["ok"]
    service: str
    version: str
    environment: str


class ReadyResponse(BaseModel):
    """
    Readiness payload.

    Deliberately contains no host, username, or URL — the *answer*
    is "ready", not the connection details that produced it.
    """

    status: Literal["ready"]
    database: Literal["ok"]
    version: str


@router.get(
    "/health",
    response_model=HealthResponse,
    summary="Liveness probe — no dependencies",
)
def health(request: Request) -> HealthResponse:
    """
    Process liveness. No database, no network, no file I/O.

    Settings come from the app instance rather than the module-level
    cache so create_app(test_settings) changes this response too.
    """
    settings = request.app.state.settings
    return HealthResponse(
        status="ok",
        service=settings.app_name,
        version=settings.version,
        environment=settings.environment,
    )


@router.get(
    "/ready",
    response_model=ReadyResponse,
    summary="Readiness probe — database round-trip",
    responses={503: {"description": "Database unreachable"}},
)
def ready(
    request: Request,
    session: Session = Depends(get_session),
) -> ReadyResponse:
    """
    Instance readiness: execute `SELECT 1` and report honestly.

    `Depends(get_session)` supplies a request-scoped session; the
    Session object itself is created lazily, so the dependency
    cannot fail. The connection is only attempted inside `ping`,
    where a failure is translated to 503 by DatabaseNotReadyError.

    A successful ping proves more than "the port is open": it
    authenticates, selects the database, runs a statement, and
    returns a row — the same path every real query will take.
    """
    ping(session)
    settings = request.app.state.settings
    return ReadyResponse(status="ready", database="ok", version=settings.version)
