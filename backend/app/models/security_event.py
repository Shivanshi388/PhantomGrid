from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Text, DateTime, JSON, ForeignKey
from app.core.database import Base


class SecurityEvent(Base):
    __tablename__ = "security_events"

    id = Column(Integer, primary_key=True, index=True)
    threat_id = Column(Integer, ForeignKey("threats.id"), nullable=True, index=True)
    source_ip = Column(String(45), nullable=False, index=True)
    event_type = Column(String(100), nullable=False)
    path = Column(String(500), nullable=True)
    method = Column(String(10), nullable=True)
    description = Column(Text, nullable=True)
    event_data = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
