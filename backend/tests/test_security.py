from fastapi.testclient import TestClient

from app.core.config import settings
from main import app


def test_admin_route_rejects_missing_key():
    client = TestClient(app, client=("127.0.0.1", 8000))
    response = client.get("/api/dashboard/stats")

    assert response.status_code == 401


def test_admin_route_rejects_wrong_key():
    client = TestClient(app, client=("127.0.0.1", 8000))
    response = client.get(
        "/api/dashboard/stats",
        headers={"X-Admin-Key": "incorrect-test-key"},
    )

    assert response.status_code == 401


def test_admin_route_accepts_valid_key():
    client = TestClient(app, client=("127.0.0.1", 8000))
    response = client.get(
        "/api/dashboard/stats",
        headers={"X-Admin-Key": settings.ADMIN_API_KEY},
    )

    assert response.status_code == 200


def test_admin_route_rejects_when_key_not_configured(monkeypatch):
    client = TestClient(app, client=("127.0.0.1", 8000))
    monkeypatch.setattr(settings, "ADMIN_API_KEY", None)

    response = client.get(
        "/api/dashboard/stats",
        headers={"X-Admin-Key": "some-test-key"},
    )

    assert response.status_code == 503
