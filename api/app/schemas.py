"""Pydantic v2 request and response contracts exported to OpenAPI / Hey API."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel


class CamelModel(BaseModel):
    """Base schema exposing camelCase JSON aligned with TypeScript frontend."""

    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        from_attributes=True,
    )


LifecycleStatus = Literal[
    "DRAFT",
    "SUBMITTED",
    "UNDER_SCRUTINY",
    "VERIFIED",
    "ACTIVE",
    "EXPIRING_SOON",
    "MATURED",
    "RELEASED",
    "REJECTED",
    "LOCKED",
]
CheckStatus = Literal[
    "PASS",
    "FAIL",
    "INCONCLUSIVE",
    "UNKNOWN",
    "NOT_CHECKED",
    "NOT_APPLICABLE",
    "ERROR",
    "HEURISTIC",
]
GateStatus = Literal["CLEARED", "PENDING", "ON_HOLD", "REJECTED", "NOT_STARTED"]
ScrutinyStatus = Literal["OPEN", "IN_PROGRESS", "HOLD", "RESOLVED", "ESCALATED"]
Severity = Literal["CRITICAL", "MAJOR", "MEDIUM", "LOW", "INFO"]
UserRole = Literal["INSTITUTION", "SCRUTINY", "CLEARANCE", "EXECUTIVE", "AUDIT_ADMIN"]


class HealthOut(CamelModel):
    status: str
    service: str
    version: str
    env_mode: str
    database_connected: bool
    database_backend: str
    s3_configured: bool
    s3_bucket: str | None = None
    aws_region: str
    bedrock_configured: bool
    instrument_count: int


class InstrumentOut(CamelModel):
    id: str
    fdr_number: str
    institution: str
    institution_code: str
    bank_name: str
    ifsc: str
    branch: str
    principal_amount: int
    issue_date: str
    maturity_date: str
    holder_name: str
    lifecycle_status: str
    lien_status: str
    days_to_maturity: int
    alert_tier: str
    parent_instrument_id: str | None = None
    region: str
    state: str
    program_category: str = "ENGINEERING"
    land_tenure: str = "OWNED"
    continuity_gap_days: int = 0
    aa_consent_status: str = "NOT_CHECKED"
    aa_consent_handle: str | None = None


class InstrumentCreateIn(CamelModel):
    fdr_number: str = Field(..., min_length=4, max_length=128)
    institution: str = Field(..., min_length=2, max_length=256)
    institution_code: str = Field(default="PIT-MH-001", min_length=2, max_length=64)
    bank_name: str = Field(..., min_length=2, max_length=128)
    ifsc: str = Field(..., min_length=4, max_length=32)
    branch: str = Field(..., min_length=2, max_length=256)
    principal_amount: int = Field(..., ge=100000)
    issue_date: str
    maturity_date: str
    holder_name: str = Field(..., min_length=2, max_length=256)
    lien_status: Literal["ACTIVE", "NOT_PLACED", "RELEASED"] = "ACTIVE"
    region: str = "West Zone"
    state: str = "Maharashtra"
    program_category: str = "ENGINEERING"
    land_tenure: Literal["OWNED", "LEASED"] = "OWNED"
    document_asset_id: str | None = None
    parent_instrument_id: str | None = None
    force_discrepancy_delta_inr: int = 0


class SlabCalculateIn(CamelModel):
    program_category: Literal[
        "ENGINEERING",
        "MANAGEMENT",
        "PHARMACY",
        "ARCHITECTURE",
        "POLYTECHNIC",
        "INSTITUTION_OF_EMINENCE",
    ]
    land_tenure: Literal["OWNED", "LEASED"] = "OWNED"
    proposed_principal_inr: int = Field(..., ge=0)
    ifsc_code: str | None = None


class SlabCalculateOut(CamelModel):
    program_category: str
    land_tenure: str
    base_slab_inr: int
    leased_multiplier: float
    required_deposit_inr: int
    proposed_principal_inr: int
    shortfall_inr: int
    is_compliant: bool
    clause_reference: str
    normalized_ifsc: str | None = None
    merged_ifsc_note: str | None = None


class AaConsentIn(CamelModel):
    nodal_pan: str = Field(..., min_length=10, max_length=10)
    nodal_mobile: str = Field(..., min_length=10, max_length=15)


class AaConsentOut(CamelModel):
    instrument_id: str
    consent_handle: str
    consent_status: str
    live_current_value_inr: int
    drawing_power_inr: int
    nesl_charge_flag: bool
    surveillance_verdict: str
    rule_findings: list[str]
    is_mock: bool = True


class DocumentAnalysisOut(CamelModel):
    asset_id: str
    filename: str
    size_bytes: int
    sha256_digest: str
    storage_backend: str
    storage_key: str
    download_url: str | None = None
    pades_status: CheckStatus
    pades_details: str
    qr_status: CheckStatus
    qr_payload: str | None = None
    ocr_status: CheckStatus
    ocr_confidence: float
    extracted_fields: dict[str, str]
    lien_clause_detected: bool
    ela_status: Literal["HEURISTIC"]
    ela_score: float
    ela_note: str


class TripleSourceFieldOut(CamelModel):
    field_name: str
    display_name: str
    submitted_value: str
    ocr_value: str | None = None
    ocr_confidence: float | None = None
    bank_value: str | None = None
    match: str


class VerificationCheckOut(CamelModel):
    check_type: str
    display_name: str
    status: str
    source: str
    details: str
    timestamp: str
    is_mock: bool


class DiscrepancyOut(CamelModel):
    id: str
    field_name: str
    submitted_value: str
    observed_value: str
    source_reference: str
    severity: str
    status: str
    created_at: str


class ScrutinyCaseOut(CamelModel):
    id: str
    instrument_id: str
    fdr_number: str
    institution: str
    bank: str
    issue: str
    severity: str
    assigned_to: str | None = None
    assigned_to_name: str | None = None
    status: str
    sla_hours: int
    sla_overdue: bool
    created_at: str = Field(validation_alias="created_at_ist")
    decision_note: str | None = None
    triple_source_data: list[TripleSourceFieldOut] = Field(
        default_factory=list, validation_alias="triple_source_fields"
    )
    verification_checks: list[VerificationCheckOut] = Field(
        default_factory=list, validation_alias="verification_checks"
    )
    discrepancies: list[DiscrepancyOut] = Field(default_factory=list)


class AssignScrutinyIn(CamelModel):
    officer_email: str
    officer_name: str


class ScrutinyDecisionIn(CamelModel):
    status: ScrutinyStatus
    note: str = Field(..., min_length=4, max_length=2000)
    actor_email: str


class ClearanceGateOut(CamelModel):
    id: str
    number: int
    gate_name: str
    responsible_cell: str
    officer_name: str | None = None
    status: str
    hold_reason: str | None = None
    updated_at: str | None = None
    is_sequentially_blocked: bool = False


class ReleaseRequestOut(CamelModel):
    id: str
    instrument_id: str
    fdr_number: str
    institution: str
    amount: int
    requested_by: str
    requested_at: str
    overall_status: str
    penalty_percent: int = 0
    penalty_amount: int = 0
    net_release_amount: int = 0
    sanction_order_no: str | None = None
    gates: list[ClearanceGateOut] = Field(default_factory=list)


class ClearanceGateUpdateIn(CamelModel):
    status: GateStatus
    officer_name: str
    hold_reason: str | None = None
    actor_email: str | None = None


class PenaltySimulationIn(CamelModel):
    missing_eoa_years: int = Field(default=0, ge=0, le=10)
    unapproved_closure_or_default: bool = False
    student_grievance_recovery_inr: int = Field(default=0, ge=0)


class PenaltySimulationOut(CamelModel):
    release_request_id: str
    principal_amount_inr: int
    penalty_percent: int
    statutory_penalty_inr: int
    grievance_recovery_inr: int
    net_release_amount_inr: int
    clause_applied: str
    rationale: str


class SanctionOrderIn(CamelModel):
    approver_name: str
    actor_email: str | None = None


class AuditEventOut(CamelModel):
    id: str
    sequence_number: int
    timestamp_ist: str
    actor_email: str
    actor_role: str
    action: str
    target_type: str
    target_id: str
    correlation_id: str
    event_hash: str
    prev_hash: str


class AuditVerifyOut(CamelModel):
    valid: bool
    total_events: int
    broken_at_sequence: int | None = None
    root_hash: str | None = None
    message: str


class ExecutiveOverviewOut(CamelModel):
    kpis: dict[str, float | int]
    region_stats: list[dict[str, float | int | str]]
    monthly_data: list[dict[str, int | str]]
    intervention_cases: list[dict[str, int | str]]
    processing_stats: list[dict[str, float | int | str]]
    live_db_counts: dict[str, int]


class AdvisoryDraftIn(CamelModel):
    case_id: str
    include_discrepancies: bool = True


class AdvisoryDraftOut(CamelModel):
    case_id: str
    model_id: str | None = None
    aws_region: str
    status: Literal["GENERATED", "UNAVAILABLE_FALLBACK"]
    non_binding_notice: str
    draft_summary: str
