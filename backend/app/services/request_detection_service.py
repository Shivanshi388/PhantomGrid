import re
from urllib.parse import unquote, unquote_plus


SUSPICIOUS_PATHS = (
    "/.env",
    "/.git/config",
    "/wp-admin",
    "/phpmyadmin",
    "/adminer.php",
    "/server-status",
)

SQL_INJECTION_PATTERNS = (
    r"\bunion\s+select\b",
    r"\bor\s+1\s*=\s*1\b",
    r"\band\s+1\s*=\s*1\b",
    r"\binformation_schema\b",
    r"\bsleep\s*\(",
    r"\bbenchmark\s*\(",
    r"'\s*--",
)


def inspect_request(path: str, query_string: str = ""):
    decoded_path = unquote(path).lower()
    decoded_query = unquote_plus(query_string).lower()

    for suspicious_path in SUSPICIOUS_PATHS:
        if decoded_path == suspicious_path or decoded_path.startswith(suspicious_path + "/"):
            return {
                "event_type": "UNAUTHORIZED_ACCESS",
                "description": "Request targeted a commonly sensitive system path.",
                "matched_rule": "SENSITIVE_PATH",
            }

    for pattern in SQL_INJECTION_PATTERNS:
        if re.search(pattern, decoded_query, re.IGNORECASE):
            return {
                "event_type": "SQL_INJECTION_ATTEMPT",
                "description": "Request query contained a recognised SQL-injection pattern.",
                "matched_rule": "SQL_INJECTION_PATTERN",
            }

    return None
