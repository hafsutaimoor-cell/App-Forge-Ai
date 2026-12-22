import json
import uuid
import time
from typing import Optional, Dict, Any, Callable
from datetime import datetime
from pathlib import Path

try:
    import redis
    REDIS_AVAILABLE = True
except ImportError:
    REDIS_AVAILABLE = False


class JobStatus:
    PENDING = "pending"
    RUNNING = "running"
    SUCCESS = "success"
    FAILED = "failed"


class BuildJobQueue:
    """Redis-based build job queue with persistent job tracking."""

    def __init__(self, redis_url: Optional[str] = None):
        self.redis_client = None
        self.redis_url = redis_url or os_getenv("REDIS_URL", "redis://localhost:6379/0")

        if REDIS_AVAILABLE:
            try:
                self.redis_client = redis.Redis.from_url(self.redis_url, decode_responses=True)
                self.redis_client.ping()
            except Exception:
                self.redis_client = None

        # In-memory fallback
        self._jobs: dict = {}
        self._queue: list = []

    def enqueue(self, job_data: Dict[str, Any]) -> str:
        """Add a build job to the queue."""
        job_id = job_data.get("build_id") or f"BLD-{uuid.uuid4().hex[:4].upper()}"

        job = {
            "id": job_id,
            "project_id": job_data.get("project_id"),
            "build_type": job_data.get("build_type", "apk"),
            "zip_path": job_data.get("zip_path"),
            "user_id": job_data.get("user_id", 1),
            "status": JobStatus.PENDING,
            "created_at": datetime.utcnow().isoformat(),
            "started_at": None,
            "completed_at": None,
            "logs": "",
            "output_path": None,
            "file_size": None,
            "error": None,
        }

        if self.redis_client:
            try:
                # Store job details
                self.redis_client.hset(f"job:{job_id}", mapping={
                    k: json.dumps(v) if not isinstance(v, str) else v
                    for k, v in job.items()
                })
                # Add to queue
                self.redis_client.rpush("build_queue", job_id)
                # Set expiration (7 days)
                self.redis_client.expire(f"job:{job_id}", 7 * 24 * 3600)
            except Exception:
                pass
        else:
            self._jobs[job_id] = job
            self._queue.append(job_id)

        return job_id

    def dequeue(self) -> Optional[Dict[str, Any]]:
        """Get the next job from the queue."""
        if self.redis_client:
            try:
                job_id = self.redis_client.lpop("build_queue")
                if job_id:
                    raw = self.redis_client.hgetall(f"job:{job_id}")
                    if raw:
                        return {k: v for k, v in raw.items()}
            except Exception:
                pass
        else:
            if self._queue:
                job_id = self._queue.pop(0)
                return self._jobs.get(job_id)

        return None

    def get_job(self, job_id: str) -> Optional[Dict[str, Any]]:
        """Get job details by ID."""
        if self.redis_client:
            try:
                raw = self.redis_client.hgetall(f"job:{job_id}")
                if raw:
                    return {k: v for k, v in raw.items()}
            except Exception:
                pass
        else:
            return self._jobs.get(job_id)

        return None

    def update_job(self, job_id: str, updates: Dict[str, Any]) -> bool:
        """Update job fields."""
        if self.redis_client:
            try:
                mapping = {}
                for k, v in updates.items():
                    if isinstance(v, (dict, list)):
                        mapping[k] = json.dumps(v)
                    else:
                        mapping[k] = str(v)
                self.redis_client.hset(f"job:{job_id}", mapping=mapping)
                return True
            except Exception:
                return False
        else:
            if job_id in self._jobs:
                self._jobs[job_id].update(updates)
                return True
            return False

    def set_job_status(self, job_id: str, status: str, **kwargs) -> bool:
        """Update job status with additional fields."""
        updates = {"status": status}
        if status == JobStatus.RUNNING:
            updates["started_at"] = datetime.utcnow().isoformat()
        if status in [JobStatus.SUCCESS, JobStatus.FAILED]:
            updates["completed_at"] = datetime.utcnow().isoformat()
        updates.update(kwargs)
        return self.update_job(job_id, updates)

    def list_jobs(self, user_id: Optional[int] = None, limit: int = 50) -> list:
        """List jobs, optionally filtered by user."""
        jobs = []

        if self.redis_client:
            try:
                keys = self.redis_client.keys("job:*")
                for key in keys[:limit]:
                    raw = self.redis_client.hgetall(key)
                    if raw:
                        job = {k: v for k, v in raw.items()}
                        if user_id is None or int(job.get("user_id", 0)) == user_id:
                            jobs.append(job)
            except Exception:
                pass
        else:
            for job in self._jobs.values():
                if user_id is None or job.get("user_id") == user_id:
                    jobs.append(job)

        # Sort by created_at descending
        jobs.sort(key=lambda j: j.get("created_at", ""), reverse=True)
        return jobs[:limit]


# Global queue instance
build_queue = BuildJobQueue()


def os_getenv(key: str, default: str = "") -> str:
    """Get environment variable."""
    import os
    return os.getenv(key, default)
