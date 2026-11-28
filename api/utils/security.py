import hashlib
import secrets


INVITE_CODE_CHARACTERS = (
    "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
)


def generate_invite_code(length: int = 8) -> str:
    return "".join(
        secrets.choice(INVITE_CODE_CHARACTERS)
        for _ in range(length)
    )


def generate_access_token() -> str:
    return secrets.token_urlsafe(32)


def hash_token(token: str) -> str:
    return hashlib.sha256(
        token.encode("utf-8")
    ).hexdigest()