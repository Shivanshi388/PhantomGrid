from fastapi.testclient import TestClient
from app.core.config import settings
from main import app

client = TestClient(app, client=("127.0.0.1", 8000))
client.headers.update({"X-Admin-Key": settings.ADMIN_API_KEY})


def test_fake_admin_dashboard():
    response = client.get("/api/decoy/admin")
    assert response.status_code == 200
    assert response.json()["environment"] == "SIMULATED"


def test_create_decoy_key():
    response = client.post(
        "/api/decoy/keys",
        json={"label": "Test Decoy Key"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["key"]["token"].startswith("PG-DECOY-")


def test_decoy_key_access_detection():
    created = client.post(
        "/api/decoy/keys",
        json={"label": "Access Detection Test"}
    )
    token = created.json()["key"]["token"]

    response = client.post(
        "/api/decoy/access",
        json={"token": token}
    )

    assert response.status_code == 200
    data = response.json()
    assert data["detected"] is True
    assert data["severity"] == "CRITICAL"
    assert data["threat_id"] is not None
    assert data["session_id"] is not None
    assert data["diversion"]["diverted"] is True
    assert data["diversion"]["environment"] == "SIMULATED"


def test_invalid_decoy_token():
    response = client.post(
        "/api/decoy/access",
        json={"token": "PG-DECOY-invalid-test-token"}
    )
    assert response.status_code == 404


def test_list_decoy_keys():
    response = client.get("/api/decoy/keys")
    assert response.status_code == 200
    assert isinstance(response.json()["keys"], list)

def test_deactivate_decoy_key():
    created = client.post(
        "/api/decoy/keys",
        json={"label": "Deactivation Test"}
    )
    assert created.status_code == 200

    key = created.json()["key"]
    response = client.post(
        f"/api/decoy/keys/{key['id']}/deactivate"
    )

    assert response.status_code == 200
    assert response.json()["success"] is True
    assert response.json()["is_active"] is False

    access = client.post(
        "/api/decoy/access",
        json={"token": key["token"]}
    )
    assert access.status_code == 404


def test_deactivate_missing_decoy_key():
    response = client.post("/api/decoy/keys/999999/deactivate")
    assert response.status_code == 404


def test_deactivate_decoy_key_requires_admin():
    unauthenticated_client = TestClient(app)
    created = client.post(
        "/api/decoy/keys",
        json={"label": "Protected Deactivation Test"}
    )
    key_id = created.json()["key"]["id"]

    response = unauthenticated_client.post(
        f"/api/decoy/keys/{key_id}/deactivate"
    )
    assert response.status_code == 401

def test_fake_site_activity_uses_session_cookie():
    visitor = TestClient(app, client=("127.0.0.1", 8001))

    denied = visitor.post(
        "/api/decoy/activity",
        json={"event_type": "HOMEPAGE_VIEW"}
    )
    assert denied.status_code == 401

    created = client.post(
        "/api/decoy/keys",
        json={"label": "Fake Site Activity Test"}
    )
    assert created.status_code == 200
    token = created.json()["key"]["token"]

    access = visitor.post(
        "/api/decoy/access",
        json={"token": token}
    )
    assert access.status_code == 200
    assert "phantomgrid_session" in visitor.cookies
    assert "session_token" not in access.json()

    activity = visitor.post(
        "/api/decoy/activity",
        json={"event_type": "HOMEPAGE_VIEW"}
    )

    assert activity.status_code == 200
    assert activity.json()["success"] is True
    assert activity.json()["event_type"] == "HOMEPAGE_VIEW"
    assert activity.json()["activity_count"] == 3

    invalid_event = visitor.post(
        "/api/decoy/activity",
        json={"event_type": "UNKNOWN_EVENT"}
    )
    assert invalid_event.status_code == 422

