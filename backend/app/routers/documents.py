from io import BytesIO
from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile, status
from fastapi.responses import StreamingResponse

from app.config import Settings, get_settings
from app.models import DocumentRewriteResponse, ExportDocxRequest, RewritingMode
from app.providers.base import ProviderUnavailableError
from app.providers.factory import get_llm_provider
from app.services.document_processor import (
    MAX_FILE_BYTES,
    extract_text_from_bytes,
    generate_pdf_bytes,
    rewrite_document_text,
)
from app.services.verifier import verify_scientific_meaning

router = APIRouter(prefix="/api", tags=["documents"])


def _check_rate_limit(request: Request) -> None:
    limiter = getattr(request.app.state, "rate_limiter", None)
    if limiter is not None:
        limiter.check(request)


@router.post(
    "/document-rewrite",
    response_model=DocumentRewriteResponse,
    dependencies=[Depends(_check_rate_limit)],
)
async def document_rewrite_endpoint(
    file: UploadFile = File(...),
    mode: RewritingMode = Form(default=RewritingMode.NATURAL_ACADEMIC),
    preserve_formatting: bool = Form(default=True),
    run_verification: bool = Form(default=True),
    settings: Settings = Depends(get_settings),
) -> DocumentRewriteResponse:
    filename = file.filename or "document.txt"
    content = await file.read()

    if not content:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty.")
    if len(content) > MAX_FILE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File size exceeds the 10 MB limit.",
        )

    try:
        original_text, file_type, count = extract_text_from_bytes(filename, content)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Could not read {filename}: {exc}",
        ) from exc

    if not original_text.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No selectable text could be extracted from this file (scanned image PDFs are not supported).",
        )

    provider = get_llm_provider(settings)
    try:
        revised_text, chunks_processed = await rewrite_document_text(
            original_text,
            mode=mode,
            preserve_formatting=preserve_formatting,
            provider=provider,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    except ProviderUnavailableError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc

    meaning_report = verify_scientific_meaning(original_text, revised_text) if run_verification else None

    return DocumentRewriteResponse(
        filename=filename,
        file_type=file_type,
        sections_or_pages=count,
        chunks_processed=chunks_processed,
        original_text=original_text,
        revised_text=revised_text,
        mode=mode,
        provider=provider.name,
        model=provider.model,
        meaning_report=meaning_report,
    )


@router.post("/export-pdf", dependencies=[Depends(_check_rate_limit)])
async def export_pdf_endpoint(payload: ExportDocxRequest) -> StreamingResponse:
    pdf_bytes = generate_pdf_bytes(payload.text, title=payload.title)
    return StreamingResponse(
        BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="naturalwrite-revised.pdf"'},
    )
