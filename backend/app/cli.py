"""Command line tools for one-time administrator provisioning."""

import argparse
from getpass import getpass

from sqlalchemy.engine import Engine
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from app.core.security import hash_password
from app.core.config import get_settings
from app.db.session import default_engine
from app.integrations.cloudinary import CloudinaryConfigurationError, configure_cloudinary
from app.models import AdminSession, AdminUser
from app.services.admin_sessions import revoke_admin_session
from app.services.product_images import retry_pending_asset_cleanup


def create_admin(email: str) -> int:
    """Interactively create an active administrator without exposing a password."""
    normalized_email = email.strip().lower()
    if not normalized_email or "@" not in normalized_email:
        print("Enter a valid administrator email address.")
        return 2
    if len(normalized_email) > 320:
        print("Email address must be no more than 320 characters.")
        return 2

    password = getpass("Admin password (minimum 15 characters): ")
    confirmation = getpass("Confirm admin password: ")
    if password != confirmation:
        print("Passwords do not match.")
        return 2

    try:
        encoded_password = hash_password(password)
    except ValueError as exc:
        print(str(exc))
        return 2
    finally:
        # Python strings cannot be reliably zeroed, but drop references promptly.
        password = ""
        confirmation = ""

    engine = default_engine()
    try:
        with Session(engine) as session:
            existing = session.exec(
                select(AdminUser).where(AdminUser.email == normalized_email)
            ).first()
            if existing is not None:
                print("An administrator with that email already exists.")
                return 1

            session.add(
                AdminUser(email=normalized_email, password_hash=encoded_password)
            )
            try:
                session.commit()
            except IntegrityError:
                session.rollback()
                print("An administrator with that email already exists.")
                return 1
    finally:
        engine.dispose()

    print(f"Administrator created: {normalized_email}")
    return 0


def change_password(email: str, engine: Engine | None = None) -> int:
    """
    Set a new password for an existing administrator.

    Every live session for that administrator is revoked in the same
    transaction: a password change is usually a response to a lost or
    stolen credential, so leaving the old sessions alive would defeat
    the purpose.

    `engine` is a parameter only so tests can point this at their
    disposable schema; production callers use the default.
    """
    normalized_email = email.strip().lower()
    if not normalized_email or "@" not in normalized_email:
        print("Enter a valid administrator email address.")
        return 2
    if len(normalized_email) > 320:
        print("Email address must be no more than 320 characters.")
        return 2

    password = getpass("New admin password (minimum 15 characters): ")
    confirmation = getpass("Confirm new admin password: ")
    if password != confirmation:
        print("Passwords do not match.")
        return 2

    try:
        encoded_password = hash_password(password)
    except ValueError as exc:
        print(str(exc))
        return 2
    finally:
        password = ""
        confirmation = ""

    owns_engine = engine is None
    engine = engine or default_engine()
    try:
        with Session(engine) as session:
            admin = session.exec(
                select(AdminUser).where(AdminUser.email == normalized_email)
            ).first()
            if admin is None:
                print("No administrator with that email.")
                return 1

            admin.password_hash = encoded_password
            session.add(admin)
            for record in session.exec(
                select(AdminSession).where(AdminSession.admin_id == admin.id)
            ):
                revoke_admin_session(session, record)
            session.commit()
    finally:
        if owns_engine:
            engine.dispose()

    print(f"Password changed: {normalized_email} (existing sessions revoked)")
    return 0


def retry_cloudinary_cleanup(limit: int) -> int:
    """Retry persisted asset deletions without exposing Cloudinary credentials."""
    settings = get_settings()
    if not settings.cloudinary_url.get_secret_value():
        print("Set CLOUDINARY_URL before retrying image cleanup.")
        return 2
    try:
        configure_cloudinary(settings.cloudinary_url)
    except CloudinaryConfigurationError:
        print("Cloudinary configuration is invalid; check server environment settings.")
        return 2

    engine = default_engine()
    try:
        with Session(engine) as session:
            completed, pending = retry_pending_asset_cleanup(session, limit=limit)
    finally:
        engine.dispose()

    print(f"Cleanup tasks completed: {completed}; still pending: {pending}.")
    return 1 if pending else 0


def _cleanup_limit(value: str) -> int:
    try:
        limit = int(value)
    except ValueError as exc:
        raise argparse.ArgumentTypeError("limit must be an integer") from exc
    if not 1 <= limit <= 1000:
        raise argparse.ArgumentTypeError("limit must be between 1 and 1000")
    return limit


def main() -> int:
    parser = argparse.ArgumentParser(
        prog="python -m app.cli",
        description="Administrator provisioning and image maintenance commands.",
    )
    commands = parser.add_subparsers(dest="command", required=True)
    create_parser = commands.add_parser(
        "create-admin", help="interactively create an administrator account"
    )
    create_parser.add_argument("--email", required=True, help="administrator email")
    password_parser = commands.add_parser(
        "change-password", help="interactively change an administrator's password"
    )
    password_parser.add_argument("--email", required=True, help="administrator email")
    cleanup_parser = commands.add_parser(
        "retry-cloudinary-cleanup",
        help="retry persisted Cloudinary image deletion tasks",
    )
    cleanup_parser.add_argument("--limit", type=_cleanup_limit, default=100)
    args = parser.parse_args()

    if args.command == "create-admin":
        return create_admin(args.email)
    if args.command == "change-password":
        return change_password(args.email)
    if args.command == "retry-cloudinary-cleanup":
        return retry_cloudinary_cleanup(args.limit)
    parser.error("unknown command")
    return 2


if __name__ == "__main__":
    raise SystemExit(main())
