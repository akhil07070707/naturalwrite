from abc import ABC, abstractmethod
from typing import Optional


class ProviderUnavailableError(Exception):
    """Raised when the configured LLM provider is not configured or unreachable."""


class LLMProvider(ABC):
    """Abstract base class for modular LLM providers."""

    name: str
    model: str

    @abstractmethod
    def is_configured(self) -> bool:
        """Return True when required credentials are present."""

    @abstractmethod
    async def generate_text(
        self,
        system_prompt: str,
        user_prompt: str,
        temperature: float = 0.2,
        json_mode: bool = False,
    ) -> str:
        """Generate text from the model given system and user prompts."""
