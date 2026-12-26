from contextlib import asynccontextmanager
from datetime import datetime, timezone

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, select, text
from sqlmodel import SQLModel

from ..database.db_connection import AsyncSessionLocal, close_db, engine
from ..database.redis_connection import close_redis
from ..models.user_model import UserModel
from ..routers.clinic_router import clinic_router
from ..routers.user_router import user_router
from ..utils.config import app_settings, doctor_settings
from ..utils.password_hashing import hashing_password, varifying_password


async def _ensure_single_doctor() -> None:
    """Create or sync the single authorized doctor account from app/.env."""
    email = doctor_settings.DOCTOR_EMAIL.strip().lower()
    password = doctor_settings.DOCTOR_PASSWORD
    name = doctor_settings.DOCTOR_NAME.strip() or "الطبيب"

    if not email or not password:
        raise RuntimeError(
            "DOCTOR_EMAIL and DOCTOR_PASSWORD must be set in app/.env"
        )

    async with AsyncSessionLocal() as session:
        result = await session.execute(
            select(UserModel).where(func.lower(UserModel.email) == email)
        )
        doctor = result.scalars().first()
        now = datetime.now(timezone.utc)

        if doctor is None:
            doctor = UserModel(
                username=name,
                email=email,
                hashed_password=hashing_password(password),
                is_verified=True,
                role="admin",
                created_at=now,
                updated_at=now,
            )
            session.add(doctor)
            await session.commit()
            print(f"Single doctor account initialized: {email}")
        else:
            changed = False
            if doctor.username != name:
                doctor.username = name
                changed = True
            if doctor.email != email:
                doctor.email = email
                changed = True
            if not doctor.is_verified:
                doctor.is_verified = True
                changed = True
            if doctor.role != "admin":
                doctor.role = "admin"
                changed = True
            if not varifying_password(password, doctor.hashed_password):
                doctor.hashed_password = hashing_password(password)
                changed = True
            if changed:
                doctor.updated_at = now
                session.add(doctor)
                await session.commit()
                print(f"Single doctor account synced: {email}")


@asynccontextmanager
async def lifespan(app: FastAPI):
    print("Application is starting...")

    async with engine.begin() as conn:
        await conn.run_sync(SQLModel.metadata.create_all)
        if conn.dialect.name == "postgresql":
            await conn.execute(
                text("ALTER TABLE analysis_sessions ADD COLUMN IF NOT EXISTS verdict VARCHAR")
            )

    await _ensure_single_doctor()

    try:
        yield
    finally:
        try:
            await close_redis()
        finally:
            await close_db()

    print("Application is shutting down...")


app = FastAPI(
    title=app_settings.APP_NAME,
    version=app_settings.APP_VERSION,
    lifespan=lifespan,
)


# CORS Configuration
allowed_origins = [
    origin.strip()
    for origin in app_settings.CORS_ORIGINS.split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Routers
app.include_router(user_router, prefix="/api/v1/users", tags=["Auth"])
app.include_router(clinic_router, prefix="/api/v1/clinic", tags=["Clinic"])


@app.get("/")
async def health_check():
    return {
        "message": "Neuro Symmetry CV Backend is running (single-doctor mode)"
    }
