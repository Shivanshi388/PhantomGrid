from app.ai.report_generator import validate_events
from app.schemas.report import ReportRequest


def run_check(name, function, expected):
    try:
        function()
        actual = True
    except Exception:
        actual = False

    result = "PASS" if actual == expected else "FAIL"
    print(f"{name}: {result}")


def main():
    print("\nPHANTOMGRID SIZE LIMIT TESTS")
    print("=" * 55)

    valid_event = {
        "event_type": "failed_login",
        "description": "Failed login"
    }

    run_check(
        "100 events accepted internally",
        lambda: validate_events([valid_event] * 100),
        True
    )

    run_check(
        "101 events rejected internally",
        lambda: validate_events([valid_event] * 101),
        False
    )

    run_check(
        "2000-character description accepted internally",
        lambda: validate_events([{
            "event_type": "failed_login",
            "description": "A" * 2000
        }]),
        True
    )

    run_check(
        "2001-character description rejected internally",
        lambda: validate_events([{
            "event_type": "failed_login",
            "description": "A" * 2001
        }]),
        False
    )

    run_check(
        "100-character event type accepted internally",
        lambda: validate_events([{
            "event_type": "A" * 100,
            "description": "Failed login"
        }]),
        True
    )

    run_check(
        "101-character event type rejected internally",
        lambda: validate_events([{
            "event_type": "A" * 101,
            "description": "Failed login"
        }]),
        False
    )

    run_check(
        "101 events rejected by API schema",
        lambda: ReportRequest(events=[
            {
                "event_type": "failed_login",
                "description": "Failed login"
            }
        ] * 101),
        False
    )

    print("\n" + "=" * 55)
    print("SIZE LIMIT TESTS FINISHED")


if __name__ == "__main__":
    main()
