from sqlalchemy import func
from sqlalchemy.orm import Session

from app.ai.report_generator import generate_report
from app.models.report import SecurityReport
from app.schemas.report import ReportRequest, ReportResponse


async def create_security_report(
    request: ReportRequest,
    db: Session
) -> ReportResponse:
    """Generate a security report and persist it in the database."""

    events = [event.model_dump() for event in request.events]
    report = await generate_report(events)

    source = report.pop("_source", "ollama")

    db_report = SecurityReport(**report, source=source)

    try:
        db.add(db_report)
        db.commit()
        db.refresh(db_report)
    except Exception:
        db.rollback()
        raise

    return ReportResponse(
        id=db_report.id,
        threat_level=db_report.threat_level,
        attack_type=db_report.attack_type,
        observed_behaviour=db_report.observed_behaviour,
        potential_attacker_objective=db_report.potential_attacker_objective,
        recommended_defensive_actions=db_report.recommended_defensive_actions,
        confidence=db_report.confidence,
        evidence_summary=db_report.evidence_summary,
        source=db_report.source,
        created_at=db_report.created_at
    )


def get_all_reports(
    db: Session,
    threat_level: str | None = None,
    skip: int = 0,
    limit: int = 50
) -> list[ReportResponse]:
    """Retrieve reports with optional threat filtering and pagination."""

    query = db.query(SecurityReport)

    if threat_level is not None:
        query = query.filter(
            SecurityReport.threat_level == threat_level.upper()
        )

    reports = (
        query
        .order_by(SecurityReport.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )

    return [
        ReportResponse(
            id=report.id,
            threat_level=report.threat_level,
            attack_type=report.attack_type,
            observed_behaviour=report.observed_behaviour,
            potential_attacker_objective=report.potential_attacker_objective,
            recommended_defensive_actions=report.recommended_defensive_actions,
            confidence=report.confidence,
            evidence_summary=report.evidence_summary,
            source=report.source,
            created_at=report.created_at
        )
        for report in reports
    ]


def get_report_by_id(
    report_id: int,
    db: Session
) -> ReportResponse | None:
    """Retrieve a specific security report by its database ID."""

    report = (
        db.query(SecurityReport)
        .filter(SecurityReport.id == report_id)
        .first()
    )

    if report is None:
        return None

    return ReportResponse(
        id=report.id,
        threat_level=report.threat_level,
        attack_type=report.attack_type,
        observed_behaviour=report.observed_behaviour,
        potential_attacker_objective=report.potential_attacker_objective,
        recommended_defensive_actions=report.recommended_defensive_actions,
        confidence=report.confidence,
        evidence_summary=report.evidence_summary,
        source=report.source,
        created_at=report.created_at
    )

def get_report_statistics(db: Session) -> dict:
    """Calculate dashboard statistics from saved security reports."""

    total_reports = db.query(SecurityReport).count()

    threat_distribution = {
        "LOW": 0,
        "MEDIUM": 0,
        "HIGH": 0,
        "CRITICAL": 0
    }

    threat_counts = (
        db.query(
            SecurityReport.threat_level,
            func.count(SecurityReport.id)
        )
        .group_by(SecurityReport.threat_level)
        .all()
    )

    for threat_level, count in threat_counts:
        if threat_level in threat_distribution:
            threat_distribution[threat_level] = count

    ai_generated = (
        db.query(SecurityReport)
        .filter(SecurityReport.source == "ollama")
        .count()
    )

    fallback_generated = (
        db.query(SecurityReport)
        .filter(SecurityReport.source == "fallback")
        .count()
    )

    return {
        "total_reports": total_reports,
        "threat_distribution": threat_distribution,
        "ai_generated": ai_generated,
        "fallback_generated": fallback_generated
    }
