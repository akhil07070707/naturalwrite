from app.config import Settings
from app.providers.base import LLMProvider, ProviderUnavailableError
from app.providers.gemini_provider import GeminiProvider


def get_llm_provider(settings: Settings) -> LLMProvider:
    """Factory returning the configured LLM provider."""
    provider_name = settings.llm_provider.lower().strip()
    if provider_name == "gemini":
        return GeminiProvider(settings)
    raise ProviderUnavailableError(f"Unsupported LLM provider: {settings.llm_provider}")
