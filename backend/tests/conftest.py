import sys
from pathlib import Path

import pytest

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

Path("database").mkdir(parents=True, exist_ok=True)

import app.models
from app.core.database import Base, engine
from app.models.report import SecurityReport


@pytest.fixture(scope="session", autouse=True)
def initialize_test_database():
    Base.metadata.create_all(bind=engine)
    yield