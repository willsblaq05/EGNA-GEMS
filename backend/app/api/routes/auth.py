"""Administrator login, logout, and current-account endpoints."""

import logging

from fastapi import APIRouter, Depends, Header, Request, Response, status
from sqlmodel import Session

from app.core.auth_cookies import clear_admin_session_cookie, set_admin_session_cookie
from app.core.config import Settings
from app.core.exceptions import (
    CsrfValidationError,
    InvalidCredentialsError,
    LoginRateLimitError,
)
from app.core.security import csrf_token_for_session, verify_csrf_token
from app.db.session import get_session
from app.dependencies.auth import get_current_admin, require_allowed_origin
from app.models import AdminUser
from app.schemas.auth import AdminAuthResponse, AdminLoginRequest, AdminSafeResponse
from app.services.admin_sessions import (
    create_admin_session,
    get_valid_admin_session,
    revoke_admin_session,
)
from app.services.auth import authenticate_admin
from app.services.auth_rate_limit import consume_login_attempt

router = APIRouter(prefix="/auth", tags=["authentication"])
logger = logging.getLogger("ministore.auth")


def _safe_admin(admin: AdminUser) -> AdminSafeResponse:
    return AdminSafeResponse(id=admin.id, email=admin.email)


@router.post(
    "/login",
    response_model=AdminAuthResponse,
    summary="Log in an administrator",
    description=(
        "Attempts are limited per account and client IP within the configured "
        "login window. Returns 429 with Retry-After when a limit is reached."
    ),
    responses={429: {"description": "Login attempt limit reached."}},
    dependencies=[Depends(require_allowed_origin)],
)
def login(
    payload: AdminLoginRequest,
    request: Request,
    response: Response,
    session: Session = Depends(get_session),
) -> AdminAuthResponse:
    settings: Settings = request.app.state.settings
    client_ip = request.client.host if request.client else "unknown"
    wait_seconds = consume_login_attempt(
        session,
        secret=request.app.state.csrf_secret,
        scope="ip",
        identifier=client_ip,
        limit=settings.admin_login_ip_attempts,
        window_seconds=settings.admin_login_window_seconds,
    )
    if wait_seconds:
        logger.warning("admin_login_rate_limited scope=ip")
        raise LoginRateLimitError(wait_seconds)

    wait_seconds = consume_login_attempt(
        session,
        secret=request.app.state.csrf_secret,
        scope="email",
        identifier=payload.email,
        limit=settings.admin_login_email_attempts,
        window_seconds=settings.admin_login_window_seconds,
    )
    if wait_seconds:
        logger.warning("admin_login_rate_limited scope=email")
        raise LoginRateLimitError(wait_seconds)

    admin = authenticate_admin(session, email=payload.email, password=payload.password)
    if admin is None:
        logger.warning("admin_login_failure")
        raise InvalidCredentialsError()

    logger.info("admin_login_success admin_id=%s", admin.id)
    _, raw_token = create_admin_session(
        session,
        admin_id=admin.id,
        lifetime_minutes=settings.admin_session_ttl_minutes,
    )
    set_admin_session_cookie(response, settings, raw_token)
    return AdminAuthResponse(
        admin=_safe_admin(admin),
        csrf_token=csrf_token_for_session(raw_token, request.app.state.csrf_secret),
    )


@router.post(
    "/logout",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Log out the current administrator",
    dependencies=[Depends(require_allowed_origin)],
)
def logout(
    request: Request,
    response: Response,
    session: Session = Depends(get_session),
    csrf_token: str | None = Header(default=None, alias="X-CSRF-Token"),
) -> None:
    settings: Settings = request.app.state.settings
    raw_token = request.cookies.get(settings.admin_session_cookie_name)

    admin_session = get_valid_admin_session(session, raw_token)
    if admin_session is not None:
        if not verify_csrf_token(raw_token, csrf_token or "", request.app.state.csrf_secret):
            raise CsrfValidationError()
        revoke_admin_session(session, admin_session)

    response.status_code = status.HTTP_204_NO_CONTENT
    clear_admin_session_cookie(response, settings)


@router.get(
    "/me",
    response_model=AdminAuthResponse,
    summary="Get the current administrator",
)
def current_admin(
    request: Request,
    response: Response,
    admin: AdminUser = Depends(get_current_admin),
) -> AdminAuthResponse:
    settings: Settings = request.app.state.settings
    raw_token = request.cookies.get(settings.admin_session_cookie_name)
    response.headers["Cache-Control"] = "no-store"
    return AdminAuthResponse(
        admin=_safe_admin(admin),
        csrf_token=csrf_token_for_session(raw_token, request.app.state.csrf_secret),
    )
