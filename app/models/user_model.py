import uuid
from datetime import datetime, timezone

from sqlalchemy import Column, DateTime, String, Uuid
from sqlmodel import Field, SQLModel


def _now() -> datetime:
    return datetime.now(timezone.utc)


class UserModel(SQLModel, table=True):

    __tablename__ = "users"

    user_id: uuid.UUID = Field(
        default_factory=uuid.uuid4,
        sa_column=Column(
            Uuid(as_uuid=True),
            primary_key=True,
            nullable=False,
        ),
    )

    username: str = Field(
        nullable=False,
    )

    email: str = Field(
        index=True,
        unique=True,
        nullable=False,
    )

    hashed_password: str = Field(
        nullable=False,
    )

    is_verified: bool = Field(
        default=True,
        nullable=False,
    )

    role: str = Field(
        default="admin",
        sa_column=Column(
            String(20),
            nullable=False,
            server_default="admin",
        ),
    )

    created_at: datetime = Field(
        default_factory=_now,
        sa_column=Column(
            DateTime(timezone=True),
            nullable=False,
        ),
    )

    updated_at: datetime = Field(
        default_factory=_now,
        sa_column=Column(
            DateTime(timezone=True),
            nullable=False,
            onupdate=_now,
        ),
    )
