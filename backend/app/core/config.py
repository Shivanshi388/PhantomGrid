from pathlib import Path
from pydantic import SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    APP_NAME: str = "PhantomGrid"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False
    COOKIE_SECURE: bool = False
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"
    DATABASE_URL: str = "sqlite:///./database/phantomgrid.db"
    IP_BLOCK_ENFORCEMENT_ENABLED: bool = False

    JWT_SECRET: str | None = None
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    ADMIN_EMAIL: str | None = None
    ADMIN_PASSWORD: SecretStr | None = None

    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OLLAMA_MODEL: str = "qwen3.5:4b"
    OLLAMA_TIMEOUT: float = 90.0

    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore"
    )

    @model_validator(mode="after")
    def validate_production_security(self):
        if not self.DEBUG and not self.JWT_SECRET:
            raise ValueError("JWT_SECRET must be configured when DEBUG is false.")
        if not self.DEBUG and not self.COOKIE_SECURE:
            raise ValueError("COOKIE_SECURE must be true when DEBUG is false.")
        return self

    @property
    def database_url(self):
        return self.DATABASE_URL

    @property
    def ollama_base_url(self):
        return self.OLLAMA_BASE_URL

    @property
    def ollama_model(self):
        return self.OLLAMA_MODEL

    @property
    def ollama_timeout(self):
        return self.OLLAMA_TIMEOUT


settings = Settings()

