import pytest
from fastapi.testclient import TestClient
from starlette.websockets import WebSocketDisconnect
from types import SimpleNamespace

from app.core.auth import get_current_user
from app.core.config import settings
from main import app


client = TestClient(app, client=("127.0.0.1", 8000))
@pytest.fixture(autouse=True)
def configure_test_auth(monkeypatch):
    monkeypatch.setattr(settings, "JWT_SECRET", "test-jwt-secret-for-phantomgrid-testing-2027")
    monkeypatch.setattr(settings, "JWT_ALGORITHM", "HS256")
    monkeypatch.setitem(
        app.dependency_overrides,
        get_current_user,
        lambda: SimpleNamespace(role="Admin", is_active=True),
    )


def get_websocket_token():
    response = client.post("/ws/token")
    assert response.status_code == 200
    return response.json()["token"]


def test_websocket_receives_threat_alert():
    token = get_websocket_token()

    with client.websocket_connect(
        "/ws/alerts",
        subprotocols=["phantomgrid", f"pg-auth.{token}"],
    ) as websocket:
        response = client.post(
            "/api/detection/events",
            json={
                "source_ip": "192.168.1.150",
                "event_type": "HONEYPOT_ACCESS",
                "path": "/admin",
                "method": "GET",
                "description": "WebSocket threat notification test"
            }
        )

        assert response.status_code == 200

        alert = websocket.receive_json()

        assert alert["type"] == "THREAT_DETECTED"
        assert alert["threat"]["severity"] == "HIGH"


def test_websocket_receives_decoy_alert():
    created = client.post(
        "/api/decoy/keys",
        json={"label": "WebSocket Test Key"}
    )

    assert created.status_code == 200
    token = created.json()["key"]["token"]

    websocket_token = get_websocket_token()

    with client.websocket_connect(
        "/ws/alerts",
        subprotocols=["phantomgrid", f"pg-auth.{websocket_token}"],
    ) as websocket:
        response = client.post(
            "/api/decoy/access",
            json={"token": token}
        )

        assert response.status_code == 200

        alert = websocket.receive_json()

        assert alert["type"] == "DECOY_ACCESS_DETECTED"
        assert alert["data"]["detected"] is True


def test_websocket_rejects_missing_authentication():
    with pytest.raises(WebSocketDisconnect) as exc:
        with client.websocket_connect("/ws/alerts"):
            pass

    assert exc.value.code == 1008

