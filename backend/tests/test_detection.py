from fastapi.testclient import TestClient
from app.core.config import settings
from main import app

client = TestClient(app, client=("127.0.0.1", 8000))
client.headers.update({"X-Admin-Key": settings.ADMIN_API_KEY})

def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"

def test_create_security_event():
    response = client.post(
        "/api/detection/events",
        json={
            "source_ip": "192.168.1.100",
            "event_type": "HONEYPOT_ACCESS",
            "path": "/admin",
            "method": "GET",
            "description": "Test honeypot access"
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["threat"]["severity"] == "HIGH"
    assert data["event"]["threat_id"] == data["threat"]["id"]

def test_list_security_events():
    response = client.get("/api/detection/events")
    assert response.status_code == 200
    assert isinstance(response.json(), list)

def test_list_threats():
    response = client.get("/api/detection/threats")
    assert response.status_code == 200
    assert isinstance(response.json(), list)

def test_create_security_event_requires_admin():
    unauthenticated_client = TestClient(app, client=("127.0.0.1", 8001))
    response = unauthenticated_client.post(
        "/api/detection/events",
        json={
            "source_ip": "192.0.2.200",
            "event_type": "HONEYPOT_ACCESS",
            "description": "Unauthenticated submission test"
        }
    )
    assert response.status_code == 401

def submit_suspicious_event(source_ip):
    return client.post(
        "/api/detection/events",
        json={
            "source_ip": source_ip,
            "event_type": "SUSPICIOUS_LOGIN",
            "path": "/login",
            "method": "POST",
            "description": "Repeated activity test",
        },
    )


def repeated_threats_for(source_ip):
    response = client.get("/api/detection/threats?limit=200")
    assert response.status_code == 200
    return [
        threat for threat in response.json()
        if threat["source_ip"] == source_ip
        and threat["threat_type"] == "REPEATED_SUSPICIOUS_ACTIVITY"
    ]



def clear_repeated_activity_test_data(source_ip):
    from app.core.database import SessionLocal
    from app.models.security_event import SecurityEvent
    from app.models.threat import Threat

    db = SessionLocal()
    try:
        db.query(SecurityEvent).filter(
            SecurityEvent.source_ip == source_ip
        ).delete(synchronize_session=False)

        db.query(Threat).filter(
            Threat.source_ip == source_ip
        ).delete(synchronize_session=False)

        db.commit()
    finally:
        db.close()

def test_four_events_do_not_trigger_repeated_activity():
    source_ip = "198.51.100.210"
    clear_repeated_activity_test_data(source_ip)

    for _ in range(4):
        assert submit_suspicious_event(source_ip).status_code == 200

    assert repeated_threats_for(source_ip) == []


def test_repeated_activity_triggers_on_fifth_event():
    source_ip = "198.51.100.211"
    clear_repeated_activity_test_data(source_ip)

    for _ in range(5):
        response = submit_suspicious_event(source_ip)
        assert response.status_code == 200

    threats = repeated_threats_for(source_ip)
    assert len(threats) == 1
    assert threats[0]["severity"] == "HIGH"


def test_sixth_event_does_not_create_duplicate_repeated_threat():
    source_ip = "198.51.100.212"
    clear_repeated_activity_test_data(source_ip)

    for _ in range(6):
        assert submit_suspicious_event(source_ip).status_code == 200

    assert len(repeated_threats_for(source_ip)) == 1


def test_repeated_activity_is_tracked_separately_per_ip():
    first_ip = "198.51.100.213"
    second_ip = "198.51.100.214"
    clear_repeated_activity_test_data(first_ip)
    clear_repeated_activity_test_data(second_ip)

    for _ in range(4):
        assert submit_suspicious_event(first_ip).status_code == 200
        assert submit_suspicious_event(second_ip).status_code == 200

    assert repeated_threats_for(first_ip) == []
    assert repeated_threats_for(second_ip) == []


def test_old_event_outside_window_is_not_counted():
    from datetime import datetime, timedelta, timezone
    from app.core.database import SessionLocal
    from app.models.security_event import SecurityEvent

    source_ip = "198.51.100.215"
    clear_repeated_activity_test_data(source_ip)
    db = SessionLocal()

    try:
        old_event = SecurityEvent(
            source_ip=source_ip,
            event_type="SUSPICIOUS_LOGIN",
            path="/login",
            method="POST",
            description="Old event outside detection window",
            created_at=datetime.now(timezone.utc) - timedelta(seconds=120),
        )
        db.add(old_event)
        db.commit()
    finally:
        db.close()

    for _ in range(4):
        assert submit_suspicious_event(source_ip).status_code == 200

    assert repeated_threats_for(source_ip) == []
