from fastapi import APIRouter, Depends, Request

from app.models import (
    ExpressionReviewRequest,
    ExpressionReviewResponse,
    MeaningPreservationReport,
    VerifyRequest,
)
from app.services.expression_review import analyze_expressions
from app.services.verifier import verify_scientific_meaning

router = APIRouter(prefix="/api", tags=["analysis"])


def _check_rate_limit(request: Request) -> None:
    limiter = getattr(request.app.state, "rate_limiter", None)
    if limiter is not None:
        limiter.check(request)


@router.post(
    "/expression-review",
    response_model=ExpressionReviewResponse,
    dependencies=[Depends(_check_rate_limit)],
)
async def expression_review_endpoint(
    payload: ExpressionReviewRequest,
) -> ExpressionReviewResponse:
    return analyze_expressions(payload.text)


@router.post(
    "/verify-meaning",
    response_model=MeaningPreservationReport,
    dependencies=[Depends(_check_rate_limit)],
)
async def verify_meaning_endpoint(payload: VerifyRequest) -> MeaningPreservationReport:
    return verify_scientific_meaning(payload.original_text, payload.revised_text)
