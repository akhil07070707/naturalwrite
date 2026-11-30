from io import BytesIO
from docx import Document
from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import StreamingResponse

from app.config import Settings, get_settings
from app.models import (
    ExportDocxRequest,
    GrammarRequest,
    GrammarResponse,
    RewriteRequest,
    RewriteResponse,
    SentenceImproveRequest,
    SentenceImproveResponse,
)
from app.providers.base import ProviderUnavailableError
from app.providers.factory import get_llm_provider
from app.services.rewriter import (
    check_academic_grammar,
    improve_single_sentence,
    rewrite_academic_text,
)

router = APIRouter(prefix="/api", tags=["rewriting"])


def _check_rate_limit(request: Request) -> None:
    limiter = getattr(request.app.state, "rate_limiter", None)
    if limiter is not None:
        limiter.check(request)


@router.post("/rewrite", response_model=RewriteResponse, dependencies=[Depends(_check_rate_limit)])
async def rewrite_endpoint(
    payload: RewriteRequest,
    settings: Settings = Depends(get_settings),
) -> RewriteResponse:
    provider = get_llm_provider(settings)
    try:
        return await rewrite_academic_text(payload, provider)
    except ProviderUnavailableError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc


@router.post(
    "/sentence-improve",
    response_model=SentenceImproveResponse,
    dependencies=[Depends(_check_rate_limit)],
)
async def sentence_improve_endpoint(
    payload: SentenceImproveRequest,
    settings: Settings = Depends(get_settings),
) -> SentenceImproveResponse:
    provider = get_llm_provider(settings)
    try:
        return await improve_single_sentence(payload, provider)
    except ProviderUnavailableError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc


@router.post("/grammar", response_model=GrammarResponse, dependencies=[Depends(_check_rate_limit)])
async def grammar_endpoint(
    payload: GrammarRequest,
    settings: Settings = Depends(get_settings),
) -> GrammarResponse:
    provider = get_llm_provider(settings)
    try:
        return await check_academic_grammar(payload.text, provider)
    except ProviderUnavailableError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc


@router.post("/export-docx", dependencies=[Depends(_check_rate_limit)])
async def export_docx_endpoint(payload: ExportDocxRequest) -> StreamingResponse:
    doc = Document()
    doc.add_heading(payload.title, level=1)
    for para in payload.text.split("\n\n"):
        cleaned = para.strip()
        if cleaned:
            doc.add_paragraph(cleaned)

    buffer = BytesIO()
    doc.save(buffer)
    buffer.seek(0)

    return StreamingResponse(
        buffer,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": 'attachment; filename="naturalwrite-revised.docx"'},
    )
