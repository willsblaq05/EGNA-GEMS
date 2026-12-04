"""
Shared model infrastructure: the metadata Alembic reads, and the
timestamp columns every table needs.

`metadata` is SQLModel's single registry of tables. Alembic's
autogenerate compares *this object* against the live database and
writes a migration for the difference. It only sees tables whose
modules have been imported — which is why `app/models/__init__.py`
(M4) will import every model: that file is the switch Alembic
flips on.
"""

from datetime import UTC, datetime

from sqlalchemy import func
from sqlmodel import Field, SQLModel

# One metadata object for the whole application. SQLModel.metadata is
# a module-level singleton, so this is a named alias — it exists to
# give Alembic and tests one obvious import path instead of reaching
# into SQLModel's internals.
metadata = SQLModel.metadata


def _utcnow() -> datetime:
    """Aware UTC timestamp. Aware, not naive — see below."""
    return datetime.now(UTC)


class TimestampMixin:
    """
    `created_at` / `updated_at` maintained by the database.

    Two independent mechanisms, both deliberate:

    * `server_default=func.now()` — the DEFAULT written into the
      column DDL. The database stamps the value even for inserts
      that bypass Python entirely (a seed script, psql, a future
      batch job). Without it, any non-Python writer would leave the
      column NULL and violate NOT NULL.

    * `onupdate=func.now()` on `updated_at` — SQLAlchemy emits this
      on UPDATE statements. Application code that does
      `product.name = "x"; session.add(product)` gets a fresh
      `updated_at` without remembering to set it. An audit column
      maintained by discipline is an audit column that will
      eventually be wrong.

    The Python-side `default_factory` exists so an object constructed
    in memory has the attribute before it is ever flushed — useful in
    tests and when serialising a new row that has not been saved.

    Timestamps are timezone-aware (`datetime.now(UTC)`) and the
    columns are TIMESTAMPTZ. Naive datetimes are ambiguous: "10:30"
    is a different moment in Lagos and UTC, and this store's
    customers are in Lagos while the server is not.

    Consumed by the Category and Product models in M4.
    """

    created_at: datetime = Field(
        default_factory=_utcnow,
        nullable=False,
        sa_column_kwargs={"server_default": func.now()},
    )
    updated_at: datetime = Field(
        default_factory=_utcnow,
        nullable=False,
        sa_column_kwargs={"server_default": func.now(), "onupdate": func.now()},
    )
