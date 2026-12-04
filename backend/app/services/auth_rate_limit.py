"""PostgreSQL-backed, fixed-window login throttling."""

from datetime import UTC, datetime, timedelta
import hashlib
import hmac
import math

from sqlalchemy import case, delete
from sqlalchemy.dialects.postgresql import insert
from sqlmodel import Session

from app.models import AuthRateLimit


def _bucket_key(secret: str, scope: str, identifier: str) -> str:
    message = f"{scope}:{identifier}".encode("utf-8")
    return hmac.new(secret.encode("utf-8"), message, hashlib.sha256).hexdigest()


def consume_login_attempt(
    session: Session,
    *,
    secret: str,
    scope: str,
    identifier: str,
    limit: int,
    window_seconds: int,
) -> int:
    """Consume one attempt and return seconds to wait, or zero if allowed.

    The upsert is atomic, so concurrent workers share one counter. The small
    cleanup removes expired identifiers and avoids unbounded table growth.
    """
    now = datetime.now(UTC)
    window_start = now - timedelta(seconds=window_seconds)
    key = _bucket_key(secret, scope, identifier)

    session.exec(
        delete(AuthRateLimit).where(
            AuthRateLimit.window_started_at < now - timedelta(days=1)
        )
    )

    expired = AuthRateLimit.window_started_at <= window_start
    attempts_if_active = case(
        (AuthRateLimit.attempts <= limit, AuthRateLimit.attempts + 1),
        else_=AuthRateLimit.attempts,
    )
    statement = (
        insert(AuthRateLimit)
        .values(key=key, window_started_at=now, attempts=1)
        .on_conflict_do_update(
            index_elements=[AuthRateLimit.key],
            set_={
                "window_started_at": case(
                    (expired, now), else_=AuthRateLimit.window_started_at
                ),
                "attempts": case((expired, 1), else_=attempts_if_active),
            },
        )
        .returning(AuthRateLimit.window_started_at, AuthRateLimit.attempts)
    )
    bucket_started, attempts = session.execute(statement).one()
    session.commit()

    if attempts <= limit:
        return 0
    remaining = window_seconds - (now - bucket_started).total_seconds()
    return max(1, math.ceil(remaining))
