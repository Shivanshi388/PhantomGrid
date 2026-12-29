from datetime import datetime, timezone

from sqlalchemy import DateTime, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class SecurityReport(Base):
    __tablename__ = "security_reports"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    threat_level: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        index=True
    )

    attack_type: Mapped[str] = mapped_column(
        String(255),
        nullable=False
    )

    observed_behaviour: Mapped[list] = mapped_column(
        JSON,
        nullable=False
    )

    potential_attacker_objective: Mapped[list] = mapped_column(
        JSON,
        nullable=False
    )

    recommended_defensive_actions: Mapped[list] = mapped_column(
        JSON,
        nullable=False
    )

    confidence: Mapped[str] = mapped_column(
        String(20),
        nullable=False
    )

    evidence_summary: Mapped[str] = mapped_column(
        Text,
        nullable=False
    )

    source: Mapped[str] = mapped_column(
        String(20),
        nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
        index=True
    )
