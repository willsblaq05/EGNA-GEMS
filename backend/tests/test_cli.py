"""Tests for the one-off administrator CLI."""

import pytest
from sqlmodel import select

import app.cli as cli
from app.core.security import hash_password, verify_password
from app.models import AdminSession, AdminUser
from app.services.admin_sessions import create_admin_session


def _seed_admin(db_session, email: str = "owner@example.com") -> AdminUser:
    admin = AdminUser(email=email, password_hash=hash_password("old-password-1234"))
    db_session.add(admin)
    db_session.commit()
    db_session.refresh(admin)
    return admin


def _answer_with(monkeypatch, *answers: str) -> None:
    """Feed getpass a fixed sequence of responses."""
    responses = iter(answers)
    monkeypatch.setattr(cli, "getpass", lambda prompt: next(responses))


def test_change_password_rejects_mismatched_input_without_touching_database(
    db_session, monkeypatch
):
    _answer_with(monkeypatch, "first-answer-1234", "second-answer-5678")

    def _unexpected_engine():
        raise AssertionError("no engine should be built before the inputs validate")

    monkeypatch.setattr(cli, "default_engine", _unexpected_engine)

    assert cli.change_password("owner@example.com") == 2


def test_change_password_rejects_password_below_policy(db_session, monkeypatch):
    _answer_with(monkeypatch, "too-short", "too-short")

    def _unexpected_engine():
        raise AssertionError("no engine should be built before the inputs validate")

    monkeypatch.setattr(cli, "default_engine", _unexpected_engine)

    assert cli.change_password("owner@example.com") == 2


@pytest.mark.parametrize("email", ["", "not-an-email", "x" * 320 + "@a.com"])
def test_change_password_rejects_invalid_email(db_session, monkeypatch, email):
    def _unexpected_engine():
        raise AssertionError("no engine should be built before the inputs validate")

    monkeypatch.setattr(cli, "default_engine", _unexpected_engine)

    assert cli.change_password(email) == 2


def test_change_password_reports_unknown_administrator(db_session, monkeypatch):
    _answer_with(monkeypatch, "brand-new-password-9876", "brand-new-password-9876")

    result = cli.change_password("nobody@example.com", engine=db_session.get_bind())

    assert result == 1


def test_change_password_updates_hash_and_revokes_sessions(db_session, monkeypatch):
    admin = _seed_admin(db_session)
    _, raw_token = create_admin_session(
        db_session, admin_id=admin.id, lifetime_minutes=30
    )
    assert raw_token

    _answer_with(monkeypatch, "brand-new-password-9876", "brand-new-password-9876")

    result = cli.change_password(admin.email, engine=db_session.get_bind())

    assert result == 0

    updated = db_session.exec(
        select(AdminUser).where(AdminUser.email == admin.email)
    ).one()
    assert verify_password("brand-new-password-9876", updated.password_hash)
    assert not verify_password("old-password-1234", updated.password_hash)

    record = db_session.exec(
        select(AdminSession).where(AdminSession.admin_id == admin.id)
    ).one()
    assert record.revoked_at is not None
