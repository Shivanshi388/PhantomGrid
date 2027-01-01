from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.auth import require_roles
from app.schemas.report import ReportRequest, ReportResponse
from app.schemas.statistics import ReportStatistics
from app.services.report_service import (
    create_security_report,
    get_all_reports,
    get_report_by_id,
    get_report_statistics
)

router = APIRouter(prefix="/reports", tags=["AI Security Reports"])


@router.post(
    "/generate",
    response_model=ReportResponse,
    summary="Generate and save an AI-powered security report",
    dependencies=[Depends(require_roles("Admin", "Analyst"))]
)
async def generate_security_report(
    request: ReportRequest,
    db: Session = Depends(get_db)
):
    try:
        return await create_security_report(request, db)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="Unable to generate and save security report."
        ) from exc


@router.get(
    "",
    response_model=list[ReportResponse],
    summary="Retrieve filtered and paginated security reports",
    dependencies=[Depends(require_roles("Admin", "Analyst", "Auditor"))]
)
def list_security_reports(
    threat_level: Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"] | None = None,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=100),
    db: Session = Depends(get_db)
):
    return get_all_reports(
        db=db,
        threat_level=threat_level,
        skip=skip,
        limit=limit
    )


@router.get(
    "/statistics",
    response_model=ReportStatistics,
    summary="Retrieve security report dashboard statistics",
    dependencies=[Depends(require_roles("Admin", "Analyst", "Auditor"))]
)
def report_statistics(db: Session = Depends(get_db)):
    return get_report_statistics(db)


@router.get(
    "/{report_id}",
    response_model=ReportResponse,
    summary="Retrieve a security report by ID",
    dependencies=[Depends(require_roles("Admin", "Analyst", "Auditor"))]
)
def retrieve_security_report(
    report_id: int,
    db: Session = Depends(get_db)
):
    report = get_report_by_id(report_id, db)

    if report is None:
        raise HTTPException(
            status_code=404,
            detail=f"Security report with ID {report_id} not found."
        )

    return report
