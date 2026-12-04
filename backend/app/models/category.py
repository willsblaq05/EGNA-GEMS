"""
Category — a real relational table, not a Postgres enum.

The enum alternative was rejected during planning: enums hold no
data, so they cannot carry `label`, `blurb`, `image_url` or
`position`; adding a category would require `ALTER TYPE` plus a code
change plus a redeploy; and Phase 6's admin dashboard must let you
add a category without touching the database by hand.

    `slug` is the stable public identifier — it appears in URLs and must
    never change even if `name` does. `position` drives display order
    independent of insertion order or id.
"""

from typing import Optional

from sqlalchemy import BigInteger, Text
from sqlmodel import Field, Relationship, SQLModel

from app.db.base import TimestampMixin


class Category(TimestampMixin, SQLModel, table=True):
    __tablename__ = "category"

    id: Optional[int] = Field(default=None, primary_key=True, sa_type=BigInteger)

    # URL segment: unique + bounded. The UNIQUE constraint doubles as
    # the lookup index, so no separate index=True here — that would
    # create a second, redundant index on the same column.
    slug: str = Field(max_length=64, unique=True)

    # Human-readable display name ("Rings", "Necklaces").
    name: str = Field(max_length=100)

    # Optional marketing line. TEXT, not VARCHAR: length is unbounded
    # and PostgreSQL stores both identically — TEXT states the intent
    # (free-form prose) rather than implying a limit that isn't real.
    description: Optional[str] = Field(default=None, sa_type=Text)

    # Optional category artwork. Nullable: a category may exist before
    # its image is designed.
    image_url: Optional[str] = Field(default=None, max_length=500)

    # Display ordering. DEFAULT 0 means rows added without an explicit
    # position still sort deterministically (0, then by id).
    position: int = Field(default=0)

    # Reverse side of product.category_id. Relationships never appear
    # in the DDL — they are Python-side navigation only, so adding
    # this changes no column and no migration.
    products: list["Product"] = Relationship(back_populates="category")
