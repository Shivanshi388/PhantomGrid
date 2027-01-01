from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

import jwt
import pytest
from fastapi.testclient import TestClient

from app.core import websocket_auth
from app.core.auth import get_current_user
from app.core.config import settings
from main import app


@pytest.fixture
def client():
    return TestClient(app)


def set_user(monkeypatch, role="Admin"):
    monkeypatch.setattr(settings, "JWT_SECRET", "test-jwt-secret-for-phantomgrid-testing-2027")
    monkeypatch.setattr(settings, "JWT_ALGORITHM", "HS256")
    monkeypatch.setitem(
        app.dependency_overrides,
        get_current_user,
        lambda: SimpleNamespace(role=role, is_active=True),
    )


def test_valid_websocket_token(monkeypatch):
    monkeypatch.setattr(settings, "JWT_SECRET", "test-jwt-secret-for-phantomgrid-testing-2027")
    monkeypatch.setattr(settings, "JWT_ALGORITHM", "HS256")

    token = websocket_auth.create_websocket_token()

    assert token
    assert websocket_auth.verify_websocket_token(token)


def test_tampered_websocket_token_is_rejected(monkeypatch):
    monkeypatch.setattr(settings, "JWT_SECRET", "test-jwt-secret-for-phantomgrid-testing-2027")
    monkeypatch.setattr(settings, "JWT_ALGORITHM", "HS256")

    token = websocket_auth.create_websocket_token()
    parts = token.split(".")
    parts[1] = ("A" if parts[1][0] != "A" else "B") + parts[1][1:]

    assert not websocket_auth.verify_websocket_token(".".join(parts))


def test_expired_websocket_token_is_rejected(monkeypatch):
    monkeypatch.setattr(settings, "JWT_SECRET", "test-jwt-secret-for-phantomgrid-testing-2027")
    monkeypatch.setattr(settings, "JWT_ALGORITHM", "HS256")

    token = jwt.encode(
        {
            "type": "websocket",
            "nonce": "test-nonce",
            "exp": datetime.now(timezone.utc) - timedelta(seconds=10),
        },
        settings.JWT_SECRET,
        algorithm=settings.JWT_ALGORITHM,
    )

    assert not websocket_auth.verify_websocket_token(token)


def test_websocket_token_endpoint_rejects_missing_authentication(monkeypatch, client):
    monkeypatch.setattr(settings, "JWT_SECRET", "test-jwt-secret-for-phantomgrid-testing-2027")

    response = client.post("/ws/token")

    assert response.status_code == 401


def test_websocket_token_endpoint_rejects_invalid_jwt(monkeypatch, client):
    monkeypatch.setattr(settings, "JWT_SECRET", "test-jwt-secret-for-phantomgrid-testing-2027")

    response = client.post(
        "/ws/token",
        headers={"Authorization": "Bearer invalid-token"},
    )

    assert response.status_code == 401


def test_websocket_token_endpoint_accepts_admin_jwt(monkeypatch, client):
    set_user(monkeypatch, "Admin")

    response = client.post("/ws/token")

    assert response.status_code == 200
    assert response.json()["success"] is True
    assert response.json()["expires_in"] == 60
    assert response.json()["token"]


@pytest.mark.parametrize("role", ["Analyst", "Auditor"])
def test_websocket_token_endpoint_rejects_non_admin_roles(
    monkeypatch, client, role
):
    set_user(monkeypatch, role)

    response = client.post("/ws/token")

    assert response.status_code == 403


def test_websocket_token_rejects_empty_nonce(monkeypatch):
    monkeypatch.setattr(settings, "JWT_SECRET", "test-jwt-secret-for-phantomgrid-testing-2027")
    monkeypatch.setattr(settings, "JWT_ALGORITHM", "HS256")

    token = jwt.encode(
        {
            "type": "websocket",
            "nonce": "",
            "exp": datetime.now(timezone.utc) + timedelta(seconds=60),
        },
        settings.JWT_SECRET,
        algorithm=settings.JWT_ALGORITHM,
    )

    assert not websocket_auth.verify_websocket_token(token)


def test_websocket_token_rejects_non_object_payload(monkeypatch):
    monkeypatch.setattr(settings, "JWT_SECRET", "test-jwt-secret-for-phantomgrid-testing-2027")

    assert not websocket_auth.verify_websocket_token("W10.invalid")


