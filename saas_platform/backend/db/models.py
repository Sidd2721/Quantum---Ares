import uuid
from datetime import datetime, timezone

from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import declarative_base


Base = declarative_base()


def _now_utc() -> datetime:
    return datetime.now(timezone.utc)


def _uuid_str() -> str:
    return str(uuid.uuid4())


class Organisation(Base):
    __tablename__ = "organisations"
    org_id = Column(String(36), primary_key=True, default=_uuid_str)
    name = Column(String, nullable=False)
    plan_tier = Column(String, default="free")
    blockchain_mode = Column(String, default="demo")
    created_at = Column(DateTime(timezone=True), default=_now_utc)


class User(Base):
    __tablename__ = "users"
    user_id = Column(String(36), primary_key=True, default=_uuid_str)
    org_id = Column(String(36), ForeignKey("organisations.org_id"), nullable=False, index=True)
    email = Column(String, unique=True, nullable=False, index=True)
    clerk_user_id = Column(String, unique=True, nullable=True, index=True)
    password_hash = Column(String, nullable=False)
    role = Column(String, default="ANALYST")
    full_name = Column(String)
    created_at = Column(DateTime(timezone=True), default=_now_utc)


class GraphRecord(Base):
    __tablename__ = "graphs"
    graph_id = Column(String(36), primary_key=True, default=_uuid_str)
    org_id = Column(String(36), ForeignKey("organisations.org_id"), nullable=False, index=True)
    infra_json = Column(JSON, nullable=False)
    filename = Column(String)
    node_count = Column(Integer, default=0)
    edge_count = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), default=_now_utc)


class Session(Base):
    __tablename__ = "sessions"
    session_id = Column(String(36), primary_key=True, default=_uuid_str)
    graph_id = Column(String(36), ForeignKey("graphs.graph_id"), nullable=False)
    org_id = Column(String(36), ForeignKey("organisations.org_id"), nullable=False, index=True)
    name = Column(String, nullable=True)
    status = Column(String, default="PENDING")
    progress = Column(Integer, default=0, nullable=False)
    current_stage = Column(String, nullable=True)
    error_message = Column(Text, nullable=True)
    started_at = Column(DateTime(timezone=True), nullable=True)
    duration_ms = Column(Integer, default=0)
    security_index = Column(Float, default=0.0)
    scores_json = Column(JSON, nullable=True)
    confidence_json = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), default=_now_utc)
    completed_at = Column(DateTime(timezone=True), nullable=True)


class EngineResultRecord(Base):
    __tablename__ = "engine_results"
    result_id = Column(String(36), primary_key=True, default=_uuid_str)
    session_id = Column(String(36), ForeignKey("sessions.session_id"), nullable=False, index=True)
    org_id = Column(String(36), ForeignKey("organisations.org_id"), nullable=False, index=True)
    engine_name = Column(String, nullable=False)
    score = Column(Float, default=0.0)
    findings = Column(JSON, default=list)
    metadata_json = Column(JSON, default=dict)
    completed_at = Column(DateTime(timezone=True), default=_now_utc)


class AuditLog(Base):
    __tablename__ = "audit_log"
    log_id = Column(String(36), primary_key=True, default=_uuid_str)
    session_id = Column(String(36), ForeignKey("sessions.session_id"), nullable=False, index=True)
    org_id = Column(String(36), ForeignKey("organisations.org_id"), nullable=False, index=True)
    action = Column(String, nullable=False)
    actor_id = Column(String(36), nullable=False)
    rule_id = Column(String, nullable=True)
    timestamp = Column(DateTime(timezone=True), default=_now_utc)


class Report(Base):
    __tablename__ = "reports"
    report_id = Column(String(36), primary_key=True, default=_uuid_str)
    session_id = Column(String(36), ForeignKey("sessions.session_id"), nullable=False)
    org_id = Column(String(36), ForeignKey("organisations.org_id"), nullable=False, index=True)
    name = Column(String, nullable=True)
    canonical_json = Column(Text, nullable=False)
    sha256_hash = Column(String, nullable=False)
    rsa_signature = Column(Text, nullable=False)
    signature_public_key = Column(Text, nullable=False)
    signer = Column(String, nullable=True)
    signature_ephemeral = Column(Integer, default=0)
    anchor_status = Column(String, default="not_anchored")
    polygon_tx_hash = Column(String, nullable=True)
    evidence_bundle_url = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), default=_now_utc)


class PostureSnapshot(Base):
    __tablename__ = "posture_snapshots"
    snapshot_id = Column(String(36), primary_key=True, default=_uuid_str)
    org_id = Column(String(36), ForeignKey("organisations.org_id"), nullable=False, index=True)
    snapshot_time = Column(DateTime(timezone=True), default=_now_utc)
    score = Column(Float, default=0.0)
    violation_counts = Column(JSON, default=dict)


class WorkspaceInvitation(Base):
    __tablename__ = "workspace_invitations"
    invitation_id = Column(String(36), primary_key=True, default=_uuid_str)
    org_id = Column(String(36), ForeignKey("organisations.org_id"), nullable=False, index=True)
    email = Column(String, nullable=False, index=True)
    role = Column(String, default="ANALYST", nullable=False)
    token_hash = Column(String, unique=True, nullable=False, index=True)
    invited_by = Column(String(36), nullable=False)
    status = Column(String, default="PENDING", nullable=False)
    created_at = Column(DateTime(timezone=True), default=_now_utc)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    accepted_at = Column(DateTime(timezone=True), nullable=True)
