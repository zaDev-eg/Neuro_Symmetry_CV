
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from ..utils.config import app_settings
from ..database.db_connection import close_db
from ..database.redis_connection import close_redis
from ..routers.user_router import user_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    print("Application is starting...")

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
app.include_router(
    user_router,
    prefix="/api/v1/users",
    tags=["Users"],
)


# Health Check
@app.get("/")
async def health_check():
    return {
        "message": "Neuro Symmetry CV Backend is running successfully"
    }
