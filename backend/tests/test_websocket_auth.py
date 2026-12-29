import pytest
from fastapi.testclient import TestClient

from app.core import websocket_auth
from app.core.config import settings
from main import app


def test_valid_websocket_token(monkeypatch):
    monkeypatch.setattr(settings, "ADMIN_API_KEY", "test-admin-secret")

    token = websocket_auth.create_websocket_token()

    assert token
    assert websocket_auth.verify_websocket_token(token)


def test_tampered_websocket_token_is_rejected(monkeypatch):
    monkeypatch.setattr(settings, "ADMIN_API_KEY", "test-admin-secret")

    token = websocket_auth.create_websocket_token()
    encoded, signature = token.split(".", 1)
    modified = ("A" if encoded[0] != "A" else "B") + encoded[1:]
    tampered_token = f"{modified}.{signature}"

    assert not websocket_auth.verify_websocket_token(tampered_token)


def test_expired_websocket_token_is_rejected(monkeypatch):
    monkeypatch.setattr(settings, "ADMIN_API_KEY", "test-admin-secret")
    monkeypatch.setattr(websocket_auth.time, "time", lambda: 1000)

    token = websocket_auth.create_websocket_token()

    monkeypatch.setattr(websocket_auth.time, "time", lambda: 1061)

    assert not websocket_auth.verify_websocket_token(token)


def test_websocket_token_endpoint_rejects_missing_admin_key(monkeypatch):
    monkeypatch.setattr(settings, "ADMIN_API_KEY", "test-admin-secret")
    client = TestClient(app)

    response = client.post("/ws/token")

    assert response.status_code == 401


def test_websocket_token_endpoint_rejects_wrong_admin_key(monkeypatch):
    monkeypatch.setattr(settings, "ADMIN_API_KEY", "test-admin-secret")
    client = TestClient(app)

    response = client.post(
        "/ws/token",
        headers={"X-Admin-Key": "incorrect-test-key"},
    )

    assert response.status_code == 401


def test_websocket_token_endpoint_accepts_valid_admin_key(monkeypatch):
    monkeypatch.setattr(settings, "ADMIN_API_KEY", "test-admin-secret")
    client = TestClient(app)

    response = client.post(
        "/ws/token",
        headers={"X-Admin-Key": "test-admin-secret"},
    )

    assert response.status_code == 200
    assert response.json()["success"] is True
    assert response.json()["expires_in"] == 60
    assert response.json()["token"]


def test_websocket_token_rejects_empty_nonce(monkeypatch):
    import hashlib
    import hmac
    import json
    import time

    monkeypatch.setattr(settings, "ADMIN_API_KEY", "test-admin-secret")

    payload = {
        "exp": int(time.time()) + 60,
        "nonce": "",
    }
    encoded = websocket_auth._encode(
        json.dumps(payload, separators=(",", ":")).encode()
    )
    signature = hmac.new(
        b"test-admin-secret",
        encoded.encode(),
        hashlib.sha256,
    ).digest()
    token = f"{encoded}.{websocket_auth._encode(signature)}"

    assert not websocket_auth.verify_websocket_token(token)


def test_websocket_token_rejects_non_object_payload(monkeypatch):
    import hashlib
    import hmac
    import json

    monkeypatch.setattr(settings, "ADMIN_API_KEY", "test-admin-secret")

    encoded = websocket_auth._encode(json.dumps([]).encode())
    signature = hmac.new(
        b"test-admin-secret",
        encoded.encode(),
        hashlib.sha256,
    ).digest()
    token = f"{encoded}.{websocket_auth._encode(signature)}"

    assert not websocket_auth.verify_websocket_token(token)
