from fastapi import FastAPI, HTTPException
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


# --- OAuth URL Endpoints ---
@app.get("/api/auth/google/url")
async def google_auth_url():
    """Get Google OAuth authorization URL."""
    GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "")
    if not GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=500, detail="Google OAuth not configured")
    FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")
    scope = "openid email profile"
    redirect_uri = f"{FRONTEND_URL}/auth/google/callback"
    auth_url = (
        f"https://accounts.google.com/o/oauth2/v2/auth"
        f"?client_id={GOOGLE_CLIENT_ID}"
        f"&redirect_uri={redirect_uri}"
        f"&response_type=code"
        f"&scope={scope}"
        f"&access_type=offline"
        f"&prompt=consent"
    )
    return {"auth_url": auth_url}


@app.get("/api/auth/github/url")
async def github_auth_url():
    """Get GitHub OAuth authorization URL."""
    GITHUB_CLIENT_ID = os.getenv("GITHUB_CLIENT_ID", "")
    if not GITHUB_CLIENT_ID:
        raise HTTPException(status_code=500, detail="GitHub OAuth not configured")
    FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")
    scope = "user:email"
    redirect_uri = f"{FRONTEND_URL}/auth/github/callback"
    auth_url = (
        f"https://github.com/login/oauth/authorize"
        f"?client_id={GITHUB_CLIENT_ID}"
        f"&redirect_uri={redirect_uri}"
        f"&scope={scope}"
    )
    return {"auth_url": auth_url}
