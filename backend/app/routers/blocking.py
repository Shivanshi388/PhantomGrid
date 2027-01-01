from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.auth import require_roles
from app.utils.validators import normalize_ip_address
from app.services.blocking_service import block_ip, unblock_ip, list_blocked_ips

router = APIRouter(prefix="/api/blocking", tags=["IP Blocking"], dependencies=[Depends(require_roles("Admin"))])


class IPBlockRequest(BaseModel):
    ip_address: str = Field(min_length=3, max_length=45)
    reason: str | None = Field(default=None, max_length=500)

    @field_validator('ip_address')
    @classmethod
    def validate_ip(cls, value):
        return normalize_ip_address(value)


@router.post("/block")
def create_ip_block(data: IPBlockRequest, db: Session = Depends(get_db)):
    try:
        item = block_ip(db, data.ip_address, data.reason)
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error))

    return {
        "success": True,
        "message": "IP address blocked",
        "block": {
            "id": item.id,
            "ip_address": item.ip_address,
            "reason": item.reason,
            "is_active": item.is_active,
            "created_at": item.created_at,
        },
    }


@router.get("/blocked")
def get_blocked_ips(
    active_only: bool = True,
    limit: int = Query(default=100, ge=1, le=200),
    db: Session = Depends(get_db),
):
    items = list_blocked_ips(db, active_only, limit)

    return {
        "success": True,
        "blocks": [
            {
                "id": item.id,
                "ip_address": item.ip_address,
                "reason": item.reason,
                "threat_id": item.threat_id,
                "is_active": item.is_active,
                "created_at": item.created_at,
                "unblocked_at": item.unblocked_at,
            }
            for item in items
        ],
    }


@router.post("/unblock/{block_id}")
def remove_ip_block(block_id: int, db: Session = Depends(get_db)):
    item = unblock_ip(db, block_id)

    if not item:
        raise HTTPException(status_code=404, detail="Active IP block not found")

    return {
        "success": True,
        "message": "IP address unblocked",
        "block_id": item.id,
        "ip_address": item.ip_address,
        "is_active": item.is_active,
    }
