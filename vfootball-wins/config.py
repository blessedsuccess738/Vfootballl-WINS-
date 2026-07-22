import os
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import field_validator

class Settings(BaseSettings):
    # Telegram Bot Settings
    TELEGRAM_BOT_TOKEN: str = "your_telegram_bot_token_here"
    REQUIRED_CHANNEL_USERNAME: str = "@vfootballwins"
    REQUIRED_CHANNEL_ID: str = "-100123456789"
    FORCE_JOIN_ENABLED: bool = True

    # Backend Settings
    API_HOST: str = "0.0.0.0"
    API_PORT: int = 8000
    SECRET_KEY: str = "your-super-secret-jwt-key-here"

    # Database & Cache Settings
    DATABASE_URL: str = "postgresql+asyncpg://postgres:secure_password@localhost:5432/vfootball_db"
    REDIS_URL: str = "redis://localhost:6379/0"

    # AI Integration Settings
    GEMINI_API_KEY: str = "your_gemini_api_key_here"

    # Admins List
    ADMIN_TELEGRAM_IDS: str = "12345678"

    @property
    def admin_ids_list(self) -> List[int]:
        try:
            return [int(x.strip()) for x in self.ADMIN_TELEGRAM_IDS.split(",") if x.strip()]
        except ValueError:
            return []

    # Load from .env file if it exists
    model_config = SettingsConfigDict(
        env_file=os.path.join(os.path.dirname(__file__), ".env"),
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()
