from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api import auth, projects, builds, ai, reports, downloads, ai_fix, qa
from app.middleware.rate_limit import RateLimitMiddleware
from app.services.storage import get_storage_adapter
import os

app = FastAPI(title="AppForge AI", version="1.0.0")

# --- CORS ---
allowed_origins = os.getenv(
    "ALLOWED_ORIGINS",
    "http://localhost:3000,http://127.0.0.1:3000",
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

# --- Rate Limiting ---
app.add_middleware(RateLimitMiddleware, calls=100, period=60)

# --- Storage Adapter ---
app.state.storage = get_storage_adapter()

# --- API Routers ---
app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(projects.router, prefix="/api/projects", tags=["projects"])
app.include_router(builds.router, prefix="/api/builds", tags=["builds"])
app.include_router(ai.router, prefix="/api/ai", tags=["ai"])
app.include_router(reports.router, prefix="/api/reports", tags=["reports"])
app.include_router(downloads.router, prefix="/api/downloads", tags=["downloads"])
app.include_router(ai_fix.router, prefix="/api/ai-fix", tags=["ai-fix"])
app.include_router(qa.router, prefix="/api/qa", tags=["qa"])


@app.get("/")
async def root():
    return {"message": "AppForge AI API", "status": "running"}


@app.get("/api/health")
async def health():
    return {"status": "healthy"}
