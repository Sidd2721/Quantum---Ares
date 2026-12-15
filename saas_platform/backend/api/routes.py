import base64
import hashlib
import ipaddress
import json
import logging
import os
import tempfile
import time
from pathlib import Path
from typing import Any, Dict, Optional

from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding, rsa
from fastapi import APIRouter, Body, Depends, File, Form, HTTPException, Query, Request, UploadFile
from fastapi.responses import Response
from jose import JWTError, jwt
from slowapi import Limiter
from slowapi.util import get_remote_address
from sqlalchemy.orm import Session as OrmSession

from quantum_ares_core.advisory.advisor import AIAdvisor
from quantum_ares_core.autofix.engine import apply_fixes, list_fixes
from quantum_ares_core.engines.report import ReportEngine
from quantum_ares_core.graph.models import EngineResult, InfraGraph, ViolationFinding
from quantum_ares_core.pipeline.runner import run_graph_pipeline, run_pipeline
from saas_platform.backend.api.schemas import (
    AuthResponse,
    AutoFixApplyRequest,
    AutoFixApplyResponse,
    AutoFixListResponse,
    ChatRequest,
    ChatResponse,
    DemoListResponse,
    DemoRunResponse,
    ErrorDetail,
    ErrorResponse,
    HealthResponse,
    LoginRequest,
    RefreshRequest,
    RefreshResponse,
    ReportGenerateRequest,
    ReportGenerateResponse,
    SignupRequest,
    UserInfo,
    VerifyRequest,
    VerifyResponse,
    WhatIfRequest,
)
from saas_platform.backend.auth.jwt_auth import (
    ALGORITHM,
    SECRET_KEY,
    create_access_token,
    create_refresh_token,
    decode_token,
    get_current_user,
    get_password_hash,
    verify_password,
)
from saas_platform.backend.db.database import get_db
from saas_platform.backend.db.models import Report, User
from saas_platform.backend.db.repository import Repository
from saas_platform.backend.security.input_guard import safe_upload_name, sensitive_markers, structural_issue


logger = logging.getLogger("quantum_ares.api")


def client_ip(request: Request) -> str:
    """Use forwarded client IPs only when the deployment trusts its proxy."""

    forwarded = request.headers.get("x-forwarded-for", "")
    peer = request.client.host if request.client else ""
    trusted = [item.strip() for item in os.getenv("TRUSTED_PROXY_IPS", "127.0.0.1,::1").split(",") if item.strip()]
    try:
        peer_is_trusted = peer in trusted or any(ipaddress.ip_address(peer) in ipaddress.ip_network(item, strict=False) for item in trusted)
    except ValueError:
        peer_is_trusted = False
    if os.getenv("TRUST_PROXY_HEADERS", "false").lower() in {"1", "true", "yes"} and peer_is_trusted and forwarded:
        return forwarded.split(",", 1)[0].strip()
    return get_remote_address(request)


limiter = Limiter(key_func=client_ip)
router = APIRouter()
MAX_UPLOAD_BYTES = int(os.getenv("MAX_UPLOAD_BYTES", str(10 * 1024 * 1024)))
MAX_NODES = int(os.getenv("MAX_GRAPH_NODES", "1000"))
MAX_EDGES = int(os.getenv("MAX_GRAPH_EDGES", "5000"))
ALLOWED_EXTENSIONS = {".json", ".yaml", ".yml", ".tf"}
REPO_ROOT = Path(__file__).resolve().parents[3]
DEMO_DIR = REPO_ROOT / "docs" / "examples"
_signing_key = None


def _user_info(user: User) -> dict:
    return {
        "id": str(user.user_id),
        "email": user.email,
        "role": user.role,
        "orgId": str(user.org_id),
        "fullName": user.full_name or "",
        "clerkLinked": bool(getattr(user, "clerk_user_id", None)),
    }


def _auth_response(user: User) -> dict:
    claims = {"sub": str(user.user_id), "org_id": str(user.org_id), "role": user.role}
    return {"accessToken": create_access_token(claims), "refreshToken": create_refresh_token(str(user.user_id)), "user": _user_info(user)}


def _current_user(payload: dict = Depends(get_current_user), db: OrmSession = Depends(get_db)) -> User:
    user = Repository(db).get_user_by_id(payload["sub"])
    if user is None or str(user.org_id) != str(payload.get("org_id")):
        raise HTTPException(status_code=401, detail="User is no longer active")
    return user


def _safe_json(value: Any) -> Any:
    return json.loads(json.dumps(value, default=str))


def _graph_json(graph) -> dict:
    return {
        "nodes": [{key: _safe_json(value) for key, value in data.items()} | {"id": node_id} for node_id, data in graph.nodes(data=True)],
        "edges": [{key: _safe_json(value) for key, value in data.items()} | {"source_id": source, "target_id": target} for source, target, data in graph.edges(data=True)],
    }


def _engine_rows(result: dict) -> list[dict]:
    rows = []
    for engine_name, engine_result in result["results"].items():
        rows.append({
            "engine_name": engine_name,
            "score": engine_result.score,
            "findings": [_safe_json(finding.model_dump()) for finding in engine_result.violations],
            "metadata": _safe_json(engine_result.metadata),
        })
    return rows


def _run_file(path: str) -> tuple[dict, dict]:
    result = run_pipeline(path)
    return _safe_json(_graph_json(result["graph"])), result


def _persist_result(db: OrmSession, user: User, name: str, graph_json: dict, pipeline_result: dict):
    if len(graph_json.get("nodes", [])) > MAX_NODES:
        raise HTTPException(status_code=422, detail=f"Graph exceeds the {MAX_NODES}-node limit")
    if len(graph_json.get("edges", [])) > MAX_EDGES:
        raise HTTPException(status_code=422, detail=f"Graph exceeds the {MAX_EDGES}-edge limit")
    repo = Repository(db)
    graph = repo.create_graph(str(user.org_id), graph_json, name, len(graph_json["nodes"]), len(graph_json["edges"]))
    session = repo.create_validation_session(str(user.org_id), str(graph.graph_id), name, _safe_json(pipeline_result["scores"]), _safe_json(pipeline_result["confidence"]), _engine_rows(pipeline_result), str(user.user_id), 0)
    return session


def _demo_path(scenario: str) -> Path:
    name = Path(scenario).stem.lower()
    if name not in {"bank", "hospital", "government"}:
        raise HTTPException(status_code=404, detail="Unknown demo scenario")
    return DEMO_DIR / f"{name}.json"


def _session_payload(db: OrmSession, user: User, session_id: str) -> dict:
    repo = Repository(db)
    session = repo.get_session(str(user.org_id), session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found")
    graph = repo.get_graph(str(user.org_id), str(session.graph_id))
    if graph is None:
        raise HTTPException(status_code=404, detail="Graph not found")
    result_rows = repo.get_session_engine_results(str(user.org_id), session_id)
    findings = []
    attack_paths = []
    qvi_results = []
    sbom = []
    compliance = {}
    for row in result_rows:
        for finding in row.findings or []:
            enriched = dict(finding)
            enriched["engine"] = row.engine_name
            findings.append(enriched)
            if row.engine_name == "attack_path":
                path = list(finding.get("affected_node_ids", []))
                if path:
                    attack_paths.append({"path": path, "length": max(0, len(path) - 1), "risk_score": finding.get("cvss_score", 0.0) * 2, "entry_node": path[0], "target_node": path[-1]})
        if row.engine_name == "quantum":
            for item in (row.metadata_json or {}).get("hndl_timeline", []):
                qvi_results.append({"node_id": item.get("node_id", ""), "algorithm": item.get("algorithm", ""), "qvi_score": item.get("qvi", 0.0), "risk_year": item.get("risk_year"), "priority": "HIGH" if item.get("qvi", 0) >= 65 else "MEDIUM", "recommendation": item.get("recommendation", "")})
        if row.engine_name == "supply_chain":
            try:
                sbom = json.loads((row.metadata_json or {}).get("sbom", "{}" )).get("components", [])
            except json.JSONDecodeError:
                sbom = []
        if row.engine_name == "compliance":
            compliance = row.metadata_json or {}
    return {
        "id": str(session.session_id), "name": session.name or "Infrastructure scan", "status": session.status,
        "graph": graph.infra_json, "scores": session.scores_json or {}, "violations": findings,
        "attack_paths": attack_paths, "qvi_results": qvi_results, "sbom": sbom, "compliance": compliance,
        "metadata": {"confidence": session.confidence_json or {}, "created_at": session.created_at.isoformat() if session.created_at else None},
    }


def _canonical_report(payload: dict) -> str:
    return json.dumps(payload, sort_keys=True, separators=(",", ":"), ensure_ascii=True)


def _get_signing_key():
    global _signing_key
    if _signing_key is not None:
        return _signing_key, False
    production = os.getenv("ENV", "development").lower() == "production"
    configured = os.getenv("REPORT_SIGNING_KEY")
    if production and not configured:
        raise RuntimeError("REPORT_SIGNING_KEY is required when ENV=production")
    if not configured:
        configured = os.getenv("REPORT_PRIVATE_KEY_PEM")
    if configured:
        _signing_key = serialization.load_pem_private_key(configured.replace("\\n", "\n").encode(), password=None)
        return _signing_key, False
    logger.warning("REPORT_PRIVATE_KEY_PEM is unset; using an ephemeral RSA-2048 key for this process")
    _signing_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    return _signing_key, True


def report_public_key() -> dict:
    key, ephemeral = _get_signing_key()
    public_key = key.public_key().public_bytes(serialization.Encoding.PEM, serialization.PublicFormat.SubjectPublicKeyInfo).decode()
    key_id = hashlib.sha256(public_key.encode()).hexdigest()[:16]
    return {"key_id": key_id, "public_key": public_key, "ephemeral": ephemeral}


def _signed_report(payload: dict) -> tuple[str, str, str, bool]:
    canonical = _canonical_report(payload)
    digest = hashlib.sha256(canonical.encode()).hexdigest()
    key, ephemeral = _get_signing_key()
    signature = key.sign(canonical.encode(), padding.PKCS1v15(), hashes.SHA256())
    public_key = key.public_key().public_bytes(serialization.Encoding.PEM, serialization.PublicFormat.SubjectPublicKeyInfo).decode()
    return canonical, digest, base64.b64encode(signature).decode(), public_key, ephemeral


def _verify_values(canonical: str, digest: str, signature: str, public_key: str) -> bool:
    try:
        if hashlib.sha256(canonical.encode()).hexdigest() != digest:
            return False
        key = serialization.load_pem_public_key(public_key.encode())
        key.verify(base64.b64decode(signature), canonical.encode(), padding.PKCS1v15(), hashes.SHA256())
        return True
    except Exception:
        return False


@router.post("/auth/signup", response_model=AuthResponse, status_code=201)
async def signup(data: SignupRequest, db: OrmSession = Depends(get_db)):
    repo = Repository(db)
    if repo.get_user_by_email(data.email):
        raise HTTPException(status_code=409, detail="User already exists")
    full_name = data.name or data.email.split("@", 1)[0]
    _, user = repo.create_organisation_and_user(data.email, get_password_hash(data.password), full_name)
    return _auth_response(user)


@router.post("/auth/login", response_model=AuthResponse)
@limiter.limit("5/minute")
async def login(request: Request, data: LoginRequest, db: OrmSession = Depends(get_db)):
    user = Repository(db).get_user_by_email(data.email)
    if user is None or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return _auth_response(user)


@router.post("/auth/refresh", response_model=RefreshResponse)
async def refresh(data: RefreshRequest, db: OrmSession = Depends(get_db)):
    payload = decode_token(data.refreshToken, expected_type="refresh")
    user = Repository(db).get_user_by_id(payload["sub"])
    if user is None:
        raise HTTPException(status_code=401, detail="User is no longer active")
    return {"accessToken": create_access_token({"sub": str(user.user_id), "org_id": str(user.org_id), "role": user.role})}


@router.get("/auth/me", response_model=UserInfo)
async def auth_me(user: User = Depends(_current_user)):
    return _user_info(user)


@router.get("/sessions")
async def get_sessions(limit: int = Query(10, ge=1, le=100), offset: int = Query(0, ge=0), user: User = Depends(_current_user), db: OrmSession = Depends(get_db)):
    sessions, total = Repository(db).list_sessions(str(user.org_id), limit, offset)
    return {"sessions": [{"id": str(item.session_id), "name": item.name or "Infrastructure scan", "status": item.status, "score": item.security_index, "security_index": item.security_index, "timestamp": item.created_at.isoformat() if item.created_at else None} for item in sessions], "total": total}


@router.get("/sessions/{session_id}")
async def get_session_details(session_id: str, user: User = Depends(_current_user), db: OrmSession = Depends(get_db)):
    return _session_payload(db, user, session_id)


@router.get("/sessions/{session_id}/status")
async def get_session_status(session_id: str, user: User = Depends(_current_user), db: OrmSession = Depends(get_db)):
    session = Repository(db).get_session(str(user.org_id), session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found")
    return {"sessionId": str(session.session_id), "status": session.status, "progress": 100 if session.status == "COMPLETE" else 0, "current_stage": "complete" if session.status == "COMPLETE" else None, "error": None}


async def _validate_path(path: Path, name: str, user: User, db: OrmSession):
    try:
        graph_json, result = _run_file(str(path))
        session = _persist_result(db, user, name, graph_json, result)
        return {"sessionId": str(session.session_id), "status": session.status, "name": name, "scores": session.scores_json}
    except HTTPException:
        raise
    except (ValueError, TypeError, json.JSONDecodeError) as exc:
        raise HTTPException(status_code=422, detail=f"Unable to parse infrastructure file: {exc}") from exc


@router.post("/validate")
@limiter.limit("10/minute")
async def validate_infra(request: Request, file: Optional[UploadFile] = File(None), demo: Optional[str] = Form(None), user: User = Depends(_current_user), db: OrmSession = Depends(get_db)):
    query_demo = request.query_params.get("demo")
    selected_demo = demo or query_demo
    if selected_demo:
        path = _demo_path(selected_demo)
        return await _validate_path(path, path.name, user, db)
    if file is None or not file.filename:
        raise HTTPException(status_code=422, detail="Upload a .json, .yaml, .yml, or .tf file")
    extension = Path(file.filename).suffix.lower()
    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=422, detail="Unsupported file extension")
    content = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail=f"Uploaded file exceeds the {MAX_UPLOAD_BYTES // (1024 * 1024)} MB limit")
    if sensitive_markers(content):
        raise HTTPException(status_code=422, detail="Upload contains credential-like material; remove secrets before scanning")
    if structural_issue(content):
        raise HTTPException(status_code=422, detail="Upload exceeds the bounded parser line limit")
    temp_name = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=extension) as temp:
            temp.write(content)
            temp_name = temp.name
        return await _validate_path(Path(temp_name), safe_upload_name(file.filename), user, db)
    finally:
        if temp_name:
            try:
                Path(temp_name).unlink(missing_ok=True)
            except OSError:
                logger.warning("Could not remove upload temporary file")


@router.post("/demo/{scenario}", response_model=DemoRunResponse)
@limiter.limit("10/minute")
async def run_demo(request: Request, scenario: str, db: OrmSession = Depends(get_db)):
    path = _demo_path(scenario)
    repo = Repository(db)
    demo_user = repo.ensure_demo_user("demo@quantum-ares.local", get_password_hash("demo-only"))
    return await _validate_path(path, path.name, demo_user, db) | {"scenario": path.stem}


@router.get("/demo", response_model=DemoListResponse)
async def list_demos(user: User = Depends(_current_user)):
    descriptions = {
        "bank": "Retail banking infrastructure with payment and identity trust boundaries.",
        "hospital": "Healthcare infrastructure with sensitive clinical data and service dependencies.",
        "government": "Government infrastructure with public-facing and privileged workloads.",
    }
    return {"scenarios": [{"id": name, "name": name.title(), "description": descriptions[name], "filename": f"{name}.json"} for name in ("bank", "hospital", "government")]}


@router.post("/chat", response_model=ChatResponse)
async def chat_interaction(data: ChatRequest, user: User = Depends(_current_user), db: OrmSession = Depends(get_db)):
    context: dict = {}
    if data.session_id:
        context = _session_payload(db, user, data.session_id)
        context["top_violations"] = ", ".join(finding.get("rule_id", "") for finding in context["violations"][:3]) or "no findings"
        context["crit_count"] = sum(1 for finding in context["violations"] if finding.get("severity") == "CRITICAL")
        context.update(context.get("scores", {}))
    answer = AIAdvisor().answer(data.question, context)
    rule_ids = [finding.get("rule_id") for finding in context.get("violations", []) if finding.get("rule_id")]
    if rule_ids and not any(rule_id in answer.get("answer", "") for rule_id in rule_ids):
        answer["answer"] = f"{answer.get('answer', '')} Findings in this session: {', '.join(rule_ids[:5])}."
    return answer


def _what_if_result(db: OrmSession, user: User, data: WhatIfRequest) -> dict:
    repo = Repository(db)
    session = repo.get_session(str(user.org_id), data.session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found")
    graph_record = repo.get_graph(str(user.org_id), str(session.graph_id))
    if graph_record is None:
        raise HTTPException(status_code=404, detail="Graph not found")
    original = InfraGraph.model_validate(graph_record.infra_json)
    before = run_graph_pipeline(original)
    try:
        fixed_graph = apply_fixes(original, data.fixes)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    after = run_graph_pipeline(fixed_graph)
    delta = round(after["scores"]["security_index"] - before["scores"]["security_index"], 1)
    per_engine = {key: round(after["scores"].get(key, 0) - before["scores"].get(key, 0), 1) for key in ("zt_score", "qvi", "attack_path_score", "supply_chain_score", "compliance_score", "security_index")}
    return {"session_id": data.session_id, "applied_fixes": data.fixes, "baseline_scores": before["scores"], "projected_scores": after["scores"], "new_score": after["scores"]["security_index"], "delta": delta, "per_engine_delta": per_engine}


@router.post("/whatif")
async def whatif_simulation(data: WhatIfRequest, user: User = Depends(_current_user), db: OrmSession = Depends(get_db)):
    return _what_if_result(db, user, data)


@router.post("/autofix", response_model=AutoFixApplyResponse)
async def autofix_simulation(data: AutoFixApplyRequest, user: User = Depends(_current_user), db: OrmSession = Depends(get_db)):
    fixes = data.fix_ids or data.fixes or []
    projected = _what_if_result(db, user, WhatIfRequest(session_id=data.session_id, fixes=fixes))
    session = _session_payload(db, user, data.session_id)
    return {"session_id": data.session_id, "applied_fixes": fixes, "updated_scores": projected["projected_scores"], "delta": projected["delta"], "remaining_violations": max(0, len(session["violations"]) - len(fixes))}


@router.get("/autofix", response_model=AutoFixListResponse)
@router.get("/autofix/fixes", response_model=AutoFixListResponse)
async def autofix_options(user: User = Depends(_current_user)):
    return {"fixes": [{"fix_id": item["fix_id"], "title": item["fix_id"], "description": item["description"], "target_rule_id": item["rule_id"]} for item in list_fixes()]}


@router.get("/reports")
async def list_reports(user: User = Depends(_current_user), db: OrmSession = Depends(get_db)):
    reports = Repository(db).list_reports(str(user.org_id))
    return {"reports": [{"id": str(report.report_id), "session_id": str(report.session_id), "name": report.name or "Security report", "created_at": report.created_at.isoformat() if report.created_at else "", "sha256": report.sha256_hash, "blockchain_tx": report.polygon_tx_hash, "anchor_status": report.anchor_status} for report in reports], "total": len(reports)}


@router.post("/reports", response_model=ReportGenerateResponse)
@router.post("/reports/generate", response_model=ReportGenerateResponse)
async def generate_report(data: ReportGenerateRequest, user: User = Depends(_current_user), db: OrmSession = Depends(get_db)):
    repo = Repository(db)
    payload = _session_payload(db, user, data.session_id)
    canonical, digest, signature, public_key, ephemeral = _signed_report(payload)
    report = Report(session_id=data.session_id, org_id=str(user.org_id), name=payload["name"], canonical_json=canonical, sha256_hash=digest, rsa_signature=signature, signature_public_key=public_key, signer="ephemeral-rsa-2048" if ephemeral else "configured-rsa-2048", signature_ephemeral=1 if ephemeral else 0, anchor_status="not_anchored")
    db.add(report)
    db.commit()
    db.refresh(report)
    return {"report_id": str(report.report_id), "session_id": data.session_id, "sha256": digest, "signature": signature, "blockchain_tx": None, "download_url": f"/api/reports/{report.report_id}/download"}


def _download_bytes(report: Report) -> bytes:
    payload = json.loads(report.canonical_json)
    engine_results = []
    score_keys = {
        "zero_trust": "zt_score",
        "quantum": "qvi",
        "attack_path": "attack_path_score",
        "supply_chain": "supply_chain_score",
        "compliance": "compliance_score",
    }
    for engine_name, score_key in score_keys.items():
        violations = []
        for finding in payload.get("violations", []):
            if finding.get("engine") != engine_name:
                continue
            clean = dict(finding)
            clean.pop("engine", None)
            violations.append(ViolationFinding.model_validate(clean))
        engine_results.append(EngineResult(engine_name=engine_name, score=float(payload.get("scores", {}).get(score_key, 0.0)), violations=violations, metadata={}))
    return ReportEngine().generate(str(report.session_id), payload.get("scores", {}), engine_results, {"sha256": report.sha256_hash, "signature_status": report.signer or "rsa-2048", "anchor_status": report.anchor_status})


@router.get("/reports/{report_id}/download")
async def download_report(report_id: str, user: User = Depends(_current_user), db: OrmSession = Depends(get_db)):
    report = Repository(db).get_report(str(user.org_id), report_id)
    if report is None:
        raise HTTPException(status_code=404, detail="Report not found")
    return Response(content=_download_bytes(report), media_type="application/pdf", headers={"Content-Disposition": f'attachment; filename="quantum-ares-{report.report_id}.pdf"'})


@router.post("/reports/verify", response_model=VerifyResponse)
@router.post("/verify", response_model=VerifyResponse)
async def verify_report(data: VerifyRequest, user: User = Depends(_current_user), db: OrmSession = Depends(get_db)):
    if not data.report_id:
        raise HTTPException(status_code=422, detail="report_id is required")
    report = Repository(db).get_report(str(user.org_id), data.report_id)
    if report is None:
        raise HTTPException(status_code=404, detail="Report not found")
    canonical = data.canonical_json or report.canonical_json
    digest = data.sha256 or report.sha256_hash
    signature = data.signature or report.rsa_signature
    valid = _verify_values(canonical, digest, signature, report.signature_public_key)
    return {"valid": valid, "report_id": str(report.report_id), "sha256": digest, "signer": report.signer, "blockchain_tx": report.polygon_tx_hash, "anchor_status": report.anchor_status, "verified_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "message": "Report signature and hash are valid" if valid else "Report hash or signature is invalid"}
