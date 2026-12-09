from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

from sqlalchemy.orm import Session as OrmSession

from saas_platform.backend.db.models import AuditLog, EngineResultRecord, GraphRecord, Organisation, Report, Session, User


class Repository:
    """All reads of tenant-owned records require the caller's org id."""

    def __init__(self, db: OrmSession):
        self.db = db

    def get_user_by_email(self, email: str) -> Optional[User]:
        return self.db.query(User).filter(User.email == email.strip().lower()).first()

    def get_user_by_id(self, user_id: str) -> Optional[User]:
        return self.db.query(User).filter(User.user_id == str(user_id)).first()

    def create_organisation_and_user(self, email: str, password_hash: str, full_name: str, role: str = "ADMIN", org_name: Optional[str] = None) -> Tuple[Organisation, User]:
        org = Organisation(name=org_name or f"{full_name}'s Organisation")
        self.db.add(org)
        self.db.flush()
        user = User(org_id=org.org_id, email=email.strip().lower(), password_hash=password_hash, role=role, full_name=full_name)
        self.db.add(user)
        self.db.commit()
        self.db.refresh(org)
        self.db.refresh(user)
        return org, user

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
        session = Session(org_id=org_id, graph_id=graph_id, name=name, status="COMPLETE", duration_ms=duration_ms, security_index=float(scores.get("security_index", 0.0)), scores_json=scores, confidence_json=confidence, completed_at=now)
        self.db.add(session)
        self.db.flush()
        for result in engine_results:
            self.db.add(EngineResultRecord(session_id=session.session_id, org_id=org_id, engine_name=result["engine_name"], score=float(result["score"]), findings=result["findings"], metadata_json=result["metadata"], completed_at=now))
        self.db.add(AuditLog(session_id=session.session_id, org_id=org_id, action="VALIDATE_INFRASTRUCTURE", actor_id=str(actor_id)))
        self.db.commit()
        self.db.refresh(session)
        return session

    def list_sessions(self, org_id: str, limit: int = 10, offset: int = 0) -> Tuple[List[Session], int]:
        query = self.db.query(Session).filter(Session.org_id == str(org_id))
        return query.order_by(Session.created_at.desc()).offset(offset).limit(limit).all(), query.count()

    def get_session(self, org_id: str, session_id: str) -> Optional[Session]:
        return self.db.query(Session).filter(Session.org_id == str(org_id), Session.session_id == str(session_id)).first()

    def get_session_engine_results(self, org_id: str, session_id: str) -> List[EngineResultRecord]:
        return self.db.query(EngineResultRecord).filter(EngineResultRecord.org_id == str(org_id), EngineResultRecord.session_id == str(session_id)).all()

    def list_reports(self, org_id: str) -> List[Report]:
        return self.db.query(Report).filter(Report.org_id == str(org_id)).order_by(Report.created_at.desc()).all()

    def get_report(self, org_id: str, report_id: str) -> Optional[Report]:
        return self.db.query(Report).filter(Report.org_id == str(org_id), Report.report_id == str(report_id)).first()
