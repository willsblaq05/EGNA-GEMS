from app.models import AdminUser


def test_admin_model_enforces_normalized_unique_email():
    constraints = {constraint.name for constraint in AdminUser.__table__.constraints}

    assert "uq_admin_user_email" in constraints
    assert "ck_admin_user_email_lowercase" in constraints
    assert AdminUser.__table__.c.email.type.length == 320


def test_password_hash_is_not_in_model_repr():
    admin = AdminUser(
        email="admin@example.com",
        password_hash="sensitive-encoded-hash",
    )

    assert "sensitive-encoded-hash" not in repr(admin)
