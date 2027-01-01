from datetime import datetime, timezone

from sqlalchemy.orm import Session as DBSession

from app.models.session import Session


def list_sessions(db: DBSession, status=None, limit=100):
    query = db.query(Session)

    if status:
        query = query.filter(Session.status == status.upper())

    return query.order_by(Session.last_activity.desc()).limit(limit).all()


def get_session(db: DBSession, session_id: int):
    return db.query(Session).filter(Session.id == session_id).first()


def record_session_activity(
    db: DBSession,
    session_id: int,
    event_type: str,
    path: str,
):
    attacker_session = get_session(db, session_id)

    if not attacker_session:
        return None

    now = datetime.now(timezone.utc)

    session_data = dict(attacker_session.session_data or {})
    events = session_data.get("activity_events", [])

    if not isinstance(events, list):
        events = []

    events.append({
        "event_type": event_type,
        "path": path,
        "timestamp": now.isoformat(),
    })

    session_data["activity_events"] = events
    attacker_session.session_data = session_data
    attacker_session.activity_count += 1
    attacker_session.last_activity = now

    db.commit()
    db.refresh(attacker_session)

    return attacker_session
