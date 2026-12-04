"""Consistent set/clear behavior for the administrator session cookie."""

from fastapi import Response

from app.core.config import Settings


def set_admin_session_cookie(response: Response, settings: Settings, token: str) -> None:
    response.set_cookie(
        key=settings.admin_session_cookie_name,
        value=token,
        max_age=settings.admin_session_ttl_minutes * 60,
        path="/",
        secure=settings.admin_session_cookie_secure,
        httponly=True,
        samesite=settings.admin_session_cookie_samesite,
    )
    response.headers["Cache-Control"] = "no-store"


def clear_admin_session_cookie(response: Response, settings: Settings) -> None:
    response.delete_cookie(
        key=settings.admin_session_cookie_name,
        path="/",
        secure=settings.admin_session_cookie_secure,
        httponly=True,
        samesite=settings.admin_session_cookie_samesite,
    )
    response.headers["Cache-Control"] = "no-store"
