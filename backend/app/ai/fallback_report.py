import re


def generate_fallback_report(events: list) -> dict:
    """
    Generate an evidence-grounded security report without an AI model.
    Uses deterministic rules and conservative threat classification.
    """

    if not isinstance(events, list) or not events:
        raise ValueError("At least one security event is required.")

    if not all(isinstance(event, dict) for event in events):
        raise ValueError("Every event must be a dictionary.")

    descriptions = [
        str(event.get("description", event.get("event", ""))).lower()
        for event in events
    ]

    event_types = [
        str(event.get("event_type", "")).lower()
        for event in events
    ]

    all_text = " ".join(descriptions + event_types)

    # 1. Count failed login attempts.
    failed_login_count = 0

    for description, event_type in zip(descriptions, event_types):
        if (
            "failed_login" in event_type
            or ("failed" in description and "login" in description)
        ):
            numbers = re.findall(r"\d+", description)
            failed_login_count += int(numbers[0]) if numbers else 1

    # 2. Identify actual decoy interactions.
    decoy_interaction = any(
        any(term in description for term in [
            "accessed the fake admin",
            "accessed fake admin",
            "accessed a decoy",
            "interacted with a decoy",
            "decoy api key",
            "decoy resource interaction"
        ])
        or event_type in {
            "decoy_access",
            "decoy_interaction"
        }
        for description, event_type in zip(descriptions, event_types)
    )

    # 3. Identify explicitly confirmed destructive activity.
    confirmed_destructive_patterns = [
        r"\bconfirmed destructive activity\b",
        r"\bconfirmed data destruction\b",
        r"\bconfirmed data deletion\b",
        r"\bfiles were encrypted\b",
        r"\bransomware was executed\b",
        r"\bsystem was wiped\b",
        r"\bdata was wiped\b",
        r"\bconfirmed file deletion\b"
    ]

    destructive_activity = any(
        re.search(pattern, all_text)
        for pattern in confirmed_destructive_patterns
    )

    # 4. Determine threat severity.
    if destructive_activity:
        threat_level = "CRITICAL"
    elif failed_login_count >= 10 and decoy_interaction:
        threat_level = "HIGH"
    elif failed_login_count >= 5 or decoy_interaction:
        threat_level = "MEDIUM"
    else:
        threat_level = "LOW"

    # 5. Record observed behaviour.
    observed = [
        str(event.get(
            "description",
            event.get("event", "Unspecified security event")
        ))
        for event in events
    ]

    # 6. Classify the observed activity.
    if destructive_activity and failed_login_count:
        attack_type = "Destructive activity with credential attack indicators"
    elif destructive_activity:
        attack_type = "Confirmed destructive activity"
    elif failed_login_count >= 5 and decoy_interaction:
        attack_type = "Credential attack and deception interaction"
    elif failed_login_count >= 5:
        attack_type = "Possible credential brute-force attempt"
    elif decoy_interaction:
        attack_type = "Suspicious decoy environment interaction"
    else:
        attack_type = "General suspicious activity"

    # 7. Generate context-relevant defensive recommendations.
    recommendations = []

    if destructive_activity:
        recommendations.extend([
            "Immediately investigate the affected real system.",
            "Preserve relevant security logs and incident evidence.",
            "Assess the scope and impact of the destructive activity.",
            "Escalate the incident to the responsible security team."
        ])

    if failed_login_count:
        recommendations.extend([
            "Review authentication logs for repeated failed attempts.",
            "Identify the source IP before considering IP-based blocking."
        ])

    if decoy_interaction:
        recommendations.extend([
            "Investigate the decoy resource interactions.",
            "Correlate subsequent events using available source identifiers."
        ])

    if not recommendations:
        recommendations.extend([
            "Review the recorded security event.",
            "Monitor for additional suspicious activity."
        ])

    # 8. Estimate confidence conservatively.
    if destructive_activity:
        confidence = "HIGH"
    elif failed_login_count >= 10 and decoy_interaction:
        confidence = "MEDIUM"
    elif len(events) >= 2:
        confidence = "MEDIUM"
    else:
        confidence = "LOW"

    return {
        "threat_level": threat_level,
        "attack_type": attack_type,
        "observed_behaviour": observed,
        "potential_attacker_objective": [
            "The observed activity may indicate an attempt "
            "to access, investigate or interfere with system resources."
        ],
        "recommended_defensive_actions": recommendations,
        "confidence": confidence,
        "evidence_summary": (
            f"Fallback analysis identified {len(events)} security events "
            f"and {failed_login_count} failed login attempts. "
            f"Confirmed destructive activity: "
            f"{'Yes' if destructive_activity else 'No'}."
        )
    }
