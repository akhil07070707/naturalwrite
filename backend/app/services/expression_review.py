import re
from collections import Counter
from typing import List, Tuple

from app.models import ExpressionFinding, ExpressionReviewResponse

# Formulaic academic phrases and natural alternatives
FORMULAIC_EXPRESSIONS: List[Tuple[str, str, str]] = [
    (
        "The findings highlight the importance of",
        "Commonly overused formulaic opening that adds wordiness.",
        "These results show the need for",
    ),
    (
        "This underscores the need for",
        "Formulaic transition often used repetitively in discussion sections.",
        "This supports the need for",
    ),
    (
        "It is worth noting that",
        "Filler phrase that delays the main point of the sentence.",
        "Notably,",
    ),
    (
        "In this context",
        "Vague transitional phrase that can often be omitted or made specific.",
        "Here,",
    ),
    (
        "This clearly demonstrates",
        "Overly emphatic phrasing that can overstate observational results.",
        "This indicates",
    ),
    (
        "Plays a crucial role",
        "Cliché academic metaphor; direct verbs are clearer.",
        "contributes substantially to",
    ),
    (
        "Serves as a key factor",
        "Wordy phrasing that can be stated more directly.",
        "is an important factor",
    ),
    (
        "It is imperative to",
        "Overly prescriptive phrasing for scientific reporting.",
        "We should",
    ),
    (
        "Taken together",
        "Formulaic summary opener when used repeatedly.",
        "Overall,",
    ),
]

COMPLEX_VOCABULARY: List[Tuple[str, str, str]] = [
    ("utilize", "Unnecessarily formal synonym for 'use'.", "use"),
    ("utilization", "Unnecessarily formal noun; 'use' is clearer.", "use"),
    ("facilitate", "Often vaguer than 'enable' or 'help'.", "enable"),
    ("elucidate", "Overly ornate verb in most scientific contexts.", "clarify"),
    ("subsequently", "Can often be replaced with 'then' or 'later'.", "then"),
    ("aforementioned", "Legalistic phrasing rarely needed in modern science.", "previously mentioned"),
    ("paramount", "Exaggerated adjective in objective reporting.", "essential"),
    ("myriad", "Imprecise quantifier; prefer specific terms or 'many'.", "many"),
]

TRANSITION_WORDS = ["furthermore", "moreover", "additionally", "consequently", "therefore", "however"]


def analyze_expressions(text: str) -> ExpressionReviewResponse:
    findings: List[ExpressionFinding] = []
    counter = 0

    # 1. Formulaic academic expressions
    for phrase, reason, alt in FORMULAIC_EXPRESSIONS:
        if re.search(rf"\b{re.escape(phrase)}\b", text, re.IGNORECASE):
            counter += 1
            findings.append(
                ExpressionFinding(
                    id=f"expr-{counter}",
                    category="Formulaic Expression",
                    original_expression=phrase,
                    reason=reason,
                    natural_alternative=alt,
                )
            )

    # 2. Unnecessarily complex vocabulary
    for word, reason, alt in COMPLEX_VOCABULARY:
        if re.search(rf"\b{re.escape(word)}\b", text, re.IGNORECASE):
            counter += 1
            findings.append(
                ExpressionFinding(
                    id=f"expr-{counter}",
                    category="Complex Vocabulary",
                    original_expression=word,
                    reason=reason,
                    natural_alternative=alt,
                )
            )

    # 3. Repeated transition words (appearing 2+ times)
    lower_text = text.lower()
    for trans in TRANSITION_WORDS:
        matches = re.findall(rf"\b{re.escape(trans)}\b", lower_text)
        if len(matches) >= 2:
            counter += 1
            findings.append(
                ExpressionFinding(
                    id=f"expr-{counter}",
                    category="Repeated Transition",
                    original_expression=trans.capitalize(),
                    reason=f"Used {len(matches)} times in this passage, which can feel repetitive.",
                    natural_alternative="",
                )
            )

    # 4. Repeated sentence openings
    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", text.strip()) if s.strip()]
    openings = []
    for s in sentences:
        words = s.split()
        if len(words) >= 2:
            openings.append(" ".join(words[:2]).rstrip(","))
    opening_counts = Counter(openings)
    for opening, count in opening_counts.items():
        if count >= 2:
            counter += 1
            findings.append(
                ExpressionFinding(
                    id=f"expr-{counter}",
                    category="Repeated Sentence Opening",
                    original_expression=opening,
                    reason=f"{count} sentences begin with '{opening}'. Varying openings improves readability.",
                    natural_alternative="",
                )
            )

    # 5. Passive constructions that may reduce clarity (e.g., "was observed to be", "it was found that")
    passive_patterns = [
        ("it was found that", "Indirect passive construction.", "we found that"),
        ("was observed to be", "Wordy passive construction.", "was"),
        ("is considered to be", "Wordy passive phrasing.", "is"),
    ]
    for phrase, reason, alt in passive_patterns:
        if re.search(rf"\b{re.escape(phrase)}\b", text, re.IGNORECASE):
            counter += 1
            findings.append(
                ExpressionFinding(
                    id=f"expr-{counter}",
                    category="Passive Construction",
                    original_expression=phrase,
                    reason=reason,
                    natural_alternative=alt,
                )
            )

    summary = (
        f"Identified {len(findings)} expression{'s' if len(findings) != 1 else ''} "
        f"that could be made clearer or less repetitive."
        if findings
        else "No repetitive or formulaic expressions were flagged."
    )

    return ExpressionReviewResponse(
        text=text,
        findings=findings,
        summary=summary,
    )
