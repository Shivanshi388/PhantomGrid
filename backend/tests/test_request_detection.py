from fastapi.testclient import TestClient

from app.core.config import settings
from main import app


client = TestClient(app, client=("127.0.0.1", 8010))
client.headers.update({"X-Admin-Key": settings.ADMIN_API_KEY})


def test_sensitive_path_creates_security_event():
    response = client.get("/.env")

    assert response.status_code == 404

    events_response = client.get("/api/detection/events")
    assert events_response.status_code == 200

    events = events_response.json()
    assert any(
        event["path"] == "/.env"
        and event["event_type"] == "UNAUTHORIZED_ACCESS"
        for event in events
    )


def test_sql_injection_query_creates_security_event():
    response = client.get(
        "/search",
        params={"q": "UNION SELECT password FROM users"},
    )

    assert response.status_code == 404

    events_response = client.get("/api/detection/events")
    assert events_response.status_code == 200

    events = events_response.json()
    assert any(
        event["path"] == "/search"
        and event["event_type"] == "SQL_INJECTION_ATTEMPT"
        for event in events
    )


def test_env_backup_is_not_flagged():
    from app.services.request_detection_service import inspect_request

    assert inspect_request("/.env-backup") is None


def test_similar_admin_path_is_not_flagged():
    from app.services.request_detection_service import inspect_request

    assert inspect_request("/wp-admin-backup") is None


def test_encoded_sensitive_path_is_detected():
    from app.services.request_detection_service import inspect_request

    result = inspect_request("/%2eenv")

    assert result is not None
    assert result["event_type"] == "UNAUTHORIZED_ACCESS"


def test_normal_query_is_not_flagged():
    from app.services.request_detection_service import inspect_request

    assert inspect_request("/search", "q=summer+dresses") is None
