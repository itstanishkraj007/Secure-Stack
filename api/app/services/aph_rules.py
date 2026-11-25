"""Deterministic AICTE Approval Process Handbook (APH) 2024-27 rules, RBI IFSC merge map, and ReBIT AA rules."""

from __future__ import annotations

import re
from typing import TypedDict


class SlabResult(TypedDict):
    program_category: str
    land_tenure: str
    base_slab_inr: int
    leased_multiplier: float
    required_deposit_inr: int
    proposed_principal_inr: int
    shortfall_inr: int
    is_compliant: bool
    clause_reference: str
    normalized_ifsc: str | None
    merged_ifsc_note: str | None


class PenaltyResult(TypedDict):
    principal_amount_inr: int
    penalty_percent: int
    statutory_penalty_inr: int
    grievance_recovery_inr: int
    net_release_amount_inr: int
    clause_applied: str
    rationale: str

# APH Chapter 1 Table 1.4 Statutory Slabs (in INR) & Clause 1.9 Leased-Land Multiplier
APH_SLAB_TABLE: dict[str, tuple[int, float, str]] = {
    "ENGINEERING": (3_500_000, 1.5, "APH 2024-27 Chapter 1 Table 1.4(a) + Clause 1.9"),
    "MANAGEMENT": (2_500_000, 1.25, "APH 2024-27 Chapter 1 Table 1.4(b) + Clause 1.9"),
    "PHARMACY": (2_500_000, 1.25, "APH 2024-27 Chapter 1 Table 1.4(c) + Clause 1.9"),
    "ARCHITECTURE": (2_500_000, 1.25, "APH 2024-27 Chapter 1 Table 1.4(d) + Clause 1.9"),
    "POLYTECHNIC": (1_500_000, 1.25, "APH 2024-27 Chapter 1 Table 1.4(e) + Clause 1.9"),
    "INSTITUTION_OF_EMINENCE": (5_000_000, 1.5, "APH 2024-27 Chapter 1 Table 1.4(f) + Clause 1.9"),
}

# Known RBI Bank Amalgamation legacy IFSC prefixes -> Acquirer Bank IFSC prefixes
RBI_MERGED_IFSC_PREFIXES: dict[str, tuple[str, str]] = {
    "SYNB": ("CNRB", "Syndicate Bank merged into Canara Bank (Apr 2020) — normalized IFSC prefix CNRB"),
    "CORP": ("UBIN", "Corporation Bank merged into Union Bank of India (Apr 2020) — normalized prefix UBIN"),
    "ANDB": ("UBIN", "Andhra Bank merged into Union Bank of India (Apr 2020) — normalized prefix UBIN"),
    "ALLA": ("IDIB", "Allahabad Bank merged into Indian Bank (Apr 2020) — normalized prefix IDIB"),
    "ORBC": ("PUNB", "Oriental Bank of Commerce merged into PNB (Apr 2020) — normalized prefix PUNB"),
    "UTBI": ("PUNB", "United Bank of India merged into PNB (Apr 2020) — normalized prefix PUNB"),
    "VIJB": ("BARB", "Vijaya Bank merged into Bank of Baroda (Apr 2019) — normalized prefix BARB"),
    "DENA": ("BARB", "Dena Bank merged into Bank of Baroda (Apr 2019) — normalized prefix BARB"),
}


def normalize_ifsc(ifsc: str | None) -> tuple[str | None, str | None]:
    """Normalize IFSC and annotate legacy RBI bank merger transitions deterministically."""
    if not ifsc:
        return None, None
    cleaned = re.sub(r"[^A-Za-z0-9]", "", ifsc).upper()
    if len(cleaned) >= 4 and cleaned[:4] in RBI_MERGED_IFSC_PREFIXES:
        new_prefix, note = RBI_MERGED_IFSC_PREFIXES[cleaned[:4]]
        return f"{new_prefix}{cleaned[4:]}", note
    return cleaned, None


def compute_aph_slab(
    program_category: str,
    land_tenure: str,
    proposed_principal_inr: int,
    ifsc_code: str | None = None,
) -> SlabResult:
    """Compute required AICTE deposit slab cleanly with integer arithmetic."""
    key = program_category.upper()
    if key not in APH_SLAB_TABLE:
        key = "ENGINEERING"
    base_slab, leased_mult, clause = APH_SLAB_TABLE[key]
    multiplier = leased_mult if land_tenure.upper() == "LEASED" else 1.0
    required_deposit = int(round(base_slab * multiplier))
    shortfall = max(0, required_deposit - proposed_principal_inr)
    norm_ifsc, merged_note = normalize_ifsc(ifsc_code)

    return {
        "program_category": key,
        "land_tenure": land_tenure.upper(),
        "base_slab_inr": base_slab,
        "leased_multiplier": multiplier,
        "required_deposit_inr": required_deposit,
        "proposed_principal_inr": proposed_principal_inr,
        "shortfall_inr": shortfall,
        "is_compliant": shortfall == 0,
        "clause_reference": clause,
        "normalized_ifsc": norm_ifsc,
        "merged_ifsc_note": merged_note,
    }


def compute_clause_2_22_penalty(
    principal_amount_inr: int,
    missing_eoa_years: int,
    unapproved_closure_or_default: bool,
    student_grievance_recovery_inr: int,
) -> PenaltyResult:
    """Compute deterministic APH Clause 2.22(h)/(i) statutory penalty (0%, 10%, or 50%)."""
    if unapproved_closure_or_default:
        penalty_percent = 50
        clause = "APH Clause 2.22(i) — Forfeiture Penalty (50%)"
        rationale = (
            "Institution closed or defaulted without Council prior NOC: mandatory 50% statutory forfeiture applied."
        )
    elif missing_eoa_years >= 1:
        penalty_percent = 10
        clause = "APH Clause 2.22(h) — Missing EoA Penalty (10%)"
        rationale = (
            f"Missing Extension of Approval across {missing_eoa_years} academic year(s): "
            "mandatory 10% deduction applied."
        )
    else:
        penalty_percent = 0
        clause = "APH Clause 2.22 Clean Settlement (0%)"
        rationale = "Continuous Extension of Approval verified; zero statutory penalty applicable."

    statutory_penalty = (principal_amount_inr * penalty_percent) // 100
    grievance_deduction = min(principal_amount_inr - statutory_penalty, max(0, student_grievance_recovery_inr))
    net_release = max(0, principal_amount_inr - statutory_penalty - grievance_deduction)

    return {
        "principal_amount_inr": principal_amount_inr,
        "penalty_percent": penalty_percent,
        "statutory_penalty_inr": statutory_penalty,
        "grievance_recovery_inr": grievance_deduction,
        "net_release_amount_inr": net_release,
        "clause_applied": clause,
        "rationale": rationale,
    }


def classify_maturity_tier(days_to_maturity: int) -> str:
    """Deterministic Watchdog T-90 / T-60 / T-30 / T-15 / T-0 / OVERDUE classifier."""
    if days_to_maturity < 0:
        return "OVERDUE"
    if days_to_maturity == 0:
        return "T0"
    if days_to_maturity <= 15:
        return "T15"
    if days_to_maturity <= 30:
        return "T30"
    if days_to_maturity <= 60:
        return "T60"
    if days_to_maturity <= 90:
        return "T90"
    return "NONE"


def evaluate_rebit_aa_surveillance(
    principal_inr: int,
    live_current_value_inr: int,
    drawing_power_inr: int,
    consent_status: str,
    nesl_charge_flag: bool,
) -> tuple[str, list[str]]:
    """Deterministic ReBIT term_deposit_v1.2 surveillance threshold checker."""
    findings: list[str] = []
    if live_current_value_inr < principal_inr:
        findings.append(
            f"PRINCIPAL_DEFICIT: live balance ₹{live_current_value_inr:,} is below pledged principal ₹{principal_inr:,}"
        )
    if drawing_power_inr > 0:
        findings.append(
            f"ENCUMBRANCE_DETECTED: overdraft/drawing power of ₹{drawing_power_inr:,} violates unencumbered joint lien"
        )
    if consent_status.upper() == "REVOKED":
        findings.append("AA_CONSENT_REVOKED: ReBIT periodic consent handle was unilaterally revoked")
    if nesl_charge_flag:
        findings.append("NESL_CHARGE_FLAG: Secondary third-party charge registered on NeSL")

    verdict = "BREACH_DETECTED" if findings else "COMPLIANT"
    return verdict, findings
