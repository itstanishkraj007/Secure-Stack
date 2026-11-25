"""Optional strictly non-binding AWS Bedrock scrutiny memo drafting assistant.

Important: Statutory compliance decisions, APH slabs, pyHanko signature checks, and penalty
calculations are 100% deterministic. Bedrock is used exclusively on-demand by Regional Officers
for human-reviewed memo wording drafts in ap-southeast-2 and never alters verification rulings.
"""

from __future__ import annotations

from typing import Literal, TypedDict

import boto3
from botocore.exceptions import BotoCoreError, ClientError

from app.config import get_settings


class AdvisoryResult(TypedDict):
    case_id: str
    model_id: str | None
    aws_region: str
    status: Literal["GENERATED", "UNAVAILABLE_FALLBACK"]
    non_binding_notice: str
    draft_summary: str


def generate_non_binding_advisory_draft(
    *,
    case_id: str,
    institution: str,
    fdr_number: str,
    bank: str,
    issue: str,
    discrepancy_lines: list[str],
) -> AdvisoryResult:
    """Call AWS Bedrock Converse in ap-southeast-2 for a clearly labeled non-binding officer note."""
    settings = get_settings()
    notice = (
        "NON-BINDING ADVISORY DRAFT: Statutory compliance determinations in Secure Stack rely "
        "strictly on deterministic APH rules, pyHanko cryptography, and triple-source comparison."
    )

    if not settings.bedrock_enabled:
        return {
            "case_id": case_id,
            "model_id": None,
            "aws_region": settings.bedrock_region,
            "status": "UNAVAILABLE_FALLBACK",
            "non_binding_notice": notice,
            "draft_summary": _deterministic_fallback_note(case_id, institution, fdr_number, issue, discrepancy_lines),
        }

    prompt = (
        "You are an administrative drafting assistant for an AICTE Regional Scrutiny Officer in India. "
        "Write a concise, formal 3-sentence inspection memo draft referencing ONLY the facts below. "
        "Do not invent statutes, legal verdicts, or banking figures not listed.\n\n"
        f"Case ID: {case_id}\n"
        f"Institution: {institution}\n"
        f"FDR Number: {fdr_number} ({bank})\n"
        f"Primary Issue: {issue}\n"
        f"Observed Discrepancies: {'; '.join(discrepancy_lines) if discrepancy_lines else 'None recorded'}\n"
    )

    try:
        client = boto3.client("bedrock-runtime", region_name=settings.bedrock_region)
        resp = client.converse(
            modelId=settings.bedrock_model_id,
            messages=[{"role": "user", "content": [{"text": prompt}]}],
            inferenceConfig={"maxTokens": 220, "temperature": 0.1},
        )
        content_blocks = resp.get("output", {}).get("message", {}).get("content", [])
        text = "".join(block.get("text", "") for block in content_blocks).strip()
        if not text:
            raise ValueError("Empty Bedrock response content")
        return {
            "case_id": case_id,
            "model_id": settings.bedrock_model_id,
            "aws_region": settings.bedrock_region,
            "status": "GENERATED",
            "non_binding_notice": notice,
            "draft_summary": text,
        }
    except (BotoCoreError, ClientError, ValueError):
        return {
            "case_id": case_id,
            "model_id": settings.bedrock_model_id,
            "aws_region": settings.bedrock_region,
            "status": "UNAVAILABLE_FALLBACK",
            "non_binding_notice": notice,
            "draft_summary": _deterministic_fallback_note(case_id, institution, fdr_number, issue, discrepancy_lines),
        }


def _deterministic_fallback_note(
    case_id: str,
    institution: str,
    fdr_number: str,
    issue: str,
    discrepancy_lines: list[str],
) -> str:
    details = "; ".join(discrepancy_lines) if discrepancy_lines else "no open field mismatches"
    return (
        f"Draft Memo for {case_id} ({institution}, {fdr_number}): Deterministic scrutiny recorded '{issue}' "
        f"with {details}. Nodal Officer confirmation and core banking reconciliation evidence are required "
        "prior to progression across downstream AICTE clearance gates."
    )
