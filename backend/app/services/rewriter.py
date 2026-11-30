import json
from app.models import (
    GrammarIssue,
    GrammarResponse,
    RewriteRequest,
    RewriteResponse,
    SentenceImproveRequest,
    SentenceImproveResponse,
)
from app.providers.base import LLMProvider
from app.services.document_processor import MAX_CHUNK_CHARS, rewrite_document_text
from app.services.prompts import (
    GRAMMAR_SYSTEM_PROMPT,
    MODE_INSTRUCTIONS,
    SCIENTIFIC_EDITOR_SYSTEM_PROMPT,
    SENTENCE_ACTION_INSTRUCTIONS,
)
from app.services.verifier import verify_scientific_meaning


async def rewrite_academic_text(
    req: RewriteRequest,
    provider: LLMProvider,
) -> RewriteResponse:
    if len(req.text) > MAX_CHUNK_CHARS:
        revised_text, _ = await rewrite_document_text(
            req.text,
            mode=req.mode,
            preserve_formatting=req.preserve_formatting,
            provider=provider,
        )
    else:
        mode_instruction = MODE_INSTRUCTIONS[req.mode]
        formatting_note = (
            "Preserve paragraph breaks and any markdown/italic formatting (e.g., *P. falciparum*)."
            if req.preserve_formatting
            else "Use clean paragraph breaks."
        )

        user_prompt = (
            f"{mode_instruction}\n"
            f"{formatting_note}\n\n"
            f"Text to revise:\n{req.text}"
        )

        revised_text = await provider.generate_text(
            system_prompt=SCIENTIFIC_EDITOR_SYSTEM_PROMPT,
            user_prompt=user_prompt,
            temperature=0.25,
        )

    meaning_report = None
    if req.run_verification:
        meaning_report = verify_scientific_meaning(req.text, revised_text)

    return RewriteResponse(
        original_text=req.text,
        revised_text=revised_text,
        mode=req.mode,
        provider=provider.name,
        model=provider.model,
        meaning_report=meaning_report,
    )


async def improve_single_sentence(
    req: SentenceImproveRequest,
    provider: LLMProvider,
) -> SentenceImproveResponse:
    action_instruction = SENTENCE_ACTION_INSTRUCTIONS[req.action]
    context_block = f"\nSurrounding paragraph context (for reference only, return only the revised sentence):\n{req.context}\n" if req.context else ""

    user_prompt = (
        f"Task: {action_instruction}\n"
        f"{context_block}\n"
        f"Sentence to revise:\n{req.sentence}\n\n"
        "Return ONLY the revised sentence."
    )

    improved = await provider.generate_text(
        system_prompt=SCIENTIFIC_EDITOR_SYSTEM_PROMPT,
        user_prompt=user_prompt,
        temperature=0.2,
    )

    return SentenceImproveResponse(
        original_sentence=req.sentence,
        improved_sentence=improved,
        action=req.action,
        provider=provider.name,
        model=provider.model,
    )


async def check_academic_grammar(
    text: str,
    provider: LLMProvider,
) -> GrammarResponse:
    raw = await provider.generate_text(
        system_prompt=GRAMMAR_SYSTEM_PROMPT,
        user_prompt=f"Text to check:\n{text}",
        temperature=0.1,
        json_mode=True,
    )

    corrected_text = text
    issues: list[GrammarIssue] = []

    try:
        parsed = json.loads(raw)
        if isinstance(parsed, dict):
            corrected_text = str(parsed.get("corrected_text", text)).strip() or text
            raw_issues = parsed.get("issues", [])
            if isinstance(raw_issues, list):
                for item in raw_issues[:25]:
                    if isinstance(item, dict) and item.get("original") and item.get("corrected"):
                        issues.append(
                            GrammarIssue(
                                original=str(item["original"]),
                                corrected=str(item["corrected"]),
                                reason=str(item.get("reason", "Grammar or style improvement.")),
                            )
                        )
    except json.JSONDecodeError:
        corrected_text = raw or text

    return GrammarResponse(
        original_text=text,
        corrected_text=corrected_text,
        issues=issues,
        provider=provider.name,
        model=provider.model,
    )
