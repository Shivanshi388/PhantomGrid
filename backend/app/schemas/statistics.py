from pydantic import BaseModel


class ReportStatistics(BaseModel):
    total_reports: int

    threat_distribution: dict[str, int]

    ai_generated: int

    fallback_generated: int
