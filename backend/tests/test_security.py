from fastapi.testclient import TestClient

from app.core.config import settings
from main import app


def test_admin_route_rejects_missing_token():
    client = TestClient(app, client=("127.0.0.1", 8000))
    response = client.get("/api/dashboard/stats")
    assert response.status_code == 401


def test_admin_route_rejects_invalid_token():
    client = TestClient(app, client=("127.0.0.1", 8000))
    response = client.get(
        "/api/dashboard/stats",
        headers={"Authorization": "Bearer invalid-test-token"},
    )
    assert response.status_code == 401


def test_admin_route_accepts_valid_jwt():
    from app.core.database import SessionLocal
    from app.core.auth import create_access_token
    from app.models.user import User

    db = SessionLocal()
    try:
        user = db.query(User).filter(
            User.email == "phantomgrid-test-admin@example.com"
        ).first()
        token = create_access_token(user)
    finally:
        db.close()

    client = TestClient(app, client=("127.0.0.1", 8000))
    response = client.get(
        "/api/dashboard/stats",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200


def test_admin_route_rejects_when_jwt_secret_not_configured(monkeypatch):
    client = TestClient(app, client=("127.0.0.1", 8000))
    monkeypatch.setattr(settings, "JWT_SECRET", None)

    response = client.get(
        "/api/dashboard/stats",
        headers={"Authorization": "Bearer some-test-token"},
    )
    assert response.status_code == 401
