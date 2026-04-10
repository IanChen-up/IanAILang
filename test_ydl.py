import yt_dlp

ydl_opts = {
    'quiet': True,
    'no_warnings': True,
    'dump_single_json': True,
    'extract_flat': True,
    'extractor_args': {'youtube': ['player_client=android']}
}
with yt_dlp.YoutubeDL(ydl_opts) as ydl:
    info = ydl.extract_info('https://www.youtube.com/watch?v=jNQXAC9IVRw', download=False)
    print("Title:", info.get("title"))
    print("Duration:", info.get("duration"))
