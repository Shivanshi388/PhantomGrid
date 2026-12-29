from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, DateTime, JSON
from app.core.database import Base


class Session(Base):
    __tablename__ = "attacker_sessions"

    id = Column(Integer, primary_key=True, index=True)
    session_token = Column(String(128), unique=True, nullable=False, index=True)
    source_ip = Column(String(45), nullable=False, index=True)
    user_agent = Column(String(500), nullable=True)
    status = Column(String(30), default="ACTIVE", nullable=False)
    activity_count = Column(Integer, default=0, nullable=False)
    session_data = Column(JSON, nullable=True)
    started_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    last_activity = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
