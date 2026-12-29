from fastapi.testclient import TestClient
from app.core.config import settings

from main import app


client = TestClient(app, client=("127.0.0.1", 8000))
client.headers.update({"X-Admin-Key": settings.ADMIN_API_KEY})


def test_divert_attacker_session():
    created = client.post(
        "/api/decoy/keys",
        json={"label": "Diversion Test"}
    )
    token = created.json()["key"]["token"]

    access = client.post(
        "/api/decoy/access",
        json={"token": token}
    )
    session_id = access.json()["session_id"]

    response = client.get(f"/api/decoy/divert/{session_id}")

    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["diverted"] is True
    assert data["environment"] == "SIMULATED"
    assert data["dashboard"]["environment"] == "SIMULATED"


def test_divert_invalid_session():
    response = client.get("/api/decoy/divert/999999")

    assert response.status_code == 404

def test_diverted_session_has_diverted_status():
    created = client.post(
        "/api/decoy/keys",
        json={"label": "Session Status Test"}
    )
    token = created.json()["key"]["token"]

    access = client.post(
        "/api/decoy/access",
        json={"token": token}
    )
    session_id = access.json()["session_id"]

    diverted = client.get("/api/dashboard/sessions?status=DIVERTED")

    assert diverted.status_code == 200
    assert any(
        item["id"] == session_id and item["status"] == "DIVERTED"
        for item in diverted.json()["sessions"]
    )

    active = client.get("/api/dashboard/sessions?status=ACTIVE")
    assert active.status_code == 200
    assert not any(
        item["id"] == session_id
        for item in active.json()["sessions"]
    )
