"""
Root endpoint — GET /

Deliberately unversioned: it is a human-facing welcome/discovery page,
not a data contract. It tells anyone who lands on the API where the
useful things are, with values read from settings rather than typed
into the response.
"""

from fastapi import APIRouter, Request
from pydantic import BaseModel

router = APIRouter(tags=["meta"])


class RootResponse(BaseModel):
    """Also drives the OpenAPI schema for this endpoint."""

    message: str
    docs: str
    health: str


@router.get("/", response_model=RootResponse, summary="API entry point")
def read_root(request: Request) -> RootResponse:
    # Settings come from the app instance, not the module-level cache,
    # so create_app(test_settings) changes this response too.
    settings = request.app.state.settings
    return RootResponse(
        message=f"Welcome to {settings.app_name}",
        docs="/docs",
        health="/api/v1/health",
    )
