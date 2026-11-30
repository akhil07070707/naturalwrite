import pytest
from httpx import ASGITransport, AsyncClient

from app.main import app


@pytest.mark.asyncio
async def test_health_endpoint():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["provider"] == "gemini"


@pytest.mark.asyncio
async def test_expression_review_endpoint():
    payload = {
        "text": (
            "In this context, it is worth noting that the findings highlight the importance of "
            "early screening. Furthermore, we should utilize better tools. Furthermore, this plays a crucial role."
        )
    }
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post("/api/expression-review", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert len(data["findings"]) >= 4
    categories = {f["category"] for f in data["findings"]}
    assert "Formulaic Expression" in categories
    assert "Complex Vocabulary" in categories
    assert "Repeated Transition" in categories


@pytest.mark.asyncio
async def test_verify_meaning_endpoint():
    payload = {
        "original_text": "Sensitivity was 94.2% (Smith et al., 2022).",
        "revised_text": "Sensitivity was 94.2% (Smith et al., 2022).",
    }
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post("/api/verify-meaning", json=payload)
    assert response.status_code == 200
    assert response.json()["overall_status"] == "No obvious changes detected."


@pytest.mark.asyncio
async def test_export_docx_endpoint():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post(
            "/api/export-docx",
            json={"text": "First paragraph.\n\nSecond paragraph.", "title": "Test Doc"},
        )
    assert response.status_code == 200
    assert (
        response.headers["content-type"]
        == "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    )
    assert len(response.content) > 500


@pytest.mark.asyncio
async def test_rewrite_without_api_key_returns_503(monkeypatch):
    from app.config import get_settings

    monkeypatch.setenv("GEMINI_API_KEY", "")
    get_settings.cache_clear()
    try:
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            response = await client.post(
                "/api/rewrite",
                json={"text": "Malaria remains a major health challenge.", "mode": "natural_academic"},
            )
        # Without GEMINI_API_KEY configured, backend should gracefully return 503 Service Unavailable
        assert response.status_code == 503
        assert "GEMINI_API_KEY" in response.json()["detail"]
    finally:
        get_settings.cache_clear()
