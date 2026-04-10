from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .config import settings
from .api.routes import router as api_router
from .api.qa import router as qa_router
from .database import Base, engine
import os

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="IanAILang API",
    description="Multimodal language learning API",
    version="1.0.0",
)

# Configure CORS for deployment
origins_str = settings.CORS_ORIGINS or "http://localhost:5173,http://127.0.0.1:5173"
origins = [origin.strip() for origin in origins_str.split(",") if origin.strip()]
# Still allow * if explicitly requested or in dev mode for flexibility
if "*" in origins:
    origins = ["*"]
else:
    # Add common local dev ports to prevent CORS issues during local testing
    origins.extend(["http://localhost:5174", "http://127.0.0.1:5174", "http://localhost:5175"])

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix="/api")
app.include_router(qa_router, prefix="/api")

@app.get("/api/health")
async def health_check():
    return {"status": "ok"}
