from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.models import HealthResponse
from app.providers.factory import get_llm_provider
from app.rate_limit import SlidingWindowRateLimiter
from app.routers import analyze, documents, rewrite


def create_app() -> FastAPI:
    settings = get_settings()

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description="NaturalWrite Academic Writing Assistant REST API",
    )

    app.state.rate_limiter = SlidingWindowRateLimiter(
        max_requests=settings.rate_limit_requests,
        window_seconds=settings.rate_limit_window_seconds,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(rewrite.router)
    app.include_router(analyze.router)
    app.include_router(documents.router)

    @app.get("/api/health", response_model=HealthResponse, tags=["system"])
    async def health() -> HealthResponse:
        provider = get_llm_provider(settings)
        return HealthResponse(
            status="ok",
            version=settings.app_version,
            provider=provider.name,
            model=provider.model,
            ai_configured=provider.is_configured(),
        )

    return app


app = create_app()
