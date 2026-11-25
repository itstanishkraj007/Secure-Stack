"""Healthcheck endpoint reporting DB, S3, and runtime mode status."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import func, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.database import get_db
from app.models import InstrumentModel
from app.schemas import HealthOut

router = APIRouter(tags=["Health"])


@router.get("/healthz", response_model=HealthOut, include_in_schema=False)
@router.get("/api/v1/health", response_model=HealthOut)
async def get_health(db: AsyncSession = Depends(get_db)) -> HealthOut:
    """Liveness and dependency readiness probe."""
    settings = get_settings()
    db_ok = False
    count = 0
    try:
        await db.execute(text("SELECT 1"))
        db_ok = True
        count = int((await db.execute(select(func.count()).select_from(InstrumentModel))).scalar_one())
    except Exception:
        db_ok = False

    backend_type = "postgresql" if "postgres" in settings.database_url else "sqlite"
    return HealthOut(
        status="UP" if db_ok else "DEGRADED",
        service="secure-stack-api",
        version=settings.app_version,
        env_mode=settings.api_env_mode,
        database_connected=db_ok,
        database_backend=backend_type,
        s3_configured=bool(settings.s3_bucket),
        s3_bucket=settings.s3_bucket or None,
        aws_region=settings.aws_region,
        bedrock_configured=settings.bedrock_enabled,
        instrument_count=count,
    )
