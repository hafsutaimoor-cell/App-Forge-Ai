from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import SessionLocal
from app import models
from app.api.auth import get_current_user

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.get("")
async def list_reports(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    reports = (
        db.query(models.Report)
        .join(models.Build)
        .filter(models.Build.owner_id == current_user.id)
        .all()
    )
    return [
        {
            "id": r.report_id,
            "project": r.build.project.name if r.build and r.build.project else "Unknown",
            "build": r.build.build_id if r.build else "Unknown",
            "status": r.status or "passed",
            "tests": f"{r.tests_passed}/{r.tests_total}" if r.tests_total else "0/0",
            "duration": r.duration or "—",
            "risk": r.risk_level or "low",
            "date": r.created_at.isoformat() if r.created_at else "just now",
        }
        for r in reports
    ]


@router.get("/{report_id}")
async def get_report(
    report_id: str,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    report = (
        db.query(models.Report)
        .join(models.Build)
        .filter(
            models.Report.report_id == report_id,
            models.Build.owner_id == current_user.id,
        )
        .first()
    )
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return {
        "id": report.report_id,
        "build_id": report.build.build_id if report.build else "Unknown",
        "project": report.build.project.name if report.build and report.build.project else "Unknown",
        "status": report.status or "passed",
        "tests_passed": report.tests_passed,
        "tests_total": report.tests_total,
        "duration": report.duration or "—",
        "risk_level": report.risk_level or "low",
        "evidence_path": report.evidence_path,
        "date": report.created_at.isoformat() if report.created_at else "just now",
    }
