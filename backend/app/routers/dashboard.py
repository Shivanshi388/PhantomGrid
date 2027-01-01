from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.auth import require_roles
from app.deception.session_tracker import list_sessions, record_session_activity
from app.services.dashboard_service import get_dashboard_stats

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("/stats", dependencies=[Depends(require_roles("Admin", "Analyst", "Auditor"))])
def dashboard_stats(db: Session = Depends(get_db)):
    return {
        "success": True,
        "stats": get_dashboard_stats(db),
    }


@router.get("/sessions", dependencies=[Depends(require_roles("Admin", "Analyst", "Auditor"))])
def dashboard_sessions(
    status: str | None = Query(default=None, pattern="(?i)^(ACTIVE|DIVERTED)$"),
    limit: int = Query(default=100, ge=1, le=200),
    db: Session = Depends(get_db),
):
    sessions = list_sessions(db, status, limit)

    return {
        "success": True,
        "sessions": [
            {
                "id": item.id,
                "source_ip": item.source_ip,
                "user_agent": item.user_agent,
                "status": item.status,
                "activity_count": item.activity_count,
                "started_at": item.started_at,
                "last_activity": item.last_activity,
            }
            for item in sessions
        ],
    }


@router.post("/sessions/{session_id}/activity", dependencies=[Depends(require_roles("Admin", "Analyst"))])
def update_session_activity(
    session_id: int,
    db: Session = Depends(get_db),
):
    item = record_session_activity(
        db,
        session_id,
        "DASHBOARD_ACTIVITY_UPDATE",
        f"/api/dashboard/sessions/{session_id}/activity",
    )

    if not item:
        raise HTTPException(status_code=404, detail="Session not found")

    return {
        "success": True,
        "message": "Session activity updated",
        "session_id": item.id,
        "activity_count": item.activity_count,
        "last_activity": item.last_activity,
    }
