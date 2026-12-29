from app.ai.fallback_report import generate_fallback_report


SCENARIOS = [
    {
        "name": "Repeated failed logins",
        "events": [
            {
                "event_type": "failed_login",
                "description": "12 failed admin login attempts"
            }
        ],
        "expected": ["MEDIUM", "HIGH"]
    },
    {
        "name": "Credential attack with decoy interaction",
        "events": [
            {
                "event_type": "failed_login",
                "description": "12 failed admin login attempts"
            },
            {
                "event_type": "decoy_interaction",
                "description": "User interacted with a decoy API key"
            }
        ],
        "expected": ["HIGH"]
    },
    {
        "name": "Confirmed destructive activity",
        "events": [
            {
                "event_type": "destructive_activity",
                "description": "Confirmed destructive activity on a real system"
            }
        ],
        "expected": ["CRITICAL"]
    }
]


def main():
    print("\nPHANTOMGRID FALLBACK EVALUATION")
    print("=" * 55)

    passed = 0

    for scenario in SCENARIOS:
        report = generate_fallback_report(scenario["events"])
        actual = report["threat_level"]
        expected = scenario["expected"]

        success = actual in expected

        if success:
            passed += 1

        print(f"\nScenario: {scenario['name']}")
        print("Expected:", " or ".join(expected))
        print("Actual:", actual)
        print("Attack type:", report["attack_type"])
        print("Result:", "PASS" if success else "FAIL")

    print("\n" + "=" * 55)
    print(f"RESULT: {passed}/{len(SCENARIOS)} scenarios passed")


if __name__ == "__main__":
    main()
