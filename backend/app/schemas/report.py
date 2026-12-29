from datetime import datetime
from pydantic import BaseModel, Field
from typing import Literal


class SecurityEventInput(BaseModel):
    event_type: str = Field(..., min_length=1, max_length=100)
    description: str = Field(..., min_length=1, max_length=2000)


class ReportRequest(BaseModel):
    events: list[SecurityEventInput] = Field(
        ...,
        min_length=1,
        max_length=100
    )


class ReportResponse(BaseModel):
    id: int
    threat_level: Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]
    attack_type: str
    observed_behaviour: list[str]
    potential_attacker_objective: list[str]
    recommended_defensive_actions: list[str]
    confidence: Literal["LOW", "MEDIUM", "HIGH"]
    evidence_summary: str
    source: Literal["ollama", "fallback"]
    created_at: datetime
