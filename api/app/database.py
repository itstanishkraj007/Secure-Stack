"""Async SQLAlchemy engine and session lifecycle helpers."""

from __future__ import annotations

from collections.abc import AsyncIterator

from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase

from app.config import get_settings


class Base(DeclarativeBase):
    """Declarative base for all Secure Stack ORM models."""


def _build_engine() -> AsyncEngine:
    settings = get_settings()
    url = settings.database_url
    # Normalize standard postgres:// URL to postgresql+asyncpg:// when injected from cloud secrets
    if url.startswith("postgres://"):
        url = url.replace("postgres://", "postgresql+asyncpg://", 1)
    elif url.startswith("postgresql://"):
        url = url.replace("postgresql://", "postgresql+asyncpg://", 1)

    connect_args: dict[str, object] = {}
    if url.startswith("sqlite+aiosqlite"):
        connect_args = {"check_same_thread": False}
    elif "rds.amazonaws.com" in url or "ssl=require" in url:
        connect_args = {"ssl": "require"}

    kwargs: dict[str, object] = {
        "echo": False,
        "connect_args": connect_args,
    }
    if not url.startswith("sqlite"):
        kwargs["pool_pre_ping"] = True
        kwargs["pool_size"] = 8
        kwargs["max_overflow"] = 12
    return create_async_engine(url, **kwargs)


engine = _build_engine()
AsyncSessionLocal = async_sessionmaker(bind=engine, class_=AsyncSession, expire_on_commit=False)


async def get_db() -> AsyncIterator[AsyncSession]:
    """FastAPI dependency yielding an async database session."""
    async with AsyncSessionLocal() as session:
        yield session
