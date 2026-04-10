# IanAILang

IanAILang is a multimodal, immersive AI-driven language learning tool designed for extracting and analyzing content from YouTube videos, podcasts, and web articles. It processes English inputs and generates structured study materials (vocabulary, patterns, mindmaps, summaries) through AI APIs.

## 🌟 Key Features

- **Multimodal Support**: Paste links from YouTube, podcasts, or web articles (e.g. BBC News).
- **Three Reading Modes**:
  - **Skim Mode**: Estimated reading time with a built-in countdown timer for focused reading.
  - **Intensive Mode**: Highlight text to fetch instant AI translations and categorize vocabulary into your notebook (Unknown, Important, For Writing).
  - **Review Mode**: View an AI-generated bilingual summary and a structural Mindmap (Mermaid syntax) after reading.
- **Bilingual Context**: Seamlessly toggle between English-only and English-Chinese bilingual paragraphs.
- **Privacy-First**: Runs entirely locally. No accounts required. Your study data and API keys are stored safely on your machine via SQLite.
- **Anti-Scraping Bypass**: Built-in logic using `yt-dlp` and `Invidious` APIs to bypass YouTube bot detection.

## 🛠️ Local Installation Guide (Windows & macOS)

### Prerequisites

- **Python 3.9+**
- **Node.js 18+**
- **FFmpeg** (Required by underlying media tools)

#### Installing FFmpeg
- **macOS**: `brew install ffmpeg`
- **Windows**: Use [Chocolatey](https://chocolatey.org/) (`choco install ffmpeg`) or download the executable from [gyan.dev](https://www.gyan.dev/ffmpeg/builds/) and add it to your System `PATH`.

### 1. Clone the Repository
```bash
git clone https://github.com/YOUR_USERNAME/IanAILang.git
cd IanAILang
```

### 2. Backend Setup (Python)

**For macOS/Linux:**
```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
```

**For Windows:**
```cmd
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
alembic upgrade head
```

**Configure Environment Variables:**
Copy the template file:
```bash
cp .env.example .env
```
Open `.env` and insert your API keys (e.g., `DEEPSEEK_API_KEY`). You can also configure this later via the Web UI Settings page.

**Start the Backend Server:**
```bash
uvicorn src.core.main:app --reload --port 8001
```

### 3. Frontend Setup (React/Vite)

Open a **new terminal window** in the project root:

```bash
npm install
npm run dev
```

### 4. Open in Browser
Visit `http://localhost:5173` to start learning!

## ⚙️ Configuration & Troubleshooting

- **YouTube Bot Detection (`Sign in to confirm...`)**:
  The backend attempts to read your local browser cookies (default: Chrome) to bypass YouTube blocks. If it fails on Windows or if you use a different browser, you can manually export your YouTube cookies to a `cookies.txt` file (using an extension like "Get cookies.txt LOCALLY") and point to it in the `.env` file:
  `YTDLP_COOKIES_FILE=C:\path\to\your\cookies.txt`

## 📄 License
MIT License
