import logging
import ipaddress
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text

from app.core.config import settings
from app.core.auth import hash_password
from app.models.user import User
from app.services.request_detection_service import inspect_request
from app.services.detection_service import record_security_event
from app.schemas.threat import SecurityEventCreate, SecurityEventResponse, ThreatResponse
from app.core.websocket_manager import broadcast_alert
from app.core.database import Base, engine, SessionLocal, ensure_user_name_column
from app.models.ip_block import IPBlock
from app.models.report import SecurityReport
import app.models

logger = logging.getLogger(__name__)

from app.routers.detection import router as detection_router
from app.routers.decoy import router as decoy_router
from app.routers.dashboard import router as dashboard_router
from app.routers.blocking import router as blocking_router
from app.routers.reports import router as reports_router
from app.routers.websocket import router as websocket_router
from app.routers.auth import router as auth_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)

    ensure_user_name_column()

    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))

    print("PhantomGrid database initialized successfully.")

    # Automatically bootstrap the first Admin from environment variables.
    if bool(settings.ADMIN_EMAIL) != bool(settings.ADMIN_PASSWORD):
        raise RuntimeError(
            "Both ADMIN_EMAIL and ADMIN_PASSWORD must be configured together."
        )

    if settings.ADMIN_EMAIL and settings.ADMIN_PASSWORD:
        admin_email = settings.ADMIN_EMAIL.strip().lower()
        admin_password = settings.ADMIN_PASSWORD.get_secret_value()

        if len(admin_password) < 12:
            raise RuntimeError("ADMIN_PASSWORD must contain at least 12 characters.")

        db = SessionLocal()
        try:
            existing_user = db.query(User).filter(
                User.email == admin_email
            ).first()

            if existing_user:
                if existing_user.role != "Admin":
                    existing_user.role = "Admin"
                    existing_user.is_active = True
                    db.commit()
                    logger.info(
                        "Existing account promoted to Admin: %s",
                        admin_email,
                    )
                else:
                    logger.info(
                        "Admin account already exists: %s. No account changed.",
                        admin_email,
                    )
            else:
                existing_admin = db.query(User).filter(
                    User.role == "Admin"
                ).first()

                if existing_admin:
                    logger.info(
                        "Another Admin already exists: %s. No account created.",
                        existing_admin.email,
                    )
                else:
                    admin = User(
                        name="Administrator",
                        email=admin_email,
                        password_hash=hash_password(admin_password),
                        role="Admin",
                        is_active=True,
                    )
                    db.add(admin)
                    db.commit()
                    logger.info("Initial Admin account created: %s", admin_email)
        except Exception:
            db.rollback()
            raise
        finally:
            db.close()
    else:
        logger.warning(
            "ADMIN_EMAIL and ADMIN_PASSWORD are not configured; "
            "automatic Admin creation skipped."
        )

    yield

    print("PhantomGrid application shutting down.")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="AI-powered cybersecurity deception and threat intelligence platform.",
    lifespan=lifespan
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip()
        for origin in settings.CORS_ORIGINS.split(",")
        if origin.strip()
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def enforce_ip_blocks(request: Request, call_next):
    if not settings.IP_BLOCK_ENFORCEMENT_ENABLED:
        return await call_next(request)

    path = request.url.path

    allowed_paths = (
        path in {
            "/", "/health", "/health/ready",
            "/api/decoy/access", "/api/decoy/activity",
            "/api/blocking"
        }
        or path.startswith("/api/blocking/")
        or path == "/decoy-site"
        or path.startswith("/decoy-site/")
    )

    if allowed_paths:
        return await call_next(request)

    client = request.client
    if client is None:
        return await call_next(request)

    try:
        source_ip = ipaddress.ip_address(client.host)
    except ValueError:
        return await call_next(request)

    if source_ip.is_loopback:
        return await call_next(request)

    db = SessionLocal()
    try:
        blocked = db.query(IPBlock).filter(
            IPBlock.ip_address == str(source_ip),
            IPBlock.is_active.is_(True)
        ).first()
    except Exception:
        return JSONResponse(
            status_code=503,
            content={
                "success": False,
                "detail": "IP-block verification is temporarily unavailable"
            }
        )
    finally:
        db.close()

    if blocked:
        return JSONResponse(
            status_code=403,
            content={
                "success": False,
                "detail": "Access denied: IP address is blocked"
            }
        )

    return await call_next(request)



@app.middleware("http")
async def detect_suspicious_requests(request: Request, call_next):
    path = request.url.path

    ignored_prefixes = (
        "/api/",
        "/ws",
        "/decoy-site",
    )

    ignored_paths = {"/", "/health", "/health/ready"}

    detection = None
    if path not in ignored_paths and not path.startswith(ignored_prefixes):
        detection = inspect_request(path, request.url.query)

    if detection:
        client = request.client
        if client is not None:
            db = SessionLocal()
            try:
                data = SecurityEventCreate(
                    source_ip=client.host,
                    event_type=detection["event_type"],
                    path=path,
                    method=request.method,
                    description=detection["description"],
                    event_data={
                        "matched_rule": detection["matched_rule"],
                    },
                )
                event, threat = record_security_event(db, data)

                if threat:
                    await broadcast_alert({
                        "type": "THREAT_DETECTED",
                        "event": SecurityEventResponse.model_validate(
                            event
                        ).model_dump(mode="json"),
                        "threat": ThreatResponse.model_validate(
                            threat
                        ).model_dump(mode="json"),
                    })
            except Exception:
                logger.exception("Automatic request detection failed")
            finally:
                db.close()

    return await call_next(request)

app.include_router(detection_router)
app.include_router(decoy_router)
app.include_router(dashboard_router)
app.include_router(blocking_router)
app.include_router(reports_router)
app.include_router(websocket_router)
app.include_router(auth_router)


@app.get("/")
def root():
    return {
        "message": "Welcome to PhantomGrid",
        "status": "running",
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": settings.APP_NAME,
    }


@app.get("/health/ready")
def readiness_check():
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))

    return {
        "status": "ready",
        "database": "connected"
    }


FAKE_SITE_DIR = Path(__file__).resolve().parent / "fake_site"

app.mount(
    "/decoy-site",
    StaticFiles(directory=str(FAKE_SITE_DIR), html=True),
    name="decoy-site",
)


