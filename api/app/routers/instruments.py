"""Instruments, APH slab calculation, and ReBIT AA periodic consent routes."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import (
    DiscrepancyModel,
    InstrumentModel,
    ScrutinyCaseModel,
    TripleSourceFieldModel,
    VerificationCheckModel,
)
from app.rbac import check_role_permission, resolve_actor_role
from app.schemas import (
    AaConsentIn,
    AaConsentOut,
    InstrumentCreateIn,
    InstrumentOut,
    SlabCalculateIn,
    SlabCalculateOut,
)
from app.services.aph_rules import (
    classify_maturity_tier,
    compute_aph_slab,
    evaluate_rebit_aa_surveillance,
    normalize_ifsc,
)
from app.services.audit_chain import append_audit_event, now_ist_str

router = APIRouter(prefix="/api/v1", tags=["Instruments & Rules"])


@router.get("/instruments", response_model=list[InstrumentOut])
async def list_instruments(
    institution_code: str | None = Query(default=None),
    lifecycle_status: str | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
    role: str = Depends(resolve_actor_role),
) -> list[InstrumentOut]:
    """Return FDR portfolio instruments with optional institution or status filters."""
    check_role_permission(role, "/api/v1/instruments", "read")
    stmt = select(InstrumentModel).order_by(InstrumentModel.created_at.desc())
    if institution_code and institution_code != "ALL":
        stmt = stmt.where(InstrumentModel.institution_code == institution_code)
    if lifecycle_status and lifecycle_status != "ALL":
        stmt = stmt.where(InstrumentModel.lifecycle_status == lifecycle_status)
    rows = (await db.execute(stmt)).scalars().all()
    return [InstrumentOut.model_validate(r) for r in rows]


@router.post("/instruments", response_model=InstrumentOut, status_code=status.HTTP_201_CREATED)
async def create_instrument(
    payload: InstrumentCreateIn,
    db: AsyncSession = Depends(get_db),
    role: str = Depends(resolve_actor_role),
) -> InstrumentOut:
    """Register a new FDR instrument, auto-route discrepancies to Scrutiny, and chain audit event."""
    check_role_permission(role, "/api/v1/instruments", "write")

    existing = (
        await db.execute(select(InstrumentModel).where(InstrumentModel.fdr_number == payload.fdr_number))
    ).scalar_one_or_none()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"FDR number '{payload.fdr_number}' is already registered in portfolio.",
        )

    norm_ifsc, ifsc_note = normalize_ifsc(payload.ifsc)
    ins_id = f"ins-{uuid.uuid4().hex[:8]}"
    days_to_mat = 1095
    tier = classify_maturity_tier(days_to_mat)

    delta = payload.force_discrepancy_delta_inr
    has_mismatch = delta != 0
    lifecycle = "UNDER_SCRUTINY" if has_mismatch else "ACTIVE"

    ins = InstrumentModel(
        id=ins_id,
        fdr_number=payload.fdr_number,
        institution=payload.institution,
        institution_code=payload.institution_code,
        bank_name=payload.bank_name,
        ifsc=norm_ifsc or payload.ifsc.upper(),
        branch=payload.branch,
        principal_amount=payload.principal_amount,
        issue_date=payload.issue_date,
        maturity_date=payload.maturity_date,
        holder_name=payload.holder_name,
        lifecycle_status=lifecycle,
        lien_status=payload.lien_status,
        days_to_maturity=days_to_mat,
        alert_tier=tier,
        parent_instrument_id=payload.parent_instrument_id,
        region=payload.region,
        state=payload.state,
        program_category=payload.program_category,
        land_tenure=payload.land_tenure,
    )
    db.add(ins)

    case_id = f"SCR-2026-{uuid.uuid4().hex[:4].upper()}"
    bank_confirmed_amt = max(0, payload.principal_amount - abs(delta)) if has_mismatch else payload.principal_amount
    case_model = ScrutinyCaseModel(
        id=case_id,
        instrument_id=ins_id,
        fdr_number=payload.fdr_number,
        institution=payload.institution,
        bank=payload.bank_name,
        issue=(
            f"Principal Amount Mismatch (₹{abs(delta):,})"
            if has_mismatch
            else "Triple-Source Checks Passed — Automated Registry Intake"
        ),
        severity="MAJOR" if has_mismatch else "INFO",
        assigned_to="ravi.prasad@aicte.gov.in" if has_mismatch else None,
        assigned_to_name="Ravi Shankar Prasad" if has_mismatch else None,
        status="OPEN" if has_mismatch else "RESOLVED",
        sla_hours=24,
        sla_overdue=False,
        created_at_ist=now_ist_str(),
        triple_source_fields=[
            TripleSourceFieldModel(
                field_name="fdrNumber",
                display_name="FDR Number",
                submitted_value=payload.fdr_number,
                ocr_value=payload.fdr_number,
                ocr_confidence=0.97,
                bank_value=payload.fdr_number,
                match="FULL_MATCH",
            ),
            TripleSourceFieldModel(
                field_name="ifsc",
                display_name="IFSC Code",
                submitted_value=norm_ifsc or payload.ifsc,
                ocr_value=norm_ifsc or payload.ifsc,
                ocr_confidence=0.95,
                bank_value=norm_ifsc or payload.ifsc,
                match="FULL_MATCH",
            ),
            TripleSourceFieldModel(
                field_name="principalAmount",
                display_name="Principal Amount",
                submitted_value=f"₹{payload.principal_amount:,}",
                ocr_value=f"₹{payload.principal_amount:,}",
                ocr_confidence=0.94,
                bank_value=f"₹{bank_confirmed_amt:,}",
                match="MISMATCH" if has_mismatch else "FULL_MATCH",
            ),
        ],
        verification_checks=[
            VerificationCheckModel(
                check_type="BANK_STATUS",
                display_name="Bank Status Check",
                status="FAIL" if has_mismatch else "PASS",
                source="SANDBOX_MOCK CBS Adapter",
                details=(
                    ifsc_note
                    or (
                        f"Bank confirmed ₹{bank_confirmed_amt:,} vs submitted ₹{payload.principal_amount:,}."
                        if has_mismatch
                        else "All submitted fields confirmed cleanly by Core Banking sandbox adapter."
                    )
                ),
                timestamp=now_ist_str(),
                is_mock=True,
            )
        ],
        discrepancies=(
            [
                DiscrepancyModel(
                    id=f"DIS-{uuid.uuid4().hex[:6].upper()}",
                    field_name="Principal Amount",
                    submitted_value=f"₹{payload.principal_amount:,}",
                    observed_value=f"₹{bank_confirmed_amt:,}",
                    source_reference="SANDBOX_MOCK CBS Adapter",
                    severity="MAJOR",
                    status="OPEN",
                    created_at=now_ist_str(),
                )
            ]
            if has_mismatch
            else []
        ),
    )
    db.add(case_model)

    await append_audit_event(
        db,
        actor_email="nodal@punetech.edu.in",
        actor_role=role,
        action="INSTRUMENT_SUBMITTED",
        target_type="Instrument",
        target_id=ins_id,
        correlation_id=f"req-{uuid.uuid4().hex[:6]}",
    )
    await db.commit()
    await db.refresh(ins)
    return InstrumentOut.model_validate(ins)


@router.post("/rules/calculate-slab", response_model=SlabCalculateOut)
async def calculate_slab(
    payload: SlabCalculateIn,
    role: str = Depends(resolve_actor_role),
) -> SlabCalculateOut:
    """Deterministic APH Table 1.4 + Clause 1.9 leased-land security deposit calculator."""
    check_role_permission(role, "/api/v1/rules/calculate-slab", "write")
    result = compute_aph_slab(
        program_category=payload.program_category,
        land_tenure=payload.land_tenure,
        proposed_principal_inr=payload.proposed_principal_inr,
        ifsc_code=payload.ifsc_code,
    )
    return SlabCalculateOut(**result)


@router.post("/instruments/{instrument_id}/aa-consent", response_model=AaConsentOut)
async def simulate_aa_consent(
    instrument_id: str,
    payload: AaConsentIn,
    db: AsyncSession = Depends(get_db),
    role: str = Depends(resolve_actor_role),
) -> AaConsentOut:
    """Simulate ReBIT DEPA periodic Account Aggregator consent & evaluate term_deposit_v1.2 rules."""
    check_role_permission(role, "/api/v1/instruments", "write")
    ins = (await db.execute(select(InstrumentModel).where(InstrumentModel.id == instrument_id))).scalar_one_or_none()
    if not ins:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Instrument '{instrument_id}' not found.")

    consent_handle = f"AA-REBIT-{uuid.uuid4().hex[:8].upper()}"
    # Match simulated MITCOE discrepancy or lien missing in SANDBOX_MOCK
    live_val = ins.principal_amount - 125000 if ins.id == "ins-002" else ins.principal_amount
    drawing_power = 0 if ins.lien_status == "ACTIVE" else 250000
    nesl_flag = ins.lien_status == "NOT_PLACED"

    verdict, findings = evaluate_rebit_aa_surveillance(
        principal_inr=ins.principal_amount,
        live_current_value_inr=live_val,
        drawing_power_inr=drawing_power,
        consent_status="ACTIVE",
        nesl_charge_flag=nesl_flag,
    )

    ins.aa_consent_status = "ACTIVE" if verdict == "COMPLIANT" else "ALERT_RAISED"
    ins.aa_consent_handle = consent_handle
    await append_audit_event(
        db,
        actor_email=f"pan:{payload.nodal_pan[:4]}XXXXXX",
        actor_role=role,
        action="AA_CONSENT_SYNCED",
        target_type="Instrument",
        target_id=ins.id,
        correlation_id=f"req-{uuid.uuid4().hex[:6]}",
    )
    await db.commit()

    return AaConsentOut(
        instrument_id=ins.id,
        consent_handle=consent_handle,
        consent_status="ACTIVE",
        live_current_value_inr=live_val,
        drawing_power_inr=drawing_power,
        nesl_charge_flag=nesl_flag,
        surveillance_verdict=verdict,
        rule_findings=findings,
        is_mock=True,
    )
