"""Browser-origin validation for administrator authentication mutations."""

from fastapi import Depends, Request
from sqlmodel import Session

from app.core.exceptions import (
    CsrfValidationError,
    NotAuthenticatedError,
    OriginNotAllowedError,
)
from app.core.security import verify_csrf_token
from app.db.session import get_session
from app.models import AdminUser
from app.services.auth import get_admin_for_session


def require_allowed_origin(request: Request) -> None:
    """Require an exact configured Origin on browser credential mutations."""
    origin = request.headers.get("origin")
    if origin not in request.app.state.settings.cors_origins:
        raise OriginNotAllowedError()


def get_current_admin(
    request: Request,
    session: Session = Depends(get_session),
) -> AdminUser:
    """Resolve a valid session to an active administrator."""
    settings = request.app.state.settings
    raw_token = request.cookies.get(settings.admin_session_cookie_name)
    authenticated = get_admin_for_session(session, raw_token)
    if authenticated is None:
        raise NotAuthenticatedError()
    admin, _ = authenticated
    return admin


def require_admin_write(
    request: Request,
    admin: AdminUser = Depends(get_current_admin),
) -> AdminUser:
    """Require an active admin, exact allowed Origin, and session-bound CSRF proof."""
    require_allowed_origin(request)
    settings = request.app.state.settings
    raw_token = request.cookies.get(settings.admin_session_cookie_name)
    csrf_token = request.headers.get("X-CSRF-Token", "")
    if not verify_csrf_token(raw_token, csrf_token, request.app.state.csrf_secret):
        raise CsrfValidationError()
    return admin
