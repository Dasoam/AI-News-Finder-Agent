"""
Configuration management with environment variables
"""
import os
from typing import List
from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    """Application settings loaded from environment variables"""

    # Admin Configuration
    admin_gemini_api_key: str
    admin_access_hash: str

    # Server Configuration
    port: int = 8000
    host: str = "0.0.0.0"
    environment: str = "production"

    # CORS Configuration
    allowed_origins: str = "*"

    # Rate Limiting
    rate_limit_per_minute: int = 2
    rate_limit_per_hour: int = 100

    # API Configuration
    max_topics_allowed: int = 6
    max_articles_limit: int = 50
    default_timeout: int = 360

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = False

    def get_allowed_origins(self) -> List[str]:
        """Parse comma-separated origins"""
        if self.allowed_origins == "*":
            return ["*"]
        return [origin.strip() for origin in self.allowed_origins.split(",")]


@lru_cache()
def get_settings() -> Settings:
    """Get cached settings instance"""
    return Settings()
