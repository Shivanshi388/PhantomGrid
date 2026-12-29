from app.ai.report_generator import validate_report_evidence

BASE_REPORT = {
    "threat_level": "MEDIUM",
    "attack_type": "Brute-force attack",
    "observed_behaviour": [
        "12 failed admin login attempts"
    ],
    "potential_attacker_objective": [
        "May indicate an attempt to gain unauthorized access."
    ],
    "recommended_defensive_actions": [
        "Review authentication logs."
    ],
    "confidence": "MEDIUM",
    "evidence_summary": "12 failed admin login attempts were observed."
}

EVENTS = [
    {
        "event_type": "failed_login",
        "description": "12 failed admin login attempts"
    }
]


def run_test(name, report, expected_accept):
    try:
        validate_report_evidence(report, EVENTS)
        accepted = True
    except ValueError as error:
        accepted = False
        print("Validation reason:", error)

    passed = accepted == expected_accept

    print(f"{name}: {'PASS' if passed else 'FAIL'}")


def main():
    print("\nPHANTOMGRID EVIDENCE VALIDATION TESTS")
    print("=" * 55)

    run_test(
        "Supported failed login report",
        BASE_REPORT.copy(),
        True
    )

    invented_ip = {
        **BASE_REPORT,
        "evidence_summary": "12 failed logins from 192.168.1.100."
    }
    run_test("Invented IP address", invented_ip, False)

    successful_login = {
        **BASE_REPORT,
        "evidence_summary": "12 failed attempts followed by a successful login."
    }
    run_test("Unsupported successful login", successful_login, False)

    compromise = {
        **BASE_REPORT,
        "evidence_summary": "The server was compromised."
    }
    run_test("Unsupported server compromise", compromise, False)

    data_theft = {
        **BASE_REPORT,
        "evidence_summary": "Confirmed data theft occurred."
    }
    run_test("Unsupported data theft", data_theft, False)


if __name__ == "__main__":
    main()
