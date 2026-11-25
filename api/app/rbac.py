"""Apache Casbin RBAC policy and FastAPI authorization dependencies."""

from __future__ import annotations

import tempfile
from functools import lru_cache
from pathlib import Path

import casbin
from fastapi import Header, HTTPException, status

CASBIN_MODEL_CONF = """
[request_definition]
r = sub, obj, act

[policy_definition]
p = sub, obj, act

[policy_effect]
e = some(where (p.eft == allow))

[matchers]
m = (r.sub == p.sub || r.sub == "AUDIT_ADMIN") && keyMatch2(r.obj, p.obj) && (r.act == p.act || p.act == "*")
"""

CASBIN_POLICY_CSV = """
p, INSTITUTION, /api/v1/instruments, read
p, INSTITUTION, /api/v1/instruments, write
p, INSTITUTION, /api/v1/instruments/*, write
p, INSTITUTION, /api/v1/documents/*, write
p, INSTITUTION, /api/v1/rules/*, write
p, SCRUTINY, /api/v1/instruments, read
p, SCRUTINY, /api/v1/scrutiny/*, read
p, SCRUTINY, /api/v1/scrutiny/*, write
p, SCRUTINY, /api/v1/advisory/*, write
p, CLEARANCE, /api/v1/instruments, read
p, CLEARANCE, /api/v1/clearances/*, read
p, CLEARANCE, /api/v1/clearances/*, write
p, EXECUTIVE, /api/v1/instruments, read
p, EXECUTIVE, /api/v1/scrutiny/*, read
p, EXECUTIVE, /api/v1/executive/*, read
p, EXECUTIVE, /api/v1/clearances/*, read
p, EXECUTIVE, /api/v1/clearances/*, write
p, EXECUTIVE, /api/v1/audit/*, read
p, AUDIT_ADMIN, /api/v1/*, *
"""

VALID_ROLES = {"INSTITUTION", "SCRUTINY", "CLEARANCE", "EXECUTIVE", "AUDIT_ADMIN"}


@lru_cache
def get_enforcer() -> casbin.Enforcer:
    """Create cached in-memory Apache Casbin enforcer for portal role matrix."""
    tmp_dir = Path(tempfile.gettempdir()) / "secure_stack_casbin"
    tmp_dir.mkdir(parents=True, exist_ok=True)
    model_path = tmp_dir / "rbac_model.conf"
    policy_path = tmp_dir / "rbac_policy.csv"
    model_path.write_text(CASBIN_MODEL_CONF.strip(), encoding="utf-8")
    policy_path.write_text(CASBIN_POLICY_CSV.strip(), encoding="utf-8")
    return casbin.Enforcer(str(model_path), str(policy_path))


def check_role_permission(role: str, resource: str, action: str) -> None:
    """Verify actor role permission via Casbin; raises HTTP 403 on denial."""
    normalized = role.strip().upper()
    if normalized not in VALID_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Unrecognized X-Portal-Role '{role}'. Valid roles: {sorted(VALID_ROLES)}",
        )
    enforcer = get_enforcer()
    if not enforcer.enforce(normalized, resource, action):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Casbin RBAC denied '{normalized}' permission '{action}' on '{resource}'.",
        )


def resolve_actor_role(x_portal_role: str | None = Header(default="AUDIT_ADMIN")) -> str:
    """Extract portal role header (defaults to AUDIT_ADMIN in local OpenAPI/sandbox calls unless scoped)."""
    role = (x_portal_role or "AUDIT_ADMIN").strip().upper()
    if role not in VALID_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Invalid X-Portal-Role '{role}'.",
        )
    return role
