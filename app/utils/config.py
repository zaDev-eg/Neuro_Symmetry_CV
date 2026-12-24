
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parent.parent
ENV_FILE_PATH = BASE_DIR / ".env"


class BaseConfigurations(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=ENV_FILE_PATH,
        env_file_encoding="utf-8",
        extra="ignore",
    )


class AppSettings(BaseConfigurations):
    APP_NAME: str = "Neuro_Symmetry_CV"
    APP_VERSION: str = "1.0.0"

    FRONTEND_URL: str = "http://localhost:8000"
    CORS_ORIGINS: str = "*"


class DataBase(BaseConfigurations):
    POSTGRES_HOST: str = "localhost"
    POSTGRES_PORT: int = 5432
    POSTGRES_USER: str = "postgres"
    POSTGRES_PASSWORD: str
    POSTGRES_DB: str = "Neuro_Symmetry_CV"


class JwtSetting(BaseConfigurations):
    JWT_SECRET_KEY: str
    JWT_ALGORITHM: str = "HS256"


class MailConfig(BaseConfigurations):
    MAIL_USERNAME: str
    MAIL_PASSWORD: str
    MAIL_PORT: int = 587
    MAIL_SERVER: str = "smtp.gmail.com"
    MAIL_STARTTLS: bool = True
    MAIL_SSL_TLS: bool = False
    MAIL_FROM: str
    MAIL_FROM_NAME: str = "Neuro_Symmetry_CV"

    DOMAIN_NAME: str = "localhost:8000"


class RedisConfig(BaseConfigurations):
    REDIS_URL: str = "redis://localhost:6379/0"


# Initialize Settings
app_settings = AppSettings()
db = DataBase()
jwt_settings = JwtSetting()
mail_settings = MailConfig()
redis_settings = RedisConfig()


# Create Database URL
def data_base_url(db: DataBase) -> str:
    return (
        f"postgresql+asyncpg://{db.POSTGRES_USER}:{db.POSTGRES_PASSWORD}"
        f"@{db.POSTGRES_HOST}:{db.POSTGRES_PORT}/{db.POSTGRES_DB}"
    )


db_url = data_base_url(db)
