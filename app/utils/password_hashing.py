
from passlib.context import CryptContext
from passlib.exc import (
    UnknownHashError,
    InvalidHashError,
)


context = CryptContext(
    schemes=["argon2"],
    deprecated="auto",
)


def hashing_password(password: str) -> str:
    return context.hash(password)


def varifying_password(
    password: str,
    hashed_password: str | None,
) -> bool:

    if not password or not hashed_password:
        return False

    try:
        return context.verify(
            password,
            hashed_password,
        )

    except (UnknownHashError, InvalidHashError):
        return False
