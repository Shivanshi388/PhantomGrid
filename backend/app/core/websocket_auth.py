from datetime import datetime, timedelta, timezone
import secrets

import jwt

from app.core.config import settings


TOKEN_LIFETIME = 60


def create_websocket_token() -> str | None:
    secret = settings.JWT_SECRET

    if not secret:
        return None

    now = datetime.now(timezone.utc)

    payload = {
        "type": "websocket",
        "iat": now,
        "exp": now + timedelta(seconds=TOKEN_LIFETIME),
        "nonce": secrets.token_urlsafe(16),
    }

    return jwt.encode(
        payload,
        secret,
        algorithm=settings.JWT_ALGORITHM,
    )


def verify_websocket_token(token: str) -> bool:
    secret = settings.JWT_SECRET

    if not secret or not token or len(token) > 1024:
        return False

    try:
        payload = jwt.decode(
            token,
            secret,
            algorithms=[settings.JWT_ALGORITHM],
            options={
                "require": ["exp", "iat", "type", "nonce"]
            },
        )

        return (
            payload.get("type") == "websocket"
            and isinstance(payload.get("nonce"), str)
            and bool(payload["nonce"].strip())
        )

    except (jwt.InvalidTokenError, TypeError, ValueError):
        return False

