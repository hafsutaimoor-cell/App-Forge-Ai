from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.orm import Session
from app.database import SessionLocal
from app import models
from app.api.auth import get_current_user
from app.services.qa_service import qa_service
from typing import List, Dict, Any
import asyncio

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/{build_id}/run")
async def run_qa_tests(
    build_id: str,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Run automated QA tests on a build."""
    build = (
        db.query(models.Build)
        .filter(models.Build.build_id == build_id, models.Build.owner_id == current_user.id)
        .first()
    )
    if not build:
        raise HTTPException(status_code=404, detail="Build not found")

    if build.status != "success":
        raise HTTPException(
            status_code=400,
            detail="Can only run QA on successful builds",
        )

    output_path = build.output_path
    result = asyncio.run(qa_service.run_qa_tests(build_id, output_path))

    # Save report to database
    tests_passed = sum(1 for t in result.tests if t.status == "passed")
    tests_total = len(result.tests)

    report = models.Report(
        report_id=result.report_id,
        build_id=build.id,
        status=result.status,
        tests_passed=tests_passed,
        tests_total=tests_total,
        duration=result.duration,
        risk_level=result.risk_level,
        evidence_path=result.evidence_path,
    )
    db.add(report)
    db.commit()
    db.refresh(report)

    return {
        "report_id": result.report_id,
        "build_id": build_id,
        "status": result.status,
        "tests_passed": tests_passed,
        "tests_total": tests_total,
        "duration": result.duration,
        "risk_level": result.risk_level,
        "tests": [
            {
                "id": t.id,
                "name": t.name,
                "status": t.status,
                "duration": t.duration,
                "error": t.error,
            }
            for t in result.tests
        ],
    }


@router.get("")
async def list_reports(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List all QA reports for the current user."""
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
    """Get a specific QA report."""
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

    # Also try to get detailed test data from qa_service
    qa_report = qa_service.get_report(report_id)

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
        "test_details": qa_report.get("tests", []) if qa_report else [],
    }
