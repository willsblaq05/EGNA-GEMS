"""
Application error taxonomy and their HTTP translations.

Two kinds of errors exist:

1. **Domain errors** — subclasses of `AppError`. They represent a
   condition the application understands and can describe: "the
   database is not reachable", "that resource does not exist".
   Each carries a status code and a safe, user-readable message.

2. **Unexpected errors** — anything else (`ZeroDivisionError`,
   `AttributeError`, a typo). The catch-all handler converts these
   into a generic 500 and logs the real traceback server-side only.

Why the split matters: an unhandled exception's message can contain
SQL fragments, file paths, or stack frames. Sending it to a client
is an information leak. Sending nothing useful makes bugs
undiscoverable — so the detail goes to the *log*, and the client
gets a stable JSON shape plus a correlation id it can quote in a
bug report.

The JSON shape is intentionally identical for every error:

    {"error": {"code": "...", "message": "...", "detail": "..."}}

Clients can parse one structure instead of learning one shape per
endpoint, and middleware/monitoring can key off `code`.
"""

import logging
import uuid

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

logger = logging.getLogger("ministore.errors")


class AppError(Exception):
    """
    Base class for errors the application deliberately raises.

    Subclass it rather than raising HTTPException directly from deep
    layers: a service raising `DatabaseNotReadyError` knows nothing
    about HTTP, and a single handler at the edge decides it maps to
    503. That keeps status codes out of business logic.
    """

    status_code: int = 500
    code: str = "internal_error"
    default_message: str = "Something went wrong."

    def __init__(self, message: str | None = None, detail: str | None = None):
        super().__init__(message or self.default_message)
        self.message = message or self.default_message
        self.detail = detail


class DatabaseNotReadyError(AppError):
    """The database is unreachable or does not answer a ping."""

    status_code = 503
    code = "database_unavailable"
    default_message = "The database is temporarily unavailable."


class ResourceNotFoundError(AppError):
    """A requested catalogue resource does not exist."""

    status_code = 404
    code = "not_found"

    def __init__(self, resource: str, identifier: str | int):
        super().__init__(f"{resource} '{identifier}' was not found.")


class DuplicateSlugError(AppError):
    """A category or product already uses the requested slug."""

    status_code = 409
    code = "duplicate_slug"
    default_message = "A catalogue item with this slug already exists."


class ResourceConflictError(AppError):
    """A valid request conflicts with existing catalogue relationships."""

    status_code = 409
    code = "resource_conflict"
    default_message = "This change conflicts with existing catalogue data."


class InvalidImageError(AppError):
    """The uploaded bytes are not a supported, safe product image."""

    status_code = 422
    code = "invalid_image"
    default_message = "The file is not a valid supported image."


class ImageTooLargeError(AppError):
    """The uploaded image exceeds the configured byte-size limit."""

    status_code = 413
    code = "image_too_large"
    default_message = "The image exceeds the maximum upload size."


class ImageUploadFailedError(AppError):
    """Cloudinary rejected or failed the product image upload."""

    status_code = 502
    code = "image_upload_failed"
    default_message = "The product images could not be uploaded. Please retry."


class InvalidImageOrderError(AppError):
    """The requested image order does not match the product gallery."""

    status_code = 422
    code = "invalid_image_order"
    default_message = "Provide every image ID for this product exactly once."


class ImageMetadataSaveError(AppError):
    """Image assets uploaded but the database could not save their metadata."""

    status_code = 503
    code = "image_metadata_save_failed"
    default_message = "Image metadata could not be saved. Please retry shortly."


class InvalidCredentialsError(AppError):
    """Login failed without disclosing whether the account exists or is active."""

    status_code = 401
    code = "invalid_credentials"
    default_message = "Invalid email or password."


class LoginRateLimitError(AppError):
    """The login request exceeded a configured attempt limit."""

    status_code = 429
    code = "rate_limited"
    default_message = "Too many login attempts. Try again later."

    def __init__(self, retry_after: int):
        super().__init__()
        self.retry_after = max(1, retry_after)


class NotAuthenticatedError(AppError):
    """The request does not carry a valid authenticated admin session."""

    status_code = 401
    code = "not_authenticated"
    default_message = "Authentication is required."


class CsrfValidationError(AppError):
    """A cookie-authenticated state change lacks valid CSRF proof."""

    status_code = 403
    code = "csrf_validation_failed"
    default_message = "The request could not be verified."


class OriginNotAllowedError(AppError):
    """A browser authentication request came from an unconfigured origin."""

    status_code = 403
    code = "origin_not_allowed"
    default_message = "This request origin is not allowed."


def _body(code: str, message: str, detail: str | None = None) -> dict:
    """The single error payload shape used by every handler."""
    return {"error": {"code": code, "message": message, "detail": detail}}


def register_exception_handlers(app: FastAPI) -> None:
    """
    Attach handlers to the app. Called once from create_app().

    Registered in order of specificity: domain errors first, then the
    catch-all. FastAPI checks handlers from most-derived class
    upwards, so a DatabaseNotReadyError reaches *its* handler and
    never falls through to the 500 handler.
    """

    @app.exception_handler(AppError)
    async def handle_app_error(request: Request, exc: AppError) -> JSONResponse:
        # Domain errors are expected — log at warning, not error.
        logger.warning(
            "%s %s -> %s (%s)",
            request.method,
            request.url.path,
            exc.status_code,
            exc.code,
        )
        headers = {}
        if request.url.path.startswith("/api/v1/auth/"):
            headers["Cache-Control"] = "no-store"
        if isinstance(exc, LoginRateLimitError):
            headers["Retry-After"] = str(exc.retry_after)
        return JSONResponse(
            status_code=exc.status_code,
            content=_body(exc.code, exc.message, exc.detail),
            headers=headers or None,
        )

    @app.exception_handler(Exception)
    async def handle_unexpected(request: Request, exc: Exception) -> JSONResponse:
        # Full traceback to the server log; nothing internal to the
        # client beyond a correlation id.
        error_id = uuid.uuid4().hex[:12]
        logger.exception("Unhandled error %s on %s %s", error_id, request.method, request.url.path)
        headers = (
            {"Cache-Control": "no-store"}
            if request.url.path.startswith("/api/v1/auth/")
            else None
        )
        return JSONResponse(
            status_code=500,
            content=_body(
                code="internal_error",
                message="An unexpected error occurred.",
                detail=f"error_id={error_id}",
            ),
            headers=headers,
        )
