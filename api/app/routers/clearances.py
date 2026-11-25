"""Multi-Cell 5-Gate clearance workflow, Rule 04 penalty simulation, and WeasyPrint Bank NOC PDF."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import InstrumentModel, ReleaseRequestModel
from app.rbac import check_role_permission, resolve_actor_role
from app.schemas import (
    ClearanceGateUpdateIn,
    PenaltySimulationIn,
    PenaltySimulationOut,
    ReleaseRequestOut,
    SanctionOrderIn,
)
from app.services.aph_rules import compute_clause_2_22_penalty
from app.services.audit_chain import GENESIS_HASH, append_audit_event, now_ist_str
from app.services.pdf_generator import render_noc_pdf

router = APIRouter(prefix="/api/v1/clearances", tags=["Multi-Cell Clearances"])


def _recompute_sequential_locks_and_status(req: ReleaseRequestModel) -> None:
    """Enforce deterministic sequential dependency across Gates 1..5."""
    blocked_upstream = False
    for gate in sorted(req.gates, key=lambda g: g.number):
        if gate.number > 1:
            gate.is_sequentially_blocked = blocked_upstream
        if gate.status != "CLEARED":
            blocked_upstream = True

    if req.overall_status == "APPROVED":
        return
    if all(g.status == "CLEARED" for g in req.gates):
        req.overall_status = "PENDING_APPROVAL"
    elif any(g.status in {"ON_HOLD", "REJECTED"} for g in req.gates):
        req.overall_status = "BLOCKED"
    else:
        req.overall_status = "BLOCKED"


@router.get("/requests", response_model=list[ReleaseRequestOut])
async def list_release_requests(
    db: AsyncSession = Depends(get_db),
    role: str = Depends(resolve_actor_role),
) -> list[ReleaseRequestOut]:
    """List all multi-cell release requests and gate statuses."""
    check_role_permission(role, "/api/v1/clearances/requests", "read")
    rows = (await db.execute(select(ReleaseRequestModel).order_by(ReleaseRequestModel.id.desc()))).scalars().all()
    return [ReleaseRequestOut.model_validate(r) for r in rows]


@router.post("/requests/{request_id}/gates/{gate_number}", response_model=ReleaseRequestOut)
async def update_clearance_gate(
    request_id: str,
    gate_number: int,
    payload: ClearanceGateUpdateIn,
    db: AsyncSession = Depends(get_db),
    role: str = Depends(resolve_actor_role),
) -> ReleaseRequestOut:
    """Update a single cell gate with strict sequential enforcement."""
    check_role_permission(role, f"/api/v1/clearances/requests/{request_id}", "write")
    req = (
        await db.execute(select(ReleaseRequestModel).where(ReleaseRequestModel.id == request_id))
    ).scalar_one_or_none()
    if not req:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Release request '{request_id}' not found.")

    gates = sorted(req.gates, key=lambda g: g.number)
    target = next((g for g in gates if g.number == gate_number), None)
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Gate #{gate_number} not found.")

    if payload.status == "CLEARED":
        prior_uncleared = [g.number for g in gates if g.number < gate_number and g.status != "CLEARED"]
        if prior_uncleared:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    f"Sequential clearance lock: cannot clear Gate {gate_number} while "
                    f"prior gate(s) {prior_uncleared} remain uncleared."
                ),
            )

    target.status = payload.status
    target.officer_name = payload.officer_name
    target.hold_reason = payload.hold_reason
    target.updated_at = now_ist_str()
    _recompute_sequential_locks_and_status(req)

    action_name = "GATE_CLEARED" if payload.status == "CLEARED" else "GATE_UPDATED"
    await append_audit_event(
        db,
        actor_email=payload.actor_email or f"{role.lower()}@aicte.gov.in",
        actor_role=role,
        action=action_name,
        target_type="ClearanceGate",
        target_id=f"{req.id}-GATE-{gate_number}",
        correlation_id=f"req-{uuid.uuid4().hex[:6]}",
    )
    await db.commit()
    await db.refresh(req)
    return ReleaseRequestOut.model_validate(req)


@router.post("/requests/{request_id}/simulate-penalty", response_model=PenaltySimulationOut)
async def simulate_statutory_penalty(
    request_id: str,
    payload: PenaltySimulationIn,
    db: AsyncSession = Depends(get_db),
    role: str = Depends(resolve_actor_role),
) -> PenaltySimulationOut:
    """Compute and store deterministic APH Clause 2.22(h)/(i) 0%/10%/50% penalty calculation."""
    check_role_permission(role, f"/api/v1/clearances/requests/{request_id}/simulate-penalty", "write")
    req = (
        await db.execute(select(ReleaseRequestModel).where(ReleaseRequestModel.id == request_id))
    ).scalar_one_or_none()
    if not req:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Release request '{request_id}' not found.")

    calc = compute_clause_2_22_penalty(
        principal_amount_inr=req.amount,
        missing_eoa_years=payload.missing_eoa_years,
        unapproved_closure_or_default=payload.unapproved_closure_or_default,
        student_grievance_recovery_inr=payload.student_grievance_recovery_inr,
    )
    req.penalty_percent = calc["penalty_percent"]
    req.penalty_amount = calc["statutory_penalty_inr"] + calc["grievance_recovery_inr"]
    req.net_release_amount = calc["net_release_amount_inr"]

    await db.commit()
    return PenaltySimulationOut(release_request_id=req.id, **calc)


@router.post("/requests/{request_id}/sanction", response_model=ReleaseRequestOut)
async def issue_sanction_order(
    request_id: str,
    payload: SanctionOrderIn,
    db: AsyncSession = Depends(get_db),
    role: str = Depends(resolve_actor_role),
) -> ReleaseRequestOut:
    """Execute final DDO release approval strictly after all 5 gates are CLEARED."""
    check_role_permission(role, f"/api/v1/clearances/requests/{request_id}/sanction", "write")
    req = (
        await db.execute(select(ReleaseRequestModel).where(ReleaseRequestModel.id == request_id))
    ).scalar_one_or_none()
    if not req:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Release request '{request_id}' not found.")

    if not all(g.status == "CLEARED" for g in req.gates):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Final Sanction Order blocked: all 5 clearance gates must be CLEARED.",
        )

    req.overall_status = "APPROVED"
    req.sanction_order_no = req.sanction_order_no or f"AICTE/NOC/2026/{req.id[-3:]}"
    if req.net_release_amount == 0 and req.penalty_amount == 0:
        req.net_release_amount = req.amount

    ins = (
        await db.execute(select(InstrumentModel).where(InstrumentModel.id == req.instrument_id))
    ).scalar_one_or_none()
    if ins:
        ins.lifecycle_status = "RELEASED"
        ins.lien_status = "RELEASED"

    await append_audit_event(
        db,
        actor_email=payload.actor_email or "meena.agarwal@aicte.gov.in",
        actor_role=role,
        action="RELEASE_APPROVED_SANCTION_ISSUED",
        target_type="ReleaseRequest",
        target_id=req.id,
        correlation_id=f"req-{uuid.uuid4().hex[:6]}",
    )
    await db.commit()
    await db.refresh(req)
    return ReleaseRequestOut.model_validate(req)


@router.get("/requests/{request_id}/noc.pdf")
async def download_noc_pdf(
    request_id: str,
    db: AsyncSession = Depends(get_db),
    role: str = Depends(resolve_actor_role),
) -> Response:
    """Generate and stream Format-2 Bank NOC & PFMS Sanction Order PDF via WeasyPrint."""
    check_role_permission(role, f"/api/v1/clearances/requests/{request_id}/noc.pdf", "read")
    req = (
        await db.execute(select(ReleaseRequestModel).where(ReleaseRequestModel.id == request_id))
    ).scalar_one_or_none()
    if not req:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Release request '{request_id}' not found.")
    if not all(g.status == "CLEARED" for g in req.gates):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Format-2 NOC generation blocked until all 5 clearance gates are CLEARED.",
        )

    from app.models import AuditEventModel

    latest_ev = (
        await db.execute(select(AuditEventModel).order_by(AuditEventModel.sequence_number.desc()).limit(1))
    ).scalar_one_or_none()
    anchor_hash = latest_ev.event_hash if latest_ev else GENESIS_HASH

    net_val = req.net_release_amount if req.net_release_amount > 0 or req.penalty_amount > 0 else req.amount
    pdf_bytes = render_noc_pdf(
        release_id=req.id,
        sanction_order_no=req.sanction_order_no or f"AICTE/NOC/2026/{req.id[-3:]}",
        institution=req.institution,
        fdr_number=req.fdr_number,
        principal_inr=req.amount,
        penalty_percent=req.penalty_percent,
        penalty_inr=req.penalty_amount,
        net_release_inr=net_val,
        approver_name="Dr. Krishnamurthy Iyer (Regulation Bureau)",
        audit_hash=anchor_hash,
    )
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="Format2_NOC_{req.id}.pdf"'},
    )
