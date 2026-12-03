from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "SkillAI - AI Skill Intelligence Platform"
    APP_ENV: str = "development"
    SECRET_KEY: str = "skillai-mospi-dev-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 720

    # Supports PostgreSQL + pgvector or local SQLite fallback
    DATABASE_URL: str = "sqlite:///./skillai.db"

    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000"

    # Optional LLM Configuration
    LLM_PROVIDER: str = "none"
    LLM_API_KEY: str = ""
    LLM_MODEL: str = "gpt-4o-mini"
    LLM_BASE_URL: str = "https://api.openai.com/v1"

    # Semantic Embedding Engine
    EMBEDDING_BACKEND: str = "auto"  # auto | sentence-transformers | tfidf
    SENTENCE_TRANSFORMER_MODEL: str = "all-MiniLM-L6-v2"

    # External LMS Integration Placeholders
    IGOT_API_BASE_URL: str = ""
    IGOT_API_KEY: str = ""
    NSSTA_API_BASE_URL: str = ""
    NSSTA_API_KEY: str = ""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    @property
    def is_postgres(self) -> bool:
        return self.DATABASE_URL.startswith("postgres")


@lru_cache
def get_settings() -> Settings:
    return Settings()
