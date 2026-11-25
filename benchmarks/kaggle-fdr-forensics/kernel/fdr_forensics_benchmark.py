"""Secure Stack Offline Forensics & Deterministic Calibration Benchmark (Kaggle Kernel).

Clarification: In production AICTE SDMS governance, statutory determinations (APH slabs,
PAdES /ByteRange cryptographic checks, Dual-Source CBS comparison, and Clause 2.22 penalties)
execute deterministically with zero ML overrides. This offline Kaggle benchmark calibrates
secondary image/ELA triage thresholds strictly for prioritization analytics.
"""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, roc_auc_score
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler

def _locate_dataset() -> Path:
    kaggle_root = Path("/kaggle/input")
    if kaggle_root.exists():
        found = next(kaggle_root.rglob("aicte_fdr_forensics_synthetic.csv"), None)
        if found is not None:
            return found
    local_candidate = Path(__file__).resolve().parent.parent / "data" / "aicte_fdr_forensics_synthetic.csv"
    if local_candidate.exists():
        return local_candidate
    raise FileNotFoundError(
        f"Dataset CSV not found; /kaggle/input contents={list(kaggle_root.rglob('*')) if kaggle_root.exists() else []}"
    )


data_path = _locate_dataset()

df = pd.read_csv(data_path)
print(f"Loaded {len(df)} records from {data_path}")
print("\nDeterministic ruling distribution:")
print(df["deterministic_ruling"].value_counts().to_string())

# 1. Verify exact deterministic statutory rules recover 100% of binary discrepancy flags
det_flag = (
    (df["principal_delta_inr"] != 0)
    | (df["joint_lien_active"] == 0)
    | (df["pades_byterange_valid"] == 0)
    | (df["aa_drawing_power_inr"] > 0)
).astype(int)
det_exact_accuracy = float((det_flag == df["anomaly_discrepancy_label"]).mean())
print(f"\nDeterministic statutory engine accuracy vs ground truth: {det_exact_accuracy:.4%}")

# 2. Offline heuristic triage calibration (ELA divergence + byte appends + OCR confidence + QR state)
feature_cols = [
    "ela_noise_divergence_score",
    "post_sign_byte_append_count",
    "ocr_avg_confidence",
    "qr_schema_verified",
    "continuity_gap_days",
]
X = df[feature_cols].to_numpy(dtype=float)
y = df["anomaly_discrepancy_label"].to_numpy(dtype=int)

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42, stratify=y)
scaler = StandardScaler()
X_train_s = scaler.fit_transform(X_train)
X_test_s = scaler.transform(X_test)

clf = LogisticRegression(class_weight="balanced", max_iter=500, random_state=42)
clf.fit(X_train_s, y_train)
probs = clf.predict_proba(X_test_s)[:, 1]
preds = (probs >= 0.5).astype(int)
auc = float(roc_auc_score(y_test, probs))

print(f"\nSecondary Heuristic Triage Calibration ROC-AUC: {auc:.4f}")
print(classification_report(y_test, preds, target_names=["NO_ANOMALY", "DISCREPANCY_TRIAGE"]))

summary = {
    "dataset_rows": int(len(df)),
    "deterministic_rule_exact_accuracy": det_exact_accuracy,
    "heuristic_triage_roc_auc": round(auc, 4),
    "ruling_counts": {str(k): int(v) for k, v in df["deterministic_ruling"].value_counts().to_dict().items()},
    "ela_high_risk_threshold": 0.45,
    "feature_coefficients": {
        name: round(float(coef), 4) for name, coef in zip(feature_cols, clf.coef_[0], strict=True)
    },
    "governance_note": "Heuristic probabilities only assist triage queue ordering; statutory rulings remain 100% deterministic.",
}

out_dir = Path("calibration_output")
out_dir.mkdir(exist_ok=True)
(out_dir / "calibration_report.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
print("\nCalibration summary exported:")
print(json.dumps(summary, indent=2))
