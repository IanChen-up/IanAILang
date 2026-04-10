from typing import Optional
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    # Database
    DATABASE_URL: str = "sqlite:///./dev.db"
    
    # Redis & Celery
    REDIS_URL: str = "redis://localhost:6379/0"
    CELERY_BROKER_URL: str = "redis://localhost:6379/0"
    CELERY_RESULT_BACKEND: str = "redis://localhost:6379/0"
    
    # Security
    SECRET_KEY: str = "your_super_secret_key_here"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 10080
    
    # LLM Providers (default keys if not overridden in DB by user)
    OPENAI_API_KEY: Optional[str] = None
    DEEPSEEK_API_KEY: Optional[str] = None
    QWEN_API_KEY: Optional[str] = None
    KIMI_API_KEY: Optional[str] = None
    
    # STT Provider
    WHISPER_API_KEY: Optional[str] = None
    
    # Others
    YTDLP_COOKIES_FILE: Optional[str] = None
    # Try read cookies directly from local browser if possible (chrome/edge/brave)
    YTDLP_COOKIES_FROM_BROWSER: Optional[str] = "chrome"
    
    # Invidious fallback hosts (comma-separated), used to bypass YouTube anti-bot for captions/metadata
    INVIDIOUS_HOSTS: Optional[str] = "yewtu.be,inv.nadeko.net,vid.puffyan.us"

    # Frontend/CORS configs
    VITE_API_URL: Optional[str] = "http://localhost:8001/api"
    CORS_ORIGINS: Optional[str] = "http://localhost:5173,http://127.0.0.1:5173"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

settings = Settings()
