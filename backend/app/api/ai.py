from fastapi import APIRouter, Depends, HTTPException, Body
from pydantic import BaseModel
from typing import Optional
from sqlalchemy.orm import Session
from app.database import SessionLocal
from app import models
from app.api.auth import get_current_user
from app.services.ai_adapter import (
    encrypt_api_key,
    decrypt_api_key,
    OpenAICompatibleAdapter,
    AnthropicAdapter,
    GeminiAdapter,
)
import httpx
import asyncio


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


async def test_ai_provider_api(provider: str, api_key: str, endpoint: Optional[str] = None, model: Optional[str] = None):
    """Actually call the AI provider API to verify the key works."""
    base_url = endpoint or {
        "openai": "https://api.openai.com/v1",
        "anthropic": "https://api.anthropic.com/v1",
        "gemini": "https://generativelanguage.googleapis.com/v1",
        "openrouter": "https://openrouter.ai/api/v1",
        "groq": "https://api.groq.com/v1",
        "ollama": "http://localhost:11434/v1",
    }.get(provider, "")

    async with httpx.AsyncClient(timeout=30.0) as client:
        try:
            if provider == "openai":
                resp = await client.get(f"{base_url}/models", headers={"Authorization": f"Bearer {api_key}"})
                if resp.status_code == 200:
                    return True, "Connection successful"
                elif resp.status_code == 401:
                    return False, "Invalid API key"
                else:
                    return False, f"API error: {resp.status_code}"

            elif provider == "anthropic":
                resp = await client.get(f"{base_url}/models", headers={
                    "x-api-key": api_key,
                    "anthropic-version": "2023-06-01",
                })
                if resp.status_code == 200:
                    return True, "Connection successful"
                elif resp.status_code == 401:
                    return False, "Invalid API key"
                else:
                    return False, f"API error: {resp.status_code}"

            elif provider == "gemini":
                # Gemini uses key in URL query param
                resp = await client.get(f"{base_url}/models?key={api_key}")
                if resp.status_code == 200:
                    return True, "Connection successful"
                elif resp.status_code == 400 or resp.status_code == 403:
                    return False, "Invalid API key"
                else:
                    return False, f"API error: {resp.status_code}"

            elif provider == "openrouter":
                # OpenRouter /models endpoint doesn't validate keys properly,
                # so test with chat completions instead
                resp = await client.post(f"{base_url}/chat/completions", headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                }, json={
                    "model": model or "openrouter/auto",
                    "messages": [{"role": "user", "content": "hi"}],
                    "max_tokens": 1,
                })
                if resp.status_code == 200:
                    return True, "Connection successful"
                elif resp.status_code == 401:
                    return False, "Invalid API key"
                else:
                    return False, f"API error: {resp.status_code}"

            elif provider == "groq":
                resp = await client.get(f"{base_url}/models", headers={"Authorization": f"Bearer {api_key}"})
                if resp.status_code == 200:
                    return True, "Connection successful"
                elif resp.status_code == 401:
                    return False, "Invalid API key"
                else:
                    return False, f"API error: {resp.status_code}"

            elif provider == "ollama":
                resp = await client.get(f"{base_url}/tags")
                if resp.status_code == 200:
                    return True, "Connection successful"
                else:
                    return False, f"Ollama server error: {resp.status_code}"

            elif provider == "custom":
                if not endpoint:
                    return False, "Custom endpoint URL is required"
                resp = await client.get(f"{endpoint}/models", headers={"Authorization": f"Bearer {api_key}"})
                if resp.status_code == 200:
                    return True, "Connection successful"
                elif resp.status_code == 401:
                    return False, "Invalid API key"
                else:
                    return False, f"API error: {resp.status_code}"

            else:
                return False, f"Unknown provider: {provider}"

        except httpx.ConnectError:
            return False, "Cannot connect to API server. Check your internet connection."
        except httpx.TimeoutException:
            return False, "Connection timed out. Server may be slow or down."
        except Exception as e:
            return False, f"Connection error: {str(e)}"


@router.get("/providers")
async def list_providers():
    return PROVIDERS


@router.post("/connect")
async def connect_ai(
    request: AIConnectRequest,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # FIRST: Test the API key by actually calling the provider
    is_valid, message = await test_ai_provider_api(
        request.provider,
        request.api_key,
        request.endpoint,
        request.model,
    )

    if not is_valid:
        raise HTTPException(status_code=400, detail=message)

    # Key is valid - encrypt and store
    encrypted_key = encrypt_api_key(request.api_key)

    if request.is_default:
        db.query(models.AIConnection).filter(
            models.AIConnection.user_id == current_user.id,
            models.AIConnection.is_default == True,
        ).update({models.AIConnection.is_default: False})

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
        "message": message,
    }


@router.post("/test")
async def test_ai_connection(request: AITestRequest):
    is_valid, message = await test_ai_provider_api(
        request.provider,
        request.api_key,
        request.endpoint,
        request.model,
    )

    return {
        "connected": is_valid,
        "provider": request.provider,
        "model": request.model or "default",
        "message": message,
        "error": None if is_valid else message,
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
