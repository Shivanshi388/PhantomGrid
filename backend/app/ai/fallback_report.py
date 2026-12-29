def generate_fallback_insights(total_threats, severity_breakdown, top_threat_types):
    if total_threats == 0:
        return [
            "No threats were detected during this reporting period.",
            "Continue monitoring incoming security events."
        ]

    insights = []

    critical = severity_breakdown.get("CRITICAL", 0)
    high = severity_breakdown.get("HIGH", 0)

    if critical:
        insights.append(
            f"{critical} critical threat(s) were detected. "
            "Review these incidents and their associated source IP addresses."
        )

    if high:
        insights.append(
            f"{high} high-severity threat(s) were detected and should be investigated."
        )

    if top_threat_types:
        name, count = top_threat_types[0]
        insights.append(
            f"The most frequently detected threat type was {name}, "
            f"with {count} occurrence(s)."
        )

    if not insights:
        insights.append(
            "Threats were detected. Review the severity breakdown and recent events."
        )

    return insights
