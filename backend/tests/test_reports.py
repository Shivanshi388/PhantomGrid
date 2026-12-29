from fastapi.testclient import TestClient

from main import app

client = TestClient(app, client=("127.0.0.1", 8000))


def test_generate_security_report():
    response = client.get("/api/reports/summary")

    assert response.status_code == 200

    data = response.json()

    assert data["success"] is True
    assert data["report_type"] == "security_summary"
    assert data["period_days"] == 7
    assert "total_threats" in data["summary"]
    assert "total_security_events" in data["summary"]
    assert "severity_breakdown" in data["summary"]
    assert "top_threat_types" in data["summary"]
    assert "top_source_ips" in data["summary"]
    assert isinstance(data["insights"], list)


def test_report_custom_period():
    response = client.get("/api/reports/summary?days=30")

    assert response.status_code == 200
    assert response.json()["period_days"] == 30


def test_report_invalid_period():
    response = client.get("/api/reports/summary?days=500")

    assert response.status_code == 422
