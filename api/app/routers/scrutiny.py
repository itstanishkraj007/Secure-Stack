"""Regional Officer scrutiny queue, ruling persistence, and Form DEF-1 PDF generation routes."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import InstrumentModel, ScrutinyCaseModel
from app.rbac import check_role_permission, resolve_actor_role
from app.schemas import AssignScrutinyIn, ScrutinyCaseOut, ScrutinyDecisionIn
from app.services.audit_chain import append_audit_event
from app.services.pdf_generator import render_deficit_memo_pdf

router = APIRouter(prefix="/api/v1/scrutiny", tags=["Scrutiny"])


@router.get("/cases", response_model=list[ScrutinyCaseOut])
async def list_scrutiny_cases(
    db: AsyncSession = Depends(get_db),
    role: str = Depends(resolve_actor_role),
) -> list[ScrutinyCaseOut]:
    """List all scrutiny cases ordered by SLA urgency."""
    check_role_permission(role, "/api/v1/scrutiny/cases", "read")
    rows = (await db.execute(select(ScrutinyCaseModel).order_by(ScrutinyCaseModel.sla_hours.asc()))).scalars().all()
    return [ScrutinyCaseOut.model_validate(c) for c in rows]


@router.get("/cases/{case_id}", response_model=ScrutinyCaseOut)
async def get_scrutiny_case(
    case_id: str,
    db: AsyncSession = Depends(get_db),
    role: str = Depends(resolve_actor_role),
) -> ScrutinyCaseOut:
    """Fetch complete scrutiny case with triple-source diff, verification checks & discrepancies."""
    check_role_permission(role, f"/api/v1/scrutiny/cases/{case_id}", "read")
    case = (await db.execute(select(ScrutinyCaseModel).where(ScrutinyCaseModel.id == case_id))).scalar_one_or_none()
    if not case:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Scrutiny case '{case_id}' not found.")
    return ScrutinyCaseOut.model_validate(case)


@router.post("/cases/{case_id}/assign", response_model=ScrutinyCaseOut)
async def assign_scrutiny_case(
    case_id: str,
    payload: AssignScrutinyIn,
    db: AsyncSession = Depends(get_db),
    role: str = Depends(resolve_actor_role),
) -> ScrutinyCaseOut:
    """Assign an unassigned or queued case to a Regional Scrutiny Officer."""
    check_role_permission(role, f"/api/v1/scrutiny/cases/{case_id}/assign", "write")
    case = (await db.execute(select(ScrutinyCaseModel).where(ScrutinyCaseModel.id == case_id))).scalar_one_or_none()
    if not case:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Scrutiny case '{case_id}' not found.")

    case.assigned_to = payload.officer_email
    case.assigned_to_name = payload.officer_name
    case.status = "IN_PROGRESS"

    await append_audit_event(
        db,
        actor_email=payload.officer_email,
        actor_role=role,
        action="SCRUTINY_ASSIGNED",
        target_type="ScrutinyCase",
        target_id=case_id,
        correlation_id=f"req-{uuid.uuid4().hex[:6]}",
    )
    await db.commit()
    await db.refresh(case)
    return ScrutinyCaseOut.model_validate(case)


@router.post("/cases/{case_id}/decision", response_model=ScrutinyCaseOut)
async def record_scrutiny_decision(
    case_id: str,
    payload: ScrutinyDecisionIn,
    db: AsyncSession = Depends(get_db),
    role: str = Depends(resolve_actor_role),
) -> ScrutinyCaseOut:
    """Record officer scrutiny decision, resolve discrepancies if approved, and append audit block."""
    check_role_permission(role, f"/api/v1/scrutiny/cases/{case_id}/decision", "write")
    case = (await db.execute(select(ScrutinyCaseModel).where(ScrutinyCaseModel.id == case_id))).scalar_one_or_none()
    if not case:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Scrutiny case '{case_id}' not found.")

    case.status = payload.status
    case.decision_note = payload.note

    if payload.status == "RESOLVED":
        for d in case.discrepancies:
            d.status = "RESOLVED"
        ins = (
            await db.execute(select(InstrumentModel).where(InstrumentModel.id == case.instrument_id))
        ).scalar_one_or_none()
        if ins and ins.lifecycle_status == "UNDER_SCRUTINY":
            ins.lifecycle_status = "ACTIVE"

    await append_audit_event(
        db,
        actor_email=payload.actor_email,
        actor_role=role,
        action="DECISION_RECORDED",
        target_type="ScrutinyCase",
        target_id=case_id,
        correlation_id=f"req-{uuid.uuid4().hex[:6]}",
    )
    await db.commit()
    await db.refresh(case)
    return ScrutinyCaseOut.model_validate(case)


@router.get("/cases/{case_id}/deficit-memo.pdf")
async def download_deficit_memo_pdf(
    case_id: str,
    db: AsyncSession = Depends(get_db),
    role: str = Depends(resolve_actor_role),
) -> Response:
    """Generate and stream Form DEF-1 Statutory Deficiency Memorandum PDF via WeasyPrint."""
    check_role_permission(role, f"/api/v1/scrutiny/cases/{case_id}/deficit-memo.pdf", "read")
    case = (await db.execute(select(ScrutinyCaseModel).where(ScrutinyCaseModel.id == case_id))).scalar_one_or_none()
    if not case:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Scrutiny case '{case_id}' not found.")

    discrepancies = [(d.field_name, d.submitted_value, d.observed_value, d.severity) for d in case.discrepancies]
    pdf_bytes = render_deficit_memo_pdf(
        case_id=case.id,
        institution=case.institution,
        fdr_number=case.fdr_number,
        bank=case.bank,
        issue=case.issue,
        officer_name=case.assigned_to_name or "Regional Scrutiny Officer",
        note=case.decision_note or case.issue,
        discrepancies=discrepancies,
    )
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="Form_DEF1_{case.id}.pdf"'},
    )
