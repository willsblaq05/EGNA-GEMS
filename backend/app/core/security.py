"""Password policy and Argon2 hashing helpers."""

import hashlib
import hmac
import secrets
from pwdlib import PasswordHash
from pwdlib.exceptions import HashVerificationError, UnknownHashError


MIN_PASSWORD_LENGTH = 15
MAX_PASSWORD_LENGTH = 128

# pwdlib's recommended configuration currently uses Argon2. The library
# handles salts and encoded parameters; the application never implements
# cryptographic primitives itself.
_password_hasher = PasswordHash.recommended()


def validate_password(password: str) -> str:
    """Apply the admin password length policy without altering user input."""
    if not isinstance(password, str):
        raise ValueError("Password must be text")
    if len(password) < MIN_PASSWORD_LENGTH:
        raise ValueError(
            f"Password must be at least {MIN_PASSWORD_LENGTH} characters long"
        )
    if len(password) > MAX_PASSWORD_LENGTH:
        raise ValueError(
            f"Password must be no more than {MAX_PASSWORD_LENGTH} characters long"
        )
    # Passwords are intentionally not stripped or case-normalized.
    return password


def hash_password(password: str) -> str:
    """Validate and hash a password for storage; never return the input."""
    return _password_hasher.hash(validate_password(password))


def verify_password(password: str, encoded_hash: str) -> bool:
    """Return false for malformed hashes or invalid inputs, without leaking errors."""
    if (
        not isinstance(password, str)
        or len(password) > MAX_PASSWORD_LENGTH
        or not isinstance(encoded_hash, str)
    ):
        return False

    try:
        return _password_hasher.verify(password, encoded_hash)
    except (HashVerificationError, UnknownHashError, ValueError, TypeError):
        return False


def hash_session_token(token: str) -> str:
    """Digest a high-entropy opaque session token before database storage."""
    return hashlib.sha256(token.encode("ascii")).hexdigest()


def csrf_token_for_session(session_token: str, csrf_secret: str) -> str:
    """Create an HMAC token bound to this session and a random nonce."""
    if len(csrf_secret) < 32:
        raise ValueError("CSRF secret must be at least 32 characters")
    nonce = secrets.token_urlsafe(32)
    binding = hash_session_token(session_token)
    message = f"{binding}.{nonce}".encode("ascii")
    signature = hmac.new(csrf_secret.encode("utf-8"), message, hashlib.sha256).hexdigest()
    return f"{nonce}.{signature}"


def verify_csrf_token(session_token: str, csrf_token: str, csrf_secret: str) -> bool:
    """Constant-time comparison of a supplied CSRF token with its session value."""
    if (
        not isinstance(session_token, str)
        or not isinstance(csrf_token, str)
        or not isinstance(csrf_secret, str)
    ):
        return False
    if len(session_token) > 128 or len(csrf_secret) < 32 or len(csrf_token) > 128:
        return False
    try:
        nonce, supplied_signature = csrf_token.split(".")
        if len(nonce) != 43 or len(supplied_signature) != 64:
            return False
        binding = hash_session_token(session_token)
        message = f"{binding}.{nonce}".encode("ascii")
        expected = hmac.new(
            csrf_secret.encode("utf-8"), message, hashlib.sha256
        ).hexdigest()
    except (UnicodeEncodeError, ValueError):
        return False
    return hmac.compare_digest(expected, supplied_signature)
