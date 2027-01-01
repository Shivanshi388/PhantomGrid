from fastapi import APIRouter, Depends, Query
from app.core.websocket_manager import broadcast_alert
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.auth import require_roles
from app.schemas.threat import (
    SecurityEventCreate,
    SecurityEventResponse,
    ThreatResponse,
)
from app.services.detection_service import (
    record_security_event,
    get_security_events,
    get_detected_threats,
)

router = APIRouter(prefix="/api/detection", tags=["Threat Detection"])


@router.post("/events", dependencies=[Depends(require_roles("Admin"))])
async def create_event(data: SecurityEventCreate, db: Session = Depends(get_db)):
    event, threat = record_security_event(db, data)

    if threat:
        await broadcast_alert({
            "type": "THREAT_DETECTED",
            "event": SecurityEventResponse.model_validate(event).model_dump(mode="json"),
            "threat": ThreatResponse.model_validate(threat).model_dump(mode="json"),
        })

    return {
        "success": True,
        "message": "Security event recorded",
        "event": SecurityEventResponse.model_validate(event),
        "threat": ThreatResponse.model_validate(threat) if threat else None,
    }


@router.get("/events", response_model=list[SecurityEventResponse], dependencies=[Depends(require_roles("Admin", "Analyst", "Auditor"))])
def list_events(
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),

):
    return get_security_events(db, limit)


@router.get("/threats", response_model=list[ThreatResponse], dependencies=[Depends(require_roles("Admin", "Analyst", "Auditor"))])
def list_threats(
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),

):
    return get_detected_threats(db, limit)

