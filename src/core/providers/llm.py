from abc import ABC, abstractmethod
from typing import Dict, Any
import openai
import json

class LLMProvider(ABC):
    @abstractmethod
    def analyze_transcript(self, system_prompt: str, transcript_text: str) -> Dict[str, Any]:
        pass

class OpenAICompatibleProvider(LLMProvider):
    def __init__(self, api_key: str, base_url: str, model: str):
        self.client = openai.OpenAI(api_key=api_key, base_url=base_url)
        self.model = model

    def analyze_transcript(self, system_prompt: str, transcript_text: str) -> Dict[str, Any]:
        response = self.client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": f"请分析以下转录文本：\n\n{transcript_text}"}
            ],
            # Remove response_format strict json_object as some providers like deepseek don't support it well on v1 
            # and might return raw json wrapped in markdown block
            temperature=0.3
        )
        content = response.choices[0].message.content
        
        # Clean markdown code block if present
        if content.startswith("```json"):
            content = content[7:]
        if content.startswith("```"):
            content = content[3:]
        if content.endswith("```"):
            content = content[:-3]
            
        return json.loads(content.strip())

def get_llm_provider(provider_name: str, api_key: str, custom_base_url: str = "") -> LLMProvider:
    # Providers config can be mapped based on the PRD
    providers = {
        "deepseek": {"base_url": "https://api.deepseek.com", "model": "deepseek-chat"},
        "qwen": {"base_url": "https://dashscope.aliyuncs.com/compatible-mode/v1", "model": "qwen-max"},
        "kimi": {"base_url": "https://api.moonshot.cn/v1", "model": "moonshot-v1-8k"},
        "openai": {"base_url": "https://api.openai.com/v1", "model": "gpt-4-turbo-preview"},
        "custom": {"base_url": custom_base_url, "model": "gpt-3.5-turbo"}
    }
    
    if provider_name not in providers:
        config = {"base_url": custom_base_url or "https://api.openai.com/v1", "model": "gpt-3.5-turbo"}
    else:
        config = providers[provider_name]
        
    final_base_url = custom_base_url if custom_base_url else config["base_url"]
    return OpenAICompatibleProvider(api_key=api_key, base_url=final_base_url, model=config["model"])
