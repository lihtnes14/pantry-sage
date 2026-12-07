import os
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent.parent
ENV_FILE = BASE_DIR / ".env"

class Settings(BaseSettings):
    # App Settings
    APP_NAME: str = "Pantry Sage"
    APP_DEBUG: bool = False
    CORS_ORIGINS: str = "*"
    
    # OpenAI & LLM Settings
    OPENAI_API_KEY: str
    OPENAI_BASE_URL: str = "https://api.openai.com/v1"
    OPENAI_MODEL: str = "openai:gpt-5-mini"

    # JWT Authentication
    JWT_SECRET_KEY: str = "swiggy-ai-agent-super-secret-key-change-in-prod"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440

    # Database
    DATABASE_PATH: str = str(BASE_DIR / "data" / "app.db")
    CHECKPOINT_DB_PATH: str = str(BASE_DIR / "data" / "checkpoints.db")

    # Swiggy Service
    SWIGGY_AUTH_SERVICE_URL: str = "http://localhost:3001"
    SWIGGY_INTERNAL_API_KEY: str = "daf22519f57684e4b227e4cbf6981a12e1bd8f0a98aa979cdc49cb91f146058f"
    SWIGGY_MCP_URL: str = "https://mcp.swiggy.com/im"

    # Prompts Directory
    PROMPTS_DIR: Path = BASE_DIR / "prompts"

    model_config = SettingsConfigDict(
        env_file=str(ENV_FILE),
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()
