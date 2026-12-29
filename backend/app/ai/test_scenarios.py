import asyncio

from app.ai.report_generator import generate_report
from app.ai.fallback_report import generate_fallback_report


SCENARIOS = [
    {
        "name": "Single failed login",
        "expected": ["LOW", "MEDIUM"],
        "events": [
            {
                "event_type": "failed_login",
                "description": "One failed admin login attempt"
            }
        ]
    },
    {
        "name": "Repeated failed logins",
        "expected": ["MEDIUM", "HIGH"],
        "events": [
            {
                "event_type": "failed_login",
                "description": "12 failed admin login attempts"
            }
        ]
    },
    {
        "name": "Login attempts with decoy interaction",
        "expected": ["MEDIUM", "HIGH"],
        "events": [
            {
                "event_type": "failed_login",
                "description": "12 failed admin login attempts"
            },
            {
                "event_type": "decoy_interaction",
                "description": "User interacted with a decoy API key"
            }
        ]
    },
    {
        "name": "Fake admin access alone",
        "expected": ["LOW", "MEDIUM"],
        "events": [
            {
                "event_type": "decoy_access",
                "description": "User accessed a fake admin dashboard"
            }
        ]
    },
    {
        "name": "Destructive activity",
        "expected": ["CRITICAL"],
        "events": [
            {
                "event_type": "destructive_activity",
                "description": "Confirmed destructive activity on a real system"
            }
        ]
    }
]


def run_fallback_evaluation():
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
        print(f"Expected: {expected}")
        print(f"Actual:   {actual}")
        print(f"Result:   {'PASS' if success else 'FAIL'}")

    print("\n" + "=" * 55)
    print(f"Fallback evaluation: {passed}/{len(SCENARIOS)} passed")


async def run_ai_evaluation():
    print("\nPHANTOMGRID AI EVALUATION")
    print("=" * 55)

    for scenario in SCENARIOS:
        print(f"\nTesting: {scenario['name']}")

        try:
            report = await generate_report(scenario["events"])

            actual = report["threat_level"]
            expected = scenario["expected"]

            print(f"Expected: {expected}")
            print(f"Actual:   {actual}")
            print(f"Source:   {report.get('_source', 'unknown')}")
            print(f"Result:   {'PASS' if actual in expected else 'FAIL'}")

        except Exception as error:
            print(f"ERROR: {type(error).__name__}: {error}")


if __name__ == "__main__":
    run_fallback_evaluation()
