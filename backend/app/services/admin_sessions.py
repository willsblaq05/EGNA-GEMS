"""Create, validate, and revoke server-side administrator sessions."""

import secrets
from datetime import UTC, datetime, timedelta

from sqlmodel import Session, select

from app.core.security import hash_session_token
from app.models import AdminSession


def create_admin_session(
    db_session: Session,
    *,
    admin_id: int,
    lifetime_minutes: int,
) -> tuple[AdminSession, str]:
    """Persist a token digest and return the opaque raw token exactly once."""
    if lifetime_minutes < 1:
        raise ValueError("lifetime_minutes must be positive")
    raw_token = secrets.token_urlsafe(32)
    record = AdminSession(
        admin_id=admin_id,
        token_hash=hash_session_token(raw_token),
        expires_at=datetime.now(UTC) + timedelta(minutes=lifetime_minutes),
    )
    db_session.add(record)
    db_session.commit()
    db_session.refresh(record)
    return record, raw_token


def get_valid_admin_session(
    db_session: Session,
    raw_token: str | None,
    *,
    now: datetime | None = None,
) -> AdminSession | None:
    """Find a non-revoked, unexpired session without persisting its cookie token."""
    if not raw_token or len(raw_token) > 128:
        return None

    try:
        token_hash = hash_session_token(raw_token)
    except UnicodeEncodeError:
        return None

    statement = select(AdminSession).where(
        AdminSession.token_hash == token_hash
    )
    record = db_session.exec(statement).first()
    if record is None or record.revoked_at is not None:
        return None
    if record.expires_at <= (now or datetime.now(UTC)):
        return None
    return record


def revoke_admin_session(db_session: Session, record: AdminSession) -> None:
    """Invalidate a session immediately and commit the revocation."""
    if record.revoked_at is None:
        record.revoked_at = datetime.now(UTC)
        db_session.add(record)
        db_session.commit()
