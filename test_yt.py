from youtube_transcript_api import YouTubeTranscriptApi

try:
    api = YouTubeTranscriptApi()
    transcripts = api.list('dQw4w9WgXcQ')
    t = transcripts.find_transcript(['en'])
    res = t.fetch()
    print("Fetched", len(res), "lines")
except Exception as e:
    print(e)
