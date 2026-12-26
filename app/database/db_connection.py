from sqlalchemy import event
from sqlalchemy.ext.asyncio import (
    async_sessionmaker,
    create_async_engine,
)

from ..models.user_model import UserModel
from ..models.clinic_model import PatientModel, SessionModel
from ..utils.config import db_url


# Create Database Engine (works with both PostgreSQL and local SQLite)
engine = create_async_engine(
    url=db_url,
    echo=False,
)


# Enable foreign key constraints (ON DELETE CASCADE) when using SQLite
if db_url.startswith("sqlite"):
    @event.listens_for(engine.sync_engine, "connect")
    def _enable_sqlite_fk(dbapi_connection, _connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()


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
