from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple

from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session as OrmSession

from saas_platform.backend.db import database
from saas_platform.backend.db.models import AuditLog, EngineResultRecord, GraphRecord, Organisation, Report, Session, User, WorkspaceInvitation


class Repository:
    """All reads of tenant-owned records require the caller's org id."""

    def __init__(self, db: OrmSession):
        self.db = db

    def get_user_by_email(self, email: str) -> Optional[User]:
        return self.db.query(User).filter(User.email == email.strip().lower()).first()

    def get_user_by_clerk_id(self, clerk_user_id: str) -> Optional[User]:
        if not clerk_user_id:
            return None
        return self.db.query(User).filter(User.clerk_user_id == str(clerk_user_id)).first()

    def get_user_by_id(self, user_id: str) -> Optional[User]:
        return self.db.query(User).filter(User.user_id == str(user_id)).first()

    def create_organisation_and_user(
        self,
        email: str,
        password_hash: str,
        full_name: str,
        role: str = "ADMIN",
        org_name: Optional[str] = None,
        clerk_user_id: Optional[str] = None,
    ) -> Tuple[Organisation, User]:
        org = Organisation(name=org_name or f"{full_name}'s Organisation")
        self.db.add(org)
        self.db.flush()
        user = User(
            org_id=org.org_id,
            email=email.strip().lower(),
            clerk_user_id=str(clerk_user_id) if clerk_user_id else None,
            password_hash=password_hash,
            role=role,
            full_name=full_name,
        )
        self.db.add(user)
        self.db.commit()
        self.db.refresh(org)
        self.db.refresh(user)
        return org, user

    def create_or_get_clerk_user(
        self,
        clerk_user_id: str,
        email: str,
        password_hash: str,
        full_name: str,
        role: str = "ANALYST",
        org_name: Optional[str] = None,
    ) -> User:
        try:
            _, user = self.create_organisation_and_user(
                email,
                password_hash,
                full_name,
                role=role,
                org_name=org_name,
                clerk_user_id=clerk_user_id,
            )
            return user
        except IntegrityError:
            self.db.rollback()
            existing = self.get_user_by_clerk_id(clerk_user_id)
            if existing is not None:
                return existing
            raise

    def link_clerk_user(self, user: User, clerk_user_id: str) -> User:
        user.clerk_user_id = str(clerk_user_id)
        self.db.commit()
        self.db.refresh(user)
        return user

    def update_user_email_if_unused(self, user: User, new_email: str) -> User:
        normalized = new_email.strip().lower()
        if not normalized or user.email == normalized:
            return user
        if self.get_user_by_email(normalized) is not None:
            return user
        user.email = normalized
        self.db.commit()
        self.db.refresh(user)
        return user

    def ensure_demo_user(self, email: str, password_hash: str, full_name: str = "Alex Chen", role: str = "ADMIN") -> User:
        existing = self.get_user_by_email(email)
        if existing:
            return existing
        org = Organisation(name="Demo Bank Organisation")
        self.db.add(org)
        self.db.flush()
        user = User(org_id=org.org_id, email=email.strip().lower(), password_hash=password_hash, role=role, full_name=full_name)
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)
        return user

    def create_graph(self, org_id: str, infra_json: Dict[str, Any], filename: str, node_count: int, edge_count: int) -> GraphRecord:
        record = GraphRecord(org_id=org_id, infra_json=infra_json, filename=filename, node_count=node_count, edge_count=edge_count)
        self.db.add(record)
        self.db.flush()
        return record

    def get_graph(self, org_id: str, graph_id: str) -> Optional[GraphRecord]:
        return self.db.query(GraphRecord).filter(GraphRecord.org_id == str(org_id), GraphRecord.graph_id == str(graph_id)).first()

    def create_validation_session(self, org_id: str, graph_id: str, name: str, scores: Dict[str, Any], confidence: Dict[str, Any], engine_results: List[Dict[str, Any]], actor_id: str, duration_ms: int = 0) -> Session:
        now = datetime.now(timezone.utc)
        session = Session(org_id=org_id, graph_id=graph_id, name=name, status="COMPLETE", progress=100, current_stage="complete", duration_ms=duration_ms, security_index=float(scores.get("security_index", 0.0)), scores_json=scores, confidence_json=confidence, completed_at=now)
        self.db.add(session)
        self.db.flush()
        for result in engine_results:
            self.db.add(EngineResultRecord(session_id=session.session_id, org_id=org_id, engine_name=result["engine_name"], score=float(result["score"]), findings=result["findings"], metadata_json=result["metadata"], completed_at=now))
        self.db.add(AuditLog(session_id=session.session_id, org_id=org_id, action="VALIDATE_INFRASTRUCTURE", actor_id=str(actor_id)))
        self.db.commit()
        self.db.refresh(session)
        database.upsert_search_record(session.session_id, org_id, name)
        return session

    def create_pending_validation_session(self, org_id: str, name: str, actor_id: str) -> Session:
        """Create a durable pending session before background analysis starts."""

        graph = GraphRecord(org_id=org_id, infra_json={"nodes": [], "edges": []}, filename=name, node_count=0, edge_count=0)
        self.db.add(graph)
        self.db.flush()
        session = Session(org_id=org_id, graph_id=graph.graph_id, name=name, status="PENDING", progress=0, current_stage="queued", security_index=0.0)
        self.db.add(session)
        self.db.flush()
        self.db.add(AuditLog(session_id=session.session_id, org_id=org_id, action="QUEUE_VALIDATE_INFRASTRUCTURE", actor_id=str(actor_id)))
        self.db.commit()
        self.db.refresh(session)
        database.upsert_search_record(session.session_id, org_id, name)
        return session

    def mark_session_running(self, org_id: str, session_id: str, stage: str = "analysis", progress: int = 10) -> Optional[Session]:
        session = self.get_session(org_id, session_id)
        if session is None:
            return None
        session.status = "RUNNING"
        session.progress = max(0, min(100, progress))
        session.current_stage = stage
        session.started_at = datetime.now(timezone.utc)
        session.error_message = None
        self.db.commit()
        self.db.refresh(session)
        return session

    def update_session_stage(self, org_id: str, session_id: str, stage: str, progress: int) -> Optional[Session]:
        session = self.get_session(org_id, session_id)
        if session is None or session.status != "RUNNING":
            return session
        session.current_stage = stage
        session.progress = max(0, min(99, int(progress)))
        self.db.commit()
        self.db.refresh(session)
        return session

    def complete_pending_session(self, org_id: str, session_id: str, graph_json: Dict[str, Any], pipeline_result: Dict[str, Any], duration_ms: int) -> Optional[Session]:
        session = self.get_session(org_id, session_id)
        if session is None:
            return None
        if len(graph_json.get("nodes", [])) > 1000:
            raise ValueError("Graph exceeds the 1000-node limit")
        graph = self.get_graph(org_id, str(session.graph_id))
        if graph is None:
            return None
        graph.infra_json = graph_json
        graph.node_count = len(graph_json.get("nodes", []))
        graph.edge_count = len(graph_json.get("edges", []))
        scores = pipeline_result["scores"]
        confidence = pipeline_result.get("confidence", {})
        now = datetime.now(timezone.utc)
        session.status = "COMPLETE"
        session.progress = 100
        session.current_stage = "complete"
        session.error_message = None
        session.duration_ms = duration_ms
        session.security_index = float(scores.get("security_index", 0.0))
        session.scores_json = scores
        session.confidence_json = confidence
        session.completed_at = now
        for result in self.get_session_engine_results(org_id, session_id):
            self.db.delete(result)
        for result in _engine_rows_for_repository(pipeline_result):
            self.db.add(EngineResultRecord(session_id=session.session_id, org_id=org_id, engine_name=result["engine_name"], score=float(result["score"]), findings=result["findings"], metadata_json=result["metadata"], completed_at=now))
        self.db.commit()
        self.db.refresh(session)
        database.upsert_search_record(session.session_id, org_id, session.name or "Infrastructure scan")
        return session

    def fail_session(self, org_id: str, session_id: str, message: str) -> Optional[Session]:
        session = self.get_session(org_id, session_id)
        if session is None:
            return None
        session.status = "FAILED"
        session.progress = min(max(session.progress or 0, 0), 99)
        session.current_stage = "failed"
        session.error_message = message[:1000]
        session.completed_at = datetime.now(timezone.utc)
        self.db.commit()
        self.db.refresh(session)
        return session

    def reap_stale_sessions(self, stale_after_seconds: int) -> int:
        cutoff = datetime.now(timezone.utc) - timedelta(seconds=stale_after_seconds)
        stale = self.db.query(Session).filter(Session.status == "RUNNING", Session.started_at.isnot(None), Session.started_at < cutoff).all()
        for session in stale:
            session.status = "FAILED"
            session.current_stage = "failed"
            session.error_message = "Scan exceeded the background execution limit and was reaped after restart."
            session.completed_at = datetime.now(timezone.utc)
        if stale:
            self.db.commit()
        return len(stale)

    def list_sessions(self, org_id: str, limit: int = 10, offset: int = 0, q: Optional[str] = None) -> Tuple[List[Session], int]:
        query = self.db.query(Session).filter(Session.org_id == str(org_id))
        if q:
            query = _filter_sessions_by_search(query, self.db, org_id, q)
        return query.order_by(Session.created_at.desc()).offset(offset).limit(limit).all(), query.count()

    def get_session(self, org_id: str, session_id: str) -> Optional[Session]:
        return self.db.query(Session).filter(Session.org_id == str(org_id), Session.session_id == str(session_id)).first()

    def get_session_engine_results(self, org_id: str, session_id: str) -> List[EngineResultRecord]:
        return self.db.query(EngineResultRecord).filter(EngineResultRecord.org_id == str(org_id), EngineResultRecord.session_id == str(session_id)).all()

    def delete_session(self, org_id: str, session_id: str, actor_id: str) -> bool:
        """Delete a tenant-owned scan and its derived evidence atomically."""

        session = self.get_session(org_id, session_id)
        if session is None:
            return False
        graph_id = str(session.graph_id)
        self.db.query(Report).filter(Report.org_id == str(org_id), Report.session_id == str(session_id)).delete(synchronize_session=False)
        self.db.query(EngineResultRecord).filter(EngineResultRecord.org_id == str(org_id), EngineResultRecord.session_id == str(session_id)).delete(synchronize_session=False)
        self.db.query(AuditLog).filter(AuditLog.org_id == str(org_id), AuditLog.session_id == str(session_id)).delete(synchronize_session=False)
        self.db.delete(session)
        self.db.query(GraphRecord).filter(GraphRecord.org_id == str(org_id), GraphRecord.graph_id == graph_id).delete(synchronize_session=False)
        self.db.commit()
        database.remove_search_record(session_id)
        return True

    def delete_organisation(self, org_id: str) -> bool:
        """Delete an organization and all tenant-owned derived records."""

        sessions = self.db.query(Session).filter(Session.org_id == str(org_id)).all()
        session_ids = [str(item.session_id) for item in sessions]
        graph_ids = [str(item.graph_id) for item in sessions]
        if session_ids:
            self.db.query(Report).filter(Report.org_id == str(org_id)).delete(synchronize_session=False)
            self.db.query(EngineResultRecord).filter(EngineResultRecord.org_id == str(org_id)).delete(synchronize_session=False)
            self.db.query(AuditLog).filter(AuditLog.org_id == str(org_id)).delete(synchronize_session=False)
            self.db.query(Session).filter(Session.org_id == str(org_id)).delete(synchronize_session=False)
        if graph_ids:
            self.db.query(GraphRecord).filter(GraphRecord.org_id == str(org_id)).delete(synchronize_session=False)
        self.db.query(WorkspaceInvitation).filter(WorkspaceInvitation.org_id == str(org_id)).delete(synchronize_session=False)
        deleted = self.db.query(User).filter(User.org_id == str(org_id)).delete(synchronize_session=False)
        self.db.query(Organisation).filter(Organisation.org_id == str(org_id)).delete(synchronize_session=False)
        self.db.commit()
        for session_id in session_ids:
            database.remove_search_record(session_id)
        return bool(deleted)

    def list_reports(self, org_id: str) -> List[Report]:
        return self.db.query(Report).filter(Report.org_id == str(org_id)).order_by(Report.created_at.desc()).all()

    def get_report(self, org_id: str, report_id: str) -> Optional[Report]:
        return self.db.query(Report).filter(Report.org_id == str(org_id), Report.report_id == str(report_id)).first()

    def get_organisation(self, org_id: str) -> Optional[Organisation]:
        return self.db.query(Organisation).filter(Organisation.org_id == str(org_id)).first()

    def list_org_members(self, org_id: str) -> List[User]:
        return self.db.query(User).filter(User.org_id == str(org_id)).order_by(User.created_at.asc()).all()

    def create_invitation(
        self,
        org_id: str,
        email: str,
        role: str,
        token_hash: str,
        invited_by: str,
        expires_at: datetime,
    ) -> WorkspaceInvitation:
        invitation = WorkspaceInvitation(
            org_id=str(org_id),
            email=email.strip().lower(),
            role=role,
            token_hash=token_hash,
            invited_by=str(invited_by),
            status="PENDING",
            expires_at=expires_at,
        )
        self.db.add(invitation)
        self.db.commit()
        self.db.refresh(invitation)
        return invitation

    def list_invitations(self, org_id: str) -> List[WorkspaceInvitation]:
        return (
            self.db.query(WorkspaceInvitation)
            .filter(WorkspaceInvitation.org_id == str(org_id))
            .order_by(WorkspaceInvitation.created_at.desc())
            .all()
        )

    def get_invitation_by_token_hash(self, token_hash: str) -> Optional[WorkspaceInvitation]:
        return self.db.query(WorkspaceInvitation).filter(WorkspaceInvitation.token_hash == token_hash).first()

    def revoke_invitation(self, org_id: str, invitation_id: str) -> bool:
        invitation = (
            self.db.query(WorkspaceInvitation)
            .filter(WorkspaceInvitation.org_id == str(org_id), WorkspaceInvitation.invitation_id == str(invitation_id))
            .first()
        )
        if invitation is None or invitation.status != "PENDING":
            return False
        invitation.status = "REVOKED"
        self.db.commit()
        return True

    def accept_invitation_create_user(
        self,
        invitation: WorkspaceInvitation,
        email: str,
        password_hash: str,
        full_name: str,
        clerk_user_id: Optional[str] = None,
    ) -> User:
        user = User(
            org_id=invitation.org_id,
            email=email.strip().lower(),
            clerk_user_id=str(clerk_user_id) if clerk_user_id else None,
            password_hash=password_hash,
            role=invitation.role,
            full_name=full_name,
        )
        self.db.add(user)
        invitation.status = "ACCEPTED"
        invitation.accepted_at = datetime.now(timezone.utc)
        self.db.commit()
        self.db.refresh(user)
        return user


def _engine_rows_for_repository(result: Dict[str, Any]) -> List[Dict[str, Any]]:
    rows: List[Dict[str, Any]] = []
    for engine_name, engine_result in result["results"].items():
        rows.append({
            "engine_name": engine_name,
            "score": engine_result.score,
            "findings": [finding.model_dump() for finding in engine_result.violations],
            "metadata": engine_result.metadata,
        })
    return rows


def _filter_sessions_by_search(query, db: OrmSession, org_id: str, q: str):
    """Use SQLite FTS5/Postgres tsvector when available, with a safe fallback."""

    dialect = db.bind.dialect.name if db.bind is not None else "sqlite"
    try:
        if dialect == "sqlite":
            rows = db.execute(text("SELECT session_id FROM scan_search WHERE org_id = :org_id AND scan_search MATCH :query"), {"org_id": str(org_id), "query": q}).scalars().all()
        elif dialect == "postgresql":
            rows = db.execute(text("SELECT session_id FROM scan_search WHERE org_id = :org_id AND search_vector @@ plainto_tsquery('simple', :query)"), {"org_id": str(org_id), "query": q}).scalars().all()
        else:
            rows = []
        return query.filter(Session.session_id.in_([str(item) for item in rows]))
    except Exception:
        return query.filter(Session.name.ilike(f"%{q}%"))
