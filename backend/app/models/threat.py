from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Text, DateTime, JSON, Index
from app.core.database import Base


class Threat(Base):
    __tablename__ = "threats"

    id = Column(Integer, primary_key=True, index=True)
    source_ip = Column(String(45), nullable=False, index=True)
    threat_type = Column(String(100), nullable=False)
    severity = Column(String(20), default="MEDIUM", nullable=False)
    description = Column(Text, nullable=True)
    status = Column(String(30), default="DETECTED", nullable=False)
    details = Column(JSON, nullable=True)
    detected_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    __table_args__ = (
        Index("ix_threats_status_severity", "status", "severity"),
    )
