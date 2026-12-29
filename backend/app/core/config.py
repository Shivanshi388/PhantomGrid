from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    APP_NAME: str = "PhantomGrid"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True
    DATABASE_URL: str = "sqlite:///./database/phantomgrid.db"
    ADMIN_API_KEY: str | None = None
    IP_BLOCK_ENFORCEMENT_ENABLED: bool = False

    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OLLAMA_MODEL: str = "qwen3.5:4b"
    OLLAMA_TIMEOUT: float = 90.0

    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore"
    )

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
