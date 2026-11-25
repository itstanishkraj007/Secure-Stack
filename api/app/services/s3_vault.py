"""Private Amazon S3 document vault with presigned download URLs and local sandbox fallback."""

from __future__ import annotations

import hashlib
from pathlib import Path
from typing import Any

import boto3
from botocore.config import Config
from botocore.exceptions import BotoCoreError, ClientError

from app.config import get_settings


def _get_s3_client() -> Any:
    settings = get_settings()
    return boto3.client(
        "s3",
        region_name=settings.aws_region,
        config=Config(signature_version="s3v4", s3={"addressing_style": "virtual"}),
    )


def upload_pdf_to_vault(asset_id: str, filename: str, raw_bytes: bytes) -> tuple[str, str | None, str]:
    """Store validated PDF bytes in private Amazon S3 or local vault directory."""
    settings = get_settings()
    safe_name = Path(filename).name.replace(" ", "_")
    storage_key = f"fdr-documents/{asset_id}/{safe_name}"

    if settings.s3_bucket:
        try:
            client = _get_s3_client()
            digest_hex = hashlib.sha256(raw_bytes).hexdigest()
            client.put_object(
                Bucket=settings.s3_bucket,
                Key=storage_key,
                Body=raw_bytes,
                ContentType="application/pdf",
                ServerSideEncryption="AES256",
                Metadata={"asset_id": asset_id, "sha256": digest_hex},
            )
            return "AWS_S3", settings.s3_bucket, storage_key
        except (BotoCoreError, ClientError):
            if settings.api_env_mode == "PRODUCTION":
                raise

    local_dir = Path(settings.local_vault_dir) / "fdr-documents" / asset_id
    local_dir.mkdir(parents=True, exist_ok=True)
    target = local_dir / safe_name
    target.write_bytes(raw_bytes)
    return "LOCAL_VAULT", None, str(target)


def create_presigned_download_url(storage_backend: str, s3_bucket: str | None, storage_key: str) -> str | None:
    """Issue a short-lived S3 presigned URL (300s) for private browser download."""
    if storage_backend != "AWS_S3" or not s3_bucket:
        return None
    client = _get_s3_client()
    url: str = client.generate_presigned_url(
        "get_object",
        Params={"Bucket": s3_bucket, "Key": storage_key},
        ExpiresIn=300,
    )
    return url
