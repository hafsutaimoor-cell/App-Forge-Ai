from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from app.database import SessionLocal
from app import models
from app.api.auth import get_current_user
import os

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.get("")
async def list_downloads(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    builds = (
        db.query(models.Build)
        .filter(
            models.Build.owner_id == current_user.id,
            models.Build.status == "success",
        )
        .all()
    )
    return [
        {
            "id": b.build_id,
            "project": b.project.name if b.project else "Unknown",
            "framework": b.project.framework if b.project else "Unknown",
            "type": (b.build_type or "apk").upper(),
            "size": f"{b.file_size / 1024 / 1024:.1f} MB" if b.file_size else "—",
            "status": b.status,
            "date": b.created_at.isoformat() if b.created_at else "just now",
            "url": f"/api/downloads/{b.build_id}/file",
        }
        for b in builds
    ]


@router.get("/{build_id}/file")
async def download_file(
    build_id: str,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    build = (
        db.query(models.Build)
        .filter(
            models.Build.build_id == build_id,
            models.Build.owner_id == current_user.id,
        )
        .first()
    )
    if not build:
        raise HTTPException(status_code=404, detail="Build not found")
    if build.status != "success" or not build.output_path:
        raise HTTPException(status_code=400, detail="Build file not available")
    if not os.path.exists(build.output_path):
        raise HTTPException(status_code=404, detail="File not found on server")
    return FileResponse(
        path=build.output_path,
        filename=f"{build.build_id}.{build.build_type or 'apk'}",
        media_type="application/octet-stream",
    )
