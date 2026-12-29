import asyncio
import json

from app.ai.report_generator import generate_report


async def main():
    events = [
        {
            "event_type": "failed_login",
            "description": "12 failed admin login attempts"
        },
        {
            "event_type": "decoy_access",
            "description": "User accessed a fake admin dashboard"
        },
        {
            "event_type": "decoy_interaction",
            "description": "User interacted with a decoy API key"
        }
    ]

    print("Generating PhantomGrid AI threat report...")

    try:
        report = await generate_report(events)

        print("\nREPORT GENERATED SUCCESSFULLY\n")
        print(json.dumps(report, indent=4))

    except Exception as error:
        print("\nREPORT GENERATION FAILED")
        print(type(error).__name__, ":", error)


if __name__ == "__main__":
    asyncio.run(main())
