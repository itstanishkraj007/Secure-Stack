"""Optional non-binding AWS Bedrock drafting assistant for Regional Scrutiny Officers."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import ScrutinyCaseModel
from app.rbac import check_role_permission, resolve_actor_role
from app.schemas import AdvisoryDraftIn, AdvisoryDraftOut
from app.services.advisory_bedrock import generate_non_binding_advisory_draft

router = APIRouter(prefix="/api/v1/advisory", tags=["Optional Advisory (Non-Binding)"])


@router.post("/scrutiny-note", response_model=AdvisoryDraftOut)
async def draft_non_binding_scrutiny_note(
    request: Request,
    payload: AdvisoryDraftIn,
    db: AsyncSession = Depends(get_db),
    role: str = Depends(resolve_actor_role),
) -> AdvisoryDraftOut:
    """Draft non-binding officer memo text via AWS Bedrock Converse in ap-southeast-2."""
    _ = request
    check_role_permission(role, "/api/v1/advisory/scrutiny-note", "write")
    case = (
        await db.execute(select(ScrutinyCaseModel).where(ScrutinyCaseModel.id == payload.case_id))
    ).scalar_one_or_none()
    if not case:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=f"Scrutiny case '{payload.case_id}' not found."
        )

    disc_lines = (
        [f"{d.field_name}: submitted {d.submitted_value}, observed {d.observed_value}" for d in case.discrepancies]
        if payload.include_discrepancies
        else []
    )
    res = generate_non_binding_advisory_draft(
        case_id=case.id,
        institution=case.institution,
        fdr_number=case.fdr_number,
        bank=case.bank,
        issue=case.issue,
        discrepancy_lines=disc_lines,
    )
    return AdvisoryDraftOut(**res)
