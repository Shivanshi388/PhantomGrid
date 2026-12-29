
import asyncio
from app.ai.ollama_client import ollama_client


async def main():
    print("Checking Ollama connection...")

    connected = await ollama_client.check_connection()

    if not connected:
        print("Ollama is not available.")
        return

    print("Ollama connected successfully!")

    print("\nTesting Qwen model...")

    result = await ollama_client.generate(
        prompt="Explain in two sentences why 12 failed admin login attempts are suspicious."
    )

    print("\nQwen Response:")
    print(result)


if __name__ == "__main__":
    asyncio.run(main())
