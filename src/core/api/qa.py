from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from ..database import get_db
from ..models.video import Video
from ..providers.llm import get_llm_provider
from ..config import settings
import json

router = APIRouter()

class QARequest(BaseModel):
    video_id: int
    question: str

class QAResponse(BaseModel):
    answer: str

@router.post("/qa", response_model=QAResponse)
async def ask_question(req: QARequest, db: Session = Depends(get_db)):
    video = db.query(Video).filter(Video.id == req.video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
        
    if not video.transcript:
        raise HTTPException(status_code=400, detail="Video transcript not ready yet")
        
    # Get user settings
    from ..models.user import User
    user = db.query(User).filter(User.id == 1).first() # local user
    profile = user.profile if user and user.profile else {}
    api_keys = user.api_keys if user and user.api_keys else {}
    
    current_api_id = profile.get("currentApiId", "deepseek")
    
    if current_api_id == "deepseek" and f"api_key_{current_api_id}" not in api_keys:
        api_key = api_keys.get("llm_api_key", settings.DEEPSEEK_API_KEY)
    else:
        api_key = api_keys.get(f"api_key_{current_api_id}", "")
        
    api_configs = profile.get("apiConfigs", [])
    base_url = "https://api.deepseek.com" # default
    for cfg in api_configs:
        if cfg.get("id") == current_api_id:
            base_url = cfg.get("baseUrl", "") or base_url
            break
            
    if not api_key or api_key == "your_deepseek_api_key_here":
        return QAResponse(answer="这是一个模拟的AI回复。要获得真实的回答，请在设置中配置有效的 API Key。")
        
    llm_provider = get_llm_provider(current_api_id, api_key, base_url)
        
    system_prompt = f"""
    你是一个有用的英语学习助手。
    下面是当前学习材料（视频或文章）的详细内容和关键信息摘要：
    
    【内容摘要】
    {video.summary}
    
    【完整文字稿/文章内容】
    """
    
    # 提取前部分 transcript 给 AI 提供更详细的上下文，限制长度防止 token 超标
    full_text = " ".join([t.get("text", "") for t in video.transcript])
    max_text_len = 10000 
    system_prompt += f"\n{full_text[:max_text_len]}"
    if len(full_text) > max_text_len:
        system_prompt += "\n...(内容已截断)..."

    system_prompt += """
    
    用户会基于这个材料向你提问。请用中文回答，并在适当的时候引用材料中的原话（用英文）。
    如果问题超出提供的材料范围，请基于你的知识作答并提醒用户。
    """
    
    try:
        from openai import OpenAI
        client = OpenAI(api_key=api_key, base_url=base_url)
        
        # Mapping model
        model_name = "deepseek-chat"
        if current_api_id == "qwen": model_name = "qwen-max"
        elif current_api_id == "kimi": model_name = "moonshot-v1-8k"
        elif current_api_id == "openai": model_name = "gpt-4-turbo-preview"
        
        response = client.chat.completions.create(
            model=model_name,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": req.question}
            ],
            stream=False
        )
        answer = response.choices[0].message.content
        
        # Save QA to notes automatically
        current_notes = video.sentence_patterns or []
        current_notes.append({
            "pattern": f"QA: {req.question[:20]}...",
            "usage": answer,
            "example": req.question,
            "type": "QA"
        })
        video.sentence_patterns = current_notes
        db.commit()
        
        return QAResponse(answer=answer)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
