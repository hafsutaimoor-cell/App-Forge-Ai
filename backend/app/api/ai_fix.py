from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.orm import Session
from app.database import SessionLocal
from app import models
from app.api.auth import get_current_user
from app.services.ai_fix import ai_fix_service, AIFixResult
from typing import List, Dict, Any

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/{build_id}/analyze")
async def analyze_build(
    build_id: str,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Analyze build error and propose AI fixes."""
    # Verify build ownership
    build = (
        db.query(models.Build)
        .filter(models.Build.build_id == build_id, models.Build.owner_id == current_user.id)
        .first()
    )
    if not build:
        raise HTTPException(status_code=404, detail="Build not found")

    result = ai_fix_service.analyze_build_error(build_id, user_id=current_user.id)
    return result


@router.post("/{build_id}/apply")
async def apply_patches(
    build_id: str,
    patches: List[Dict[str, Any]] = Body(...),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Apply approved AI patches to the project."""
    # Verify build ownership
    build = (
        db.query(models.Build)
        .filter(models.Build.build_id == build_id, models.Build.owner_id == current_user.id)
        .first()
    )
    if not build:
        raise HTTPException(status_code=404, detail="Build not found")

    result = ai_fix_service.apply_patches(build_id, patches, user_id=current_user.id)
    return result


@router.post("/{build_id}/rollback")
async def rollback_patches(
    build_id: str,
    snapshot_dir: str = Body(..., embed=True),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Rollback applied patches by restoring from snapshot."""
    # Verify build ownership
    build = (
        db.query(models.Build)
        .filter(models.Build.build_id == build_id, models.Build.owner_id == current_user.id)
        .first()
    )
    if not build:
        raise HTTPException(status_code=404, detail="Build not found")

    result = ai_fix_service.rollback(build_id, snapshot_dir, user_id=current_user.id)
    return result


@router.post("/{build_id}/rebuild")
async def rebuild_after_fix(
    build_id: str,
    build_type: str = Body("apk", embed=True),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Rebuild project after patches have been applied."""
    # Verify build ownership
    build = (
        db.query(models.Build)
        .filter(models.Build.build_id == build_id, models.Build.owner_id == current_user.id)
        .first()
    )
    if not build:
        raise HTTPException(status_code=404, detail="Build not found")

    result = ai_fix_service.rebuild_after_fix(build_id, build_type, user_id=current_user.id)
    return result
