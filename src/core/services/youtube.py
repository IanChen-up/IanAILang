import yt_dlp
from typing import Dict, Any
import re
import requests

def get_video_metadata(url: str, cookies_file: str = None) -> Dict[str, Any]:
    """
    Fetch metadata using yt-dlp.
    Returns a dictionary with title and duration.
    """
    from src.core.config import settings
    ydl_opts = {
        'quiet': True,
        'no_warnings': True,
        'dump_single_json': True,
        'extract_flat': True,
        'extractor_args': {'youtube': ['player_client=ios,android,web']},
    }
    if cookies_file:
        ydl_opts['cookiefile'] = cookies_file
    elif settings.YTDLP_COOKIES_FROM_BROWSER:
        # Try reading cookies from local browser to bypass bot checks
        ydl_opts['cookiesfrombrowser'] = (settings.YTDLP_COOKIES_FROM_BROWSER, None, None)

    try:
        # First, use oEmbed API which is almost never blocked by YouTube for basic metadata
        oembed_url = f"https://www.youtube.com/oembed?url={url}&format=json"
        res = requests.get(oembed_url, timeout=10)
        if res.status_code == 200:
            data = res.json()
            return {
                "title": data.get("title", "Unknown Title"),
                "duration": 0, # oEmbed doesn't provide duration, but we can default to 0 for estimation
                "thumbnail": data.get("thumbnail_url", ""),
            }
            
        # Fallback to yt-dlp if oembed fails
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=False)
            return {
                "title": info.get("title", "Unknown Title"),
                "duration": info.get("duration", 0),
                "thumbnail": info.get("thumbnail", ""),
            }
    except Exception:
        # Fallback to Invidious public APIs for metadata (no cookies)
        vid = _extract_youtube_id(url)
        if not vid:
            raise
        hosts = [h.strip() for h in (settings.INVIDIOUS_HOSTS or "").split(",") if h.strip()]
        for host in hosts:
            try:
                api = f"https://{host}/api/v1/videos/{vid}"
                r = requests.get(api, timeout=8)
                if r.status_code != 200:
                    continue
                data = r.json()
                title = data.get("title", "Unknown Title")
                duration = int(data.get("lengthSeconds", 0))
                # Pick first thumbnail if available
                thumb = ""
                thumbs = data.get("videoThumbnails") or []
                if thumbs:
                    thumb = thumbs[0].get("url", "")
                return {"title": title, "duration": duration, "thumbnail": thumb}
            except Exception:
                continue
        # If all fail, re-raise original
        raise

def _extract_youtube_id(url: str) -> str:
    m = re.search(r"(?:v=|/)([0-9A-Za-z_-]{11})", url)
    return m.group(1) if m else ""
