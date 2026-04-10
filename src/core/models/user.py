from sqlalchemy import Column, Integer, String, JSON, DateTime, Boolean
from sqlalchemy.sql import func
from ..database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    is_admin = Column(Boolean, default=False, nullable=False)
    
    # User Profile (JSON)
    # level, certifications, weaknesses, goals, native_language
    profile = Column(JSON, default={})
    
    # API Keys Configuration (JSON), encrypted or masked at app level
    # openai, deepseek, qwen, kimi, whisper, etc.
    api_keys = Column(JSON, default={})
    
    # Track learning time separately from video duration
    learning_time_seconds = Column(Integer, default=0)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
