from fastapi import APIRouter, Depends, HTTPException, Body
from pydantic import BaseModel
from typing import Optional
from sqlalchemy.orm import Session
from app.database import SessionLocal
from app import models
from app.api.auth import get_current_user
from app.services.ai_adapter import (
    encrypt_api_key,
    OpenAICompatibleAdapter,
    AnthropicAdapter,
    GeminiAdapter,
)


router = APIRouter()


class AIConnectRequest(BaseModel):
    provider: str
    api_key: str
    model: Optional[str] = None
    endpoint: Optional[str] = None
    is_default: bool = False


class AITestRequest(BaseModel):
    provider: str
    api_key: str
    model: Optional[str] = None
    endpoint: Optional[str] = None


PROVIDERS = [
    {"value": "openai", "label": "OpenAI", "endpoint": "https://api.openai.com/v1"},
    {"value": "anthropic", "label": "Anthropic Claude", "endpoint": "https://api.anthropic.com/v1"},
    {"value": "gemini", "label": "Google Gemini", "endpoint": "https://generativelanguage.googleapis.com/v1"},
    {"value": "openrouter", "label": "OpenRouter", "endpoint": "https://openrouter.ai/api/v1"},
    {"value": "groq", "label": "Groq", "endpoint": "https://api.groq.com/v1"},
    {"value": "ollama", "label": "Ollama (Local)", "endpoint": "http://localhost:11434/v1"},
    {"value": "custom", "label": "Custom OpenAI-compatible", "endpoint": ""},
]


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.get("/providers")
async def list_providers():
    return PROVIDERS


@router.post("/connect")
async def connect_ai(
    request: AIConnectRequest,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # Encrypt API key before storage
    encrypted_key = encrypt_api_key(request.api_key)

    # If setting as default, unset other defaults for this user
    if request.is_default:
        db.query(models.AIConnection).filter(
            models.AIConnection.user_id == current_user.id,
            models.AIConnection.is_default == True,
        ).update({models.AIConnection.is_default: False})

    # Check if connection already exists for this provider
    existing = (
        db.query(models.AIConnection)
        .filter(
            models.AIConnection.user_id == current_user.id,
            models.AIConnection.provider == request.provider,
        )
        .first()
    )

    if existing:
        existing.api_key_encrypted = encrypted_key
        existing.model = request.model or "default"
        existing.endpoint = request.endpoint
        existing.is_default = request.is_default
        existing.is_connected = True
        db.commit()
        db.refresh(existing)
        conn_id = existing.id
    else:
        conn = models.AIConnection(
            user_id=current_user.id,
            provider=request.provider,
            model=request.model or "default",
            api_key_encrypted=encrypted_key,
            endpoint=request.endpoint,
            is_default=request.is_default,
            is_connected=True,
        )
        db.add(conn)
        db.commit()
        db.refresh(conn)
        conn_id = conn.id

    return {
        "id": conn_id,
        "provider": request.provider,
        "model": request.model or "default",
        "connected": True,
        "is_default": request.is_default,
        "message": "AI provider connected successfully. API key encrypted and stored.",
    }


@router.post("/test")
async def test_ai_connection(request: AITestRequest):
    provider = request.provider.lower()
    model = request.model or "default"
    endpoint = request.endpoint

    try:
        if provider == "anthropic":
            adapter = AnthropicAdapter(api_key=request.api_key, model=model, endpoint=endpoint)
        elif provider == "gemini":
            adapter = GeminiAdapter(api_key=request.api_key, model=model, endpoint=endpoint)
        else:
            adapter = OpenAICompatibleAdapter(api_key=request.api_key, model=model, endpoint=endpoint)

        import asyncio
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        result = loop.run_until_complete(adapter.test_connection())
        loop.close()

        if result.success:
            return {
                "connected": True,
                "provider": request.provider,
                "model": model,
                "message": "Connection test successful",
            }
        else:
            return {
                "connected": False,
                "provider": request.provider,
                "model": model,
                "error": result.error,
                "message": f"Connection test failed: {result.error}",
            }
    except Exception as e:
        return {
            "connected": False,
            "provider": request.provider,
            "model": model,
            "error": str(e),
            "message": f"Connection test failed: {str(e)}",
        }


@router.get("/status")
async def ai_status(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conn = (
        db.query(models.AIConnection)
        .filter(
            models.AIConnection.user_id == current_user.id,
            models.AIConnection.is_default == True,
        )
        .first()
    )
    if not conn or not conn.is_connected:
        return {"connected": False, "provider": None, "model": None}
    return {
        "connected": True,
        "provider": conn.provider,
        "model": conn.model,
    }
