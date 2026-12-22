import os
import uuid
from datetime import datetime, timedelta
from typing import Optional, BinaryIO
from pathlib import Path
from abc import ABC, abstractmethod

try:
    import boto3
    from botocore.exceptions import ClientError
    BOTO3_AVAILABLE = True
except ImportError:
    BOTO3_AVAILABLE = False


class StorageAdapter(ABC):
    """Abstract storage adapter for build artifacts."""

    @abstractmethod
    def upload_file(self, file_path: str, object_key: str) -> str:
        """Upload a file and return a download URL."""
        pass

    @abstractmethod
    def download_file(self, object_key: str, destination: str) -> bool:
        """Download a file from storage."""
        pass

    @abstractmethod
    def delete_file(self, object_key: str) -> bool:
        """Delete a file from storage."""
        pass

    @abstractmethod
    def get_presigned_url(self, object_key: str, expiration: int = 3600) -> str:
        """Generate a presigned download URL."""
        pass

    @abstractmethod
    def file_exists(self, object_key: str) -> bool:
        """Check if a file exists in storage."""
        pass


class LocalStorageAdapter(StorageAdapter):
    """Local filesystem storage adapter (development/MVP)."""

    def __init__(self, base_path: str = "./storage"):
        self.base_path = Path(base_path)
        self.base_path.mkdir(parents=True, exist_ok=True)

    def _get_full_path(self, object_key: str) -> Path:
        # Prevent path traversal
        safe_key = object_key.replace("..", "").replace("/", "_")
        return self.base_path / safe_key

    def upload_file(self, file_path: str, object_key: str) -> str:
        src = Path(file_path)
        dst = self._get_full_path(object_key)
        dst.parent.mkdir(parents=True, exist_ok=True)
        dst.write_bytes(src.read_bytes())
        return f"local://{object_key}"

    def download_file(self, object_key: str, destination: str) -> bool:
        src = self._get_full_path(object_key)
        if not src.exists():
            return False
        Path(destination).write_bytes(src.read_bytes())
        return True

    def delete_file(self, object_key: str) -> bool:
        dst = self._get_full_path(object_key)
        if dst.exists():
            dst.unlink()
            return True
        return False

    def get_presigned_url(self, object_key: str, expiration: int = 3600) -> str:
        # Local storage returns a direct path reference
        return f"local://{object_key}"

    def file_exists(self, object_key: str) -> bool:
        return self._get_full_path(object_key).exists()


class S3StorageAdapter(StorageAdapter):
    """S3-compatible storage adapter (AWS S3, Cloudflare R2, MinIO)."""

    def __init__(
        self,
        bucket_name: str,
        endpoint_url: Optional[str] = None,
        access_key: Optional[str] = None,
        secret_key: Optional[str] = None,
        region: str = "us-east-1",
    ):
        if not BOTO3_AVAILABLE:
            raise ImportError("boto3 is required for S3 storage. Install with: pip install boto3")

        self.bucket_name = bucket_name
        self.s3_client = boto3.client(
            "s3",
            endpoint_url=endpoint_url,
            aws_access_key_id=access_key,
            aws_secret_access_key=secret_key,
            region_name=region,
        )

    def upload_file(self, file_path: str, object_key: str) -> str:
        self.s3_client.upload_file(file_path, self.bucket_name, object_key)
        return f"s3://{self.bucket_name}/{object_key}"

    def download_file(self, object_key: str, destination: str) -> bool:
        try:
            self.s3_client.download_file(self.bucket_name, object_key, destination)
            return True
        except ClientError:
            return False

    def delete_file(self, object_key: str) -> bool:
        try:
            self.s3_client.delete_object(Bucket=self.bucket_name, Key=object_key)
            return True
        except ClientError:
            return False

    def get_presigned_url(self, object_key: str, expiration: int = 3600) -> str:
        try:
            url = self.s3_client.generate_presigned_url(
                "get_object",
                Params={"Bucket": self.bucket_name, "Key": object_key},
                ExpiresIn=expiration,
            )
            return url
        except ClientError:
            return f"s3://{self.bucket_name}/{object_key}"

    def file_exists(self, object_key: str) -> bool:
        try:
            self.s3_client.head_object(Bucket=self.bucket_name, Key=object_key)
            return True
        except ClientError:
            return False


def get_storage_adapter() -> StorageAdapter:
    """Factory function to create the appropriate storage adapter."""
    storage_type = os.getenv("STORAGE_TYPE", "local").lower()

    if storage_type == "s3":
        return S3StorageAdapter(
            bucket_name=os.getenv("S3_BUCKET_NAME", "appforge-builds"),
            endpoint_url=os.getenv("S3_ENDPOINT_URL"),
            access_key=os.getenv("S3_ACCESS_KEY"),
            secret_key=os.getenv("S3_SECRET_KEY"),
            region=os.getenv("S3_REGION", "us-east-1"),
        )
    else:
        return LocalStorageAdapter(
            base_path=os.getenv("STORAGE_BASE_PATH", "./storage")
        )
