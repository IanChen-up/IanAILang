import os
import re
import tempfile

import requests
import webvtt
import yt_dlp
from urllib.parse import urljoin

from src.core.worker.celery_app import celery_app
from src.core.database import SessionLocal
from src.core.models.video import Video, ProcessStatus
from src.core.models.user import User
from src.core.providers.llm import get_llm_provider
from src.core.prompt_builder import build_system_prompt
from src.core.config import settings

def extract_youtube_id(url: str) -> str:
    match = re.search(r"(?:v=|\/)([0-9A-Za-z_-]{11}).*", url)
    return match.group(1) if match else ""

def _vtt_timestamp_to_seconds(ts: str) -> float:
    parts = ts.split(":")
    if len(parts) != 3:
        return 0.0
    h, m, s = parts
    return int(h) * 3600 + int(m) * 60 + float(s)

def _parse_vtt_file_to_transcript(vtt_path: str):
    transcript_data = []
    last_text = ""
    for caption in webvtt.read(vtt_path):
        text = caption.text.replace("\n", " ").strip()
        text = re.sub(r"<[^>]+>", "", text).strip()
        if not text or text == last_text:
            continue
        transcript_data.append(
            {
                "start": _vtt_timestamp_to_seconds(caption.start),
                "text": text,
            }
        )
        last_text = text
    fetched_text = " ".join([t["text"] for t in transcript_data])
    return transcript_data, fetched_text

def _fetch_youtube_transcript_via_ytdlp(video_url: str, yt_id: str):
    preferred_langs = ["en", "en-US", "en-GB"]
    with tempfile.TemporaryDirectory(prefix="ianailang_ytsubs_") as tmpdir:
        outtmpl = os.path.join(tmpdir, "%(id)s.%(ext)s")
        from src.core.config import settings
        ydl_opts = {
            "quiet": True,
            "no_warnings": True,
            "skip_download": True,
            "writesubtitles": True,
            "writeautomaticsub": True,
            "subtitleslangs": preferred_langs,
            "subtitlesformat": "vtt",
            "outtmpl": outtmpl,
            "extractor_args": {"youtube": ["player_client=ios,android,web"]},
        }

        if settings.YTDLP_COOKIES_FILE:
            ydl_opts["cookiefile"] = settings.YTDLP_COOKIES_FILE
        elif settings.YTDLP_COOKIES_FROM_BROWSER:
            ydl_opts["cookiesfrombrowser"] = (settings.YTDLP_COOKIES_FROM_BROWSER, None, None)

        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            ydl.extract_info(video_url, download=True)

        vtt_candidates = []
        for name in os.listdir(tmpdir):
            if not name.endswith(".vtt"):
                continue
            if not name.startswith(yt_id):
                continue
            vtt_candidates.append(os.path.join(tmpdir, name))

        if not vtt_candidates:
            raise Exception("未能获取到英文字幕（可能该视频无字幕、字幕受限或触发 YouTube 反爬）。")

        selected = None
        for lang in preferred_langs:
            for p in vtt_candidates:
                if f".{lang}." in os.path.basename(p):
                    selected = p
                    break
            if selected:
                break
        if not selected:
            selected = vtt_candidates[0]

        return _parse_vtt_file_to_transcript(selected)

def _fetch_youtube_transcript_via_invidious(yt_id: str):
    from src.core.config import settings
    hosts = [h.strip() for h in (settings.INVIDIOUS_HOSTS or "").split(",") if h.strip()]
    preferred_langs = ["en", "en-US", "en-GB"]
    for host in hosts:
        try:
            # List available captions
            api = f"https://{host}/api/v1/captions/{yt_id}"
            r = requests.get(api, timeout=8)
            if r.status_code != 200:
                continue
            items = r.json()
            # Find English track
            track = None
            # items: [{label, languageCode, url}]
            for lang in preferred_langs:
                for it in items:
                    if it.get("languageCode") == lang or it.get("label","").lower().startswith("english"):
                        track = it
                        break
                if track:
                    break
            if not track and items:
                track = items[0]
            if not track:
                continue
            vtt_url = track.get("url", "")
            if vtt_url.startswith("/"):
                vtt_url = urljoin(f"https://{host}", vtt_url)
            vtt_res = requests.get(vtt_url, timeout=10)
            if vtt_res.status_code != 200 or not vtt_res.text.strip():
                continue
            with tempfile.NamedTemporaryFile("w+", suffix=".vtt", delete=False) as f:
                f.write(vtt_res.text)
                temp_path = f.name
            try:
                data, text = _parse_vtt_file_to_transcript(temp_path)
                if text and len(text) > 30:
                    return data, text
            finally:
                try:
                    os.remove(temp_path)
                except Exception:
                    pass
        except Exception:
            continue
    raise Exception("Invidious 无法获取到字幕")

def process_video_sync(video_id: int):
    db = SessionLocal()
    try:
        video = db.query(Video).filter(Video.id == video_id).first()
        if not video:
            return "Video not found"
            
        if video.status == ProcessStatus.FAILED:
            return "Processing cancelled"
            
        video.status = ProcessStatus.PROCESSING
        video.status_detail = "正在验证 API Key 与用户配置... (10%)"
        db.commit()
        
        user = db.query(User).filter(User.id == video.user_id).first()
        profile = user.profile if user and user.profile else {}
        api_keys = user.api_keys if user and user.api_keys else {}
        
        current_api_id = profile.get("currentApiId", "deepseek")
        
        # Backward compatibility
        if current_api_id == "deepseek" and f"api_key_{current_api_id}" not in api_keys:
            api_key = api_keys.get("llm_api_key", settings.DEEPSEEK_API_KEY)
        else:
            api_key = api_keys.get(f"api_key_{current_api_id}", "")
            
        api_configs = profile.get("apiConfigs", [])
        base_url = ""
        for cfg in api_configs:
            if cfg.get("id") == current_api_id:
                base_url = cfg.get("baseUrl", "")
                break
                
        llm_provider_name = current_api_id # e.g. "openai", "deepseek", "kimi"
        
        if not api_key or api_key.startswith("your_") or api_key == "":
            raise Exception("No valid API Key provided for selected provider. Please set it in Settings.")

        transcript_data = []
        fetched_text = ""
        
        is_youtube = "youtube.com" in video.youtube_url or "youtu.be" in video.youtube_url
        
        if is_youtube:
            video.status_detail = "正在连接 YouTube 解析视频与字幕... (30%)"
            db.commit()
            
            yt_id = extract_youtube_id(video.youtube_url)
            if not yt_id:
                raise Exception("Invalid YouTube URL")
            
            try:
                try:
                    transcript_data, fetched_text = _fetch_youtube_transcript_via_ytdlp(video.youtube_url, yt_id)
                except Exception:
                    # Fallback to Invidious caption API when yt-dlp still blocked
                    transcript_data, fetched_text = _fetch_youtube_transcript_via_invidious(yt_id)
            except Exception as e:
                raise Exception(f"无法获取该 YouTube 视频的字幕：{str(e)}")

        else:
            video.status_detail = "正在解析网页文章与多媒体内容... (30%)"
            db.commit()
            
            if not fetched_text:
                try:
                    jina_url = f"https://r.jina.ai/{video.youtube_url}"
                    headers = {
                        "Accept": "application/json",
                        "X-Return-Format": "markdown",
                        "X-With-Images-Summary": "true" # tell Jina to keep images and their alt texts
                    }
                    response = requests.get(jina_url, headers=headers, timeout=15)
                    if response.status_code == 200:
                        data = response.json()
                        fetched_text = data.get("data", {}).get("content", "")
                        if not fetched_text:
                            fetched_text = data.get("data", {}).get("text", "")
                    else:
                        response = requests.get(jina_url, timeout=15)
                        fetched_text = response.text
                        
                    if not fetched_text or len(fetched_text) < 50:
                        raise Exception("Fetched content is too short or empty.")
                        
                except Exception as e:
                    try:
                        from bs4 import BeautifulSoup
                        fallback_headers = {
                            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
                        }
                        fallback_res = requests.get(video.youtube_url, headers=fallback_headers, timeout=15)
                        fallback_res.raise_for_status()
                        soup = BeautifulSoup(fallback_res.text, 'lxml')
                        
                        for script in soup(["script", "style"]):
                            script.decompose()
                            
                        paragraphs_nodes = soup.find_all('p')
                        if paragraphs_nodes:
                            fetched_text = "\n".join([p.get_text().strip() for p in paragraphs_nodes if p.get_text().strip()])
                        else:
                            fetched_text = soup.get_text(separator='\n')
                            
                        if not fetched_text or len(fetched_text) < 50:
                            raise Exception("Fallback fetch yielded empty or too short content.")
                            
                    except Exception as fallback_e:
                        raise Exception(f"Jina failed ({str(e)}), Fallback also failed ({str(fallback_e)})")
                        
                # Split fetched text into paragraph chunks
                paragraphs = []
                for p in fetched_text.split('\n'):
                    p = p.strip()
                    if not p: continue
                    # Simple markdown image syntax regex
                    import re
                    # If line is an image `![alt](url)`, extract the alt and mark as image
                    img_match = re.match(r'!\[(.*?)\]\((.*?)\)', p)
                    if img_match:
                        alt_text = img_match.group(1).strip()
                        url = img_match.group(2).strip()
                        paragraphs.append(f"[图片] {alt_text}")
                    else:
                        paragraphs.append(p)
                        
                for i, para in enumerate(paragraphs):
                    transcript_data.append({
                        "start": -1, 
                        "text": para
                    })

        video.status_detail = "正在通过 DeepSeek API 生成结构化数据与双语翻译... (70%)"
        db.commit()
        
        llm_provider = get_llm_provider(llm_provider_name, api_key, base_url)
        system_prompt = build_system_prompt(profile)
        
        max_chars = 30000 
        text_to_analyze = fetched_text[:max_chars]
        
        try:
            analysis = llm_provider.analyze_transcript(system_prompt, text_to_analyze)
            video.transcript = transcript_data
            video.bilingual_transcript = analysis.get("bilingual_paragraphs", [])
            video.mindmap_mermaid = analysis.get("mindmap_mermaid", "")
            video.summary = analysis.get("summary", "")
            video.topic_tags = analysis.get("topic_tags", [])
            video.sentence_patterns = analysis.get("sentence_patterns", [])
        except Exception as llm_exc:
            raise Exception(f"LLM API Error: {str(llm_exc)}")
        
        video.status = ProcessStatus.DONE
        video.status_detail = "解析完成"
        db.commit()
        return "Success"
        
    except Exception as exc:
        db.rollback()
        video = db.query(Video).filter(Video.id == video_id).first()
        if video:
            video.status = ProcessStatus.FAILED
            video.status_detail = "解析失败"
            video.error_message = str(exc)
            db.commit()
    finally:
        db.close()

@celery_app.task(bind=True, max_retries=3)
def process_video(self, video_id: int):
    return process_video_sync(video_id)
