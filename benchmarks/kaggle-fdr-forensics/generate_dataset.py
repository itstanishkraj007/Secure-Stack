"""Generate synthetic AICTE FDR forensics & APH slab benchmark dataset for Kaggle."""
from __future__ import annotations

import csv
import hashlib
import random
from datetime import date, timedelta
from pathlib import Path

SLABS_INR = {
    "ENGINEERING": (3500000, 1.5),
    "MANAGEMENT": (2500000, 1.25),
    "PHARMACY": (2500000, 1.25),
    "ARCHITECTURE": (2500000, 1.25),
    "POLYTECHNIC": (1500000, 1.25),
    "INSTITUTION_OF_EMINENCE": (5000000, 1.5),
}

STATES_ZONES = [
    ("Maharashtra", "West Zone", "HDFC Bank", "HDFC0001234"),
    ("Tamil Nadu", "South Zone", "Punjab National Bank", "PUNB0012300"),
    ("Karnataka", "South Zone", "UCO Bank", "UCBA0001876"),
    ("Uttar Pradesh", "North Zone", "State Bank of India", "SBIN0012345"),
    ("Gujarat", "West Zone", "Bank of India", "BKID0008745"),
    ("Telangana", "South Zone", "Canara Bank", "CNRB0001234"),
    ("Rajasthan", "Central Zone", "Indian Overseas Bank", "IOBA0001234"),
    ("Delhi", "North-West Zone", "Central Bank of India", "CBIN0281234"),
]


def main() -> None:
    rng = random.Random(20261125)
    out_dir = Path(__file__).resolve().parent / "data"
    out_dir.mkdir(parents=True, exist_ok=True)
    out_csv = out_dir / "aicte_fdr_forensics_synthetic.csv"

    base_today = date(2025, 10, 30)
    fieldnames = [
        "case_ref",
        "institution_code",
        "state",
        "region_zone",
        "program_category",
        "land_tenure",
        "required_aph_slab_inr",
        "bank_name",
        "ifsc_code",
        "submitted_principal_inr",
        "bank_confirmed_principal_inr",
        "principal_delta_inr",
        "joint_lien_active",
        "pades_byterange_valid",
        "post_sign_byte_append_count",
        "qr_schema_verified",
        "ocr_avg_confidence",
        "ela_noise_divergence_score",
        "missing_eoa_years",
        "continuity_gap_days",
        "days_to_maturity",
        "aa_drawing_power_inr",
        "deterministic_ruling",
        "anomaly_discrepancy_label",
        "record_sha256_prefix",
    ]

    rows: list[dict[str, str | int | float]] = []
    for idx in range(1, 1801):
        state, zone, bank, ifsc = STATES_ZONES[(idx + rng.randint(0, 7)) % len(STATES_ZONES)]
        category = list(SLABS_INR.keys())[idx % len(SLABS_INR)]
        base_slab, leased_mult = SLABS_INR[category]
        land_tenure = "LEASED" if rng.random() < 0.34 else "OWNED"
        required_slab = int(base_slab * leased_mult) if land_tenure == "LEASED" else base_slab

        scenario_roll = rng.random()
        principal_delta = 0
        joint_lien = 1
        pades_valid = 1
        append_count = 0
        qr_verified = 1
        ocr_conf = round(rng.uniform(0.89, 0.99), 4)
        ela_score = round(rng.uniform(0.02, 0.24), 4)
        missing_eoa_years = 0
        continuity_gap_days = 0
        aa_drawing_power = 0

        if scenario_roll < 0.14:
            # Principal under-reporting / mismatch discrepancy
            principal_delta = -rng.choice([125000, 250000, 500000, 750000])
            ela_score = round(rng.uniform(0.45, 0.88), 4)
            ocr_conf = round(rng.uniform(0.72, 0.94), 4)
        elif scenario_roll < 0.22:
            # Post-sign tampering or missing PAdES
            pades_valid = 0
            append_count = rng.randint(1, 4)
            ela_score = round(rng.uniform(0.58, 0.95), 4)
        elif scenario_roll < 0.28:
            # Lien missing or overdraft/encumbrance active
            joint_lien = 0
            aa_drawing_power = rng.choice([100000, 350000, 800000])
        elif scenario_roll < 0.33:
            # Low scan / OCR + QR inconclusive
            qr_verified = 0
            ocr_conf = round(rng.uniform(0.38, 0.64), 4)
            ela_score = round(rng.uniform(0.28, 0.49), 4)

        if rng.random() < 0.08:
            missing_eoa_years = rng.choice([1, 2])
        if rng.random() < 0.06:
            continuity_gap_days = rng.randint(1, 45)

        submitted_principal = required_slab
        bank_principal = max(0, submitted_principal + principal_delta)
        days_to_maturity = rng.randint(-30, 720)

        has_discrepancy = int(
            principal_delta != 0 or joint_lien == 0 or pades_valid == 0 or aa_drawing_power > 0
        )
        if principal_delta != 0 or pades_valid == 0 or joint_lien == 0 or aa_drawing_power > 0:
            ruling = "SCRUTINY_HOLD_CRITICAL"
        elif qr_verified == 0 or ocr_conf < 0.70 or continuity_gap_days > 0:
            ruling = "SCRUTINY_REVIEW_REQUIRED"
        elif days_to_maturity <= 30:
            ruling = "ACTIVE_WATCHDOG_ALERT"
        else:
            ruling = "COMPLIANT_VERIFIED"

        issue_date = base_today - timedelta(days=rng.randint(30, 1000))
        payload = f"FDR-{idx:04d}|{state}|{category}|{bank_principal}|{issue_date.isoformat()}".encode()
        rec_hash = hashlib.sha256(payload).hexdigest()[:16]

        rows.append(
            {
                "case_ref": f"SIM-SCR-{idx:04d}",
                "institution_code": f"AICTE-SIM-{10000 + idx}",
                "state": state,
                "region_zone": zone,
                "program_category": category,
                "land_tenure": land_tenure,
                "required_aph_slab_inr": required_slab,
                "bank_name": bank,
                "ifsc_code": ifsc,
                "submitted_principal_inr": submitted_principal,
                "bank_confirmed_principal_inr": bank_principal,
                "principal_delta_inr": principal_delta,
                "joint_lien_active": joint_lien,
                "pades_byterange_valid": pades_valid,
                "post_sign_byte_append_count": append_count,
                "qr_schema_verified": qr_verified,
                "ocr_avg_confidence": ocr_conf,
                "ela_noise_divergence_score": ela_score,
                "missing_eoa_years": missing_eoa_years,
                "continuity_gap_days": continuity_gap_days,
                "days_to_maturity": days_to_maturity,
                "aa_drawing_power_inr": aa_drawing_power,
                "deterministic_ruling": ruling,
                "anomaly_discrepancy_label": has_discrepancy,
                "record_sha256_prefix": rec_hash,
            }
        )

    with out_csv.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)

    print(f"Wrote {len(rows)} rows to {out_csv} ({out_csv.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
