from io import BytesIO
import re
from typing import List, Tuple
from xml.sax.saxutils import escape

from docx import Document
from pypdf import PdfReader
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer

from app.models import RewritingMode
from app.providers.base import LLMProvider
from app.services.prompts import MODE_INSTRUCTIONS, SCIENTIFIC_EDITOR_SYSTEM_PROMPT

MAX_FILE_BYTES = 10 * 1024 * 1024  # 10 MB
MAX_CHUNK_CHARS = 3200
MAX_DOC_CHARS = 35000


def _clean_pdf_page_text(raw: str) -> str:
    # Rejoin hyphenated line breaks common in academic PDFs
    text = re.sub(r"-\s*\n\s*", "", raw)
    # Normalize single newlines within paragraphs to spaces, keep double newlines
    paragraphs = re.split(r"\n\s*\n", text)
    cleaned = []
    for p in paragraphs:
        joined = re.sub(r"\s*\n\s*", " ", p).strip()
        if joined:
            cleaned.append(joined)
    return "\n\n".join(cleaned)


def extract_text_from_bytes(filename: str, content: bytes) -> Tuple[str, str, int]:
    """
    Extract structured text from .pdf, .docx, or .txt bytes.
    Returns (extracted_text, file_type, section_or_page_count).
    """
    lower = filename.lower()

    if lower.endswith(".pdf"):
        reader = PdfReader(BytesIO(content))
        pages_text: List[str] = []
        for page in reader.pages:
            raw = page.extract_text() or ""
            cleaned = _clean_pdf_page_text(raw)
            if cleaned:
                pages_text.append(cleaned)
        full_text = "\n\n".join(pages_text).strip()
        return full_text, "pdf", len(reader.pages)

    if lower.endswith(".docx"):
        doc = Document(BytesIO(content))
        paras: List[str] = []
        for p in doc.paragraphs:
            txt = p.text.strip()
            if txt:
                paras.append(txt)
        full_text = "\n\n".join(paras).strip()
        return full_text, "docx", len(paras)

    if lower.endswith(".txt"):
        full_text = content.decode("utf-8", errors="replace").strip()
        paras = [p for p in full_text.split("\n\n") if p.strip()]
        return full_text, "txt", len(paras)

    raise ValueError("Unsupported file format. Please upload a .pdf, .docx, or .txt file.")


def chunk_paragraphs(text: str, max_chars: int = MAX_CHUNK_CHARS) -> List[str]:
    """Split text into paragraph-aligned chunks within max_chars."""
    paragraphs = [p.strip() for p in re.split(r"\n\s*\n", text) if p.strip()]
    chunks: List[str] = []
    current: List[str] = []
    current_len = 0

    for para in paragraphs:
        if current and current_len + len(para) + 2 > max_chars:
            chunks.append("\n\n".join(current))
            current = [para]
            current_len = len(para)
        else:
            current.append(para)
            current_len += len(para) + 2

    if current:
        chunks.append("\n\n".join(current))

    return chunks


async def rewrite_document_text(
    text: str,
    mode: RewritingMode,
    preserve_formatting: bool,
    provider: LLMProvider,
) -> Tuple[str, int]:
    """Rewrite a multi-paragraph document in chunks while preserving structure."""
    if len(text) > MAX_DOC_CHARS:
        raise ValueError(
            f"Document text exceeds the {MAX_DOC_CHARS:,} character limit "
            f"(extracted {len(text):,} characters). Please upload a shorter section."
        )

    chunks = chunk_paragraphs(text)
    mode_instruction = MODE_INSTRUCTIONS[mode]
    formatting_note = (
        "Preserve paragraph breaks, section headings, and any italic/scientific species formatting."
        if preserve_formatting
        else "Use clean paragraph breaks."
    )

    revised_chunks: List[str] = []
    for chunk in chunks:
        user_prompt = (
            f"{mode_instruction}\n"
            f"{formatting_note}\n\n"
            f"Text to revise:\n{chunk}"
        )
        revised = await provider.generate_text(
            system_prompt=SCIENTIFIC_EDITOR_SYSTEM_PROMPT,
            user_prompt=user_prompt,
            temperature=0.25,
        )
        revised_chunks.append(revised.strip())

    return "\n\n".join(revised_chunks), len(chunks)


def generate_pdf_bytes(text: str, title: str = "NaturalWrite Revised Document") -> bytes:
    """Generate a clean, academic-formatted PDF from revised text."""
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=LETTER,
        leftMargin=0.9 * inch,
        rightMargin=0.9 * inch,
        topMargin=0.9 * inch,
        bottomMargin=0.9 * inch,
        title=title,
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "AcademicTitle",
        parent=styles["Heading1"],
        fontName="Times-Bold",
        fontSize=15,
        leading=20,
        spaceAfter=14,
    )
    body_style = ParagraphStyle(
        "AcademicBody",
        parent=styles["Normal"],
        fontName="Times-Roman",
        fontSize=11,
        leading=16.5,
        spaceAfter=10,
    )

    story = [Paragraph(escape(title), title_style), Spacer(1, 4)]

    for para in re.split(r"\n\s*\n", text.strip()):
        cleaned = para.strip()
        if not cleaned:
            continue
        # Convert *italic* markdown spans to <i>italic</i> for scientific names
        safe = escape(cleaned)
        safe = re.sub(r"\*([^*]+)\*", r"<i>\1</i>", safe)
        safe = safe.replace("\n", "<br/>")
        story.append(Paragraph(safe, body_style))

    doc.build(story)
    buffer.seek(0)
    return buffer.getvalue()
