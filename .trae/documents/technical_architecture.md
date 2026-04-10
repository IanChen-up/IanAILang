# YouTube 英语学习助手 - 技术架构文档

## 1. 技术栈
- **前端**：React + Tailwind CSS (移动端优先，响应式)
- **后端**：Python FastAPI
- **数据库**：PostgreSQL + Redis
- **任务队列**：Celery + Redis
- **部署**：Docker Compose 一键启动

## 2. 目录结构
```
src/
├── core/          # 通用业务逻辑
│   ├── providers/ # LLM / STT Provider 抽象层
│   └── prompt_builder.py  # 个性化 Prompt 构建
├── web/           # 网页端 (React)
└── mobile/        # 二期 React Native
```

## 3. 核心设计
### 3.1 LLM / STT 可插拔设计
统一抽象接口，新增 Provider 只加配置，不改核心逻辑：
- `LLM_PROVIDERS`: DeepSeek, Qwen, Kimi, OpenAI 等。
- `STT_PROVIDERS`: Whisper API, 本地 Whisper, Google STT 等。

### 3.2 数据库与配置
- 数据库变更：Alembic 管理 migration。
- API Key 管理：AES-256 加密存储，设置页独立配置，环境变量 `.env.example`，严禁硬编码。

### 3.3 部署与开源准备
- `docker-compose.yml` 本地一键启动。
- `README.md` 项目介绍与快速部署指南。
- 文档注明 yt-dlp cookie 注入方案防反爬。