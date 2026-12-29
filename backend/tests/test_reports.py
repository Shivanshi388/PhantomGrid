import asyncio
import pytest

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base
from app.models.report import SecurityReport
from app.schemas.report import ReportRequest
from app.services import report_service
from app.services.report_service import (
    create_security_report,
    get_all_reports,
    get_report_by_id,
    get_report_statistics,
)
from app.routers.reports import retrieve_security_report
from fastapi import HTTPException


@pytest.fixture
def db():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    TestingSessionLocal = sessionmaker(
        bind=engine,
        autocommit=False,
        autoflush=False,
    )

    Base.metadata.create_all(bind=engine)

    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


def add_report(db, threat_level="HIGH", source="fallback"):
    report = SecurityReport(
        threat_level=threat_level,
        attack_type="Suspicious login activity",
        observed_behaviour=["Repeated failed login attempts"],
        potential_attacker_objective=["Gain unauthorized access"],
        recommended_defensive_actions=["Block suspicious IP"],
        confidence="MEDIUM",
        evidence_summary="Multiple failed login attempts observed.",
        source=source,
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return report


def test_report_request_validation():
    request = ReportRequest(
        events=[
            {
                "event_type": "failed_login",
                "description": "Repeated failed login attempts",
            }
        ]
    )
    assert len(request.events) == 1


def test_report_request_rejects_empty_events():
    with pytest.raises(Exception):
        ReportRequest(events=[])


def test_create_report_and_persist(db, monkeypatch):
    async def fake_generate_report(events):
        return {
            "threat_level": "HIGH",
            "attack_type": "Suspicious login activity",
            "observed_behaviour": ["Repeated failed login attempts"],
            "potential_attacker_objective": ["Gain unauthorized access"],
            "recommended_defensive_actions": ["Block suspicious IP"],
            "confidence": "MEDIUM",
            "evidence_summary": "Repeated failed login attempts observed.",
            "_source": "fallback",
        }

    monkeypatch.setattr(
        report_service,
        "generate_report",
        fake_generate_report,
    )

    request = ReportRequest(
        events=[
            {
                "event_type": "failed_login",
                "description": "Repeated failed login attempts",
            }
        ]
    )

    result = asyncio.run(create_security_report(request, db))

    assert result.id is not None
    assert result.threat_level == "HIGH"
    assert result.source == "fallback"
    assert db.query(SecurityReport).count() == 1


def test_list_reports(db):
    add_report(db, "HIGH")
    add_report(db, "LOW")

    reports = get_all_reports(db)

    assert len(reports) == 2


def test_filter_reports_by_threat_level(db):
    add_report(db, "HIGH")
    add_report(db, "LOW")
    add_report(db, "HIGH")

    reports = get_all_reports(db, threat_level="HIGH")

    assert len(reports) == 2
    assert all(report.threat_level == "HIGH" for report in reports)


def test_report_pagination(db):
    add_report(db, "LOW")
    add_report(db, "MEDIUM")
    add_report(db, "HIGH")

    reports = get_all_reports(db, skip=1, limit=1)

    assert len(reports) == 1


def test_get_report_by_id(db):
    saved = add_report(db)

    result = get_report_by_id(saved.id, db)

    assert result is not None
    assert result.id == saved.id


def test_get_missing_report_returns_none(db):
    assert get_report_by_id(9999, db) is None


def test_report_endpoint_returns_404(db):
    with pytest.raises(HTTPException) as exc:
        retrieve_security_report(9999, db)

    assert exc.value.status_code == 404


def test_report_statistics(db):
    add_report(db, "HIGH", "ollama")
    add_report(db, "HIGH", "fallback")
    add_report(db, "LOW", "fallback")

    stats = get_report_statistics(db)

    assert stats["total_reports"] == 3
    assert stats["threat_distribution"]["HIGH"] == 2
    assert stats["threat_distribution"]["LOW"] == 1
    assert stats["ai_generated"] == 1
    assert stats["fallback_generated"] == 2
