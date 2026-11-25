"""Tamper-evident SHA-256 hash chain listing & mathematical verification routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import AuditEventModel
from app.rbac import check_role_permission, resolve_actor_role
from app.schemas import AuditEventOut, AuditVerifyOut
from app.services.audit_chain import verify_full_chain

router = APIRouter(prefix="/api/v1/audit", tags=["Audit Ledger"])


@router.get("/events", response_model=list[AuditEventOut])
async def list_audit_events(
    db: AsyncSession = Depends(get_db),
    role: str = Depends(resolve_actor_role),
) -> list[AuditEventOut]:
    """List immutable SHA-256 ledger blocks ordered newest first."""
    check_role_permission(role, "/api/v1/audit/events", "read")
    rows = (await db.execute(select(AuditEventModel).order_by(AuditEventModel.sequence_number.desc()))).scalars().all()
    return [AuditEventOut.model_validate(r) for r in rows]


@router.post("/verify", response_model=AuditVerifyOut)
async def verify_audit_chain(
    db: AsyncSession = Depends(get_db),
    role: str = Depends(resolve_actor_role),
) -> AuditVerifyOut:
    """Cryptographically recompute and verify every SHA-256 block from sequence #1 upward."""
    check_role_permission(role, "/api/v1/audit/verify", "read")
    result = await verify_full_chain(db)
    return AuditVerifyOut(**result)
