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


def record_session_activity(db: DBSession, session_id: int):
    attacker_session = get_session(db, session_id)

    if not attacker_session:
        return None

    attacker_session.activity_count += 1
    attacker_session.last_activity = datetime.now(timezone.utc)

    db.commit()
    db.refresh(attacker_session)

    return attacker_session
