"""Deterministic tests for APH 2024-27 rules, IFSC normalizer, penalties, and AA surveillance."""

from __future__ import annotations

from app.services.aph_rules import (
    classify_maturity_tier,
    compute_aph_slab,
    compute_clause_2_22_penalty,
    evaluate_rebit_aa_surveillance,
    normalize_ifsc,
)


def test_aph_slab_leased_multiplier_and_shortfall() -> None:
    res = compute_aph_slab("ENGINEERING", "LEASED", 4_000_000, "syNb0004321")
    assert res["base_slab_inr"] == 3_500_000
    assert res["leased_multiplier"] == 1.5
    assert res["required_deposit_inr"] == 5_250_000
    assert res["shortfall_inr"] == 1_250_000
    assert res["is_compliant"] is False
    assert res["normalized_ifsc"] == "CNRB0004321"
    assert "Canara Bank" in str(res["merged_ifsc_note"])


def test_clause_2_22_penalties_0_10_50() -> None:
    clean = compute_clause_2_22_penalty(2_500_000, 0, False, 0)
    assert clean["penalty_percent"] == 0
    assert clean["net_release_amount_inr"] == 2_500_000

    missing_eoa = compute_clause_2_22_penalty(2_500_000, 1, False, 50_000)
    assert missing_eoa["penalty_percent"] == 10
    assert missing_eoa["statutory_penalty_inr"] == 250_000
    assert missing_eoa["grievance_recovery_inr"] == 50_000
    assert missing_eoa["net_release_amount_inr"] == 2_200_000

    unapproved = compute_clause_2_22_penalty(5_000_000, 2, True, 0)
    assert unapproved["penalty_percent"] == 50
    assert unapproved["net_release_amount_inr"] == 2_500_000


def test_rebit_aa_surveillance_rules() -> None:
    ok_verdict, ok_findings = evaluate_rebit_aa_surveillance(2_500_000, 2_500_000, 0, "ACTIVE", False)
    assert ok_verdict == "COMPLIANT"
    assert ok_findings == []

    bad_verdict, bad_findings = evaluate_rebit_aa_surveillance(2_500_000, 2_375_000, 100_000, "REVOKED", True)
    assert bad_verdict == "BREACH_DETECTED"
    assert len(bad_findings) == 4


def test_maturity_tiers_and_ifsc() -> None:
    assert classify_maturity_tier(-2) == "OVERDUE"
    assert classify_maturity_tier(0) == "T0"
    assert classify_maturity_tier(5) == "T15"
    assert classify_maturity_tier(29) == "T30"
    assert classify_maturity_tier(60) == "T60"
    assert classify_maturity_tier(90) == "T90"
    assert classify_maturity_tier(91) == "NONE"
    code, note = normalize_ifsc("ORBC0100123")
    assert code == "PUNB0100123"
    assert note is not None
