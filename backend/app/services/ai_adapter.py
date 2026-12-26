import os
import json
import httpx
from typing import Optional, Dict, Any, List
from dataclasses import dataclass
from app import models
from app.database import SessionLocal
from cryptography.fernet import Fernet


@dataclass
class AIResponse:
    content: str
    model: str
    provider: str
    success: bool
    error: Optional[str] = None


# --- API Key Encryption ---
_ENCRYPTION_KEY = os.getenv("APPFORGE_ENCRYPTION_KEY")
if not _ENCRYPTION_KEY:
    # Generate a key if not set (in production, set this env var!)
    _ENCRYPTION_KEY = Fernet.generate_key().decode()
    print(f"WARNING: Generated temporary encryption key: {_ENCRYPTION_KEY}")
    print("Set APPFORGE_ENCRYPTION_KEY env var for production.")

_fernet = Fernet(_ENCRYPTION_KEY.encode() if isinstance(_ENCRYPTION_KEY, str) else _ENCRYPTION_KEY)


def encrypt_api_key(api_key: str) -> str:
    """Encrypt an API key for storage."""
    return _fernet.encrypt(api_key.encode()).decode()


def decrypt_api_key(encrypted_key: str) -> str:
    """Decrypt a stored API key."""
    return _fernet.decrypt(encrypted_key.encode()).decode()


class AIAdapter:
    """Base AI provider adapter."""

    def __init__(self, api_key: str, model: str, endpoint: Optional[str] = None):
        self.api_key = api_key
        self.model = model
        self.endpoint = endpoint

    async def generate(self, prompt: str, system_prompt: Optional[str] = None) -> AIResponse:
        raise NotImplementedError

    async def test_connection(self) -> AIResponse:
        raise NotImplementedError


class OpenAICompatibleAdapter(AIAdapter):
    """Adapter for OpenAI-compatible APIs (OpenAI, Groq, OpenRouter, Ollama, custom)."""

    async def generate(self, prompt: str, system_prompt: Optional[str] = None) -> AIResponse:
        url = self.endpoint or "https://api.openai.com/v1/chat/completions"
        messages = []
        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})
        messages.append({"role": "user", "content": prompt})

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }

        # Anthropic-style key format doesn't work with OpenAI-compatible endpoints
        if self.endpoint and "anthropic" in self.endpoint.lower():
            headers = {
                "x-api-key": self.api_key,
                "Content-Type": "application/json",
                "anthropic-version": "2023-06-01",
            }

        payload = {
            "model": self.model,
            "messages": messages,
            "temperature": 0.3,
            "max_tokens": 2000,
        }

        async with httpx.AsyncClient(timeout=60.0) as client:
            try:
                resp = await client.post(url, headers=headers, json=payload)
                
                # Check specific error codes
                if resp.status_code == 401:
                    return AIResponse(
                        content="",
                        model=self.model,
                        provider="openai-compatible",
                        success=False,
                        error="Invalid API key. Please check your API key.",
                    )
                if resp.status_code == 402:
                    return AIResponse(
                        content="",
                        model=self.model,
                        provider="openai-compatible",
                        success=False,
                        error="Insufficient quota. Your account has run out of credits.",
                    )
                if resp.status_code == 429:
                    return AIResponse(
                        content="",
                        model=self.model,
                        provider="openai-compatible",
                        success=False,
                        error="Rate limit exceeded. Please try again later or check your API provider quota.",
                    )
                
                resp.raise_for_status()
                data = resp.json()
                content = data["choices"][0]["message"]["content"]
                return AIResponse(
                    content=content,
                    model=self.model,
                    provider="openai-compatible",
                    success=True,
                )
            except httpx.HTTPStatusError as e:
                return AIResponse(
                    content="",
                    model=self.model,
                    provider="openai-compatible",
                    success=False,
                    error=f"API error (HTTP {e.response.status_code}): {e.response.text[:200]}",
                )
            except Exception as e:
                return AIResponse(
                    content="",
                    model=self.model,
                    provider="openai-compatible",
                    success=False,
                    error=str(e),
                )

    async def test_connection(self) -> AIResponse:
        return await self.generate("Hello", "You are a helpful assistant.")


class AnthropicAdapter(AIAdapter):
    """Adapter for Anthropic Claude."""

    async def generate(self, prompt: str, system_prompt: Optional[str] = None) -> AIResponse:
        url = self.endpoint or "https://api.anthropic.com/v1/messages"
        headers = {
            "x-api-key": self.api_key,
            "Content-Type": "application/json",
            "anthropic-version": "2023-06-01",
        }

        system = system_prompt or "You are a helpful assistant."
        messages = [{"role": "user", "content": prompt}]

        payload = {
            "model": self.model,
            "system": system,
            "messages": messages,
            "max_tokens": 2000,
            "temperature": 0.3,
        }

        async with httpx.AsyncClient(timeout=60.0) as client:
            try:
                resp = await client.post(url, headers=headers, json=payload)
                
                if resp.status_code == 401:
                    return AIResponse(
                        content="",
                        model=self.model,
                        provider="anthropic",
                        success=False,
                        error="Invalid API key. Please check your Anthropic API key.",
                    )
                if resp.status_code == 402:
                    return AIResponse(
                        content="",
                        model=self.model,
                        provider="anthropic",
                        success=False,
                        error="Insufficient quota. Your Anthropic account has run out of credits.",
                    )
                if resp.status_code == 429:
                    return AIResponse(
                        content="",
                        model=self.model,
                        provider="anthropic",
                        success=False,
                        error="Rate limit exceeded. Please try again later or check your Anthropic quota.",
                    )
                
                resp.raise_for_status()
                data = resp.json()
                content = data["content"][0]["text"]
                return AIResponse(
                    content=content,
                    model=self.model,
                    provider="anthropic",
                    success=True,
                )
            except httpx.HTTPStatusError as e:
                return AIResponse(
                    content="",
                    model=self.model,
                    provider="anthropic",
                    success=False,
                    error=f"API error (HTTP {e.response.status_code}): {e.response.text[:200]}",
                )
            except Exception as e:
                return AIResponse(
                    content="",
                    model=self.model,
                    provider="anthropic",
                    success=False,
                    error=str(e),
                )

    async def test_connection(self) -> AIResponse:
        return await self.generate("Hello", "You are a helpful assistant.")


class GeminiAdapter(AIAdapter):
    """Adapter for Google Gemini."""

    async def generate(self, prompt: str, system_prompt: Optional[str] = None) -> AIResponse:
        url = f"{self.endpoint or 'https://generativelanguage.googleapis.com/v1'}/models/{self.model}:generateContent?key={self.api_key}"

        contents = [{"parts": [{"text": prompt}]}]
        system_instruction = None
        if system_prompt:
            system_instruction = {"parts": [{"text": system_prompt}]}

        payload: Dict[str, Any] = {"contents": contents}
        if system_instruction:
            payload["system_instruction"] = system_instruction
        payload["generationConfig"] = {"temperature": 0.3, "maxOutputTokens": 2000}

        async with httpx.AsyncClient(timeout=60.0) as client:
            try:
                resp = await client.post(url, json=payload)
                
                if resp.status_code == 400:
                    # Gemini uses 400 for both invalid key and other errors
                    try:
                        error_data = resp.json()
                        error_msg = error_data.get("error", {}).get("message", "")
                        if "API key" in error_data.get("error", {}).get("message", ""):
                            return AIResponse(
                                content="",
                                model=self.model,
                                provider="gemini",
                                success=False,
                                error="Invalid API key. Please check your Google Gemini API key.",
                            )
                            return AIResponse(
                                content="",
                                model=self.model,
                                provider="gemini",
                                success=False,
                                error=f"Invalid API key: {error_data.get('error', {}).get('message', '')}",
                            )
                    except:
                        pass
                    return AIResponse(
                        content="",
                        model=self.model,
                        provider="gemini",
                        success=False,
                        error="Invalid API key or request error.",
                    )
                if resp.status_code == 403:
                    return AIResponse(
                        content="",
                        model=self.model,
                        provider="gemini",
                        success=False,
                        error="API key does not have permission to access this model.",
                    )
                if resp.status_code == 429:
                    return AIResponse(
                        content="",
                        model=self.model,
                        provider="gemini",
                        success=False,
                        error="Rate limit exceeded. Please try again later or check your Gemini quota.",
                    )
                
                resp.raise_for_status()
                data = resp.json()
                content = data["candidates"][0]["content"]["parts"][0]["text"]
                return AIResponse(
                    content=content,
                    model=self.model,
                    provider="gemini",
                    success=True,
                )
            except httpx.HTTPStatusError as e:
                return AIResponse(
                    content="",
                    model=self.model,
                    provider="gemini",
                    success=False,
                    error=f"API error (HTTP {e.response.status_code}): {e.response.text[:200]}",
                )
            except Exception as e:
                return AIResponse(
                    content="",
                    model=self.model,
                    provider="gemini",
                    success=False,
                    error=str(e),
                )

    async def test_connection(self) -> AIResponse:
        return await self.generate("Hello", "You are a helpful assistant.")


def get_ai_adapter(user_id: int = 1) -> Optional[AIAdapter]:
    """Get the user's default AI connection as an adapter."""
    db = SessionLocal()
    try:
        conn = (
            db.query(models.AIConnection)
            .filter(models.AIConnection.user_id == user_id, models.AIConnection.is_default == True)
            .first()
        )
        if not conn or not conn.is_connected:
            return None

        # Decrypt API key properly
        api_key = decrypt_api_key(conn.api_key_encrypted)

        provider = conn.provider.lower()
        model = conn.model
        endpoint = conn.endpoint

        if provider == "anthropic":
            return AnthropicAdapter(api_key=api_key, model=model, endpoint=endpoint)
        elif provider == "gemini":
            return GeminiAdapter(api_key=api_key, model=model, endpoint=endpoint)
        else:
            # OpenAI, Groq, OpenRouter, Ollama, custom - all OpenAI-compatible
            return OpenAICompatibleAdapter(api_key=api_key, model=model, endpoint=endpoint)
    finally:
        db.close()
