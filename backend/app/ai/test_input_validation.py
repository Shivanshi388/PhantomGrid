from app.ai.report_generator import validate_events


TEST_CASES = [
    ("Valid event", [
        {"event_type": "failed_login", "description": "One failed login"}
    ], True),

    ("Empty event list", [], False),

    ("Missing event type", [
        {"description": "One failed login"}
    ], False),

    ("Missing description", [
        {"event_type": "failed_login"}
    ], False),

    ("Empty event dictionary", [{}], False),

    ("Empty event type", [
        {"event_type": " ", "description": "One failed login"}
    ], False),

    ("Empty description", [
        {"event_type": "failed_login", "description": " "}
    ], False),

    ("Event is not a dictionary", [
        "failed login"
    ], False),

    ("Event type has invalid data type", [
        {"event_type": 123, "description": "One failed login"}
    ], False),

    ("Description has invalid data type", [
        {"event_type": "failed_login", "description": 123}
    ], False),

    ("Additional event fields allowed", [
        {
            "event_type": "failed_login",
            "description": "One failed login",
            "source_ip": "192.168.1.10",
            "timestamp": "2026-12-29T10:00:00"
        }
    ], True)
]


def main():
    print("\nPHANTOMGRID INPUT VALIDATION TESTS")
    print("=" * 60)

    passed = 0

    for name, events, expected in TEST_CASES:
        try:
            validate_events(events)
            accepted = True
        except (ValueError, TypeError):
            accepted = False

        success = accepted == expected

        if success:
            passed += 1

        print(f"{name}: {'PASS' if success else 'FAIL'}")

    print("\n" + "=" * 60)
    print(f"RESULT: {passed}/{len(TEST_CASES)} tests passed")


if __name__ == "__main__":
    main()
