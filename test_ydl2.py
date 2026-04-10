import yt_dlp
import sys
url = sys.argv[1]
ydl_opts = {
    'quiet': True,
    'no_warnings': True,
    'dump_single_json': True,
    'extract_flat': True,
    'extractor_args': {'youtube': ['player_client=ios,android,web']}
}
try:
    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        info = ydl.extract_info(url, download=False)
        print("Title:", info.get("title"))
        print("Duration:", info.get("duration"))
except Exception as e:
    print("Error:", e)
