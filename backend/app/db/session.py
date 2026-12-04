"""
Engine construction, request-scoped sessions, and the readiness ping.

Three responsibilities, all about *connection lifecycle* — no business
logic, no table knowledge, no status codes beyond the one readiness
error this layer is allowed to raise.

Design notes
------------
The engine is NOT a module-level global. It is built by
`create_app()` from that app's own settings and parked on
`app.state.engine`, exactly like `settings`. A test that calls
`create_app(test_settings)` therefore gets an engine pointed at the
*test* database, and the production app's engine is never touched.
A module-level `engine` would bake in whatever `.env` said at import
time and defeat that isolation.

Creating an engine is cheap and **opens no connections** — psycopg
only dials the server when the first statement runs (SQLAlchemy's
"lazy connect"). That is why `import app.main` works even if the
database is down, and why the process can start and answer
`/api/v1/health` while PostgreSQL is asleep.
"""

from collections.abc import Iterator

from fastapi import Request
from sqlalchemy import text
from sqlalchemy.engine import Engine
from sqlalchemy.exc import SQLAlchemyError
from sqlmodel import Session, create_engine

from app.core.config import get_settings
from app.core.exceptions import DatabaseNotReadyError

# --- Engine ----------------------------------------------------------


def build_engine(database_url: str) -> Engine:
    """
    Create a pooled engine for `database_url`.

    pool_pre_ping=True issues a lightweight "SELECT 1" when a
    connection is taken *out* of the pool. It costs one round-trip
    and saves the far nastier failure mode where a connection that
    died overnight (server restart, dropped link) is handed to a
    request, which then fails with a confusing "server closed the
    connection unexpectedly". This matters on laptops and CI, which
    sleep and wake constantly.

    pool_recycle closes connections after 30 minutes so a connection
    is never older than that — PostgreSQL's own idle timeouts and
    firewall rules frequently kill long-idle sockets.

    pool_size / max_overflow bound concurrency: 5 steady + 10 burst =
    at most 15 connections per process. Unbounded pooling would let
    one traffic spike exhaust PostgreSQL's max_connections and take
    down *every* service sharing the server.
    """
    return create_engine(
        database_url,
        pool_pre_ping=True,
        pool_size=5,
        max_overflow=10,
        pool_recycle=1800,
    )


# --- Session lifecycle ------------------------------------------------


def get_session(request: Request) -> Iterator[Session]:
    """
    FastAPI dependency: one Session per request, always closed.

    A Session is a *unit of work* — it borrows a connection from the
    pool on demand and tracks the objects you load through it. It is
    deliberately NOT shared between requests: two concurrent requests
    sharing a session would interleave their transactions, see each
    other's uncommitted rows, and deadlock on connection checkout.

    The `finally` is the whole point of writing it as a generator.
    FastAPI runs the code after `yield` when the response finishes —
    *including* when a handler raised. Without it, an exception
    would skip `close()` and leak a pooled connection; the pool
    would silently shrink until requests started timing out hours
    later, far from the actual bug.
    """
    engine = request.app.state.engine
    session = Session(engine)
    try:
        yield session
    finally:
        session.close()


def ping(session: Session) -> None:
    """
    Prove the database can actually execute a statement.

    Raises DatabaseNotReadyError (→ 503) rather than letting the
    raw SQLAlchemy error escape: readiness must degrade to "not
    ready", never to a 500 that looks like an application bug.

    `session.execute` is where the connection is really checked out
    — constructing the Session above opened nothing. This is also
    why the endpoint can wrap *this* call in try/except and still
    have the dependency itself be infallible.

    SQLAlchemyError covers auth failures, missing database, wrong
    host. TimeoutError is raised by the pool when all 15 slots are
    busy. OSError catches socket-level failures (connection refused,
    DNS) that can surface unwrapped on some paths. For a readiness
    probe, reporting "not ready" is always the safe answer — the
    alternative is a 500 that a monitor treats as an app crash.
    """
    try:
        session.execute(text("SELECT 1"))
    except (SQLAlchemyError, TimeoutError, OSError) as exc:
        raise DatabaseNotReadyError() from exc


def dispose_engine(engine: Engine) -> None:
    """Return every pooled connection to PostgreSQL cleanly."""
    engine.dispose()


def default_engine() -> Engine:
    """
    An engine built from process settings, for scripts that run
    *outside* the web app: Alembic migrations, seed scripts, one-off
    administrative tasks. The web app uses `app.state.engine` instead.
    """
    return build_engine(get_settings().database_url)
