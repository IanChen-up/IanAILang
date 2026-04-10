from sqlalchemy import Column, Integer, String, JSON, DateTime, ForeignKey, Enum, Float
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
import enum
from ..database import Base

class ProcessStatus(str, enum.Enum):
    PENDING = "pending"
    PROCESSING = "processing"
    DONE = "done"
    FAILED = "failed"

class Video(Base):
    __tablename__ = "videos"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    youtube_url = Column(String, nullable=False)
    title = Column(String, nullable=True)
    duration_seconds = Column(Integer, nullable=True)
    thumbnail_url = Column(String, nullable=True)
    
    status = Column(Enum(ProcessStatus), default=ProcessStatus.PENDING)
    status_detail = Column(String, nullable=True)
    error_message = Column(String, nullable=True)
    
    # Costs
    estimated_tokens = Column(Integer, default=0)
    cost_stt = Column(Float, default=0.0)
    cost_llm = Column(Float, default=0.0)
    
    # Analysis Results
    transcript = Column(JSON, nullable=True) # list of {start, text}
    bilingual_transcript = Column(JSON, nullable=True) # list of {english, chinese}
    mindmap_mermaid = Column(String, nullable=True)
    summary = Column(String, nullable=True)
    topic_tags = Column(JSON, nullable=True) # list of strings
    good_sentences = Column(JSON, nullable=True) # list of {original, translation, timestamp, reason}
    sentence_patterns = Column(JSON, nullable=True) # list of {pattern, usage, example}
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    user = relationship("User", backref="videos")
