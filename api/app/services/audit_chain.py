"""Tamper-evident append-only SHA-256 cryptographic ledger service."""

from __future__ import annotations

import hashlib
from datetime import datetime, timedelta, timezone
from typing import TypedDict

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import AuditEventModel


class ChainVerifyResult(TypedDict):
    valid: bool
    total_events: int
    broken_at_sequence: int | None
    root_hash: str | None
    message: str

IST = timezone(timedelta(hours=5, minutes=30))
GENESIS_HASH = "0" * 64


def now_ist_str() -> str:
    """Format current timestamp consistently in IST."""
    return datetime.now(IST).strftime("%d %b %Y, %H:%M:%S")


def compute_event_hash(
    prev_hash: str,
    sequence_number: int,
    timestamp_ist: str,
    actor_email: str,
    actor_role: str,
    action: str,
    target_type: str,
    target_id: str,
    correlation_id: str,
) -> str:
    """Compute canonical SHA256(prev_hash || canonical_payload)."""
    canonical = (
        f"{prev_hash}|{sequence_number}|{timestamp_ist}|{actor_email}|"
        f"{actor_role}|{action}|{target_type}|{target_id}|{correlation_id}"
    )
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


async def append_audit_event(
    db: AsyncSession,
    *,
    actor_email: str,
    actor_role: str,
    action: str,
    target_type: str,
    target_id: str,
    correlation_id: str,
) -> AuditEventModel:
    """Append an immutable chained event block to PostgreSQL/SQLite audit ledger."""
    latest = (
        await db.execute(select(AuditEventModel).order_by(AuditEventModel.sequence_number.desc()).limit(1))
    ).scalar_one_or_none()

    next_seq = (latest.sequence_number + 1) if latest else 1
    prev_hash = latest.event_hash if latest else GENESIS_HASH
    ts_str = now_ist_str()
    ev_hash = compute_event_hash(
        prev_hash=prev_hash,
        sequence_number=next_seq,
        timestamp_ist=ts_str,
        actor_email=actor_email,
        actor_role=actor_role,
        action=action,
        target_type=target_type,
        target_id=target_id,
        correlation_id=correlation_id,
    )
    event = AuditEventModel(
        id=f"ae-{next_seq}",
        sequence_number=next_seq,
        timestamp_ist=ts_str,
        actor_email=actor_email,
        actor_role=actor_role,
        action=action,
        target_type=target_type,
        target_id=target_id,
        correlation_id=correlation_id,
        event_hash=ev_hash,
        prev_hash=prev_hash,
    )
    db.add(event)
    await db.flush()
    return event


async def verify_full_chain(db: AsyncSession) -> ChainVerifyResult:
    """Deterministically recompute every SHA-256 hash block from sequence #1 upward."""
    rows = (await db.execute(select(AuditEventModel).order_by(AuditEventModel.sequence_number.asc()))).scalars().all()

    if not rows:
        return {
            "valid": True,
            "total_events": 0,
            "broken_at_sequence": None,
            "root_hash": GENESIS_HASH,
            "message": "Audit ledger is empty at genesis block.",
        }

    expected_prev = GENESIS_HASH
    for ev in rows:
        expected_hash = compute_event_hash(
            prev_hash=ev.prev_hash,
            sequence_number=ev.sequence_number,
            timestamp_ist=ev.timestamp_ist,
            actor_email=ev.actor_email,
            actor_role=ev.actor_role,
            action=ev.action,
            target_type=ev.target_type,
            target_id=ev.target_id,
            correlation_id=ev.correlation_id,
        )
        if ev.prev_hash != expected_prev or ev.event_hash != expected_hash:
            return {
                "valid": False,
                "total_events": len(rows),
                "broken_at_sequence": ev.sequence_number,
                "root_hash": rows[-1].event_hash,
                "message": (
                    f"Chain integrity violated at sequence #{ev.sequence_number}: "
                    f"hash or prev_hash pointer mismatch detected."
                ),
            }
        expected_prev = ev.event_hash

    return {
        "valid": True,
        "total_events": len(rows),
        "broken_at_sequence": None,
        "root_hash": rows[-1].event_hash,
        "message": f"All {len(rows)} sequential ledger blocks cryptographically verified with zero breaks.",
    }
