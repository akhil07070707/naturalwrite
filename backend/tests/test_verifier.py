from app.models import MeaningCheckStatus
from app.services.verifier import verify_scientific_meaning


def test_meaning_verifier_no_obvious_changes():
    orig = "In 420 patients with P. falciparum, sensitivity was 94.2% (Smith et al., 2022)."
    rev = "Among 420 patients infected with P. falciparum, sensitivity reached 94.2% (Smith et al., 2022)."
    report = verify_scientific_meaning(orig, rev)
    assert report.overall_status == MeaningCheckStatus.NO_OBVIOUS_CHANGES


def test_meaning_verifier_detects_number_change():
    orig = "In 420 patients, sensitivity was 94.2%."
    rev = "In 400 patients, sensitivity was 94.2%."
    report = verify_scientific_meaning(orig, rev)
    assert MeaningCheckStatus.NUMERICAL_CHANGED in report.statuses


def test_meaning_verifier_detects_citation_change():
    orig = "Malaria incidence declined (WHO, 2023)."
    rev = "Malaria incidence declined."
    report = verify_scientific_meaning(orig, rev)
    assert MeaningCheckStatus.CITATION_CHANGED in report.statuses


def test_meaning_verifier_detects_causal_shift():
    orig = "Higher BMI was associated with increased risk of hypertension."
    rev = "Higher BMI causes increased risk of hypertension."
    report = verify_scientific_meaning(orig, rev)
    assert MeaningCheckStatus.POSSIBLE_MEANING_CHANGE in report.statuses
