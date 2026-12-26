from pathlib import Path
from urllib.parse import quote_plus
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parent.parent
ENV_FILE_PATH = BASE_DIR / ".env"
DEFAULT_SQLITE_PATH = BASE_DIR / "database" / "neuro_symmetry.db"


class BaseConfigurations(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=ENV_FILE_PATH,
        env_file_encoding="utf-8",
        extra="ignore",
    )


class AppSettings(BaseConfigurations):
    APP_NAME: str = "Neuro_Symmetry_CV"
    APP_VERSION: str = "1.0.0"

    FRONTEND_URL: str = "http://localhost:5500"
    CORS_ORIGINS: str = "http://localhost:5500,http://127.0.0.1:5500"


class DoctorSettings(BaseConfigurations):
    """Single-doctor credentials configured in app/.env.

    Public registration is disabled; only this one account can sign in.
    """
    DOCTOR_NAME: str = "أحمد سمير"
    DOCTOR_EMAIL: str
    DOCTOR_PASSWORD: str


class DataBase(BaseConfigurations):
    DATABASE_URL: str | None = None
    POSTGRES_HOST: str = "localhost"
    POSTGRES_PORT: int = 5432
    POSTGRES_USER: str = "postgres"
    POSTGRES_PASSWORD: str | None = None
    POSTGRES_DB: str = "Neuro_Symmetry_CV"


class JwtSetting(BaseConfigurations):
    JWT_SECRET_KEY: str
    JWT_ALGORITHM: str = "HS256"


class MailConfig(BaseConfigurations):
    MAIL_USERNAME: str = ""
    MAIL_PASSWORD: str = ""
    MAIL_PORT: int = 587
    MAIL_SERVER: str = "smtp.gmail.com"
    MAIL_STARTTLS: bool = True
    MAIL_SSL_TLS: bool = False
    MAIL_FROM: str = ""
    MAIL_FROM_NAME: str = "Neuro_Symmetry_CV"

    DOMAIN_NAME: str = "localhost:8001"


class RedisConfig(BaseConfigurations):
    REDIS_URL: str = "redis://localhost:6379/0"


# Initialize Settings
app_settings = AppSettings()
doctor_settings = DoctorSettings()
db = DataBase()
jwt_settings = JwtSetting()
mail_settings = MailConfig()
redis_settings = RedisConfig()


# Resolve Database URL: explicit DATABASE_URL > PostgreSQL (if password set) > local SQLite
def data_base_url(db_cfg: DataBase) -> str:
    if db_cfg.DATABASE_URL:
        return db_cfg.DATABASE_URL
    if db_cfg.POSTGRES_PASSWORD:
        user = quote_plus(db_cfg.POSTGRES_USER)
        password = quote_plus(db_cfg.POSTGRES_PASSWORD)
        return (
            f"postgresql+asyncpg://{user}:{password}"
            f"@{db_cfg.POSTGRES_HOST}:{db_cfg.POSTGRES_PORT}/{db_cfg.POSTGRES_DB}"
        )
    DEFAULT_SQLITE_PATH.parent.mkdir(parents=True, exist_ok=True)
    return f"sqlite+aiosqlite:///{DEFAULT_SQLITE_PATH.as_posix()}"


db_url = data_base_url(db)
