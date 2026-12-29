from sqlalchemy.orm import Session

from app.models.threat import Threat
from app.models.security_event import SecurityEvent
from app.models.session import Session as AttackerSession
from app.models.decoy_key import DecoyKey


def get_dashboard_stats(db: Session):
    return {
        "total_threats": db.query(Threat).count(),
        "critical_threats": db.query(Threat).filter(
            Threat.severity == "CRITICAL"
        ).count(),
        "high_threats": db.query(Threat).filter(
            Threat.severity == "HIGH"
        ).count(),
        "total_security_events": db.query(SecurityEvent).count(),
        "active_sessions": db.query(AttackerSession).filter(
            AttackerSession.status == "ACTIVE"
        ).count(),
        "diverted_sessions": db.query(AttackerSession).filter(
            AttackerSession.status == "DIVERTED"
        ).count(),
        "total_sessions": db.query(AttackerSession).count(),
        "active_decoy_keys": db.query(DecoyKey).filter(
            DecoyKey.is_active.is_(True)
        ).count(),
        "total_decoy_keys": db.query(DecoyKey).count(),
    }
