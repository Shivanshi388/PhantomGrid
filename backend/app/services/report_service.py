from datetime import datetime, timedelta, timezone

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.ai.fallback_report import generate_fallback_insights
from app.models.security_event import SecurityEvent
from app.models.threat import Threat


def generate_report(db: Session, days: int = 7):
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)

    threats = db.query(Threat).filter(
        Threat.detected_at >= cutoff
    )

    events = db.query(SecurityEvent).filter(
        SecurityEvent.created_at >= cutoff
    )

    total_threats = threats.count()
    total_events = events.count()

    severity_rows = (
        db.query(Threat.severity, func.count(Threat.id))
        .filter(Threat.detected_at >= cutoff)
        .group_by(Threat.severity)
        .all()
    )

    severity_breakdown = {
        severity: count for severity, count in severity_rows
    }

    type_rows = (
        db.query(Threat.threat_type, func.count(Threat.id))
        .filter(Threat.detected_at >= cutoff)
        .group_by(Threat.threat_type)
        .order_by(func.count(Threat.id).desc())
        .limit(5)
        .all()
    )

    top_threat_types = [
        {"threat_type": name, "count": count}
        for name, count in type_rows
    ]

    ip_rows = (
        db.query(Threat.source_ip, func.count(Threat.id))
        .filter(Threat.detected_at >= cutoff)
        .group_by(Threat.source_ip)
        .order_by(func.count(Threat.id).desc())
        .limit(5)
        .all()
    )

    top_source_ips = [
        {"source_ip": ip, "count": count}
        for ip, count in ip_rows
    ]

    recent_events = (
        events.order_by(SecurityEvent.created_at.desc())
        .limit(10)
        .all()
    )

    insights = generate_fallback_insights(
        total_threats,
        severity_breakdown,
        [(item["threat_type"], item["count"]) for item in top_threat_types],
    )

    return {
        "success": True,
        "report_type": "security_summary",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "period_days": days,
        "summary": {
            "total_threats": total_threats,
            "total_security_events": total_events,
            "severity_breakdown": severity_breakdown,
            "top_threat_types": top_threat_types,
            "top_source_ips": top_source_ips,
        },
        "recent_events": [
            {
                "id": event.id,
                "source_ip": event.source_ip,
                "event_type": event.event_type,
                "path": event.path,
                "method": event.method,
                "description": event.description,
                "created_at": (
                    event.created_at.isoformat()
                    if event.created_at else None
                ),
            }
            for event in recent_events
        ],
        "insights": insights,
        "generated_by": "rule_based_fallback",
    }
