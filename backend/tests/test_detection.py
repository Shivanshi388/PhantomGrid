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
