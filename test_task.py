from src.core.worker.tasks import process_video_sync
from src.core.database import SessionLocal
from src.core.models.video import Video
import sys

db = SessionLocal()
v = Video(youtube_url="https://www.youtube.com/watch?v=RHZ4iXE1yk0", user_id=1, status="pending")
db.add(v)
db.commit()
v_id = v.id

print(process_video_sync(v_id))
db.close()
