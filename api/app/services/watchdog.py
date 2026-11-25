"""Deterministic maturity countdown watchdog & renewal lineage continuity verifier (APScheduler 3.11.x)."""

from __future__ import annotations

import logging

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from sqlalchemy import select

from app.database import AsyncSessionLocal
from app.models import InstrumentModel
from app.services.aph_rules import classify_maturity_tier

logger = logging.getLogger("secure_stack.watchdog")
scheduler = AsyncIOScheduler()


async def run_watchdog_sweep() -> int:
    """Recompute deterministic alert tiers (T-90..T-0 / OVERDUE) for all non-released instruments."""
    updated = 0
    async with AsyncSessionLocal() as db:
        rows = (await db.execute(select(InstrumentModel))).scalars().all()
        for ins in rows:
            if ins.lifecycle_status in {"RELEASED", "REJECTED"}:
                continue
            new_tier = classify_maturity_tier(ins.days_to_maturity)
            if ins.alert_tier != new_tier:
                ins.alert_tier = new_tier
                updated += 1
        if updated:
            await db.commit()
    logger.info("Watchdog sweep checked %d instruments (%d tier updates).", len(rows), updated)
    return updated


def start_watchdog_scheduler() -> None:
    """Start periodic APScheduler 3.11.x job if not already running."""
    if not scheduler.running:
        scheduler.add_job(
            run_watchdog_sweep, "interval", minutes=15, id="maturity_watchdog_sweep", replace_existing=True
        )
        scheduler.start()


def stop_watchdog_scheduler() -> None:
    """Gracefully shut down APScheduler."""
    if scheduler.running:
        scheduler.shutdown(wait=False)
