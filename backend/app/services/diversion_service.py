from datetime import datetime, timezone

from sqlalchemy.orm import Session as DBSession

from app.models.session import Session
from app.deception.fake_admin import get_fake_admin_dashboard


def divert_session(db: DBSession, session_id: int):
    attacker_session = (
        db.query(Session)
        .filter(Session.id == session_id)
        .first()
    )

    if not attacker_session:
        return None

    session_data = dict(attacker_session.session_data or {})
    diversion = session_data.get("diversion")

    if not diversion or diversion.get("status") != "DIVERTED":
        diversion = {
            "status": "DIVERTED",
            "environment": "SIMULATED",
            "diverted_at": datetime.now(timezone.utc).isoformat(),
        }

        session_data["diversion"] = diversion
        attacker_session.status = "DIVERTED"
        attacker_session.session_data = session_data
        attacker_session.activity_count += 1
        attacker_session.last_activity = datetime.now(timezone.utc)

        db.commit()
        db.refresh(attacker_session)

    return {
        "diverted": True,
        "session_id": attacker_session.id,
        "source_ip": attacker_session.source_ip,
        "environment": "SIMULATED",
        "diversion": diversion,
        "dashboard": get_fake_admin_dashboard(),
    }
