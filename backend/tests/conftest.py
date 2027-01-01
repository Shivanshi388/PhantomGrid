import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

Path("database").mkdir(parents=True, exist_ok=True)

import app.models
from app.core.auth import create_access_token, hash_password
from app.core.config import settings
from app.core.database import Base, engine, SessionLocal, ensure_user_name_column
from app.models.report import SecurityReport
from app.models.user import User


@pytest.fixture(scope="session", autouse=True)
def initialize_test_database():
    Base.metadata.create_all(bind=engine)
    ensure_user_name_column()
    yield


@pytest.fixture(autouse=True)
def authenticate_shared_test_clients(request, monkeypatch):
    monkeypatch.setattr(
        settings,
        "JWT_SECRET",
        "phantomgrid-test-secret-for-2027-and-testing",
    )
    monkeypatch.setattr(settings, "JWT_ALGORITHM", "HS256")

    db = SessionLocal()
    try:
        user = db.query(User).filter(
            User.email == "phantomgrid-test-admin@example.com"
        ).first()

        if user is None:
            user = User(
                email="phantomgrid-test-admin@example.com",
                password_hash=hash_password("test-only-password"),
                role="Admin",
                is_active=True,
            )
            db.add(user)
            db.commit()
            db.refresh(user)

        token = create_access_token(user)
    finally:
        db.close()

    module = request.module

    for name in ("client", "remote_client"):
        test_client = getattr(module, name, None)
        if isinstance(test_client, TestClient):
            test_client.headers.update({
                "Authorization": f"Bearer {token}"
            })

