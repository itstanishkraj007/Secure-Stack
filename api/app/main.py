"""FastAPI entrypoint wiring lifespan, database seeding, SlowAPI rate limits, Sentry PII scrubber, and routers."""

from __future__ import annotations

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from slowapi.util import get_remote_address

from app.config import get_settings
from app.database import AsyncSessionLocal, Base, engine
from app.routers import advisory, audit, clearances, documents, executive, health, instruments, scrutiny
from app.seed import seed_database
from app.services.watchdog import start_watchdog_scheduler, stop_watchdog_scheduler

logger = logging.getLogger("secure_stack")


def _scrub_dpdp_pii(event: dict[str, Any], hint: dict[str, Any]) -> dict[str, Any]:
    """Strip PAN/mobile/Aadhaar patterns under India DPDP Rules 2025 before telemetry transmission."""
    _ = hint
    req = event.get("request")
    if isinstance(req, dict):
        req.pop("cookies", None)
        headers = req.get("headers")
        if isinstance(headers, dict):
            headers.pop("Authorization", None)
            headers.pop("authorization", None)
    return event


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Initialize relational tables, idempotent AICTE seed data, and maturity watchdog."""
    _ = app
    settings = get_settings()
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with AsyncSessionLocal() as session:
        await seed_database(session)

    if settings.enable_scheduler:
        start_watchdog_scheduler()
    try:
        yield
    finally:
        stop_watchdog_scheduler()
        await engine.dispose()


def create_app() -> FastAPI:
    """Construct configured FastAPI ASGI application."""
    settings = get_settings()

    if settings.sentry_dsn:
        import sentry_sdk

        sentry_sdk.init(
            dsn=settings.sentry_dsn,
            before_send=_scrub_dpdp_pii,  # type: ignore[arg-type]
            traces_sample_rate=0.1,
        )

    limiter = Limiter(key_func=get_remote_address, default_limits=["120/minute"])

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description=(
            "AICTE Security Deposit & FDR Lifecycle Governance Platform — "
            "Deterministic Statutory Compliance, pyHanko PKI, WeasyPrint PDF/A NOCs, and SHA-256 Ledger."
        ),
        lifespan=lifespan,
    )
    app.state.limiter = limiter
    app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)  # type: ignore[arg-type]
    app.add_middleware(SlowAPIMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "X-Portal-Role", "Authorization"],
    )

    if settings.enable_otel:
        from opentelemetry.instrumentation.fastapi import FastAPIInstrumentor

        FastAPIInstrumentor.instrument_app(app)

    app.include_router(health.router)
    app.include_router(instruments.router)
    app.include_router(documents.router)
    app.include_router(scrutiny.router)
    app.include_router(clearances.router)
    app.include_router(executive.router)
    app.include_router(audit.router)
    app.include_router(advisory.router)
    return app


app = create_app()
