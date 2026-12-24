
import logging
import uuid

from datetime import datetime, timedelta, timezone

import jwt

from fastapi import HTTPException, status

from itsdangerous import (
    URLSafeTimedSerializer,
    BadSignature,
    SignatureExpired,
)

from .config import jwt_settings


serializer = URLSafeTimedSerializer(
    secret_key=jwt_settings.JWT_SECRET_KEY,
    salt="email_verification",
)

password_reset_serializer = URLSafeTimedSerializer(
    secret_key=jwt_settings.JWT_SECRET_KEY,
    salt="password_reset",
)


ACCESS_TOKEN_EXPIRY = 15 * 60
PASSWORD_RESET_EXPIRY = 30 * 60


def create_access_token(
    user_data: dict,
    expire: timedelta | None = None,
    refresh: bool = False,
) -> str:

    payload = {
        "user": user_data,
        "exp": datetime.now(timezone.utc) + (
            expire if expire is not None
            else timedelta(seconds=ACCESS_TOKEN_EXPIRY)
        ),
        "jti": str(uuid.uuid4()),
        "refresh": refresh,
    }

    return jwt.encode(
        payload,
        jwt_settings.JWT_SECRET_KEY,
        algorithm=jwt_settings.JWT_ALGORITHM,
    )


def varify_access_token(token: str) -> dict:

    try:
        payload = jwt.decode(
            token,
            jwt_settings.JWT_SECRET_KEY,
            algorithms=[jwt_settings.JWT_ALGORITHM],
            options={
                "require": ["exp", "jti", "user", "refresh"],
            },
        )

        if not isinstance(payload.get("user"), dict):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token payload",
            )

        return payload

    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has expired",
        )

    except jwt.PyJWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token",
        )


def create_url_safe_token(data: dict) -> str:
    return serializer.dumps(data)


def varify_url_safe_token(
    token: str,
    max_age: int = 3600,
) -> dict | None:

    try:
        data = serializer.loads(
            token,
            max_age=max_age,
        )

        return data if isinstance(data, dict) else None

    except (SignatureExpired, BadSignature):
        return None

    except Exception:
        logging.exception(
            "Verification token could not be decoded"
        )
        return None


def create_password_reset_token(data: dict) -> str:

    payload = {
        **data,
        "jti": str(uuid.uuid4()),
    }

    return password_reset_serializer.dumps(payload)

def varify_password_reset_token(
    token: str,
    max_age: int = PASSWORD_RESET_EXPIRY,
) -> dict | None:

    try:
        data = password_reset_serializer.loads(
            token,
            max_age=max_age,
        )

        return data if isinstance(data, dict) else None

    except (SignatureExpired, BadSignature):
        return None

    except Exception:
        logging.exception(
            "Password reset token could not be decoded"
        )
        return None
