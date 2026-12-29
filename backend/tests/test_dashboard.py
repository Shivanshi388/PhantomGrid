from fastapi.testclient import TestClient
from app.core.config import settings
from main import app

client = TestClient(app, client=("127.0.0.1", 8000))
client.headers.update({"X-Admin-Key": settings.ADMIN_API_KEY})


def test_dashboard_statistics():
    response = client.get("/api/dashboard/stats")
    assert response.status_code == 200
    stats = response.json()["stats"]
    assert "total_threats" in stats
    assert "active_sessions" in stats
    assert "active_decoy_keys" in stats


def test_session_tracking():
    created = client.post(
        "/api/decoy/keys",
        json={"label": "Session Tracking Test"}
    )
    token = created.json()["key"]["token"]

    access = client.post(
        "/api/decoy/access",
        json={"token": token}
    )
    session_id = access.json()["session_id"]

    response = client.get("/api/dashboard/sessions")
    assert response.status_code == 200
    assert any(
        item["id"] == session_id
        for item in response.json()["sessions"]
    )


def test_session_activity_update():
    created = client.post(
        "/api/decoy/keys",
        json={"label": "Activity Test"}
    )
    token = created.json()["key"]["token"]

    access = client.post(
        "/api/decoy/access",
        json={"token": token}
    )
    session_id = access.json()["session_id"]

    response = client.post(
        f"/api/dashboard/sessions/{session_id}/activity"
    )

    assert response.status_code == 200
    assert response.json()["activity_count"] == 3


def test_unknown_session_activity():
    response = client.post(
        "/api/dashboard/sessions/999999/activity"
    )
    assert response.status_code == 404

def test_invalid_session_status():
    response = client.get("/api/dashboard/sessions?status=RANDOM")
    assert response.status_code == 422

