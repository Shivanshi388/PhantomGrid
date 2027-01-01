from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field
from typing import Literal
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.auth import require_roles
from app.core.config import settings
from app.models.session import Session as AttackerSession
from app.deception.session_tracker import record_session_activity
from app.core.websocket_manager import broadcast_alert
from app.services.decoy_service import create_decoy_key, list_decoy_keys, record_decoy_access, deactivate_decoy_key
from app.services.diversion_service import divert_session
from app.deception.fake_admin import get_fake_admin_dashboard

router = APIRouter(prefix="/api/decoy", tags=["Decoy System"])


class DecoyKeyCreate(BaseModel):
    label: str | None = Field(default=None, max_length=100)


class DecoyAccessRequest(BaseModel):
    token: str = Field(min_length=20, max_length=200)


class FakeSiteActivity(BaseModel):
    event_type: Literal[
        "HOMEPAGE_VIEW",
        "LOGIN_PAGE_VIEW",
        "ADMIN_PAGE_VIEW"
    ]


@router.post("/keys")
def generate_key(data: DecoyKeyCreate, db: Session = Depends(get_db), admin: bool = Depends(require_roles("Admin"))):
    return {"success": True, "key": create_decoy_key(db, data.label)}


@router.get("/keys")
def get_keys(db: Session = Depends(get_db), admin: bool = Depends(require_roles("Admin"))):
    keys = list_decoy_keys(db)
    return {
        "success": True,
        "keys": [
            {
                "id": key.id,
                "label": key.label,
                "decoy_type": key.decoy_type,
                "is_active": key.is_active,
                "created_at": key.created_at,
            }
            for key in keys
        ],
    }


@router.post("/keys/{key_id}/deactivate")
def deactivate_key(
    key_id: int,
    db: Session = Depends(get_db),
    admin: bool = Depends(require_roles("Admin")),
):
    key = deactivate_decoy_key(db, key_id)

    if not key:
        raise HTTPException(status_code=404, detail="Active decoy key not found")

    return {
        "success": True,
        "message": "Decoy key deactivated",
        "key_id": key.id,
        "is_active": key.is_active,
    }


@router.post("/access")
async def detect_access(
    data: DecoyAccessRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db)
):
    source_ip = request.client.host if request.client else "unknown"
    result = record_decoy_access(
        db, data.token, source_ip, request.headers.get("user-agent")
    )
    if not result:
        raise HTTPException(status_code=404, detail="Decoy token not recognized")
    session_token = result.pop("session_token")
    response.set_cookie(
        key="phantomgrid_session",
        value=session_token,
        max_age=3600,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite="strict",
        path="/api/decoy/activity",
    )
    diversion = divert_session(db, result['session_id'])

    await broadcast_alert({
        "type": "DECOY_ACCESS_DETECTED",
        "data": result,
        "source_ip": source_ip,
    })

    return {
        "success": True,
        "message": "Decoy access detected and recorded",
        **result,
        "diversion": diversion,
    }




@router.post("/activity")
def track_fake_site_activity(
    data: FakeSiteActivity,
    request: Request,
    db: Session = Depends(get_db)
):
    session_token = request.cookies.get("phantomgrid_session")

    if not session_token:
        raise HTTPException(
            status_code=401,
            detail="Fake-site session required"
        )

    attacker_session = db.query(AttackerSession).filter(
        AttackerSession.session_token == session_token
    ).first()

    if not attacker_session or attacker_session.status != "DIVERTED":
        raise HTTPException(
            status_code=401,
            detail="Invalid fake-site session"
        )

    updated = record_session_activity(
        db,
        attacker_session.id,
        data.event_type,
        request.url.path,
    )

    return {
        "success": True,
        "event_type": data.event_type,
        "activity_count": updated.activity_count,
        "last_activity": updated.last_activity,
    }


@router.get("/rooms")
def get_decoy_rooms(
    db: Session = Depends(get_db),
    user=Depends(require_roles("Admin", "Analyst")),
):
    rooms = db.query(AttackerSession).order_by(
        AttackerSession.last_activity.desc()
    ).limit(100).all()

    return {
        "success": True,
        "source": "BACKEND",
        "rooms": [
            {
                "id": room.id,
                "source": room.source_ip,
                "state": room.status,
                "count": room.activity_count,
                "started_at": room.started_at,
                "last_activity": room.last_activity,
                "transcript": (
                    room.session_data.get("activity_events", [])
                    if isinstance(room.session_data, dict)
                    else []
                ),
            }
            for room in rooms
        ],
    }


@router.get("/admin")
def fake_admin_dashboard(admin: bool = Depends(require_roles("Admin"))):
    return get_fake_admin_dashboard()


@router.post("/divert/{session_id}")
async def divert_attacker(session_id: int, db: Session = Depends(get_db), admin: bool = Depends(require_roles("Admin"))):
    from app.services.diversion_service import divert_session

    result = divert_session(db, session_id)

    if not result:
        raise HTTPException(status_code=404, detail="Attacker session not found")

    await broadcast_alert({
        "type": "SESSION_DIVERTED",
        "data": result,
    })

    return {
        "success": True,
        "message": "Session diverted to simulated decoy environment",
        **result,
    }


