from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict, field_validator
from app.utils.validators import normalize_ip_address


class SecurityEventCreate(BaseModel):
    source_ip: str = Field(min_length=3, max_length=45)
    event_type: str = Field(min_length=2, max_length=100)
    path: str | None = Field(default=None, max_length=500)
    method: str | None = Field(default=None, max_length=10)
    description: str | None = None
    event_data: dict | None = None

    @field_validator('source_ip')
    @classmethod
    def validate_source_ip(cls, value):
        return normalize_ip_address(value)


class SecurityEventResponse(BaseModel):
    id: int
    threat_id: int | None = None
    source_ip: str
    event_type: str
    path: str | None
    method: str | None
    description: str | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ThreatResponse(BaseModel):
    id: int
    source_ip: str
    threat_type: str
    severity: str
    description: str | None
    status: str
    detected_at: datetime

    model_config = ConfigDict(from_attributes=True)
