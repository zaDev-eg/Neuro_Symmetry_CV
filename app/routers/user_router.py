from datetime import timedelta
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from ..database.db_connection import get_session
from ..database.redis_connection import (
    add_tokens_to_blocklist,
    check_blocklist,
    clear_failed_logins,
    is_login_rate_limited,
    record_failed_login,
)
from ..models.user_model import UserModel
from ..schemas.request_schema import GetUser, Login_User, LogoutRequest
from ..services.user_crud_logic import UserService
from ..utils.authontication import create_access_token, varify_access_token
from ..utils.authorization import (
    CurrentUser,
    get_access_token_data,
    get_refresh_token_data,
)
from ..utils.config import doctor_settings

router = APIRouter()
user_router = router
service = UserService()

ACCESS_EXPIRE = timedelta(minutes=30)
REFRESH_EXPIRE = timedelta(days=7)


def _allowed_doctor_email() -> str:
    return doctor_settings.DOCTOR_EMAIL.strip().lower()


def _token_pair(user: UserModel) -> dict:
    payload = {"user_id": str(user.user_id)}
    access_token = create_access_token(payload, expire=ACCESS_EXPIRE)
    refresh_token = create_access_token(payload, refresh=True, expire=REFRESH_EXPIRE)
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
    }


def _client_ip(request: Request) -> str:
    return request.client.host if request.client else "unknown"


# -------------------------
# Disabled Public Endpoints
# -------------------------

@router.post("/register", status_code=status.HTTP_403_FORBIDDEN)
async def register_disabled():
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="التسجيل مغلق. هذا النظام مخصص لطبيب واحد فقط.",
    )


@router.get("/verify/{token}", status_code=status.HTTP_403_FORBIDDEN)
async def verify_disabled(token: str):
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="تفعيل البريد غير مطلوب في وضع الطبيب الواحد.",
    )


@router.post("/forgot-password", status_code=status.HTTP_403_FORBIDDEN)
async def forgot_password_disabled():
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="استعادة كلمة المرور عبر البريد معطّلة. يمكنك تغيير كلمة المرور من ملف app/.env.",
    )


@router.post("/reset-password", status_code=status.HTTP_403_FORBIDDEN)
async def reset_password_disabled():
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="إعادة تعيين كلمة المرور عبر البريد معطّلة.",
    )


# -------------------------
# Single-Doctor Login
# -------------------------

@router.post("/login")
async def login(
    data: Login_User,
    request: Request,
    session: Annotated[AsyncSession, Depends(get_session)],
):
    ip = _client_ip(request)
    if await is_login_rate_limited(ip):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="محاولات دخول كثيرة خاطئة. استنى 5 دقايق وجرّب تاني.",
        )

    email = str(data.email).strip().lower()
    if email != _allowed_doctor_email():
        await record_failed_login(ip)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="البريد الإلكتروني أو كلمة المرور غير صحيحة",
        )

    user = await service.authenticate(email, data.password, session)
    if user is None:
        await record_failed_login(ip)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="البريد الإلكتروني أو كلمة المرور غير صحيحة",
        )

    await clear_failed_logins(ip)
    tokens = _token_pair(user)
    return {
        **tokens,
        "user": {
            "user_id": str(user.user_id),
            "username": user.username,
            "email": user.email,
            "role": user.role,
        },
    }


# -------------------------
# Refresh & Logout
# -------------------------

@router.post("/refresh")
async def refresh(
    token_data: Annotated[dict, Depends(get_refresh_token_data)],
    session: Annotated[AsyncSession, Depends(get_session)],
):
    try:
        user_id = UUID(token_data["user"]["user_id"])
    except (KeyError, TypeError, ValueError):
        raise HTTPException(status_code=401, detail="Invalid refresh token")

    user = await service.get_user_by_id(user_id, session)
    if user is None or user.email.strip().lower() != _allowed_doctor_email():
        raise HTTPException(status_code=401, detail="Unauthorized account")

    if not user.is_verified:
        raise HTTPException(status_code=403, detail="Account is not active")

    await add_tokens_to_blocklist(token_data)
    return _token_pair(user)


@router.post("/logout")
async def logout(
    data: LogoutRequest,
    access_token_data: Annotated[dict, Depends(get_access_token_data)],
):
    refresh_token_data = varify_access_token(data.refresh_token)

    if refresh_token_data.get("refresh") is not True:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

    access_user_id = access_token_data["user"].get("user_id")
    refresh_user_id = refresh_token_data["user"].get("user_id")
    if not access_user_id or access_user_id != refresh_user_id:
        raise HTTPException(status_code=401, detail="Tokens do not belong to the same user")

    if await check_blocklist(refresh_token_data):
        raise HTTPException(status_code=401, detail="Refresh token has already been revoked")

    await add_tokens_to_blocklist(access_token_data)
    await add_tokens_to_blocklist(refresh_token_data)
    return {"message": "Logged out successfully"}


# -------------------------
# Current Doctor Info
# -------------------------

@router.get("/me", response_model=GetUser)
async def get_me(user: CurrentUser):
    return user
