"""Pydantic v2 request and response schemas for the QUANTUM-ARES SaaS API."""

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, ConfigDict, Field


# ---------------------------------------------------------------------------
# Uniform Error Envelope
# ---------------------------------------------------------------------------


class ErrorDetail(BaseModel):
    """Structured error payload inside ErrorResponse."""

    code: str = Field(..., description="Machine-readable error code, e.g. AUTH_INVALID_CREDENTIALS")
    message: str = Field(..., description="Human-readable error description")


class ErrorResponse(BaseModel):
    """Uniform error response shape returned for all 4xx/5xx responses."""

    error: ErrorDetail


# ---------------------------------------------------------------------------
# Health & Root
# ---------------------------------------------------------------------------


class RootResponse(BaseModel):
    """Root service heartbeat."""

    status: str


class HealthResponse(BaseModel):
    """Health check response."""

    status: str = "ok"
    version: str = "7.45"
    ml_enabled: bool = False
    db: str = "ok"
    fts: str = "disabled"


# ---------------------------------------------------------------------------
# Auth
# ---------------------------------------------------------------------------


class SignupRequest(BaseModel):
    """User registration request."""

    email: str
    password: str
    name: Optional[str] = None


class LoginRequest(BaseModel):
    """User login request."""

    email: str
    password: str


class RefreshRequest(BaseModel):
    """Access token refresh request."""

    refreshToken: str


class UserInfo(BaseModel):
    """Authenticated user profile."""

    id: str
    email: str
    role: str
    orgId: str
    fullName: str


class AuthResponse(BaseModel):
    """Login / signup response with JWT pair."""

    accessToken: str
    refreshToken: str
    user: UserInfo


class RefreshResponse(BaseModel):
    """Token refresh response."""

    accessToken: str


class InvitationCreateRequest(BaseModel):
    """Workspace team member invitation request."""

    email: str
    role: Literal["ADMIN", "ANALYST", "VIEWER"] = "ANALYST"


class InvitationAcceptRequest(BaseModel):
    """Accept a workspace invitation using either Clerk or email/password."""

    token: str
    clerk_token: Optional[str] = None
    password: Optional[str] = None
    name: Optional[str] = None


# ---------------------------------------------------------------------------
# Core Graph & Engine Models
# ---------------------------------------------------------------------------


class GraphNodeSchema(BaseModel):
    """Canonical infrastructure node representation."""

    model_config = ConfigDict(extra="allow")

    id: str
    name: str
    label: Optional[str] = None
    type: str
    zone: str
    encryption_type: str = "NONE"
    data_sensitivity: str = "LOW"
    iam_roles: List[str] = Field(default_factory=list)
    ports: List[int] = Field(default_factory=list)
    container_image: Optional[str] = None
    retention_years: int = 1
    cvss_live: float = 0.0


class GraphEdgeSchema(BaseModel):
    """Canonical infrastructure edge representation."""

    model_config = ConfigDict(extra="allow")

    source_id: str
    target_id: str
    protocol: str = "TCP"
    port: int = 0
    auth_required: bool = False
    trust_level: str = "LOW"


class GraphSchema(BaseModel):
    """Infrastructure topology graph."""

    nodes: List[GraphNodeSchema] = Field(default_factory=list)
    edges: List[GraphEdgeSchema] = Field(default_factory=list)


class ViolationSchema(BaseModel):
    """Single security/compliance violation finding."""

    rule_id: str
    severity: Literal["CRITICAL", "HIGH", "MEDIUM", "LOW"]
    mitre_technique_id: str
    cvss_score: float
    affected_node_ids: List[str] = Field(default_factory=list)
    description: str
    remediation_steps: List[str] = Field(default_factory=list)
    compliance_clauses: List[str] = Field(default_factory=list)
    engine: Optional[str] = None


class ScoresSchema(BaseModel):
    """Aggregated engine and composite Security Index scores (0-100)."""

    zt_score: float = Field(..., ge=0.0, le=100.0)
    qvi: float = Field(..., ge=0.0, le=100.0, description="Quantum Vulnerability Index (higher = worse)")
    attack_path_score: float = Field(..., ge=0.0, le=100.0)
    supply_chain_score: float = Field(..., ge=0.0, le=100.0)
    compliance_score: float = Field(..., ge=0.0, le=100.0)
    security_index: float = Field(..., ge=0.0, le=100.0)
    confidence_score: float = Field(100.0, ge=0.0, le=100.0)


class AttackPathSchema(BaseModel):
    """Detected lateral-movement attack path."""

    path: List[str]
    length: int
    risk_score: float = 0.0
    entry_node: str
    target_node: str


class QVIResultSchema(BaseModel):
    """Per-node quantum vulnerability assessment."""

    node_id: str
    algorithm: str
    qvi_score: float
    risk_year: Optional[int] = None
    priority: str
    recommendation: str


class SBOMComponentSchema(BaseModel):
    """Software Bill of Materials component entry."""

    name: str
    version: str
    purl: Optional[str] = None
    cves: List[str] = Field(default_factory=list)
    max_cvss: float = 0.0


# ---------------------------------------------------------------------------
# Validate & Demo
# ---------------------------------------------------------------------------


class ValidateResponse(BaseModel):
    """Response from POST /api/validate."""

    sessionId: str
    status: str
    name: Optional[str] = None
    scores: Optional[ScoresSchema] = None


class DemoScenarioSummary(BaseModel):
    """Available built-in demo scenario metadata."""

    id: str
    name: str
    description: str
    filename: str


class DemoListResponse(BaseModel):
    """List of available demo scenarios."""

    scenarios: List[DemoScenarioSummary]


class DemoRunResponse(BaseModel):
    """Response from running a demo scenario."""

    sessionId: str
    scenario: str
    status: str
    scores: ScoresSchema


# ---------------------------------------------------------------------------
# Sessions & Status
# ---------------------------------------------------------------------------


class SessionSummary(BaseModel):
    """Compact session entry for list views."""

    id: str
    name: str
    status: str
    score: float
    security_index: Optional[float] = None
    timestamp: Optional[str] = None


class SessionListResponse(BaseModel):
    """Paginated list of validation sessions."""

    sessions: List[SessionSummary]
    total: int


class SessionDetailResponse(BaseModel):
    """Full validation session payload."""

    id: str
    name: str
    status: str
    graph: GraphSchema
    scores: ScoresSchema
    violations: List[ViolationSchema] = Field(default_factory=list)
    attack_paths: List[AttackPathSchema] = Field(default_factory=list)
    qvi_results: List[QVIResultSchema] = Field(default_factory=list)
    sbom: List[SBOMComponentSchema] = Field(default_factory=list)
    compliance: Dict[str, Any] = Field(default_factory=dict)
    metadata: Dict[str, Any] = Field(default_factory=dict)


class SessionStatusResponse(BaseModel):
    """Async/polling status for a validation session."""

    sessionId: str
    status: Literal["PENDING", "RUNNING", "COMPLETE", "FAILED"]
    progress: int = Field(100, ge=0, le=100)
    current_stage: Optional[str] = None
    error: Optional[ErrorDetail] = None


# ---------------------------------------------------------------------------
# What-If & AutoFix
# ---------------------------------------------------------------------------


class WhatIfRequest(BaseModel):
    """Simulate applying fixes without mutating the stored session."""

    session_id: str
    fixes: List[str] = Field(default_factory=list)


class WhatIfResponse(BaseModel):
    """Projected score delta from What-If simulation."""

    session_id: str
    applied_fixes: List[str]
    baseline_scores: ScoresSchema
    projected_scores: ScoresSchema
    new_score: float
    delta: float
    per_engine_delta: Dict[str, float] = Field(default_factory=dict)


class AutoFixOption(BaseModel):
    """Available remediation action in the AutoFix registry."""

    fix_id: str
    title: str
    description: str
    target_rule_id: Optional[str] = None


class AutoFixListResponse(BaseModel):
    """List of supported AutoFix actions."""

    fixes: List[AutoFixOption]


class AutoFixApplyRequest(BaseModel):
    """Apply concrete fixes to a session graph."""

    session_id: str
    fix_ids: List[str] = Field(default_factory=list)
    fixes: Optional[List[str]] = None


class AutoFixApplyResponse(BaseModel):
    """Result after applying AutoFix actions."""

    session_id: str
    applied_fixes: List[str]
    updated_scores: ScoresSchema
    delta: float
    remaining_violations: int


# ---------------------------------------------------------------------------
# AI Advisory Chat
# ---------------------------------------------------------------------------


class ChatRequest(BaseModel):
    """Question submitted to the AI Security Advisor."""

    question: str
    session_id: Optional[str] = None


class ChatResponse(BaseModel):
    """AI Security Advisor response (Tier 1 rule-based or Tier 2 semantic)."""

    answer: str
    tier: int
    badge: str
    sources: List[str] = Field(default_factory=list)
    confidence: Optional[float] = None


# ---------------------------------------------------------------------------
# Reports & Verification
# ---------------------------------------------------------------------------


class ReportSummary(BaseModel):
    """Metadata for a generated PDF compliance report."""

    id: str
    session_id: str
    name: str
    created_at: str
    sha256: Optional[str] = None
    blockchain_tx: Optional[str] = None


class ReportListResponse(BaseModel):
    """List of generated reports."""

    reports: List[ReportSummary]
    total: int


class ReportGenerateRequest(BaseModel):
    """Request to generate and sign a PDF report for a session."""

    session_id: str
    include_sbom: bool = True


class ReportGenerateResponse(BaseModel):
    """Generated report metadata and download URL."""

    report_id: str
    session_id: str
    sha256: str
    signature: str
    blockchain_tx: Optional[str] = None
    download_url: str


class VerifyRequest(BaseModel):
    """Verify report integrity via report_id or hash+signature."""

    report_id: Optional[str] = None
    sha256: Optional[str] = None
    signature: Optional[str] = None
    canonical_json: Optional[str] = None


class VerifyResponse(BaseModel):
    """Cryptographic and anchor verification result."""

    valid: bool
    report_id: Optional[str] = None
    sha256: str
    signer: Optional[str] = None
    blockchain_tx: Optional[str] = None
    verified_at: str
    message: str
    anchor_status: Optional[str] = None
