from fastapi.testclient import TestClient
from app.core.config import settings
from main import app

client = TestClient(app, client=("127.0.0.1", 8000))
client.headers.update({"X-Admin-Key": settings.ADMIN_API_KEY})


def test_manual_ip_block():
    response = client.post(
        "/api/blocking/block",
        json={"ip_address": "192.0.2.10", "reason": "Test block"}
    )

    assert response.status_code == 200
    assert response.json()["block"]["ip_address"] == "192.0.2.10"
    assert response.json()["block"]["is_active"] is True


def test_list_blocked_ips():
    client.post(
        "/api/blocking/block",
        json={"ip_address": "192.0.2.11", "reason": "Test listing"}
    )

    response = client.get("/api/blocking/blocked")

    assert response.status_code == 200
    assert any(
        item["ip_address"] == "192.0.2.11"
        for item in response.json()["blocks"]
    )


def test_unblock_ip():
    created = client.post(
        "/api/blocking/block",
        json={"ip_address": "192.0.2.12", "reason": "Test unblock"}
    )
    block_id = created.json()["block"]["id"]

    response = client.post(f"/api/blocking/unblock/{block_id}")

    assert response.status_code == 200
    assert response.json()["is_active"] is False


def test_invalid_ip_address():
    response = client.post(
        "/api/blocking/block",
        json={"ip_address": "not-an-ip"}
    )

    assert response.status_code == 422


def test_critical_threat_auto_block():
    response = client.post(
        "/api/detection/events",
        json={
            "source_ip": "192.0.2.99",
            "event_type": "DECOY_KEY_ACCESS",
            "description": "Critical threat test"
        }
    )

    assert response.status_code == 200

    blocks = client.get("/api/blocking/blocked")
    matching_block = next(
        (
            item for item in blocks.json()["blocks"]
            if item["ip_address"] == "192.0.2.99"
        ),
        None,
    )

    assert matching_block is not None
    assert matching_block["threat_id"] is not None

def test_ip_block_enforcement_and_admin_unblock(monkeypatch):
    from app.core.config import settings

    monkeypatch.setattr(settings, "IP_BLOCK_ENFORCEMENT_ENABLED", True)

    blocked_ip = "198.51.100.200"

    created = client.post(
        "/api/blocking/block",
        json={"ip_address": blocked_ip, "reason": "Enforcement test"}
    )
    assert created.status_code == 200
    block_id = created.json()["block"]["id"]

    remote_client = TestClient(
        app,
        client=(blocked_ip, 8000)
    )
    remote_client.headers.update({"X-Admin-Key": settings.ADMIN_API_KEY})

    denied = remote_client.get("/api/dashboard/stats")
    assert denied.status_code == 403

    health = remote_client.get("/health")
    assert health.status_code == 200

    fake_site = remote_client.get("/decoy-site/")
    assert fake_site.status_code == 200

    unblocked = remote_client.post(
        f"/api/blocking/unblock/{block_id}"
    )
    assert unblocked.status_code == 200

    allowed = remote_client.get("/api/dashboard/stats")
    assert allowed.status_code == 200
