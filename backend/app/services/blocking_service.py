import ipaddress
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from app.models.ip_block import IPBlock


def block_ip(db: Session, ip_address: str, reason=None, threat_id=None, commit=True):
    try:
        normalized_ip = str(ipaddress.ip_address(ip_address))
    except ValueError:
        raise ValueError("Invalid IP address")

    existing = db.query(IPBlock).filter(
        IPBlock.ip_address == normalized_ip,
        IPBlock.is_active.is_(True)
    ).first()

    if existing:
        if threat_id is not None and existing.threat_id is None:
            existing.threat_id = threat_id

            if commit:
                db.commit()
                db.refresh(existing)
            else:
                db.flush()

        return existing

    item = IPBlock(
        ip_address=normalized_ip,
        reason=reason,
        threat_id=threat_id,
        is_active=True
    )

    db.add(item)

    if commit:
        db.commit()
        db.refresh(item)
    else:
        db.flush()

    return item


def unblock_ip(db: Session, block_id: int):
    item = db.query(IPBlock).filter(IPBlock.id == block_id).first()

    if not item or not item.is_active:
        return None

    item.is_active = False
    item.unblocked_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(item)
    return item


def list_blocked_ips(db: Session, active_only=True, limit=100):
    query = db.query(IPBlock)

    if active_only:
        query = query.filter(IPBlock.is_active.is_(True))

    return query.order_by(IPBlock.created_at.desc()).limit(limit).all()
