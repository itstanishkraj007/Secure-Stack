"""Application settings parsed via Pydantic Settings."""

from __future__ import annotations

from functools import lru_cache
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration for Secure Stack FastAPI core."""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "Secure Stack AICTE SDMS API"
    app_version: str = "2.4.0"
    api_env_mode: Literal["SANDBOX_MOCK", "PRODUCTION"] = Field(default="SANDBOX_MOCK")

    database_url: str = Field(
        default="sqlite+aiosqlite:///./secure_stack_local.db",
        description="SQLAlchemy async URL (postgresql+asyncpg://... in AWS RDS)",
    )
    aws_region: str = Field(default="ap-southeast-2")
    s3_bucket: str = Field(default="")
    local_vault_dir: str = Field(default=".vault_local")

    bedrock_enabled: bool = Field(default=True)
    bedrock_region: str = Field(default="ap-southeast-2")
    bedrock_model_id: str = Field(default="apac.amazon.nova-lite-v1:0")

    cors_origins_raw: str = Field(
        default="https://secure-stack-portal.vercel.app,http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173"
    )
    sentry_dsn: str = Field(default="")
    enable_otel: bool = Field(default=False)
    enable_scheduler: bool = Field(default=True)

    @property
    def cors_origins(self) -> list[str]:
        """Return parsed list of trusted browser origins."""
        return [o.strip() for o in self.cors_origins_raw.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    """Return cached runtime settings singleton."""
    return Settings()
