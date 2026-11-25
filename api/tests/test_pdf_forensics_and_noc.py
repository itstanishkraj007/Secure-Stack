"""Deterministic tests for PyMuPDF/pyHanko/QR/OCR document forensics and WeasyPrint PDF generation."""

from __future__ import annotations

import io

import pymupdf
import pypdf
import qrcode

from app.services.pdf_forensics import analyze_uploaded_pdf
from app.services.pdf_generator import render_deficit_memo_pdf, render_noc_pdf


def _build_synthetic_fdr_pdf_with_qr() -> bytes:
    """Create a real multi-object PDF containing mandatory AICTE FDR text and QR matrix."""
    qr_img = qrcode.make("AICTE|FDR/SBI/2026/009911|2500000|SBIN0012345", box_size=6, border=2)
    qr_buf = io.BytesIO()
    qr_img.save(qr_buf, format="PNG")

    doc = pymupdf.open()
    page = doc.new_page()
    page.insert_text(
        (72, 72),
        (
            "STATE BANK OF INDIA - STATUTORY SECURITY DEPOSIT FDR\n"
            "Instrument: FDR/SBI/2026/009911\n"
            "IFSC: SBIN0012345\n"
            "Principal Amount: INR 25,00,000\n"
            "Maturity Date: 15 Jan 2029\n"
            "Holder: Joint Lien with Regional Officer, AICTE and Pune Institute of Technology\n"
        ),
        fontsize=11,
    )
    page.insert_image(pymupdf.Rect(400, 72, 520, 192), stream=qr_buf.getvalue())
    out = doc.tobytes()
    doc.close()
    return out


def test_pdf_forensics_pipeline_extracts_qr_text_and_reports_unsigned_honestly() -> None:
    pdf_bytes = _build_synthetic_fdr_pdf_with_qr()
    analysis = analyze_uploaded_pdf(pdf_bytes)

    assert len(analysis["sha256_digest"]) == 64
    # Unsigned synthetic PDF must NEVER be falsely reported as PAdES PASS
    assert analysis["pades_status"] == "INCONCLUSIVE"
    assert "No CMS /Sig digital signature" in analysis["pades_details"]
    assert analysis["qr_status"] == "PASS"
    assert "FDR/SBI/2026/009911" in str(analysis["qr_payload"])
    assert analysis["lien_clause_detected"] is True
    assert analysis["extracted_fields"]["fdrNumber"] == "FDR/SBI/2026/009911"
    assert analysis["extracted_fields"]["ifsc"] == "SBIN0012345"
    assert analysis["ela_status"] == "HEURISTIC"


def test_weasyprint_noc_and_deficit_memo_generation() -> None:
    noc_bytes = render_noc_pdf(
        release_id="REL-2024-011",
        sanction_order_no="AICTE/NOC/2026/011",
        institution="COEP Technological University",
        fdr_number="FDR/BOI/2024/002156",
        principal_inr=1850000,
        penalty_percent=0,
        penalty_inr=0,
        net_release_inr=1850000,
        approver_name="Dr. Krishnamurthy Iyer",
        audit_hash="a" * 64,
    )
    assert noc_bytes.startswith(b"%PDF-")
    reader = pypdf.PdfReader(io.BytesIO(noc_bytes))
    extracted = "\n".join(page.extract_text() or "" for page in reader.pages)
    assert "AICTE/NOC/2026/011" in extracted
    assert "FDR/BOI/2024/002156" in extracted

    def1_bytes = render_deficit_memo_pdf(
        case_id="SCR-2024-089",
        institution="MIT College of Engineering, Pune",
        fdr_number="FDR/HDFC/2023/003421",
        bank="HDFC Bank",
        issue="Principal Amount Mismatch",
        officer_name="Ravi Shankar Prasad",
        note="Confirmed ₹23,75,000 vs ₹25,00,000.",
        discrepancies=[("Principal Amount", "₹25,00,000", "₹23,75,000", "MAJOR")],
    )
    assert def1_bytes.startswith(b"%PDF-")
