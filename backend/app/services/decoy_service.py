import secrets
from datetime import datetime, timezone

from sqlalchemy.orm import Session as DBSession

from app.models.decoy_key import DecoyKey
from app.models.security_event import SecurityEvent
from app.models.session import Session as AttackerSession
from app.models.threat import Threat
from app.deception.decoy_generator import generate_decoy_token, hash_decoy_token
from app.services.blocking_service import block_ip


def create_decoy_key(db: DBSession, label=None):
    token = generate_decoy_token()

    key = DecoyKey(
        token_hash=hash_decoy_token(token),
        decoy_type="API_TOKEN",
        label=label,
        is_active=True,
    )

    db.add(key)
    db.commit()
    db.refresh(key)

    return {
        "id": key.id,
        "label": key.label,
        "decoy_type": key.decoy_type,
        "token": token,
        "message": "Store this token securely. It cannot be retrieved again."
    }


def list_decoy_keys(db: DBSession):
    return db.query(DecoyKey).order_by(DecoyKey.created_at.desc()).all()


def record_decoy_access(db: DBSession, token, source_ip, user_agent=None):
    token_hash = hash_decoy_token(token)

    key = db.query(DecoyKey).filter(
        DecoyKey.token_hash == token_hash,
        DecoyKey.is_active.is_(True)
    ).first()

    if not key:
        return None

    threat = Threat(
        source_ip=source_ip,
        threat_type="DECOY_KEY_ACCESS",
        severity="CRITICAL",
        description="A generated PhantomGrid decoy token was accessed.",
        status="DETECTED",
        details={"decoy_key_id": key.id}
    )
    db.add(threat)
    db.flush()

    event = SecurityEvent(
        threat_id=threat.id,
        source_ip=source_ip,
        event_type="DECOY_KEY_ACCESS",
        path="/api/decoy/access",
        method="POST",
        description="Decoy token access detected.",
        event_data={"decoy_key_id": key.id}
    )

    attacker_session = AttackerSession(
        session_token=secrets.token_urlsafe(32),
        source_ip=source_ip,
        user_agent=user_agent,
        status="ACTIVE",
        activity_count=1,
        session_data={"decoy_key_id": key.id}
    )

    db.add_all([event, attacker_session])

    block_ip(
        db,
        source_ip,
        reason="Automatically blocked: DECOY_KEY_ACCESS",
        threat_id=threat.id,
        commit=False,
    )

    db.commit()
    db.refresh(threat)
    db.refresh(event)
    db.refresh(attacker_session)

    return {
        "detected": True,
        "threat_id": threat.id,
        "event_id": event.id,
        "session_id": attacker_session.id,
        "session_token": attacker_session.session_token,
        "severity": "CRITICAL"
    }


def deactivate_decoy_key(db: DBSession, key_id: int):
    key = db.query(DecoyKey).filter(DecoyKey.id == key_id).first()

    if not key or not key.is_active:
        return None

    key.is_active = False
    db.commit()
    db.refresh(key)

    return key
