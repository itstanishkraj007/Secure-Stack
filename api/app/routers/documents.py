"""PDF document upload -> Private Amazon S3 Vault + real pyHanko/PyMuPDF/OCR/QR forensics."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import DocumentAssetModel, InstrumentModel
from app.rbac import check_role_permission, resolve_actor_role
from app.schemas import DocumentAnalysisOut
from app.services.audit_chain import append_audit_event
from app.services.pdf_forensics import analyze_uploaded_pdf
from app.services.s3_vault import create_presigned_download_url, upload_pdf_to_vault

MAX_PDF_BYTES = 15 * 1024 * 1024

router = APIRouter(prefix="/api/v1/documents", tags=["Document Vault & Forensics"])


@router.post("/upload", response_model=DocumentAnalysisOut, status_code=status.HTTP_201_CREATED)
async def upload_and_analyze_pdf(
    request: Request,
    file: UploadFile = File(...),
    instrument_id: str | None = Form(default=None),
    actor_email: str = Form(default="nodal@punetech.edu.in"),
    db: AsyncSession = Depends(get_db),
    role: str = Depends(resolve_actor_role),
) -> DocumentAnalysisOut:
    """Ingest PDF up to 15MB, run pyHanko + PyMuPDF + QR + Tesseract + ELA, and persist to S3."""
    _ = request
    check_role_permission(role, "/api/v1/documents/upload", "write")
    raw_bytes = await file.read()
    if len(raw_bytes) == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty.")
    if len(raw_bytes) > MAX_PDF_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File exceeds 15 MB statutory PDF ingress limit.",
        )

    try:
        analysis = analyze_uploaded_pdf(raw_bytes)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    target_inst = instrument_id or "ins-001"
    existing_inst = (
        await db.execute(select(InstrumentModel).where(InstrumentModel.id == target_inst))
    ).scalar_one_or_none()
    if not existing_inst:
        target_inst = "ins-001"

    asset_id = f"doc-{uuid.uuid4().hex[:10]}"
    backend_name, bucket, storage_key = upload_pdf_to_vault(
        asset_id=asset_id,
        filename=file.filename or "fdr_document.pdf",
        raw_bytes=raw_bytes,
    )
    presigned_url = create_presigned_download_url(backend_name, bucket, storage_key)

    asset = DocumentAssetModel(
        id=asset_id,
        instrument_id=target_inst,
        filename=file.filename or "fdr_document.pdf",
        content_type=file.content_type or "application/pdf",
        size_bytes=len(raw_bytes),
        sha256_digest=analysis["sha256_digest"],
        storage_backend=backend_name,
        s3_bucket=bucket,
        storage_key=storage_key,
        pades_status=analysis["pades_status"],
        pades_details=analysis["pades_details"],
        qr_status=analysis["qr_status"],
        qr_payload=analysis["qr_payload"],
        ocr_confidence=analysis["ocr_confidence"],
        ela_score=analysis["ela_score"],
        uploaded_by=actor_email,
    )
    db.add(asset)
    await append_audit_event(
        db,
        actor_email=actor_email,
        actor_role=role,
        action="DOCUMENT_UPLOADED_AND_INSPECTED",
        target_type="Document",
        target_id=asset_id,
        correlation_id=f"req-{uuid.uuid4().hex[:6]}",
    )
    await db.commit()

    return DocumentAnalysisOut(
        asset_id=asset_id,
        filename=asset.filename,
        size_bytes=asset.size_bytes,
        sha256_digest=asset.sha256_digest,
        storage_backend=backend_name,
        storage_key=storage_key,
        download_url=presigned_url,
        pades_status=analysis["pades_status"],
        pades_details=analysis["pades_details"],
        qr_status=analysis["qr_status"],
        qr_payload=analysis["qr_payload"],
        ocr_status=analysis["ocr_status"],
        ocr_confidence=analysis["ocr_confidence"],
        extracted_fields=analysis["extracted_fields"],
        lien_clause_detected=analysis["lien_clause_detected"],
        ela_status="HEURISTIC",
        ela_score=analysis["ela_score"],
        ela_note=analysis["ela_note"],
    )


@router.get("/{asset_id}/download-url")
async def get_document_download_url(
    asset_id: str,
    db: AsyncSession = Depends(get_db),
    role: str = Depends(resolve_actor_role),
) -> dict[str, str | None]:
    """Generate a short-lived presigned S3 download URL for a stored PDF asset."""
    check_role_permission(role, "/api/v1/documents/download", "write")
    asset = (await db.execute(select(DocumentAssetModel).where(DocumentAssetModel.id == asset_id))).scalar_one_or_none()
    if not asset:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Document '{asset_id}' not found.")
    url = create_presigned_download_url(asset.storage_backend, asset.s3_bucket, asset.storage_key)
    return {
        "assetId": asset.id,
        "storageBackend": asset.storage_backend,
        "downloadUrl": url,
        "sha256Digest": asset.sha256_digest,
    }
