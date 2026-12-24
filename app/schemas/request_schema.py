
from datetime import datetime
from uuid import UUID
from enum import Enum

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    model_validator,
)


class UserRole(str, Enum):
    ADMIN = "admin"
    USER = "user"


class CreateUser(BaseModel):
    username: str = Field(min_length=2, max_length=50)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class Login_User(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class ForgotPassword(BaseModel):
    email: EmailStr


class ResetPassword(BaseModel):
    token: str = Field(min_length=10)
    password: str = Field(min_length=8, max_length=128)


class UpdateUser(BaseModel):
    username: str | None = Field(
        default=None,
        min_length=2,
        max_length=50,
    )

    email: EmailStr | None = None

    password: str | None = Field(
        default=None,
        min_length=8,
        max_length=128,
    )

    @model_validator(mode="after")
    def validate_update_data(self):
        if all(
            value is None
            for value in (
                self.username,
                self.email,
                self.password,
            )
        ):
            raise ValueError("At least one field must be provided")

        return self


class UpdateUserRole(BaseModel):
    role: UserRole


class GetUser(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    user_id: UUID
    username: str
    email: EmailStr
    role: UserRole
    is_verified: bool
    created_at: datetime
    updated_at: datetime



class LogoutRequest(BaseModel):
    refresh_token: str = Field(min_length=20)