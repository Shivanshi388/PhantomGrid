from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.services.report_service import generate_report

router = APIRouter(prefix="/api/reports", tags=["Security Reports"])


@router.get("/summary")
def get_security_report(
    days: int = Query(default=7, ge=1, le=365),
    db: Session = Depends(get_db),
):
    return generate_report(db, days)
