"""Deterministic HTML/CSS -> PDF generator (WeasyPrint) for AICTE Bank NOCs & Form DEF-1 Memos."""

from __future__ import annotations

import base64
import html
import io

import qrcode


def _qr_data_uri(payload: str) -> str:
    img = qrcode.make(payload, box_size=4, border=1)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    encoded = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/png;base64,{encoded}"


def render_noc_pdf(
    *,
    release_id: str,
    sanction_order_no: str,
    institution: str,
    fdr_number: str,
    principal_inr: int,
    penalty_percent: int,
    penalty_inr: int,
    net_release_inr: int,
    approver_name: str,
    audit_hash: str,
) -> bytes:
    """Render deterministic statutory Bank Lien Release NOC & PFMS Sanction Order PDF via WeasyPrint."""
    qr_uri = _qr_data_uri(f"AICTE-NOC|{release_id}|{sanction_order_no}|{fdr_number}|{audit_hash[:16]}")
    html_str = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  @page {{ size: A4; margin: 18mm; }}
  body {{ font-family: sans-serif; color: #0F172A; font-size: 11pt; line-height: 1.5; }}
  .banner {{ border-bottom: 3px solid #047857; padding-bottom: 10px; margin-bottom: 18px; display: flex; justify-content: space-between; }}
  .title {{ font-size: 14pt; font-weight: bold; color: #064E3B; }}
  .sub {{ font-size: 9pt; color: #475569; }}
  .badge {{ background: #ECFDF5; border: 1px solid #A7F3D0; color: #065F46; padding: 3px 8px; font-size: 8.5pt; font-weight: bold; white-space: nowrap; }}
  table {{ width: 100%; border-collapse: collapse; margin: 16px 0; }}
  th, td {{ border: 1px solid #CBD5E1; padding: 8px 10px; text-align: left; font-size: 10pt; }}
  th {{ background: #F8FAFC; color: #334155; width: 38%; }}
  .mono {{ font-family: monospace; }}
  .footer {{ margin-top: 26px; border-top: 1px solid #CBD5E1; padding-top: 12px; font-size: 9pt; color: #475569; display: flex; justify-content: space-between; align-items: center; }}
</style>
</head>
<body>
  <div class="banner">
    <div>
      <div class="title">ALL INDIA COUNCIL FOR TECHNICAL EDUCATION</div>
      <div class="sub">Regulation Bureau • Statutory Security Deposit &amp; FDR Clearance Cell</div>
      <div class="sub">Nelson Mandela Marg, Vasant Kunj, New Delhi - 110070</div>
    </div>
    <div><span class="badge">SANCTION ORDER NO: {html.escape(sanction_order_no)}</span></div>
  </div>

  <h2>BANK JOINT-LIEN RELEASE NO OBJECTION CERTIFICATE (FORMAT-2 NOC)</h2>
  <p>
    Pursuant to completion of all five mandatory AICTE clearance gates (Scrutiny, PGRC, Vigilance, Finance/Grants, and Legal NOC)
    for Release Request <strong class="mono">{html.escape(release_id)}</strong>, the Council authorizes lien termination on the Fixed Deposit Receipt detailed below.
  </p>

  <table>
    <tr><th>Approved Technical Institution</th><td>{html.escape(institution)}</td></tr>
    <tr><th>FDR Instrument Reference</th><td class="mono">{html.escape(fdr_number)}</td></tr>
    <tr><th>Gross Principal Value</th><td class="mono">INR {principal_inr:,}</td></tr>
    <tr><th>Clause 2.22 Statutory Deduction ({penalty_percent}%)</th><td class="mono">INR {penalty_inr:,}</td></tr>
    <tr><th>Authorized Net Settlement Value</th><td class="mono"><strong>INR {net_release_inr:,}</strong></td></tr>
    <tr><th>Authorizing DDO / Approver</th><td>{html.escape(approver_name)}</td></tr>
    <tr><th>SHA-256 Audit Chain Anchor</th><td class="mono">{html.escape(audit_hash)}</td></tr>
  </table>

  <p>
    This document is deterministically generated from cryptographically chained clearance records in Secure Stack AICTE SDMS.
  </p>

  <div class="footer">
    <div>
      <strong>Authorised Electronic Sanction</strong><br/>
      Signed by: {html.escape(approver_name)}<br/>
      Verification Hash: <span class="mono">{html.escape(audit_hash[:24])}...</span>
    </div>
    <img src="{qr_uri}" alt="Verification QR" width="84" height="84" />
  </div>
</body>
</html>"""
    from weasyprint import HTML

    return bytes(HTML(string=html_str).write_pdf())


def render_deficit_memo_pdf(
    *,
    case_id: str,
    institution: str,
    fdr_number: str,
    bank: str,
    issue: str,
    officer_name: str,
    note: str,
    discrepancies: list[tuple[str, str, str, str]],
) -> bytes:
    """Render deterministic Form DEF-1 Statutory Deficit Memorandum via WeasyPrint."""
    qr_uri = _qr_data_uri(f"AICTE-DEF1|{case_id}|{fdr_number}")
    rows_html = (
        "".join(
            f"<tr><td>{html.escape(fld)}</td><td class='mono'>{html.escape(sub)}</td>"
            f"<td class='mono'>{html.escape(obs)}</td><td>{html.escape(sev)}</td></tr>"
            for fld, sub, obs, sev in discrepancies
        )
        or "<tr><td colspan='4'>No open numeric discrepancies recorded; manual inspection hold.</td></tr>"
    )

    html_str = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  @page {{ size: A4; margin: 18mm; }}
  body {{ font-family: sans-serif; color: #0F172A; font-size: 11pt; line-height: 1.5; }}
  .hdr {{ border-bottom: 3px solid #B45309; padding-bottom: 10px; margin-bottom: 18px; }}
  .title {{ font-size: 14pt; font-weight: bold; color: #7C2D12; }}
  table {{ width: 100%; border-collapse: collapse; margin: 16px 0; }}
  th, td {{ border: 1px solid #CBD5E1; padding: 8px 10px; text-align: left; font-size: 10pt; }}
  th {{ background: #FFFBEB; color: #7C2D12; }}
  .mono {{ font-family: monospace; }}
  .box {{ background: #F8FAFC; border: 1px solid #CBD5E1; padding: 12px; margin-top: 12px; }}
</style>
</head>
<body>
  <div class="hdr">
    <div class="title">AICTE REGIONAL SCRUTINY DESK — FORM DEF-1 DEFICIENCY MEMORANDUM</div>
    <div>Case Reference: <strong class="mono">{html.escape(case_id)}</strong> | FDR: <strong class="mono">{html.escape(fdr_number)}</strong></div>
  </div>

  <p><strong>To:</strong> The Nodal Officer, {html.escape(institution)}</p>
  <p><strong>Issuing Bank:</strong> {html.escape(bank)}<br/><strong>Observed Issue:</strong> {html.escape(issue)}</p>

  <table>
    <thead>
      <tr><th>Field</th><th>Institution Submitted</th><th>Observed / Bank Confirmed</th><th>Severity</th></tr>
    </thead>
    <tbody>{rows_html}</tbody>
  </table>

  <div class="box">
    <strong>Regional Officer Ruling Note ({html.escape(officer_name)}):</strong><br/>
    {html.escape(note)}
  </div>

  <div style="margin-top: 22px; display: flex; justify-content: space-between; align-items: center;">
    <div>
      Issued per APH 2024-27 Scrutiny Protocol.<br/>
      Officer: {html.escape(officer_name)}
    </div>
    <img src="{qr_uri}" alt="DEF-1 QR" width="76" height="76" />
  </div>
</body>
</html>"""
    from weasyprint import HTML

    return bytes(HTML(string=html_str).write_pdf())
