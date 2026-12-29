import httpx
import json
from typing import Any

from app.core.config import settings


class OllamaClient:
    """Handles communication between PhantomGrid and Ollama."""

    def __init__(
        self,
        model: str = settings.ollama_model,
        base_url: str = settings.ollama_base_url,
        timeout: float = settings.ollama_timeout
    ):
        self.model = model
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout

    async def check_connection(self) -> bool:
        """Checks whether Ollama is running."""
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(
                    f"{self.base_url}/api/tags"
                )
                response.raise_for_status()
                return True

        except (httpx.HTTPError, ValueError):
            return False

    async def generate(
        self,
        prompt: str,
        system_prompt: str = (
            "You are PhantomGrid, a cybersecurity "
            "threat analysis assistant. Be accurate "
            "and never invent security events."
        ),
        json_mode: bool = False
    ) -> Any:
        """Send a prompt to Ollama and return its response."""

        if not prompt.strip():
            raise ValueError("Prompt cannot be empty.")

        payload = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": prompt}
            ],
            "stream": False,
            "options": {"temperature": 0.2}
        }

        if json_mode:
            payload["format"] = "json"

        try:
            async with httpx.AsyncClient(
                timeout=self.timeout
            ) as client:
                response = await client.post(
                    f"{self.base_url}/api/chat",
                    json=payload
                )
                response.raise_for_status()

                data = response.json()
                content = data.get("message", {}).get("content", "")

                if not content:
                    raise RuntimeError(
                        "Ollama returned an empty response."
                    )

                if json_mode:
                    try:
                        return json.loads(content)
                    except json.JSONDecodeError as exc:
                        raise ValueError(
                            "Ollama returned invalid JSON."
                        ) from exc

                return content

        except httpx.TimeoutException as exc:
            raise RuntimeError(
                "Ollama request timed out."
            ) from exc

        except httpx.ConnectError as exc:
            raise RuntimeError(
                "Cannot connect to Ollama. Check whether Ollama is running."
            ) from exc

        except httpx.HTTPStatusError as exc:
            raise RuntimeError(
                f"Ollama API returned HTTP {exc.response.status_code}."
            ) from exc


ollama_client = OllamaClient()
