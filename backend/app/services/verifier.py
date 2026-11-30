import re
from collections import Counter
from typing import List

from app.models import (
    MeaningCheckDetail,
    MeaningCheckStatus,
    MeaningPreservationReport,
)

# Regex patterns for scientific elements
NUMBER_PATTERN = re.compile(r"(?<![A-Za-z])\d+(?:[.,]\d+)?%?(?![A-Za-z])")
CITATION_PARENS_PATTERN = re.compile(
    r"\([A-Z][A-Za-z\s,&.\-]+?\d{4}[a-z]?(?:;\s*[A-Z][A-Za-z\s,&.\-]+?\d{4}[a-z]?)*\)"
)
CITATION_BRACKET_PATTERN = re.compile(r"\[\d+(?:\s*[-–,]\s*\d+)*\]")
TABLE_FIG_PATTERN = re.compile(r"\b(?:Table|Fig\.?|Figure)\s+\d+[A-Za-z]?\b", re.IGNORECASE)
SCIENTIFIC_ABBREV_PATTERN = re.compile(r"\b[A-Z]{2,}(?:-[A-Z0-9]+)?\b")
SPECIES_PATTERN = re.compile(r"\b[A-Z]\.\s*[a-z]{3,}\b")

CAUSAL_TERMS = {
    "causes", "caused", "cause", "leads to", "led to", "results in", "resulted in",
    "proves", "proved", "demonstrates that", "confirms that", "determines",
}
ASSOCIATIVE_TERMS = {
    "associated with", "correlated with", "linked to", "related to", "may suggest",
    "suggests", "suggest", "appears to", "tends to", "observed",
}
DIRECTION_POSITIVE = {"increase", "increased", "increases", "higher", "elevated", "improved", "reduced risk", "protective"}
DIRECTION_NEGATIVE = {"decrease", "decreased", "decreases", "lower", "reduced", "worsened", "elevated risk"}


def _extract_numbers(text: str) -> Counter[str]:
    # Ignore trailing footnote digits attached directly to words (e.g., "guidelines7")
    cleaned = re.sub(r"\b([A-Za-z]{2,})\d+\b", r"\1", text)
    return Counter(NUMBER_PATTERN.findall(cleaned))


def _extract_citations(text: str) -> Counter[str]:
    items: List[str] = []
    items.extend(CITATION_PARENS_PATTERN.findall(text))
    items.extend(CITATION_BRACKET_PATTERN.findall(text))
    items.extend(TABLE_FIG_PATTERN.findall(text))
    return Counter(items)


def _extract_scientific_terms(text: str) -> Counter[str]:
    items: List[str] = []
    for abbr in SCIENTIFIC_ABBREV_PATTERN.findall(text):
        # Normalize plural 's' on acronyms (e.g., ACTs -> ACT, RDTs -> RDT)
        normalized = abbr[:-1] if len(abbr) >= 3 and abbr.endswith("s") else abbr
        items.append(normalized)
    items.extend(SPECIES_PATTERN.findall(text))
    return Counter(items)


def _contains_any(text_lower: str, phrases: set[str]) -> List[str]:
    found = []
    for p in sorted(phrases):
        if re.search(rf"\b{re.escape(p)}\b", text_lower):
            found.append(p)
    return found


def verify_scientific_meaning(original: str, revised: str) -> MeaningPreservationReport:
    """
    Compares original and revised academic paragraphs across key scientific dimensions:
    1. Numerical values, percentages, dates, sample sizes
    2. Citations, reference numbers, Table/Figure references
    3. Scientific terminology, abbreviations, and species names
    4. Causal vs associative language & direction of findings
    """
    statuses: List[MeaningCheckStatus] = []
    details: List[MeaningCheckDetail] = []

    # 1. Numerical values
    orig_nums = _extract_numbers(original)
    rev_nums = _extract_numbers(revised)
    nums_match = orig_nums == rev_nums
    if not nums_match:
        statuses.append(MeaningCheckStatus.NUMERICAL_CHANGED)
    details.append(
        MeaningCheckDetail(
            category="Numerical Values",
            passed=nums_match,
            message=(
                "All numerical values, percentages, and dates match."
                if nums_match
                else "One or more numerical values, percentages, or dates differ between versions."
            ),
            original_items=list((orig_nums - rev_nums).elements()),
            revised_items=list((rev_nums - orig_nums).elements()),
        )
    )

    # 2. Citations & Table/Figure references
    orig_cites = _extract_citations(original)
    rev_cites = _extract_citations(revised)
    cites_match = orig_cites == rev_cites
    if not cites_match:
        statuses.append(MeaningCheckStatus.CITATION_CHANGED)
    details.append(
        MeaningCheckDetail(
            category="Citations & References",
            passed=cites_match,
            message=(
                "All in-text citations, table references, and figure references are preserved."
                if cites_match
                else "Some citations or table/figure references appear to have changed."
            ),
            original_items=list((orig_cites - rev_cites).elements()),
            revised_items=list((rev_cites - orig_cites).elements()),
        )
    )

    # 3. Scientific terminology & abbreviations
    orig_terms = _extract_scientific_terms(original)
    rev_terms = _extract_scientific_terms(revised)
    missing_terms = list((orig_terms - rev_terms).elements())
    added_terms = list((rev_terms - orig_terms).elements())
    terms_match = not missing_terms and not added_terms
    if not terms_match:
        statuses.append(MeaningCheckStatus.TERMINOLOGY_CHANGED)
    details.append(
        MeaningCheckDetail(
            category="Scientific Terminology",
            passed=terms_match,
            message=(
                "Scientific abbreviations and species notations are preserved."
                if terms_match
                else "Scientific abbreviations or species notations differ."
            ),
            original_items=missing_terms,
            revised_items=added_terms,
        )
    )

    # 4. Causal vs associative & direction of findings
    orig_lower = original.lower()
    rev_lower = revised.lower()
    orig_causal = _contains_any(orig_lower, CAUSAL_TERMS)
    rev_causal = _contains_any(rev_lower, CAUSAL_TERMS)
    orig_assoc = _contains_any(orig_lower, ASSOCIATIVE_TERMS)
    rev_assoc = _contains_any(rev_lower, ASSOCIATIVE_TERMS)

    causal_shift = (not orig_causal and bool(rev_causal) and bool(orig_assoc)) or (
        bool(orig_causal) and not rev_causal and bool(rev_assoc)
    )

    orig_pos = _contains_any(orig_lower, DIRECTION_POSITIVE)
    rev_pos = _contains_any(rev_lower, DIRECTION_POSITIVE)
    orig_neg = _contains_any(orig_lower, DIRECTION_NEGATIVE)
    rev_neg = _contains_any(rev_lower, DIRECTION_NEGATIVE)

    direction_shift = (bool(orig_pos) and not rev_pos and bool(rev_neg)) or (
        bool(orig_neg) and not rev_neg and bool(rev_pos)
    )

    meaning_ok = not causal_shift and not direction_shift
    if not meaning_ok:
        statuses.append(MeaningCheckStatus.POSSIBLE_MEANING_CHANGE)

    details.append(
        MeaningCheckDetail(
            category="Causal & Directional Claims",
            passed=meaning_ok,
            message=(
                "No obvious shift between association and causation or finding direction detected."
                if meaning_ok
                else "Potential shift detected between associative/causal wording or finding direction."
            ),
            original_items=orig_causal + orig_assoc,
            revised_items=rev_causal + rev_assoc,
        )
    )

    if not statuses:
        statuses = [MeaningCheckStatus.NO_OBVIOUS_CHANGES]
    else:
        statuses = list(dict.fromkeys(statuses))

    return MeaningPreservationReport(
        overall_status=statuses[0],
        statuses=statuses,
        details=details,
    )
