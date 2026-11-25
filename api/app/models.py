"""SQLAlchemy 2 ORM models for Secure Stack AICTE SDMS."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class InstrumentModel(Base):
    """Registered Fixed Deposit Receipt (FDR) statutory security instrument."""

    __tablename__ = "instruments"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    fdr_number: Mapped[str] = mapped_column(String(128), unique=True, index=True)
    institution: Mapped[str] = mapped_column(String(256), index=True)
    institution_code: Mapped[str] = mapped_column(String(64), index=True)
    bank_name: Mapped[str] = mapped_column(String(128))
    ifsc: Mapped[str] = mapped_column(String(32), index=True)
    branch: Mapped[str] = mapped_column(String(256))
    principal_amount: Mapped[int] = mapped_column(Integer)
    issue_date: Mapped[str] = mapped_column(String(64))
    maturity_date: Mapped[str] = mapped_column(String(64))
    holder_name: Mapped[str] = mapped_column(String(256))
    lifecycle_status: Mapped[str] = mapped_column(String(32), index=True)
    lien_status: Mapped[str] = mapped_column(String(32))
    days_to_maturity: Mapped[int] = mapped_column(Integer)
    alert_tier: Mapped[str] = mapped_column(String(16))
    parent_instrument_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    region: Mapped[str] = mapped_column(String(64), index=True)
    state: Mapped[str] = mapped_column(String(64), index=True)
    program_category: Mapped[str] = mapped_column(String(64), default="ENGINEERING")
    land_tenure: Mapped[str] = mapped_column(String(32), default="OWNED")
    continuity_gap_days: Mapped[int] = mapped_column(Integer, default=0)
    aa_consent_status: Mapped[str] = mapped_column(String(32), default="NOT_CHECKED")
    aa_consent_handle: Mapped[str | None] = mapped_column(String(128), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class DocumentAssetModel(Base):
    """Uploaded FDR PDF artifact stored in private Amazon S3 vault (or local sandbox)."""

    __tablename__ = "document_assets"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    instrument_id: Mapped[str] = mapped_column(String(64), ForeignKey("instruments.id", ondelete="CASCADE"), index=True)
    filename: Mapped[str] = mapped_column(String(256))
    content_type: Mapped[str] = mapped_column(String(128))
    size_bytes: Mapped[int] = mapped_column(Integer)
    sha256_digest: Mapped[str] = mapped_column(String(64), index=True)
    storage_backend: Mapped[str] = mapped_column(String(32))
    s3_bucket: Mapped[str | None] = mapped_column(String(128), nullable=True)
    storage_key: Mapped[str] = mapped_column(String(512))
    pades_status: Mapped[str] = mapped_column(String(32))
    pades_details: Mapped[str] = mapped_column(Text)
    qr_status: Mapped[str] = mapped_column(String(32))
    qr_payload: Mapped[str | None] = mapped_column(Text, nullable=True)
    ocr_confidence: Mapped[float] = mapped_column(Float, default=0.0)
    ela_score: Mapped[float] = mapped_column(Float, default=0.0)
    uploaded_by: Mapped[str] = mapped_column(String(128))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class ScrutinyCaseModel(Base):
    """Exception & discrepancy scrutiny case routed to Regional Officer desk."""

    __tablename__ = "scrutiny_cases"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    instrument_id: Mapped[str] = mapped_column(String(64), ForeignKey("instruments.id", ondelete="CASCADE"), index=True)
    fdr_number: Mapped[str] = mapped_column(String(128), index=True)
    institution: Mapped[str] = mapped_column(String(256))
    bank: Mapped[str] = mapped_column(String(128))
    issue: Mapped[str] = mapped_column(Text)
    severity: Mapped[str] = mapped_column(String(32), index=True)
    assigned_to: Mapped[str | None] = mapped_column(String(128), nullable=True)
    assigned_to_name: Mapped[str | None] = mapped_column(String(128), nullable=True)
    status: Mapped[str] = mapped_column(String(32), index=True)
    sla_hours: Mapped[int] = mapped_column(Integer, default=12)
    sla_overdue: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at_ist: Mapped[str] = mapped_column(String(64))
    decision_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    triple_source_fields: Mapped[list[TripleSourceFieldModel]] = relationship(
        back_populates="scrutiny_case", cascade="all, delete-orphan", lazy="selectin"
    )
    verification_checks: Mapped[list[VerificationCheckModel]] = relationship(
        back_populates="scrutiny_case", cascade="all, delete-orphan", lazy="selectin"
    )
    discrepancies: Mapped[list[DiscrepancyModel]] = relationship(
        back_populates="scrutiny_case", cascade="all, delete-orphan", lazy="selectin"
    )


class TripleSourceFieldModel(Base):
    """Dual-source field reconciliation entry (Submitted vs Extracted vs Bank)."""

    __tablename__ = "triple_source_fields"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    case_id: Mapped[str] = mapped_column(String(64), ForeignKey("scrutiny_cases.id", ondelete="CASCADE"), index=True)
    field_name: Mapped[str] = mapped_column(String(64))
    display_name: Mapped[str] = mapped_column(String(128))
    submitted_value: Mapped[str] = mapped_column(String(256))
    ocr_value: Mapped[str | None] = mapped_column(String(256), nullable=True)
    ocr_confidence: Mapped[float | None] = mapped_column(Float, nullable=True)
    bank_value: Mapped[str | None] = mapped_column(String(256), nullable=True)
    match: Mapped[str] = mapped_column(String(32))

    scrutiny_case: Mapped[ScrutinyCaseModel] = relationship(back_populates="triple_source_fields")


class VerificationCheckModel(Base):
    """Deterministic PKI, metadata, QR, OCR, CBS, or heuristic check record."""

    __tablename__ = "verification_checks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    case_id: Mapped[str] = mapped_column(String(64), ForeignKey("scrutiny_cases.id", ondelete="CASCADE"), index=True)
    check_type: Mapped[str] = mapped_column(String(64))
    display_name: Mapped[str] = mapped_column(String(128))
    status: Mapped[str] = mapped_column(String(32))
    source: Mapped[str] = mapped_column(String(128))
    details: Mapped[str] = mapped_column(Text)
    timestamp: Mapped[str] = mapped_column(String(64))
    is_mock: Mapped[bool] = mapped_column(Boolean, default=False)

    scrutiny_case: Mapped[ScrutinyCaseModel] = relationship(back_populates="verification_checks")


class DiscrepancyModel(Base):
    """Raised field-level statutory discrepancy item."""

    __tablename__ = "discrepancies"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    case_id: Mapped[str] = mapped_column(String(64), ForeignKey("scrutiny_cases.id", ondelete="CASCADE"), index=True)
    field_name: Mapped[str] = mapped_column(String(64))
    submitted_value: Mapped[str] = mapped_column(String(256))
    observed_value: Mapped[str] = mapped_column(String(256))
    source_reference: Mapped[str] = mapped_column(String(128))
    severity: Mapped[str] = mapped_column(String(32))
    status: Mapped[str] = mapped_column(String(32))
    created_at: Mapped[str] = mapped_column(String(64))

    scrutiny_case: Mapped[ScrutinyCaseModel] = relationship(back_populates="discrepancies")


class ReleaseRequestModel(Base):
    """Multi-cell FDR release & closure request."""

    __tablename__ = "release_requests"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    instrument_id: Mapped[str] = mapped_column(String(64), ForeignKey("instruments.id", ondelete="CASCADE"), index=True)
    fdr_number: Mapped[str] = mapped_column(String(128))
    institution: Mapped[str] = mapped_column(String(256))
    amount: Mapped[int] = mapped_column(Integer)
    requested_by: Mapped[str] = mapped_column(String(128))
    requested_at: Mapped[str] = mapped_column(String(64))
    overall_status: Mapped[str] = mapped_column(String(32), index=True)
    penalty_percent: Mapped[int] = mapped_column(Integer, default=0)
    penalty_amount: Mapped[int] = mapped_column(Integer, default=0)
    net_release_amount: Mapped[int] = mapped_column(Integer, default=0)
    sanction_order_no: Mapped[str | None] = mapped_column(String(128), nullable=True)

    gates: Mapped[list[ClearanceGateModel]] = relationship(
        back_populates="release_request",
        cascade="all, delete-orphan",
        order_by="ClearanceGateModel.number",
        lazy="selectin",
    )


class ClearanceGateModel(Base):
    """Individual sequential clearance cell gate (1..5)."""

    __tablename__ = "clearance_gates"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    release_request_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("release_requests.id", ondelete="CASCADE"), index=True
    )
    number: Mapped[int] = mapped_column(Integer)
    gate_name: Mapped[str] = mapped_column(String(128))
    responsible_cell: Mapped[str] = mapped_column(String(128))
    officer_name: Mapped[str | None] = mapped_column(String(128), nullable=True)
    status: Mapped[str] = mapped_column(String(32))
    hold_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    updated_at: Mapped[str | None] = mapped_column(String(64), nullable=True)
    is_sequentially_blocked: Mapped[bool] = mapped_column(Boolean, default=False)

    release_request: Mapped[ReleaseRequestModel] = relationship(back_populates="gates")


class AuditEventModel(Base):
    """Append-only tamper-evident audit block chained via SHA-256."""

    __tablename__ = "audit_events"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    sequence_number: Mapped[int] = mapped_column(Integer, unique=True, index=True)
    timestamp_ist: Mapped[str] = mapped_column(String(64))
    actor_email: Mapped[str] = mapped_column(String(128))
    actor_role: Mapped[str] = mapped_column(String(64))
    action: Mapped[str] = mapped_column(String(64), index=True)
    target_type: Mapped[str] = mapped_column(String(64))
    target_id: Mapped[str] = mapped_column(String(64), index=True)
    correlation_id: Mapped[str] = mapped_column(String(64), index=True)
    event_hash: Mapped[str] = mapped_column(String(64))
    prev_hash: Mapped[str] = mapped_column(String(64))
