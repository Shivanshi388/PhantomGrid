from contextlib import asynccontextmanager

from fastapi import FastAPI
from sqlalchemy import text

from app.core.database import Base, engine
from app.models.report import SecurityReport
from app.routers.reports import router as reports_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Register models and create missing database tables.
    Base.metadata.create_all(bind=engine)

    # Verify that the database is accessible.
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))

    print("PhantomGrid database initialized successfully.")

    yield

    print("PhantomGrid application shutting down.")


app = FastAPI(
    title="PhantomGrid API",
    description="AI-powered cybersecurity deception and threat intelligence platform.",
    version="1.0.0",
    lifespan=lifespan
)


@app.get("/", tags=["Health"])
async def root():
    return {
        "status": "online",
        "application": "PhantomGrid",
        "version": "1.0.0"
    }


@app.get("/health", tags=["Health"])
async def health_check():
    return {
        "status": "healthy"
    }


@app.get("/health/ready", tags=["Health"])
async def readiness_check():
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))

    return {
        "status": "ready",
        "database": "connected"
    }


app.include_router(reports_router)
