
from sqlalchemy.ext.asyncio import (
    async_sessionmaker,
    create_async_engine,
)

from sqlmodel import SQLModel

from ..models.user_model import UserModel
from ..utils.config import db_url


# Create Database Engine
engine = create_async_engine(
    url=db_url,
    echo=False,
)


# Create Async Session
AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    expire_on_commit=False,
)


# Database Session Dependency
async def get_session():
    async with AsyncSessionLocal() as session:
        yield session


# Close Database Connection
async def close_db():
    await engine.dispose()
