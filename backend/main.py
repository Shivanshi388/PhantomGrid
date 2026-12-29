import ipaddress
from pathlib import Path
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from app.core.config import settings
from app.core.database import Base, engine, SessionLocal
from app.models.ip_block import IPBlock
import app.models
from app.routers.detection import router as detection_router
from app.routers.decoy import router as decoy_router
from app.routers.dashboard import router as dashboard_router
from app.routers.blocking import router as blocking_router
from app.routers.reports import router as reports_router
from app.routers.websocket import router as websocket_router

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Cybersecurity deception and threat detection platform",
)



@app.middleware("http")
async def enforce_ip_blocks(request: Request, call_next):
    if not settings.IP_BLOCK_ENFORCEMENT_ENABLED:
        return await call_next(request)

    path = request.url.path

    allowed_paths = (
        path in {"/", "/health", "/api/decoy/access", "/api/decoy/activity", "/api/blocking"}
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


Base.metadata.create_all(bind=engine)

app.include_router(detection_router)
app.include_router(decoy_router)
app.include_router(dashboard_router)
app.include_router(blocking_router)
app.include_router(reports_router)
app.include_router(websocket_router)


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

FAKE_SITE_DIR = Path(__file__).resolve().parent / "fake_site"

app.mount(
    "/decoy-site",
    StaticFiles(directory=str(FAKE_SITE_DIR), html=True),
    name="decoy-site",
)
