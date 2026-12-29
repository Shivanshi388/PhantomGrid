import asyncio
import logging
import re
import ipaddress

from .prompts import SYSTEM_PROMPT, build_report_prompt
from .ollama_client import ollama_client
from .fallback_report import generate_fallback_report


logger = logging.getLogger(__name__)

VALID_THREAT_LEVELS = {"LOW", "MEDIUM", "HIGH", "CRITICAL"}
VALID_CONFIDENCE_LEVELS = {"LOW", "MEDIUM", "HIGH"}

REQUIRED_FIELDS = {
    "threat_level",
    "attack_type",
    "observed_behaviour",
    "potential_attacker_objective",
    "recommended_defensive_actions",
    "confidence",
    "evidence_summary"
}


def validate_events(events: list) -> list:
    if not isinstance(events, list) or not events:
        raise ValueError("At least one security event is required.")

    if len(events) > 100:
        raise ValueError("A maximum of 100 events is allowed per report.")

    for index, event in enumerate(events):
        if not isinstance(event, dict):
            raise ValueError(
                f"Event at index {index} must be a dictionary."
            )

        event_type = event.get("event_type")
        description = event.get("description")

        if not isinstance(event_type, str) or not event_type.strip():
            raise ValueError(
                f"Event at index {index} must have a non-empty event_type."
            )

        if len(event_type) > 100:
            raise ValueError(
                f"Event type at index {index} exceeds 100 characters."
            )

        if not isinstance(description, str) or not description.strip():
            raise ValueError(
                f"Event at index {index} must have a non-empty description."
            )

        if len(description) > 2000:
            raise ValueError(
                f"Description at index {index} exceeds 2000 characters."
            )

    return events


def validate_report(report: dict) -> dict:
    if not isinstance(report, dict):
        raise ValueError("Report must be a JSON object.")

    if set(report.keys()) != REQUIRED_FIELDS:
        raise ValueError("Report contains missing or unexpected fields.")

    if report["threat_level"] not in VALID_THREAT_LEVELS:
        raise ValueError("Invalid threat level.")

    if report["confidence"] not in VALID_CONFIDENCE_LEVELS:
        raise ValueError("Invalid confidence level.")

    for field in ["attack_type", "evidence_summary"]:
        if not isinstance(report[field], str) or not report[field].strip():
            raise ValueError(f"{field} must be a non-empty string.")

    list_fields = [
        "observed_behaviour",
        "potential_attacker_objective",
        "recommended_defensive_actions"
    ]

    for field in list_fields:
        value = report[field]

        if not isinstance(value, list):
            raise ValueError(f"{field} must be a list.")

        if not all(isinstance(item, str) and item.strip() for item in value):
            raise ValueError(f"{field} must contain non-empty strings.")

    return report


def extract_ip_addresses(text: str) -> set:
    candidates = re.findall(
        r"\b(?:\d{1,3}\.){3}\d{1,3}\b",
        text
    )

    valid_ips = set()

    for candidate in candidates:
        try:
            valid_ips.add(str(ipaddress.ip_address(candidate)))
        except ValueError:
            continue

    return valid_ips


def validate_report_evidence(report: dict, events: list) -> dict:
    """
    Reject factual claims that are not supported by supplied events.

    Hypotheses and defensive recommendations are deliberately excluded
    from strict factual-claim checks.
    """

    event_text = " ".join(
        str(value)
        for event in events
        for value in event.values()
    ).lower()

    factual_report_text = " ".join([
        report["attack_type"],
        report["evidence_summary"],
        *report["observed_behaviour"]
    ]).lower()

    # Check that reported IP addresses exist in the source evidence.
    source_ips = extract_ip_addresses(event_text)
    reported_ips = extract_ip_addresses(factual_report_text)

    if not reported_ips.issubset(source_ips):
        raise ValueError(
            "Report contains an IP address not present in source evidence."
        )

    # Each pattern represents a factual assertion that requires evidence.
    evidence_checks = {
        "successful authentication": [
            r"\bsuccessfully authenticated\b",
            r"\bsuccessful login\b",
            r"\blogin succeeded\b",
            r"\bsuccessfully logged in\b"
        ],
        "real-system compromise": [
            r"\bsystem was compromised\b",
            r"\bserver was compromised\b",
            r"\bconfirmed compromise\b",
            r"\breal[- ]system compromise\b"
        ],
        "data theft": [
            r"\bdata was stolen\b",
            r"\bdata exfiltration occurred\b",
            r"\bdata was exfiltrated\b",
            r"\bconfirmed data theft\b"
        ],
        "destructive activity": [
            r"\bransomware was executed\b",
            r"\bfiles were encrypted\b",
            r"\bsystem was wiped\b",
            r"\bdata was wiped\b",
            r"\bconfirmed data deletion\b",
            r"\bconfirmed destructive activity\b"
        ]
    }

    for claim, patterns in evidence_checks.items():
        report_claim_present = any(
            re.search(pattern, factual_report_text)
            for pattern in patterns
        )

        source_evidence_present = any(
            re.search(pattern, event_text)
            for pattern in patterns
        )

        if report_claim_present and not source_evidence_present:
            raise ValueError(
                f"Unsupported factual claim detected: {claim}."
            )

    return report


async def generate_report(events: list) -> dict:
    validate_events(events)

    try:
        prompt = build_report_prompt(events)

        report = await asyncio.wait_for(
            ollama_client.generate(
                prompt=prompt,
                system_prompt=SYSTEM_PROMPT,
                json_mode=True
            ),
            timeout=60.0
        )

        validated = validate_report(report)
        validated = validate_report_evidence(validated, events)

        return {**validated, "_source": "ollama"}

    except Exception as exc:
        logger.warning(
            "Ollama report generation or validation failed. "
            "Using fallback analysis. Reason: %s", exc
        )

        fallback = generate_fallback_report(events)
        validated = validate_report(fallback)

        return {**validated, "_source": "fallback"}
