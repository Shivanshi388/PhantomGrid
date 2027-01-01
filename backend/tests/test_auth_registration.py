from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from app.core.database import SessionLocal
from app.models.user import User
from main import app


@pytest.fixture
def client():
    emails = []
    with TestClient(app) as test_client:
        test_client.test_emails = emails
        yield test_client

    db = SessionLocal()
    try:
        db.query(User).filter(User.email.in_(emails)).delete(synchronize_session=False)
        db.commit()
    finally:
        db.close()


def new_email(client):
    email = f"registration-{uuid4().hex}@example.com"
    client.test_emails.append(email)
    return email


def registration_payload(email):
    return {
        "name": "  Registration Test  ",
        "email": email,
        "password": "Sufficiently!Strong9",
    }


def test_register_and_login_assigns_pending_role_without_returning_hash(client):
    email = new_email(client)
    response = client.post("/auth/register", json=registration_payload(email))

    assert response.status_code == 201
    user = response.json()
    assert user == {
        "id": user["id"],
        "name": "Registration Test",
        "email": email,
        "role": "none",
    }
    assert "password_hash" not in user

    login_response = client.post(
        "/auth/login",
        json={"email": email, "password": "Sufficiently!Strong9"},
    )
    assert login_response.status_code == 200
    assert login_response.json()["user"]["role"] == "none"
    assert login_response.json()["access_token"]

    restored_session = client.get(
        "/auth/me",
        headers={"Authorization": f"Bearer {login_response.json()['access_token']}"},
    )
    assert restored_session.status_code == 200
    assert restored_session.json()["name"] == "Registration Test"
    assert restored_session.json()["role"] == "none"


def test_register_rejects_duplicate_email(client):
    email = new_email(client)
    assert client.post("/auth/register", json=registration_payload(email)).status_code == 201

    duplicate = client.post("/auth/register", json=registration_payload(email.upper()))

    assert duplicate.status_code == 409


@pytest.mark.parametrize(
    "email,password",
    [
        ("not-an-email", "Sufficiently!Strong9"),
        ("invalid-email@example.com", "weak"),
    ],
)
def test_register_rejects_invalid_email_and_weak_password(client, email, password):
    client.test_emails.append(email)
    payload = registration_payload(email)
    payload["password"] = password

    response = client.post("/auth/register", json=payload)

    assert response.status_code == 422


def test_register_rejects_attempted_admin_role_injection(client):
    email = new_email(client)
    payload = registration_payload(email)
    payload["role"] = "Admin"

    response = client.post("/auth/register", json=payload)

    assert response.status_code == 422
    db = SessionLocal()
    try:
        assert db.query(User).filter(User.email == email).first() is None
    finally:
        db.close()


def test_login_rejects_incorrect_password(client):
    email = new_email(client)
    assert client.post("/auth/register", json=registration_payload(email)).status_code == 201

    response = client.post(
        "/auth/login",
        json={"email": email, "password": "Incorrect!Password9"},
    )

    assert response.status_code == 401
