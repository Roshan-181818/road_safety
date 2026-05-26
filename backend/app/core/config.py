from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import Optional

class Settings(BaseSettings):
    app_name: str = "CrowdSafe Sentinel"
    DATABASE_URL: str = "postgresql+asyncpg://crowdsafe:crowdsafe_password@localhost:5433/crowdsafe_db"
    REDIS_URL: str = "redis://localhost:6380/0"
    JWT_SECRET: str = "your_jwt_secret_here_for_local_dev"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    GOOGLE_CLIENT_ID: Optional[str] = None
    BHARAT_CENTER_LAT: float = 10.8505
    BHARAT_CENTER_LNG: float = 76.2711

    model_config = SettingsConfigDict(env_file=".env", case_sensitive=True, extra="ignore")

settings = Settings()
