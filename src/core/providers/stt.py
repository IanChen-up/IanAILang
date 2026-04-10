from abc import ABC, abstractmethod
from typing import List, Dict, Any
import openai

class STTProvider(ABC):
    @abstractmethod
    def transcribe(self, audio_file_path: str) -> List[Dict[str, Any]]:
        """
        Returns a list of dicts: [{"start": 0.0, "end": 2.5, "text": "Hello"}]
        """
        pass

class WhisperAPIProvider(STTProvider):
    def __init__(self, api_key: str):
        self.client = openai.OpenAI(api_key=api_key)

    def transcribe(self, audio_file_path: str) -> List[Dict[str, Any]]:
        with open(audio_file_path, "rb") as audio_file:
            transcript = self.client.audio.transcriptions.create(
                model="whisper-1",
                file=audio_file,
                response_format="verbose_json",
                timestamp_granularities=["segment"]
            )
            
        segments = []
        if hasattr(transcript, 'segments'):
            for seg in transcript.segments:
                segments.append({
                    "start": seg.get("start", 0),
                    "end": seg.get("end", 0),
                    "text": seg.get("text", "")
                })
        return segments

def get_stt_provider(provider_name: str, api_key: str) -> STTProvider:
    if provider_name == "whisper_api":
        return WhisperAPIProvider(api_key)
    else:
        raise ValueError(f"Unsupported STT provider: {provider_name}")
