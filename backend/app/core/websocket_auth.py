import base64
import hashlib
import hmac
import json
import secrets
import time

from app.core.config import settings


TOKEN_LIFETIME = 60


def _encode(value: bytes) -> str:
    return base64.urlsafe_b64encode(value).decode().rstrip("=")


def _decode(value: str) -> bytes:
    return base64.urlsafe_b64decode(value + "=" * (-len(value) % 4))


def create_websocket_token():
    secret = settings.ADMIN_API_KEY

    if not secret:
        return None

    payload = {
        "exp": int(time.time()) + TOKEN_LIFETIME,
        "nonce": secrets.token_urlsafe(16),
    }

    encoded = _encode(
        json.dumps(payload, separators=(",", ":")).encode()
    )

    signature = hmac.new(
        secret.encode(),
        encoded.encode(),
        hashlib.sha256,
    ).digest()

    return f"{encoded}.{_encode(signature)}"


def verify_websocket_token(token: str) -> bool:
    secret = settings.ADMIN_API_KEY

    if not secret or not token or len(token) > 1024:
        return False

    try:
        encoded, supplied_signature = token.split(".", 1)

        expected_signature = hmac.new(
            secret.encode(),
            encoded.encode(),
            hashlib.sha256,
        ).digest()

        if not hmac.compare_digest(
            expected_signature,
            _decode(supplied_signature),
        ):
            return False

        payload = json.loads(_decode(encoded))

        if not isinstance(payload, dict):
            return False

        expiry = payload.get("exp")
        nonce = payload.get("nonce")

        return (
            type(expiry) is int
            and expiry > int(time.time())
            and isinstance(nonce, str)
            and bool(nonce.strip())
        )

    except (ValueError, TypeError, KeyError):
        return False
