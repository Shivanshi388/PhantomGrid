<<<<<<< HEAD
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "PhantomGrid"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True
    DATABASE_URL: str = "sqlite:///./database/phantomgrid.db"
    ADMIN_API_KEY: str | None = None
    IP_BLOCK_ENFORCEMENT_ENABLED: bool = False

    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore"
    )
=======
import os
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parents[2]


class Settings:
    def __init__(self):
        self.database_url = os.getenv(
            "DATABASE_URL",
            f"sqlite:///{(BASE_DIR / 'phantomgrid.db').as_posix()}"
        )

        self.ollama_base_url = os.getenv(
            "OLLAMA_BASE_URL",
            "http://localhost:11434"
        )

        self.ollama_model = os.getenv(
            "OLLAMA_MODEL",
            "qwen3.5:4b"
        )

        self.ollama_timeout = float(
            os.getenv("OLLAMA_TIMEOUT", "90")
        )
>>>>>>> upstream/main


settings = Settings()
