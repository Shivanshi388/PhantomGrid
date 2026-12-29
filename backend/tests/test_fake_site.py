from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def test_fake_site_homepage():
    response = client.get("/decoy-site/")
    assert response.status_code == 200
    assert "Business Control Center" in response.text


def test_fake_site_login_page():
    response = client.get("/decoy-site/login.html")
    assert response.status_code == 200
    assert "No credentials are requested or collected" in response.text


def test_fake_site_admin_page():
    response = client.get("/decoy-site/admin.html")
    assert response.status_code == 200
    assert "Simulation environment" in response.text
