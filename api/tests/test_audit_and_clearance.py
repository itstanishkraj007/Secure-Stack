"""Tests for Casbin RBAC, sequential 5-gate lock, SHA-256 tamper detection, and full API workflow."""

from __future__ import annotations

import os
from collections.abc import AsyncIterator
from pathlib import Path

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import update

os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///./test_secure_stack.db"
os.environ["ENABLE_SCHEDULER"] = "false"
os.environ["BEDROCK_ENABLED"] = "false"

from app.database import AsyncSessionLocal, Base, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.models import AuditEventModel  # noqa: E402
from app.seed import seed_database  # noqa: E402
from tests.test_pdf_forensics_and_noc import _build_synthetic_fdr_pdf_with_qr  # noqa: E402


@pytest.fixture
async def client() -> AsyncIterator[AsyncClient]:
    db_file = Path("test_secure_stack.db")
    if db_file.exists():
        db_file.unlink()
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    async with AsyncSessionLocal() as session:
        await seed_database(session)

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        yield ac

    await engine.dispose()
    if db_file.exists():
        db_file.unlink()


async def test_health_and_seeded_portfolio(client: AsyncClient) -> None:
    r = await client.get("/api/v1/health")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "UP"
    assert body["instrumentCount"] == 8

    ins = await client.get("/api/v1/instruments", headers={"X-Portal-Role": "INSTITUTION"})
    assert ins.status_code == 200
    assert len(ins.json()) == 8


async def test_casbin_rbac_enforces_role_boundaries(client: AsyncClient) -> None:
    # Institution cannot access scrutiny officer decision endpoint
    forbidden = await client.post(
        "/api/v1/scrutiny/cases/SCR-2024-089/decision",
        headers={"X-Portal-Role": "INSTITUTION"},
        json={"status": "RESOLVED", "note": "Attempt bypass", "actorEmail": "nodal@punetech.edu.in"},
    )
    assert forbidden.status_code == 403


async def test_sequential_clearance_gate_and_sanction_and_noc_pdf(client: AsyncClient) -> None:
    # REL-2024-012 has Gate 1 CLEARED, Gate 2 PENDING, Gate 4 ON_HOLD, Gate 5 NOT_STARTED.
    # Attempting to clear Gate 5 directly must fail with 409 Conflict!
    premature = await client.post(
        "/api/v1/clearances/requests/REL-2024-012/gates/5",
        headers={"X-Portal-Role": "CLEARANCE"},
        json={"status": "CLEARED", "officerName": "Adv. Priya Mehta"},
    )
    assert premature.status_code == 409

    # Clear Gate 2, Gate 3, Gate 4, Gate 5 in strict sequential order
    for gate_num in [2, 3, 4, 5]:
        res = await client.post(
            f"/api/v1/clearances/requests/REL-2024-012/gates/{gate_num}",
            headers={"X-Portal-Role": "CLEARANCE"},
            json={"status": "CLEARED", "officerName": "Meena Agarwal"},
        )
        assert res.status_code == 200

    # Simulate 10% EoA penalty
    pen = await client.post(
        "/api/v1/clearances/requests/REL-2024-012/simulate-penalty",
        headers={"X-Portal-Role": "CLEARANCE"},
        json={"missingEoaYears": 1, "unapprovedClosureOrDefault": False, "studentGrievanceRecoveryInr": 0},
    )
    assert pen.status_code == 200
    assert pen.json()["penaltyPercent"] == 10
    assert pen.json()["netReleaseAmountInr"] == 2250000

    sanction = await client.post(
        "/api/v1/clearances/requests/REL-2024-012/sanction",
        headers={"X-Portal-Role": "EXECUTIVE"},
        json={"approverName": "Dr. Krishnamurthy Iyer"},
    )
    assert sanction.status_code == 200
    assert sanction.json()["overallStatus"] == "APPROVED"

    noc_pdf = await client.get(
        "/api/v1/clearances/requests/REL-2024-012/noc.pdf",
        headers={"X-Portal-Role": "EXECUTIVE"},
    )
    assert noc_pdf.status_code == 200
    assert noc_pdf.content.startswith(b"%PDF-")


async def test_document_upload_instrument_creation_and_audit_tamper_detection(client: AsyncClient) -> None:
    pdf_bytes = _build_synthetic_fdr_pdf_with_qr()
    upload = await client.post(
        "/api/v1/documents/upload",
        headers={"X-Portal-Role": "INSTITUTION"},
        files={"file": ("test_fdr.pdf", pdf_bytes, "application/pdf")},
        data={"instrument_id": "ins-001", "actor_email": "nodal@punetech.edu.in"},
    )
    assert upload.status_code == 201
    assert upload.json()["qrStatus"] == "PASS"

    created = await client.post(
        "/api/v1/instruments",
        headers={"X-Portal-Role": "INSTITUTION"},
        json={
            "fdrNumber": "FDR/SBI/2026/009911",
            "institution": "Pune Institute of Technology",
            "institutionCode": "PIT-MH-001",
            "bankName": "State Bank of India",
            "ifsc": "SBIN0012345",
            "branch": "Shivajinagar",
            "principalAmount": 2500000,
            "issueDate": "2026-01-15",
            "maturityDate": "2029-01-15",
            "holderName": "Pune Institute of Technology",
            "forceDiscrepancyDeltaInr": 125000,
        },
    )
    assert created.status_code == 201
    assert created.json()["lifecycleStatus"] == "UNDER_SCRUTINY"

    verified_ok = await client.post("/api/v1/audit/verify", headers={"X-Portal-Role": "AUDIT_ADMIN"})
    assert verified_ok.status_code == 200
    assert verified_ok.json()["valid"] is True

    # Tamper block #3 directly in DB and verify SHA-256 chain verification detects break
    async with AsyncSessionLocal() as session:
        await session.execute(
            update(AuditEventModel)
            .where(AuditEventModel.sequence_number == 3)
            .values(action="TAMPERED_UNAUTHORIZED_EDIT")
        )
        await session.commit()

    verified_broken = await client.post("/api/v1/audit/verify", headers={"X-Portal-Role": "AUDIT_ADMIN"})
    assert verified_broken.status_code == 200
    assert verified_broken.json()["valid"] is False
    assert verified_broken.json()["brokenAtSequence"] == 3
