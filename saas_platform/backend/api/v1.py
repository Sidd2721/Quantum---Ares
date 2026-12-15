"""Additive v1 compatibility API.

The existing /api contract remains untouched. This router translates the
legacy session/camelCase model into the documented scan/snake_case contract.
"""

import hashlib
import os
import secrets
import tempfile
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, UploadFile
from fastapi.responses import Response
from sqlalchemy.orm import Session as OrmSession

from quantum_ares_core.advisory.advisor import AIAdvisor
from quantum_ares_core.autofix.engine import list_fixes
from saas_platform.backend.api.routes import (
    ALLOWED_EXTENSIONS,
    DEMO_DIR,
    MAX_UPLOAD_BYTES,
    _auth_response,
    _current_user,
    _download_bytes,
    _session_payload,
    _signed_report,
    _user_info,
    _verify_values,
    _what_if_result,
    limiter,
    report_public_key,
)
from saas_platform.backend.api.schemas import (
    AutoFixApplyRequest,
    ChatRequest,
    InvitationAcceptRequest,
    InvitationCreateRequest,
    LoginRequest,
    ReportGenerateRequest,
    SignupRequest,
    VerifyRequest,
    WhatIfRequest,
)
from saas_platform.backend.api.status import public_status, stage_payload
from saas_platform.backend.auth.clerk_auth import link_clerk_to_user, resolve_clerk_user, verify_clerk_token
from saas_platform.backend.auth.jwt_auth import ACCESS_TOKEN_EXPIRE_MINUTES, create_access_token, decode_token, get_current_user, get_password_hash, verify_password
from saas_platform.backend.db import database
from saas_platform.backend.db.database import get_db
from saas_platform.backend.db.models import Report, User
from saas_platform.backend.db.repository import Repository
from saas_platform.backend.security.input_guard import safe_upload_name, sensitive_markers, structural_issue
from saas_platform.backend.tasks.background import submit_validation


router = APIRouter()


def _v1_auth_response(user: User) -> dict:
    legacy = _auth_response(user)
    return {
        "access_token": legacy["accessToken"],
        "token_type": "bearer",
        "expires_in": ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        "accessToken": legacy["accessToken"],
        "refreshToken": legacy["refreshToken"],
        "user": legacy["user"],
    }


def _error(code: str, message: str) -> HTTPException:
    return HTTPException(status_code=400, detail={"error": {"code": code, "message": message}})


def _risk_summary(findings: list[dict]) -> dict:
    counts: dict[str, int] = {}
    for finding in findings:
        severity = str(finding.get("severity", "UNKNOWN")).lower()
        counts[severity] = counts.get(severity, 0) + 1
    return {"total_findings": len(findings), "by_severity": counts}


def _patches() -> list[dict]:
    result = []
    for item in list_fixes():
        result.append({
            "id": item.get("fix_id"),
            "title": item.get("title") or item.get("fix_id"),
            "severity": item.get("severity", "medium"),
            "description": item.get("description", ""),
            "rule_id": item.get("rule_id"),
        })
    return result


def _explain_findings(findings: list[dict], confidence: Any) -> list[dict]:
    """Additive explainability fields for executive and engineer views."""

    patch_by_rule = {str(item.get("rule_id")): item.get("id") for item in _patches() if item.get("rule_id")}
    confidence_value = confidence.get("overall", confidence.get("score", 0.0)) if isinstance(confidence, dict) else confidence
    try:
        confidence_value = round(float(confidence_value), 2)
    except (TypeError, ValueError):
        confidence_value = 0.0
    explained = []
    for index, finding in enumerate(findings):
        item = dict(finding)
        rule_id = str(item.get("rule_id") or item.get("id") or f"finding-{index + 1}")
        nodes = item.get("affected_node_ids") or item.get("node_ids") or ([item.get("node_id")] if item.get("node_id") else [])
        remediation = item.get("remediation_steps") or item.get("remediation") or []
        if isinstance(remediation, str):
            remediation = [remediation]
        standards = item.get("compliance_clauses") or item.get("standards") or []
        if isinstance(standards, str):
            standards = [standards]
        item.update({
            "id": item.get("id") or rule_id,
            "title": item.get("title") or rule_id.replace("-", " ").title(),
            "why_it_matters": item.get("why_it_matters") or item.get("description") or "This condition can increase exposure in the assessed architecture.",
            "evidence": item.get("evidence") or {"node_ids": nodes},
            "standard_mappings": standards,
            "recommended_fix": remediation,
            "patch_id": item.get("patch_id") or patch_by_rule.get(rule_id),
            "confidence": item.get("confidence", confidence_value),
        })
        explained.append(item)
    return explained


def _opinion_for(db: OrmSession, user: User, scan_id: str) -> dict:
    context = _session_payload(db, user, scan_id)
    answer = AIAdvisor().answer("Summarize the most important security risks and the first actions an executive should take.", context)
    opinion = answer.get("answer", "No opinion is available for this scan.")
    return {
        "opinion": opinion,
        "confidence": answer.get("confidence", context.get("metadata", {}).get("confidence", {}).get("overall", 0.0)),
        "ciso_summary": opinion,
        "tier": answer.get("tier", 1),
        "sources": answer.get("sources", []),
    }


def _v1_detail(db: OrmSession, user: User, scan_id: str) -> dict:
    session = Repository(db).get_session(str(user.org_id), scan_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Scan not found")
    payload = _session_payload(db, user, scan_id)
    findings = _explain_findings(payload.get("violations", []), (payload.get("metadata") or {}).get("confidence", {}))
    opinion = _opinion_for(db, user, scan_id)
    lifecycle = stage_payload(session.status, session.current_stage, session.progress)
    return {
        "id": str(session.session_id),
        "org_id": str(session.org_id),
        "name": session.name or "Infrastructure scan",
        "status": public_status(session.status),
        "graph_json": payload.get("graph", {"nodes": [], "edges": []}),
        "findings": findings,
        "security_index": session.security_index,
        "score_breakdown": payload.get("scores", {}),
        "risk_summary": _risk_summary(findings),
        "ai_opinions": opinion,
        "auto_fix_patches": _patches(),
        "created_at": session.created_at.isoformat() if session.created_at else None,
        "completed_at": session.completed_at.isoformat() if session.completed_at else None,
        "error": session.error_message,
        **lifecycle,
    }


def _queue_path(db: OrmSession, user: User, name: str, path: str, delete_after: bool) -> dict:
    session = Repository(db).create_pending_validation_session(str(user.org_id), name, str(user.user_id))
    submit_validation(str(session.session_id), str(user.org_id), str(user.user_id), name, path, delete_after=delete_after)
    return {"scan_id": str(session.session_id), "status": "pending", "message": "scan queued"}


@router.post("/auth/login")
@limiter.limit("5/minute")
async def login(request: Request, data: LoginRequest, db: OrmSession = Depends(get_db)):
    user = Repository(db).get_user_by_email(data.email)
    if user is None or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return _v1_auth_response(user)


@router.post("/auth/clerk")
@limiter.limit("10/minute")
def clerk_login(request: Request, db: OrmSession = Depends(get_db)):
    """Exchange a verified Clerk session for the app's tenant-scoped JWT pair.

    Clerk's SDK performs network I/O for session verification and user lookup.
    Keeping this endpoint synchronous makes FastAPI run that work in its
    threadpool instead of blocking the async event loop.
    """
    return _v1_auth_response(resolve_clerk_user(request, Repository(db)))


@router.post("/auth/clerk/link")
@limiter.limit("10/minute")
def clerk_link(
    request: Request,
    payload: Optional[dict[str, Any]] = None,
    user: User = Depends(_current_user),
    db: OrmSession = Depends(get_db),
):
    """Explicitly link a verified Clerk session to the authenticated local user."""

    token = ""
    if isinstance(payload, dict):
        token = str(payload.get("clerk_token") or payload.get("clerkToken") or "").strip()
    if not token:
        token = request.headers.get("x-clerk-token", "").strip()
    linked = link_clerk_to_user(request, token, Repository(db), user)
    return _user_info(linked)


@router.post("/auth/register", status_code=201)
@router.post("/auth/signup", status_code=201)
async def register(data: SignupRequest, db: OrmSession = Depends(get_db)):
    repo = Repository(db)
    if repo.get_user_by_email(data.email):
        raise HTTPException(status_code=409, detail="User already exists")
    full_name = data.name or data.email.split("@", 1)[0]
    _, user = repo.create_organisation_and_user(data.email, get_password_hash(data.password), full_name)
    return _v1_auth_response(user)


@router.post("/auth/refresh")
async def refresh(request: dict[str, Any], db: OrmSession = Depends(get_db)):
    token = request.get("refresh_token") or request.get("refreshToken")
    if not token:
        raise HTTPException(status_code=401, detail="Refresh token required")
    payload = decode_token(token, expected_type="refresh")
    user = Repository(db).get_user_by_id(payload["sub"])
    if user is None:
        raise HTTPException(status_code=401, detail="User is no longer active")
    access = create_access_token({"sub": str(user.user_id), "org_id": str(user.org_id), "role": user.role})
    return {"access_token": access, "token_type": "bearer", "expires_in": ACCESS_TOKEN_EXPIRE_MINUTES * 60, "accessToken": access}


@router.get("/auth/me")
async def me(user: User = Depends(_current_user)):
    return _user_info(user)


@router.delete("/auth/me", status_code=204)
async def delete_account(user: User = Depends(_current_user), db: OrmSession = Depends(get_db)):
    if not Repository(db).delete_organisation(str(user.org_id)):
        raise HTTPException(status_code=404, detail="Account not found")
    return Response(status_code=204)


def _hash_invite_token(token: str) -> str:
    return hashlib.sha256(token.strip().encode("utf-8")).hexdigest()


def _is_expired(expires_at: datetime) -> bool:
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    return expires_at <= datetime.now(timezone.utc)


@router.get("/invitations")
async def list_invitations(user: User = Depends(_current_user), db: OrmSession = Depends(get_db)):
    repo = Repository(db)
    members = [
        {
            "id": str(member.user_id),
            "email": member.email,
            "fullName": member.full_name or "",
            "role": member.role,
            "clerkLinked": bool(getattr(member, "clerk_user_id", None)),
        }
        for member in repo.list_org_members(str(user.org_id))
    ]
    invitations = []
    if str(user.role).upper() == "ADMIN":
        for item in repo.list_invitations(str(user.org_id)):
            status = "EXPIRED" if item.status == "PENDING" and _is_expired(item.expires_at) else item.status
            invitations.append({
                "id": str(item.invitation_id),
                "email": item.email,
                "role": item.role,
                "status": status,
                "created_at": item.created_at.isoformat() if item.created_at else None,
                "expires_at": item.expires_at.isoformat() if item.expires_at else None,
            })
    return {"invitations": invitations, "members": members}


@router.post("/invitations", status_code=201)
@limiter.limit("20/minute")
async def create_invitation(
    request: Request,
    data: InvitationCreateRequest,
    user: User = Depends(_current_user),
    db: OrmSession = Depends(get_db),
):
    if str(user.role).upper() != "ADMIN":
        raise HTTPException(status_code=403, detail="Only workspace admins can invite team members")
    email = data.email.strip().lower()
    if "@" not in email or "." not in email.split("@", 1)[-1]:
        raise HTTPException(status_code=422, detail="Enter a valid email address")
    repo = Repository(db)
    if repo.get_user_by_email(email) is not None:
        raise HTTPException(status_code=409, detail="A user with this email already belongs to a workspace")
    raw_token = secrets.token_urlsafe(32)
    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    invitation = repo.create_invitation(
        org_id=str(user.org_id),
        email=email,
        role=data.role,
        token_hash=_hash_invite_token(raw_token),
        invited_by=str(user.user_id),
        expires_at=expires_at,
    )
    return {
        "id": str(invitation.invitation_id),
        "email": invitation.email,
        "role": invitation.role,
        "status": invitation.status,
        "expires_at": invitation.expires_at.isoformat(),
        "invite_token": raw_token,
        "invite_path": f"/invite/{raw_token}",
    }


@router.delete("/invitations/{invitation_id}", status_code=204)
async def revoke_invitation(invitation_id: str, user: User = Depends(_current_user), db: OrmSession = Depends(get_db)):
    if str(user.role).upper() != "ADMIN":
        raise HTTPException(status_code=403, detail="Only workspace admins can revoke invitations")
    if not Repository(db).revoke_invitation(str(user.org_id), invitation_id):
        raise HTTPException(status_code=404, detail="Pending invitation not found")
    return Response(status_code=204)


@router.get("/invitations/preview/{token}")
async def preview_invitation(token: str, db: OrmSession = Depends(get_db)):
    repo = Repository(db)
    invitation = repo.get_invitation_by_token_hash(_hash_invite_token(token))
    if invitation is None:
        raise HTTPException(status_code=404, detail="Invitation not found")
    org = repo.get_organisation(str(invitation.org_id))
    expired = _is_expired(invitation.expires_at)
    effective_status = "EXPIRED" if invitation.status == "PENDING" and expired else invitation.status
    return {
        "valid": effective_status == "PENDING",
        "status": effective_status,
        "email": invitation.email,
        "role": invitation.role,
        "org_name": org.name if org else "QUANTUM-ARES Workspace",
        "expires_at": invitation.expires_at.isoformat() if invitation.expires_at else None,
    }


@router.post("/invitations/accept")
@limiter.limit("10/minute")
def accept_invitation(request: Request, data: InvitationAcceptRequest, db: OrmSession = Depends(get_db)):
    repo = Repository(db)
    invitation = repo.get_invitation_by_token_hash(_hash_invite_token(data.token))
    if invitation is None:
        raise HTTPException(status_code=404, detail="Invitation not found")
    if invitation.status != "PENDING":
        raise HTTPException(
            status_code=409,
            detail={"error": {"code": "INVITE_UNAVAILABLE", "message": f"This invitation is {invitation.status.lower()}."}},
        )
    if _is_expired(invitation.expires_at):
        raise HTTPException(
            status_code=410,
            detail={"error": {"code": "INVITE_EXPIRED", "message": "This invitation has expired. Ask an admin for a new one."}},
        )

    clerk_token = (data.clerk_token or "").strip()
    if not clerk_token:
        auth_header = request.headers.get("authorization", "")
        if auth_header.lower().startswith("bearer "):
            clerk_token = auth_header.split(" ", 1)[1].strip()

    if clerk_token:
        clerk_user_id, email, full_name = verify_clerk_token(request, clerk_token)
        if email != invitation.email.strip().lower():
            raise HTTPException(
                status_code=409,
                detail={
                    "error": {
                        "code": "INVITE_EMAIL_MISMATCH",
                        "message": f"Signed-in Clerk email ({email}) does not match the invited email ({invitation.email}).",
                    }
                },
            )
        existing_clerk = repo.get_user_by_clerk_id(clerk_user_id)
        if existing_clerk is not None:
            raise HTTPException(
                status_code=409,
                detail={"error": {"code": "INVITE_ACCOUNT_CONFLICT", "message": "This Clerk account already belongs to a workspace."}},
            )
        if repo.get_user_by_email(email) is not None:
            raise HTTPException(
                status_code=409,
                detail={"error": {"code": "INVITE_ACCOUNT_CONFLICT", "message": "An account with this email already exists."}},
            )
        user = repo.accept_invitation_create_user(
            invitation=invitation,
            email=email,
            password_hash=get_password_hash(secrets.token_urlsafe(32)),
            full_name=(data.name or "").strip() or full_name,
            clerk_user_id=clerk_user_id,
        )
        return _v1_auth_response(user)

    password = (data.password or "").strip()
    if len(password) < 8:
        raise HTTPException(status_code=422, detail="Password must be at least 8 characters to accept this invitation")
    if repo.get_user_by_email(invitation.email) is not None:
        raise HTTPException(
            status_code=409,
            detail={"error": {"code": "INVITE_ACCOUNT_CONFLICT", "message": "An account with this email already exists."}},
        )
    full_name = (data.name or "").strip() or invitation.email.split("@", 1)[0]
    user = repo.accept_invitation_create_user(
        invitation=invitation,
        email=invitation.email,
        password_hash=get_password_hash(password),
        full_name=full_name,
    )
    return _v1_auth_response(user)


@router.get("/health")
def health():
    try:
        with database.engine.connect() as connection:
            connection.exec_driver_sql("SELECT 1")
        db_status = "ok"
    except Exception:
        db_status = "error"
    return {"status": "ok" if db_status == "ok" else "degraded", "db": db_status, "fts": database.fts_status(), "version": "7.45"}


@router.post("/validate")
@limiter.limit("10/minute")
async def validate(request: Request, file: Optional[UploadFile] = File(None), name: Optional[str] = Form(None), demo: Optional[str] = Form(None), evidence_source: Optional[str] = Form(None), user: User = Depends(_current_user), db: OrmSession = Depends(get_db)):
    if demo:
        scenario = Path(demo).stem.lower()
        if scenario not in {"bank", "hospital", "government"}:
            raise _error("UNKNOWN_DEMO", "Unknown demo scenario")
        return _queue_path(db, user, name or f"{scenario}.json", str(DEMO_DIR / f"{scenario}.json"), False)
    if file is None or not file.filename:
        raise _error("INVALID_UPLOAD", "Upload a .json, .yaml, .yml, or .tf file")
    extension = Path(file.filename).suffix.lower()
    if extension not in ALLOWED_EXTENSIONS:
        raise _error("INVALID_FILE_TYPE", "Upload a .json, .yaml, .yml, or .tf file")
    content = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail=f"Uploaded file exceeds the {MAX_UPLOAD_BYTES // (1024 * 1024)} MB limit")
    markers = sensitive_markers(content)
    if markers:
        raise _error("SENSITIVE_INPUT", "Upload contains credential-like material; remove secrets before scanning")
    if structural_issue(content):
        raise _error("INPUT_TOO_COMPLEX", "Upload exceeds the bounded parser line limit")
    temp_name: Optional[str] = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=extension) as temp:
            temp.write(content)
            temp_name = temp.name
        return _queue_path(db, user, safe_upload_name(name or file.filename), temp_name, True)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Unable to queue scan") from exc


@router.post("/demo/{scenario}")
@limiter.limit("10/minute")
async def demo(request: Request, scenario: str, db: OrmSession = Depends(get_db)):
    name = Path(scenario).stem.lower()
    if name not in {"bank", "hospital", "government"}:
        raise HTTPException(status_code=404, detail="Unknown demo scenario")
    # The demo is public; the password is generated and never returned.
    demo_user = Repository(db).ensure_demo_user("demo@quantum-ares.local", get_password_hash(os.getenv("DEMO_PASSWORD") or secrets.token_urlsafe(32)))
    return _queue_path(db, demo_user, f"{name}.json", str(DEMO_DIR / f"{name}.json"), False)


@router.get("/demo")
async def demos(user: User = Depends(_current_user)):
    return {"scenarios": [{"id": name, "name": name.title(), "description": f"{name.title()} infrastructure demo", "filename": f"{name}.json"} for name in ("bank", "hospital", "government")]}


@router.get("/scans")
async def scans(page: int = Query(1, ge=1), limit: int = Query(20, ge=1, le=100), q: Optional[str] = Query(None, max_length=120), user: User = Depends(_current_user), db: OrmSession = Depends(get_db)):
    rows, total = Repository(db).list_sessions(str(user.org_id), limit=limit, offset=(page - 1) * limit, q=q)
    return {"scans": [{"id": str(row.session_id), "name": row.name or "Infrastructure scan", "status": public_status(row.status), "security_index": row.security_index, "created_at": row.created_at.isoformat() if row.created_at else None} for row in rows], "total": total, "page": page, "limit": limit}


@router.get("/scans/{scan_id}/status")
async def scan_status(scan_id: str, user: User = Depends(_current_user), db: OrmSession = Depends(get_db)):
    session = Repository(db).get_session(str(user.org_id), scan_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Scan not found")
    error = {"code": "SCAN_FAILED", "message": session.error_message} if session.error_message else None
    return {"status": public_status(session.status), "progress": session.progress or 0, "current_stage": session.current_stage, "error": error, **stage_payload(session.status, session.current_stage, session.progress)}


@router.get("/scans/{scan_id}")
async def scan_detail(scan_id: str, user: User = Depends(_current_user), db: OrmSession = Depends(get_db)):
    return _v1_detail(db, user, scan_id)


@router.get("/scans/{scan_id}/patches")
async def scan_patches(scan_id: str, user: User = Depends(_current_user), db: OrmSession = Depends(get_db)):
    if Repository(db).get_session(str(user.org_id), scan_id) is None:
        raise HTTPException(status_code=404, detail="Scan not found")
    patches = _patches()
    return {"patches": patches, "total": len(patches)}


@router.delete("/scans/{scan_id}", status_code=204)
async def delete_scan(scan_id: str, user: User = Depends(_current_user), db: OrmSession = Depends(get_db)):
    if not Repository(db).delete_session(str(user.org_id), scan_id, str(user.user_id)):
        raise HTTPException(status_code=404, detail="Scan not found")
    return Response(status_code=204)


@router.get("/scans/{scan_id}/opinion")
async def scan_opinion(scan_id: str, user: User = Depends(_current_user), db: OrmSession = Depends(get_db)):
    return _opinion_for(db, user, scan_id)


@router.post("/chat")
async def chat(data: ChatRequest, user: User = Depends(_current_user), db: OrmSession = Depends(get_db)):
    context: dict = {}
    if data.session_id:
        context = _session_payload(db, user, data.session_id)
        context["top_violations"] = ", ".join(finding.get("rule_id", "") for finding in context["violations"][:3]) or "no findings"
        context["crit_count"] = sum(1 for finding in context.get("violations", []) if finding.get("severity") == "CRITICAL")
        context.update(context.get("scores", {}))
    return AIAdvisor().answer(data.question, context)


@router.post("/whatif")
async def whatif(data: WhatIfRequest, user: User = Depends(_current_user), db: OrmSession = Depends(get_db)):
    return _what_if_result(db, user, data)


@router.get("/autofix")
@router.get("/autofix/fixes")
async def autofix_options(user: User = Depends(_current_user)):
    return {"patches": _patches(), "fixes": _patches()}


@router.post("/autofix")
async def autofix(data: AutoFixApplyRequest, user: User = Depends(_current_user), db: OrmSession = Depends(get_db)):
    fixes = data.fix_ids or data.fixes or []
    projected = _what_if_result(db, user, WhatIfRequest(session_id=data.session_id, fixes=fixes))
    return {"scan_id": data.session_id, "applied_fixes": fixes, "updated_scores": projected["projected_scores"], "delta": projected["delta"], "remaining_violations": max(0, len(_v1_detail(db, user, data.session_id)["findings"]) - len(fixes))}


@router.get("/reports/public-key")
def public_key():
    return report_public_key()


@router.get("/reports/public-verify/{report_id}")
def public_verify(report_id: str, db: OrmSession = Depends(get_db)):
    """Public integrity check for a shared report identifier; no topology is returned."""

    report = db.query(Report).filter(Report.report_id == str(report_id)).first()
    if report is None:
        raise HTTPException(status_code=404, detail="Report not found")
    valid = _verify_values(report.canonical_json, report.sha256_hash, report.rsa_signature, report.signature_public_key)
    return {"valid": valid, "report_id": str(report.report_id), "sha256": report.sha256_hash, "signer": report.signer, "anchor_status": report.anchor_status, "verified_at": datetime.now(timezone.utc).isoformat(), "message": "Report signature and hash are valid" if valid else "Report hash or signature is invalid"}


@router.get("/reports")
async def reports(user: User = Depends(_current_user), db: OrmSession = Depends(get_db)):
    rows = Repository(db).list_reports(str(user.org_id))
    return {"reports": [{"id": str(row.report_id), "session_id": str(row.session_id), "name": row.name or "Security report", "created_at": row.created_at.isoformat() if row.created_at else None, "sha256": row.sha256_hash, "anchor_status": row.anchor_status} for row in rows], "total": len(rows)}


@router.post("/reports")
async def create_report(data: ReportGenerateRequest, user: User = Depends(_current_user), db: OrmSession = Depends(get_db)):
    repo = Repository(db)
    payload = _session_payload(db, user, data.session_id)
    canonical, digest, signature, public_key_value, ephemeral = _signed_report(payload)
    report = Report(session_id=data.session_id, org_id=str(user.org_id), name=payload["name"], canonical_json=canonical, sha256_hash=digest, rsa_signature=signature, signature_public_key=public_key_value, signer="ephemeral-rsa-2048" if ephemeral else "configured-rsa-2048", signature_ephemeral=1 if ephemeral else 0, anchor_status="not_anchored")
    db.add(report)
    db.commit()
    db.refresh(report)
    return {"report_id": str(report.report_id), "session_id": data.session_id, "sha256": digest, "signature": signature, "download_url": f"/api/v1/reports/{report.report_id}/download"}


@router.get("/reports/{report_id}/download")
async def report_download(report_id: str, user: User = Depends(_current_user), db: OrmSession = Depends(get_db)):
    report = Repository(db).get_report(str(user.org_id), report_id)
    if report is None:
        raise HTTPException(status_code=404, detail="Report not found")
    return Response(content=_download_bytes(report), media_type="application/pdf", headers={"Cache-Control": "no-store", "Content-Disposition": f'attachment; filename="quantum-ares-{report.report_id}.pdf"'})


@router.post("/reports/verify")
@router.post("/verify")
async def verify(data: VerifyRequest, user: User = Depends(_current_user), db: OrmSession = Depends(get_db)):
    if not data.report_id:
        raise HTTPException(status_code=422, detail="report_id is required")
    report = Repository(db).get_report(str(user.org_id), data.report_id)
    if report is None:
        raise HTTPException(status_code=404, detail="Report not found")
    canonical = data.canonical_json or report.canonical_json
    digest = data.sha256 or report.sha256_hash
    signature = data.signature or report.rsa_signature
    valid = _verify_values(canonical, digest, signature, report.signature_public_key)
    return {"valid": valid, "report_id": str(report.report_id), "sha256": digest, "signer": report.signer, "anchor_status": report.anchor_status, "verified_at": datetime.now(timezone.utc).isoformat(), "message": "Report signature and hash are valid" if valid else "Report hash or signature is invalid"}
