from enum import Enum
from typing import List, Optional
from pydantic import BaseModel, Field


class RewritingMode(str, Enum):
    NATURAL_ACADEMIC = "natural_academic"
    SIMPLE_SCIENTIFIC = "simple_scientific"
    JOURNAL_WRITING = "journal_writing"
    DEEP_RESTRUCTURING = "deep_restructuring"


class SentenceAction(str, Enum):
    SIMPLIFY = "simplify"
    IMPROVE_FLOW = "improve_flow"
    MAKE_DIRECT = "make_direct"
    REDUCE_REPETITION = "reduce_repetition"
    PRESERVE_TECHNICAL = "preserve_technical"


class RewriteRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=25000, description="Academic text to revise")
    mode: RewritingMode = Field(default=RewritingMode.NATURAL_ACADEMIC)
    preserve_formatting: bool = Field(default=True)
    run_verification: bool = Field(default=True)


class MeaningCheckStatus(str, Enum):
    NO_OBVIOUS_CHANGES = "No obvious changes detected."
    NUMERICAL_CHANGED = "Numerical values changed."
    TERMINOLOGY_CHANGED = "Scientific terminology changed."
    CITATION_CHANGED = "Citation or reference changed."
    POSSIBLE_MEANING_CHANGE = "Possible change in scientific meaning."


class MeaningCheckDetail(BaseModel):
    category: str
    passed: bool
    message: str
    original_items: List[str] = Field(default_factory=list)
    revised_items: List[str] = Field(default_factory=list)


class MeaningPreservationReport(BaseModel):
    overall_status: MeaningCheckStatus
    statuses: List[MeaningCheckStatus] = Field(default_factory=list)
    details: List[MeaningCheckDetail] = Field(default_factory=list)
    disclaimer: str = (
        "Automated verification checks numerical values, citations, terminology, and causal language, "
        "but cannot guarantee perfect scientific meaning preservation. Always review the revised text carefully."
    )


class RewriteResponse(BaseModel):
    original_text: str
    revised_text: str
    mode: RewritingMode
    provider: str
    model: str
    meaning_report: Optional[MeaningPreservationReport] = None


class SentenceImproveRequest(BaseModel):
    sentence: str = Field(..., min_length=1, max_length=3000)
    action: SentenceAction = Field(default=SentenceAction.IMPROVE_FLOW)
    context: Optional[str] = Field(default=None, max_length=10000)


class SentenceImproveResponse(BaseModel):
    original_sentence: str
    improved_sentence: str
    action: SentenceAction
    provider: str
    model: str


class GrammarRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=25000)


class GrammarIssue(BaseModel):
    original: str
    corrected: str
    reason: str


class GrammarResponse(BaseModel):
    original_text: str
    corrected_text: str
    issues: List[GrammarIssue] = Field(default_factory=list)
    provider: str
    model: str


class ExpressionReviewRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=25000)


class ExpressionFinding(BaseModel):
    id: str
    category: str
    original_expression: str
    reason: str
    natural_alternative: str
    context_snippet: str = ""


class ExpressionReviewResponse(BaseModel):
    text: str
    findings: List[ExpressionFinding] = Field(default_factory=list)
    summary: str
    disclaimer: str = (
        "This review highlights repetitive, formulaic, or overly complex phrasing to improve clarity. "
        "It does not determine whether text was written by AI."
    )


class VerifyRequest(BaseModel):
    original_text: str = Field(..., min_length=1, max_length=25000)
    revised_text: str = Field(..., min_length=1, max_length=25000)


class ExportDocxRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=50000)
    title: str = Field(default="NaturalWrite Revised Document", max_length=200)


class DocumentRewriteResponse(BaseModel):
    filename: str
    file_type: str
    sections_or_pages: int
    chunks_processed: int
    original_text: str
    revised_text: str
    mode: RewritingMode
    provider: str
    model: str
    meaning_report: Optional[MeaningPreservationReport] = None


class HealthResponse(BaseModel):
    status: str
    version: str
    provider: str
    model: str
    ai_configured: bool
