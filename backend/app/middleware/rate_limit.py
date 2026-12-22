import time
import os
from collections import defaultdict
from typing import Callable
from fastapi import Request, HTTPException, status
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response

try:
    import redis
    REDIS_AVAILABLE = True
except ImportError:
    REDIS_AVAILABLE = False

# In-memory fallback for development (without Redis)
_rate_limit_store: dict = {}


class RateLimitMiddleware(BaseHTTPMiddleware):
    """Rate limiting middleware using Redis with in-memory fallback."""

    def __init__(self, app, calls: int = 100, period: int = 60):
        super().__init__(app)
        self.calls = calls
        self.period = period
        self.redis_client = None

        if REDIS_AVAILABLE:
            redis_url = os.getenv("REDIS_URL", "redis://localhost:6379/0")
            try:
                self.redis_client = redis.Redis.from_url(redis_url, decode_responses=True)
                self.redis_client.ping()
            except Exception:
                self.redis_client = None

    def _get_client_id(self, request: Request) -> str:
        """Get client identifier from request."""
        forwarded = request.headers.get("X-Forwarded-For")
        if forwarded:
            return forwarded.split(",")[0].strip()
        return request.client.host if request.client else "unknown"

    def _check_rate_limit_redis(self, key: str) -> bool:
        """Check rate limit using Redis."""
        if not self.redis_client:
            return self._check_rate_limit_memory(key)

        try:
            current = self.redis_client.get(key)
            if current is None:
                self.redis_client.setex(key, self.period, 1)
                return True

            current_int = int(current)
            if current_int >= self.calls:
                return False

            self.redis_client.incr(key)
            return True
        except Exception:
            return self._check_rate_limit_memory(key)

    def _check_rate_limit_memory(self, key: str) -> bool:
        """Check rate limit using in-memory store (fallback)."""
        now = time.time()
        window_start = now - self.period

        if key not in _rate_limit_store:
            _rate_limit_store[key] = []

        # Clean old entries
        _rate_limit_store[key] = [
            t for t in _rate_limit_store[key] if t > window_start
        ]

        if len(_rate_limit_store[key]) >= self.calls:
            return False

        _rate_limit_store[key].append(now)
        return True

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        # Skip rate limiting for health checks
        if request.url.path in ["/", "/api/health"]:
            return await call_next(request)

        client_id = self._get_client_id(request)
        path = request.url.path
        key = f"rate_limit:{client_id}:{path}"

        if not self._check_rate_limit_redis(key):
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Rate limit exceeded. Try again later.",
                headers={"Retry-After": str(self.period)},
            )

        return await call_next(request)
