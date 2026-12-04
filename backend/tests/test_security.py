import pytest

from app.core.security import (
    MAX_PASSWORD_LENGTH,
    MIN_PASSWORD_LENGTH,
    hash_password,
    validate_password,
    verify_password,
)


def test_argon2_hash_verifies_without_containing_plaintext():
    password = "correct horse battery staple"

    encoded_hash = hash_password(password)

    assert encoded_hash.startswith("$argon2id$")
    assert password not in encoded_hash
    assert verify_password(password, encoded_hash) is True
    assert verify_password("wrong horse battery staple", encoded_hash) is False


def test_hashes_use_independent_salts():
    password = "a sufficiently long admin passphrase"

    first_hash = hash_password(password)
    second_hash = hash_password(password)

    assert first_hash != second_hash
    assert verify_password(password, first_hash)
    assert verify_password(password, second_hash)


@pytest.mark.parametrize(
    "password",
    ["short", "x" * (MAX_PASSWORD_LENGTH + 1)],
)
def test_password_policy_rejects_out_of_range_lengths(password):
    with pytest.raises(ValueError):
        validate_password(password)
    with pytest.raises(ValueError):
        hash_password(password)


def test_password_policy_accepts_minimum_and_preserves_whitespace():
    password = " " + "x" * (MIN_PASSWORD_LENGTH - 1)

    assert validate_password(password) == password
    assert verify_password(password, hash_password(password))


def test_verification_handles_malformed_hashes_safely():
    assert verify_password("any password", "not-a-password-hash") is False
    assert verify_password("x" * (MAX_PASSWORD_LENGTH + 1), "$argon2id$broken") is False
