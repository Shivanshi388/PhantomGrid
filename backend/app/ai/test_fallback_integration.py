import asyncio
import json
from unittest.mock import AsyncMock, patch

from app.ai.ollama_client import ollama_client
from app.ai.report_generator import generate_report


async def main():
    events = [
        {
            "event_type": "failed_login",
            "description": "12 failed admin login attempts"
        },
        {
            "event_type": "decoy_access",
            "description": (
                "Accessed fake admin dashboard and "
                "interacted with decoy API key"
            )
        }
    ]

    with patch.object(
        ollama_client,
        "generate",
        new=AsyncMock(
            side_effect=ConnectionError("Simulated Ollama failure")
        )
    ):
        report = await generate_report(events)

    print("\nFALLBACK REPORT GENERATED SUCCESSFULLY\n")
    print(json.dumps(report, indent=4))

    assert report["threat_level"] == "HIGH"
    assert report["confidence"] == "MEDIUM"
    assert report["_source"] == "fallback"

    print("\nTEST PASSED: Fallback works when Ollama fails.")


if __name__ == "__main__":
    asyncio.run(main())
