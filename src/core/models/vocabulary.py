from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Enum
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
import enum
from ..database import Base

class VocabStatus(str, enum.Enum):
    NEW = "new"           # 新词
    LEARNING = "learning" # 学习中
    MASTERED = "mastered" # 已掌握

class Vocabulary(Base):
    __tablename__ = "vocabularies"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    video_id = Column(Integer, ForeignKey("videos.id"), nullable=True) # Source video
    
    word = Column(String, nullable=False, index=True)
    translation = Column(String, nullable=True)
    original_sentence = Column(String, nullable=True)
    
    status = Column(Enum(VocabStatus), default=VocabStatus.NEW)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    user = relationship("User", backref="vocabularies")
    video = relationship("Video", backref="vocabularies")