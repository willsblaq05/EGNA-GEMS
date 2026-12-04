from datetime import UTC, datetime, timedelta

from app.core.security import csrf_token_for_session, verify_csrf_token
from app.models import AdminUser
from app.services.admin_sessions import (
    create_admin_session,
    get_valid_admin_session,
    revoke_admin_session,
)


def create_admin(db_session):
    admin = AdminUser(
        email="admin@example.com",
        password_hash="$argon2id$test-hash",
    )
    db_session.add(admin)
    db_session.commit()
    db_session.refresh(admin)
    return admin


def test_session_token_is_stored_as_digest_and_expires(db_session):
    admin = create_admin(db_session)
    record, raw_token = create_admin_session(
        db_session,
        admin_id=admin.id,
        lifetime_minutes=60,
    )

    assert record.token_hash != raw_token
    assert len(record.token_hash) == 64
    assert get_valid_admin_session(db_session, raw_token) == record
    assert get_valid_admin_session(
        db_session,
        raw_token,
        now=datetime.now(UTC) + timedelta(hours=2),
    ) is None


def test_revoked_session_is_no_longer_valid(db_session):
    admin = create_admin(db_session)
    record, raw_token = create_admin_session(
        db_session,
        admin_id=admin.id,
        lifetime_minutes=60,
    )

    revoke_admin_session(db_session, record)

    assert get_valid_admin_session(db_session, raw_token) is None


def test_csrf_token_is_bound_to_the_cookie_token():
    session_token = "random-opaque-session-token"
    csrf_secret = "a sufficiently long test-only csrf secret value"
    csrf_token = csrf_token_for_session(session_token, csrf_secret)

    assert verify_csrf_token(session_token, csrf_token, csrf_secret)
    assert not verify_csrf_token("different-session-token", csrf_token, csrf_secret)
    assert not verify_csrf_token(session_token, "wrong-token", csrf_secret)
    assert not verify_csrf_token(session_token, csrf_token, "another long secret value")
    assert csrf_token_for_session(session_token, csrf_secret) != csrf_token
