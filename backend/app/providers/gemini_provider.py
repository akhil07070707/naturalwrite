import asyncio
import time
from google import genai
from google.genai import types

from app.config import Settings
from app.providers.base import LLMProvider, ProviderUnavailableError

FALLBACK_MODELS = [
    "gemini-3-flash-preview",
    "gemini-3.1-flash-lite",
    "gemini-flash-latest",
]


class GeminiProvider(LLMProvider):
    """Gemini API implementation of LLMProvider using the official google-genai SDK."""

    def __init__(self, settings: Settings):
        self.name = "gemini"
        self.model = settings.gemini_model
        self._api_key = settings.gemini_api_key.strip()
        self._client = genai.Client(api_key=self._api_key) if self.is_configured() else None

    def is_configured(self) -> bool:
        return bool(self._api_key and self._api_key != "your_gemini_api_key_here")

    async def generate_text(
        self,
        system_prompt: str,
        user_prompt: str,
        temperature: float = 0.2,
        json_mode: bool = False,
    ) -> str:
        if not self.is_configured() or self._client is None:
            raise ProviderUnavailableError(
                "Gemini API key is not configured. Set GEMINI_API_KEY in backend/.env to enable AI rewriting."
            )

        config = types.GenerateContentConfig(
            system_instruction=system_prompt,
            temperature=temperature,
            response_mime_type="application/json" if json_mode else "text/plain",
        )

        # Try configured model first, then fall back if transient 503/404 occurs
        candidate_models = [self.model] + [m for m in FALLBACK_MODELS if m != self.model]

        def _call() -> str:
            last_exc: Exception | None = None
            for model_name in candidate_models:
                for attempt in range(2):
                    try:
                        response = self._client.models.generate_content(
                            model=model_name,
                            contents=user_prompt,
                            config=config,
                        )
                        return (response.text or "").strip()
                    except Exception as exc:
                        last_exc = exc
                        err_str = str(exc)
                        is_transient = "503" in err_str or "UNAVAILABLE" in err_str or "429" in err_str
                        is_not_found = "404" in err_str or "NOT_FOUND" in err_str
                        if is_not_found:
                            break  # try next fallback model immediately
                        if is_transient and attempt == 0:
                            time.sleep(0.8)
                            continue
                        if is_transient:
                            break  # try next fallback model
                        raise
            raise last_exc or RuntimeError("Unknown Gemini API failure")

        try:
            return await asyncio.to_thread(_call)
        except Exception as exc:
            raise ProviderUnavailableError(f"Gemini API request failed: {exc}") from exc
