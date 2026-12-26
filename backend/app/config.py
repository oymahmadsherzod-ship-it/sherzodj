from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT = Path(__file__).resolve().parents[2]
BACKEND = Path(__file__).resolve().parents[1]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(ROOT / ".env", BACKEND / ".env"),
        extra="ignore",
    )

    database_url: str = f"sqlite:///{(BACKEND / 'mlm.db').as_posix()}"
    secret_key: str = "dev-secret-change"
    dev_mode: bool = True
    telegram_bot_token: str = ""
    bot_internal_secret: str = "dev-bot-secret"
    admin_password: str = "change-me"
    admin_telegram_ids: str = "900001"
    webapp_url: str = "http://localhost:5173"
    ai_base_url: str = "https://api.openai.com/v1"
    ai_api_key: str = ""
    ai_model: str = "gpt-4o-mini"
    ai_daily_limit: int = 40
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    payment_webhook_secret: str = "dev-pay-secret"
    public_base_url: str = "http://localhost:8000"

    @property
    def sqlalchemy_url(self) -> str:
        return normalize_database_url(self.database_url)

    @property
    def admin_ids(self) -> set[int]:
        out: set[int] = set()
        for part in self.admin_telegram_ids.split(","):
            part = part.strip()
            if part.lstrip("-").isdigit():
                out.add(int(part))
        return out

    @property
    def cors_list(self) -> list[str]:
        items = [item.strip().rstrip("/") for item in self.cors_origins.split(",") if item.strip()]
        webapp = self.webapp_url.strip().rstrip("/")
        if webapp and webapp not in items:
            items.append(webapp)
        return items


def normalize_database_url(url: str) -> str:
    """Neon gives postgresql://…; SQLAlchemy 2.0 needs the psycopg driver name."""
    value = url.strip()
    if value.startswith("postgres://"):
        value = "postgresql://" + value[len("postgres://") :]
    if value.startswith("postgresql://"):
        value = "postgresql+psycopg://" + value[len("postgresql://") :]
    return value


@lru_cache
def get_settings() -> Settings:
    return Settings()
