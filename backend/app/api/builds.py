from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from app.database import SessionLocal
from app import models
from app.api.auth import get_current_user
from app.services.build_worker import build_worker, BuildResult
import uuid
from datetime import datetime

router = APIRouter()

# In-memory build job tracking (for MVP; production would use Redis + BullMQ)
build_jobs: dict = {}


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def run_build_job(build_id: str, project_id: int, build_type: str, zip_path: str, user_id: int):
    """Background task to run Android build."""
    db = SessionLocal()
    try:
        project = (
            db.query(models.Project)
            .filter(models.Project.id == project_id, models.Project.owner_id == user_id)
            .first()
        )
        if not project:
            return

        # Update status to running
        build = (
            db.query(models.Build)
            .filter(models.Build.build_id == build_id, models.Build.owner_id == user_id)
            .first()
        )
        if build:
            build.status = "running"
            db.commit()

        # Extract project
        project_path = build_worker.extract_project(zip_path, project_id)

        # Detect framework
        framework = build_worker.detect_framework(project_path)
        project.framework = framework
        db.commit()

        # Run build
        result: BuildResult = build_worker.run_build(project_path, build_type, build_id)

        # Update build record
        build = (
            db.query(models.Build)
            .filter(models.Build.build_id == build_id, models.Build.owner_id == user_id)
            .first()
        )
        if build:
            build.status = result.status
            build.output_path = result.output_path
            build.file_size = result.file_size
            build.logs = result.logs
            build.duration = result.duration
            build.completed_at = (
                datetime.fromisoformat(result.completed_at) if result.completed_at else None
            )
            db.commit()

        build_jobs[build_id] = {
            "status": result.status,
            "logs": result.logs,
            "output_path": result.output_path,
            "error": result.error,
        }
    except Exception as e:
        build_jobs[build_id] = {"status": "failed", "error": str(e), "logs": str(e)}
        build = (
            db.query(models.Build)
            .filter(models.Build.build_id == build_id, models.Build.owner_id == user_id)
            .first()
        )
        if build:
            build.status = "failed"
            build.logs = str(e)
            db.commit()
    finally:
        db.close()


@router.get("")
async def list_builds(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    builds = (
        db.query(models.Build)
        .filter(models.Build.owner_id == current_user.id)
        .all()
    )
    return [
        {
            "id": b.build_id,
            "project": b.project.name if b.project else "Unknown",
            "framework": b.project.framework if b.project else "Unknown",
            "status": b.status,
            "output": b.build_type.upper() if b.build_type else "APK",
            "size": f"{b.file_size / 1024 / 1024:.1f} MB" if b.file_size else "—",
            "duration": b.duration or "—",
            "date": b.created_at.isoformat() if b.created_at else "just now",
            "logs": b.logs[:500] if b.logs else "",
        }
        for b in builds
    ]


from pydantic import BaseModel

class BuildCreateRequest(BaseModel):
    project_id: int
    build_type: str = "apk"


@router.post("")
async def create_build(
    request: BuildCreateRequest,
    background_tasks: BackgroundTasks,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project_id = request.project_id
    build_type = request.build_type
    project = (
        db.query(models.Project)
        .filter(models.Project.id == project_id, models.Project.owner_id == current_user.id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    build_id = f"BLD-{uuid.uuid4().hex[:4].upper()}"
    build = models.Build(
        build_id=build_id,
        project_id=project_id,
        build_type=build_type,
        status="pending",
        owner_id=current_user.id,
    )
    db.add(build)
    db.commit()
    db.refresh(build)

    build_jobs[build_id] = {"status": "pending", "logs": "Build queued..."}

    if project.zip_path:
        background_tasks.add_task(
            run_build_job, build_id, project_id, build_type, project.zip_path, current_user.id
        )

    return {"build_id": build_id, "status": "pending", "message": "Build queued"}


@router.get("/{build_id}")
async def get_build(
    build_id: str,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    build = (
        db.query(models.Build)
        .filter(models.Build.build_id == build_id, models.Build.owner_id == current_user.id)
        .first()
    )
    if not build:
        raise HTTPException(status_code=404, detail="Build not found")
    job = build_jobs.get(build_id, {})
    return {
        "id": build.build_id,
        "status": build.status,
        "logs": build.logs,
        "output_path": build.output_path,
        "file_size": build.file_size,
        "duration": build.duration,
        "error": job.get("error"),
        "framework": build.project.framework if build.project else "unknown",
    }


@router.post("/{build_id}/diagnose")
async def diagnose_build(
    build_id: str,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """AI-powered build diagnostics - returns error analysis and suggestions."""
    build = (
        db.query(models.Build)
        .filter(models.Build.build_id == build_id, models.Build.owner_id == current_user.id)
        .first()
    )
    if not build:
        raise HTTPException(status_code=404, detail="Build not found")

    logs = build.logs or ""
    framework = build.project.framework if build.project else "unknown"

    if build.status == "success":
        return {
            "status": "success",
            "message": "Build succeeded - no diagnostics needed",
            "suggestions": [],
        }

    suggestions = build_worker.get_diagnostic_suggestions(logs, framework)
    error = build_worker.extract_build_error(logs)

    return {
        "status": build.status,
        "error": error,
        "framework": framework,
        "suggestions": suggestions,
        "logs_tail": "\n".join(logs.split("\n")[-30:]) if logs else "",
    }
