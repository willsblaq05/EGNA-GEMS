"""Administrator credential and session lookups."""

import secrets

from sqlmodel import Session, select

from app.core.security import hash_password, verify_password
from app.models import AdminUser
from app.services.admin_sessions import get_valid_admin_session, revoke_admin_session


# Generate the dummy hash at worker startup, not on the first unknown-email
# request, so that one request does not pay an extra Argon2 hash operation.
_DUMMY_PASSWORD_HASH = hash_password(secrets.token_urlsafe(32))


def authenticate_admin(
    db_session: Session,
    *,
    email: str,
    password: str,
) -> AdminUser | None:
    """Verify credentials with a generic failure for missing/inactive accounts."""
    normalized_email = email.strip().lower()
    admin = db_session.exec(
        select(AdminUser).where(AdminUser.email == normalized_email)
    ).first()
    encoded_hash = admin.password_hash if admin is not None else _DUMMY_PASSWORD_HASH
    password_matches = verify_password(password, encoded_hash)
    if admin is None or not admin.is_active or not password_matches:
        return None
    return admin


def get_admin_for_session(
    db_session: Session,
    raw_token: str | None,
):
    """Return the active account and valid session, or None for every invalid case."""
    admin_session = get_valid_admin_session(db_session, raw_token)
    if admin_session is None:
        return None
    admin = db_session.get(AdminUser, admin_session.admin_id)
    if admin is None:
        return None
    if not admin.is_active:
        # Prevent an old session from becoming valid again if the account
        # is reactivated later.
        revoke_admin_session(db_session, admin_session)
        return None
    return admin, admin_session
