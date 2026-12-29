from sqlalchemy.orm import Session

from app.models.security_event import SecurityEvent
from app.models.threat import Threat
from app.services.blocking_service import block_ip


DETECTION_RULES = {
    "HONEYPOT_ACCESS": ("HONEYPOT_ACCESS", "HIGH"),
    "DECOY_KEY_ACCESS": ("DECOY_KEY_ACCESS", "CRITICAL"),
    "SQL_INJECTION_ATTEMPT": ("SQL_INJECTION_ATTEMPT", "HIGH"),
    "BRUTE_FORCE": ("BRUTE_FORCE", "HIGH"),
    "SUSPICIOUS_LOGIN": ("SUSPICIOUS_LOGIN", "MEDIUM"),
    "UNAUTHORIZED_ACCESS": ("UNAUTHORIZED_ACCESS", "HIGH"),
}


def record_security_event(db: Session, data):
    event_type = data.event_type.strip().upper()
    rule = DETECTION_RULES.get(event_type)

    event = SecurityEvent(
        source_ip=data.source_ip,
        event_type=event_type,
        path=data.path,
        method=data.method,
        description=data.description,
        event_data=data.event_data,
    )

    db.add(event)

    threat = None

    if rule:
        threat_type, severity = rule
        threat = Threat(
            source_ip=data.source_ip,
            threat_type=threat_type,
            severity=severity,
            description=data.description or f"Detected event: {event_type}",
            status="DETECTED",
            details=data.event_data,
        )
        db.add(threat)
        db.flush()
        event.threat_id = threat.id

        if severity == "CRITICAL":
            block_ip(
                db,
                data.source_ip,
                reason=f"Automatically blocked: {threat_type}",
                threat_id=threat.id,
                commit=False,
            )

    db.commit()
    db.refresh(event)

    if threat:
        db.refresh(threat)

    return event, threat


def get_security_events(db: Session, limit: int = 50):
    return (
        db.query(SecurityEvent)
        .order_by(SecurityEvent.created_at.desc())
        .limit(limit)
        .all()
    )


def get_detected_threats(db: Session, limit: int = 50):
    return (
        db.query(Threat)
        .order_by(Threat.detected_at.desc())
        .limit(limit)
        .all()
    )
