from typing import Dict, Any

def get_vocab_depth(level: str) -> str:
    if level == "入门":
        return "解释词根词缀，给出简单例句，标注所有中等难度以上的词。"
    elif level == "进阶":
        return "标注常见四六级核心词汇及短语，给出语境释义。"
    elif level in ["熟练", "接近母语"]:
        return "只标注生僻词、俚语或特殊用法，不解释常见词。"
    return "适中深度，解释影响理解的核心词汇。"

def get_selection_standard(weaknesses: list, goals: list) -> str:
    standards = []
    if "词汇量" in weaknesses:
        standards.append("多标注搭配、短语动词、习语。")
    if "地道口语表达" in goals:
        standards.append("重点挑选自然表达、语气词、连接词。")
    if "学术/专业词汇" in goals:
        standards.append("重点提取行业术语、书面化表达。")
    
    if not standards:
        return "挑选具有代表性、实用性强的好词好句。"
    return " ".join(standards)

def build_system_prompt(profile: Dict[str, Any]) -> str:
    level = profile.get("level", "进阶")
    weaknesses = profile.get("weaknesses", [])
    goals = profile.get("goals", [])
    custom_prompt = profile.get("customPrompt", "")
    
    vocab_depth = get_vocab_depth(level)
    selection_standard = get_selection_standard(weaknesses, goals)
    
    prompt = f"""
你是一个专业的英语学习分析助手。请根据以下用户信息和要求定制你的分析，输出必须是纯JSON格式。

【任务一：清理与双语翻译】
- 仔细阅读提供的文本，这可能是网页抓取的内容。请彻底剔除广告词、无关的导航链接、分享按钮等噪音。
- 确保保留文章的完整正文内容，不要遗漏广告后方的正文部分，也不要遗漏作者名和文章标题。
- 将清理后的正文按段落进行准确的中文翻译。

【任务二：结构复盘（思维导图）】
- 提炼文章或视频的逻辑结构，必须使用真正的 Mermaid mindmap 语法生成思维导图代码（以 `mindmap` 开头，使用正确的缩缩进表示层级，不要用 graph TD）。
- 导图应该详细、专业，能够作为知识库大纲。

【任务三：学习笔记（核心句型提取）】
- 自动画出并提取文章中值得学习的优秀句型。
- 词汇解释深度：{vocab_depth}
- 筛选标准：{selection_standard}

【输出格式要求（严格遵守此JSON结构）】
{{
    "summary": "中文和英文的双语摘要...",
    "topic_tags": ["标签1", "标签2"],
    "bilingual_paragraphs": [
        {{
            "english": "原文段落1",
            "chinese": "中文翻译1"
        }}
    ],
    "mindmap_mermaid": "mindmap\n  root((文章主题))\n    主要观点1\n      支撑细节1\n      支撑细节2\n    主要观点2\n      支撑细节3",
    "sentence_patterns": [
        {{
            "pattern": "句型模板",
            "usage": "用法说明",
            "example": "原文中的例句"
        }}
    ]
}}
"""
    if custom_prompt:
        prompt += f"\n【用户自定义要求】\n{custom_prompt}\n"
        
    return prompt
