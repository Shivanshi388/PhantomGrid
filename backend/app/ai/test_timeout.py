import asyncio
from unittest.mock import patch

from app.ai.ollama_client import ollama_client
from app.ai.report_generator import generate_report


original_wait_for = asyncio.wait_for


async def slow_ollama(*args, **kwargs):
    await asyncio.sleep(5)


async def short_deadline(awaitable, timeout):
    return await original_wait_for(awaitable, timeout=0.1)


async def main():
    events = [
        {
            "event_type": "failed_login",
            "description": "12 failed admin login attempts"
        }
    ]

    with patch.object(
        ollama_client,
        "generate",
        new=slow_ollama
    ):
        with patch(
            "app.ai.report_generator.asyncio.wait_for",
            new=short_deadline
        ):
            start = asyncio.get_running_loop().time()
            report = await generate_report(events)
            elapsed = asyncio.get_running_loop().time() - start

    print("\nTIMEOUT CANCELLATION TEST")
    print("Elapsed seconds:", round(elapsed, 2))
    print("Report source:", report["_source"])

    assert report["_source"] == "fallback"
    assert elapsed < 1

    print("\nTEST PASSED: Slow coroutine was cancelled and fallback worked.")


if __name__ == "__main__":
    asyncio.run(main())
