from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks, Header
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import func

from ..services.youtube import get_video_metadata
from ..config import settings
from ..database import get_db
from ..models.video import Video, ProcessStatus
from ..models.vocabulary import Vocabulary, VocabStatus
from ..worker.tasks import process_video, process_video_sync

router = APIRouter()

from ..models.user import User

def get_current_user_id(db: Session = Depends(get_db)) -> int:
    # Get or create local user
    user = db.query(User).filter(User.id == 1).first()
    if not user:
        user = User(id=1, email="local@example.com", hashed_password="mock")
        db.add(user)
        db.commit()
    return 1


class URLRequest(BaseModel):
    url: str

class VideoMetadataResponse(BaseModel):
    title: str
    duration: int
    thumbnail: str
    estimated_tokens: int
    cost_stt: float
    cost_llm: float
    total_cost: float
    source_type: str = "video" # "video", "audio", "text"

STT_PRICE_PER_MINUTE = 0.006
LLM_PRICE_PER_1K = 0.002

def determine_source_type(url: str) -> str:
    # A very basic heuristic. In a real app, you'd check headers, domain, or use a proper link parser.
    url_lower = url.lower()
    if "youtube.com" in url_lower or "youtu.be" in url_lower or "bilibili.com" in url_lower or url_lower.endswith(".mp4"):
        return "video"
    elif url_lower.endswith(".mp3") or url_lower.endswith(".wav") or "podcast" in url_lower:
        return "audio"
    else:
        # Fallback to text (article/blog)
        return "text"

@router.post("/estimate-cost", response_model=VideoMetadataResponse)
async def estimate_cost(req: URLRequest):
    source_type = determine_source_type(req.url)
    
    try:
        if source_type in ["video", "audio"]:
            meta = get_video_metadata(req.url, settings.YTDLP_COOKIES_FILE)
            duration = meta.get("duration", 0)
            
            # If duration is 0, we can't estimate cost accurately, but we should let the user proceed
            if duration == 0:
                duration = 600  # Default to 10 minutes for estimation if we can't determine it
                
            if duration > 3600:
                raise HTTPException(status_code=400, detail="Media exceeds 60 minutes limit.")
            
            estimated_tokens = int((duration / 60) * 150 * 1.3)
            cost_stt = (duration / 60) * STT_PRICE_PER_MINUTE
            cost_llm = (estimated_tokens / 1000) * LLM_PRICE_PER_1K
            
            return VideoMetadataResponse(
                title=meta.get("title", "Media Content"),
                duration=duration,
                thumbnail=meta.get("thumbnail", ""),
                estimated_tokens=estimated_tokens,
                cost_stt=round(cost_stt, 4),
                cost_llm=round(cost_llm, 4),
                total_cost=round(cost_stt + cost_llm, 4),
                source_type=source_type
            )
        else:
            # For text sources (articles, blogs)
            return VideoMetadataResponse(
                title="Web Article",
                duration=0,
                thumbnail="",
                estimated_tokens=2000, # Mock token count for an average article
                cost_stt=0.0,
                cost_llm=round((2000 / 1000) * LLM_PRICE_PER_1K, 4),
                total_cost=round((2000 / 1000) * LLM_PRICE_PER_1K, 4),
                source_type="text"
            )
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


class ProcessVideoRequest(BaseModel):
    url: str

@router.post("/videos")
async def start_processing(req: ProcessVideoRequest, background_tasks: BackgroundTasks, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    source_type = determine_source_type(req.url)
    
    if source_type in ["video", "audio"]:
        meta = get_video_metadata(req.url, settings.YTDLP_COOKIES_FILE)
        duration = meta.get("duration", 0)
        title = meta.get("title", "Unknown Media")
        thumbnail = meta.get("thumbnail", "")
    else:
        # Mock metadata for text articles
        duration = 0
        title = "Web Article Parsing"
        thumbnail = ""
    
    video = Video(
        user_id=user_id,
        youtube_url=req.url,
        title=title,
        duration_seconds=duration,
        thumbnail_url=thumbnail,
        status=ProcessStatus.PENDING
    )
    db.add(video)
    db.commit()
    db.refresh(video)
    
    # Run synchronously or in background instead of Celery since we lack Redis
    background_tasks.add_task(process_video_sync, video.id)
    
    return {"id": video.id, "status": video.status}


@router.post("/videos/{video_id}/cancel")
async def cancel_processing(video_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    video = db.query(Video).filter(Video.id == video_id, Video.user_id == user_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
        
    if video.status in [ProcessStatus.PENDING, ProcessStatus.PROCESSING]:
        video.status = ProcessStatus.FAILED
        video.error_message = "Cancelled by user"
        db.commit()
        return {"status": "success", "message": "Processing cancelled"}
    else:
        return {"status": "ignored", "message": "Video is already done or failed"}

@router.delete("/videos/all")
async def clear_all_videos(user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    db.query(Video).filter(Video.user_id == user_id).delete()
    db.commit()
    return {"status": "success"}

@router.delete("/videos/{video_id}")
async def delete_video(video_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    video = db.query(Video).filter(Video.id == video_id, Video.user_id == user_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
        
    db.delete(video)
    db.commit()
    return {"status": "success"}

@router.get("/videos")
async def get_videos(user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    videos = db.query(Video).filter(Video.user_id == user_id).order_by(Video.created_at.desc()).all()
    return videos

@router.get("/videos/{video_id}")
async def get_video(video_id: int, db: Session = Depends(get_db)):
    video = db.query(Video).filter(Video.id == video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    return video

# --- Vocabulary API ---

class AddVocabRequest(BaseModel):
    video_id: Optional[int] = None
    word: str
    translation: Optional[str] = None
    original_sentence: Optional[str] = None

class UpdateTranscriptRequest(BaseModel):
    transcript: Optional[List[Dict[str, Any]]] = None
    bilingual_transcript: Optional[List[Dict[str, Any]]] = None

class UpdateNotesRequest(BaseModel):
    notes: List[Dict[str, Any]]

@router.put("/videos/{video_id}/notes")
async def update_video_notes(video_id: int, req: UpdateNotesRequest, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    video = db.query(Video).filter(Video.id == video_id, Video.user_id == user_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
        
    video.sentence_patterns = req.notes
    db.commit()
    db.refresh(video)
    return {"status": "ok"}

@router.put("/videos/{video_id}/transcript")
async def update_video_transcript(video_id: int, req: UpdateTranscriptRequest, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    video = db.query(Video).filter(Video.id == video_id, Video.user_id == user_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
        
    if req.transcript is not None:
        video.transcript = req.transcript
    if req.bilingual_transcript is not None:
        video.bilingual_transcript = req.bilingual_transcript
        
    db.commit()
    db.refresh(video)
    return {"status": "ok"}

@router.post("/vocabulary")
async def add_vocabulary(req: AddVocabRequest, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    existing = db.query(Vocabulary).filter(Vocabulary.user_id == user_id, Vocabulary.word == req.word).first()
    if existing:
        return {"status": "exists", "id": existing.id}
        
    vocab = Vocabulary(
        user_id=user_id,
        video_id=req.video_id,
        word=req.word,
        translation=req.translation,
        original_sentence=req.original_sentence
    )
    db.add(vocab)
    db.commit()
    db.refresh(vocab)
    return vocab

@router.delete("/vocabulary/all")
async def clear_all_vocabulary(user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    db.query(Vocabulary).filter(Vocabulary.user_id == user_id).delete()
    db.commit()
    return {"status": "success"}

@router.delete("/vocabulary/{vocab_id}")
async def delete_vocabulary(vocab_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    vocab = db.query(Vocabulary).filter(Vocabulary.id == vocab_id, Vocabulary.user_id == user_id).first()
    if not vocab:
        raise HTTPException(status_code=404, detail="Vocabulary not found")
        
    db.delete(vocab)
    db.commit()
    return {"status": "success"}

@router.get("/vocabulary")
async def get_vocabulary(user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    return db.query(Vocabulary).filter(Vocabulary.user_id == user_id).order_by(Vocabulary.created_at.desc()).all()

# --- Settings API ---

class ApiConfig(BaseModel):
    id: str
    name: str
    apiKey: str
    baseUrl: Optional[str] = ""

class SettingsRequest(BaseModel):
    username: Optional[str] = "本地极客"
    avatarUrl: Optional[str] = ""
    apiConfigs: Optional[List[ApiConfig]] = []
    currentApiId: Optional[str] = "deepseek"
    sttProvider: str
    maxDuration: int
    level: str
    weaknesses: List[str]
    goals: List[str]
    customPrompt: Optional[str] = ""

@router.get("/settings")
async def get_user_settings(user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        return {
            "username": "本地极客",
            "avatarUrl": "",
            "llmProvider": "deepseek",
            "apiKey": "",
            "sttProvider": "whisper_api",
            "maxDuration": 30,
            "level": "熟练",
            "weaknesses": ["词汇量"],
            "goals": ["地道口语表达", "学术/专业词汇"],
            "customPrompt": ""
        }
        
    profile = user.profile or {}
    api_keys = user.api_keys or {}
    api_configs = profile.get("apiConfigs", [])
    
    # Check if we need to migrate old api keys
    if not api_configs and api_keys.get("llm_api_key"):
        api_configs = [
            {"id": "deepseek", "name": "DeepSeek", "apiKey": "••••••••", "baseUrl": "https://api.deepseek.com"}
        ]
        
    return {
        "username": profile.get("username", "本地极客"),
        "avatarUrl": profile.get("avatarUrl", ""),
        "apiConfigs": api_configs,
        "currentApiId": profile.get("currentApiId", "deepseek"),
        "sttProvider": profile.get("sttProvider", "whisper_api"),
        "maxDuration": profile.get("maxDuration", 30),
        "level": profile.get("level", "熟练"),
        "weaknesses": profile.get("weaknesses", ["词汇量"]),
        "goals": profile.get("goals", ["地道口语表达", "学术/专业词汇"]),
        "customPrompt": profile.get("customPrompt", "")
    }

@router.post("/settings")
async def update_user_settings(req: SettingsRequest, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    # Update profile
    profile = user.profile or {}
    api_keys = user.api_keys or {}
    
    saved_configs = []
    for cfg in req.apiConfigs:
        if cfg.apiKey.startswith("••••••••"):
            saved_configs.append({"id": cfg.id, "name": cfg.name, "apiKey": "••••••••", "baseUrl": cfg.baseUrl})
        else:
            api_keys[f"api_key_{cfg.id}"] = cfg.apiKey
            saved_configs.append({"id": cfg.id, "name": cfg.name, "apiKey": "••••••••", "baseUrl": cfg.baseUrl})
            
    profile.update({
        "username": req.username,
        "avatarUrl": req.avatarUrl,
        "apiConfigs": saved_configs,
        "currentApiId": req.currentApiId,
        "sttProvider": req.sttProvider,
        "maxDuration": req.maxDuration,
        "level": req.level,
        "weaknesses": req.weaknesses,
        "goals": req.goals,
        "customPrompt": req.customPrompt
    })
    
    user.profile = profile
    user.api_keys = api_keys
    
    # Force SQLAlchemy to detect JSON mutation
    from sqlalchemy.orm.attributes import flag_modified
    flag_modified(user, "profile")
    flag_modified(user, "api_keys")
    
    db.commit()
    return {"status": "success"}

# --- Stats API ---
class AddLearningTimeRequest(BaseModel):
    seconds: int

@router.post("/stats/learning-time")
async def add_learning_time(req: AddLearningTimeRequest, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    from ..models.user import User
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    user.learning_time_seconds = (user.learning_time_seconds or 0) + req.seconds
    db.commit()
    return {"status": "success", "learning_time_seconds": user.learning_time_seconds}

@router.get("/stats")
async def get_stats(user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    videos_count = db.query(Video).filter(Video.user_id == user_id, Video.status == ProcessStatus.DONE).count()
    vocab_count = db.query(Vocabulary).filter(Vocabulary.user_id == user_id).count()
    
    # Total video duration watched
    total_video_seconds = db.query(func.sum(Video.duration_seconds)).filter(
        Video.user_id == user_id, 
        Video.status == ProcessStatus.DONE
    ).scalar() or 0
    
    user = db.query(User).filter(User.id == user_id).first()
    learning_time_seconds = user.learning_time_seconds if user and user.learning_time_seconds else 0
    
    # Calculate 7-day trend
    from datetime import datetime, timedelta, timezone
    
    today = datetime.now(timezone.utc).date()
    trend_data = []
    
    recent_videos = db.query(Video.created_at).filter(
        Video.user_id == user_id,
        Video.created_at >= today - timedelta(days=6)
    ).all()
    
    recent_vocab = db.query(Vocabulary.created_at).filter(
        Vocabulary.user_id == user_id,
        Vocabulary.created_at >= today - timedelta(days=6)
    ).all()
    
    for i in range(6, -1, -1):
        target_date = today - timedelta(days=i)
        
        v_count = sum(1 for v in recent_videos if v.created_at and v.created_at.date() == target_date)
        w_count = sum(1 for w in recent_vocab if w.created_at and w.created_at.date() == target_date)
        
        trend_data.append({
            "date": target_date.strftime("%m-%d"),
            "videos": v_count,
            "words": w_count
        })
    
    return {
        "videos_completed": videos_count,
        "total_video_minutes": total_video_seconds // 60,
        "learning_minutes": learning_time_seconds // 60,
        "vocabulary_saved": vocab_count,
        "trend": trend_data
    }