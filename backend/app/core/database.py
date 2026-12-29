<<<<<<< HEAD
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

from app.core.config import settings

connect_args = {}

if settings.DATABASE_URL.startswith("sqlite"):
    connect_args = {"check_same_thread": False}

engine = create_engine(
    settings.DATABASE_URL,
    connect_args=connect_args
)

=======
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.core.config import settings


DATABASE_URL = settings.database_url

engine_kwargs = {}

if DATABASE_URL.startswith("sqlite"):
    engine_kwargs["connect_args"] = {
        "check_same_thread": False
    }

engine = create_engine(
    DATABASE_URL,
    **engine_kwargs
)


>>>>>>> upstream/main
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

<<<<<<< HEAD
Base = declarative_base()


def get_db():
    db = SessionLocal()
=======

class Base(DeclarativeBase):
    pass


def get_db():
    """Provide a database session and close it after use."""
    db = SessionLocal()

>>>>>>> upstream/main
    try:
        yield db
    finally:
        db.close()
