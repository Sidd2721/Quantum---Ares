import os
import subprocess
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi.testclient import TestClient
from sqlalchemy import inspect

from saas_platform.backend.api import routes
from saas_platform.backend.api.routes import limiter
from saas_platform.backend.db import database
from saas_platform.backend.db.repository import Repository
from saas_platform.backend.main import app


def _client(tmp_path, monkeypatch):
    monkeypatch.setenv("SEED_DEMO", "true")
    monkeypatch.delenv("ENV", raising=False)
    database.configure_database(f"sqlite:///{tmp_path / 'hardening.db'}")
    limiter.enabled = True
    if hasattr(limiter._storage, "reset"):
        limiter._storage.reset()
    return TestClient(app)


def test_production_requires_report_signing_key(tmp_path):
    env = os.environ.copy()
    env.update({"ENV": "production", "SECRET_KEY": "test-only-secret", "CORS_ORIGINS": "https://example.test"})
    env.pop("REPORT_SIGNING_KEY", None)
    env["REPORT_PRIVATE_KEY_PEM"] = "legacy-must-not-bypass-production-guard"
    repo_root = Path(__file__).resolve().parents[1]
    code = "from fastapi.testclient import TestClient; from saas_platform.backend.main import app; TestClient(app).__enter__()"
    result = subprocess.run([sys.executable, "-c", code], cwd=repo_root, env=env, text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    assert result.returncode != 0
    assert "REPORT_SIGNING_KEY is required" in result.stdout


def test_production_requires_clerk_authorized_parties(tmp_path):
    env = os.environ.copy()
    env.update({
        "ENV": "production",
        "SECRET_KEY": "test-only-secret",
        "CORS_ORIGINS": "https://example.test",
        "REPORT_SIGNING_KEY": "test-only-signing-key",
        "CLERK_SECRET_KEY": "test-only-clerk-secret",
    })
    env.pop("CLERK_AUTHORIZED_PARTIES", None)
    repo_root = Path(__file__).resolve().parents[1]
    code = "from fastapi.testclient import TestClient; from saas_platform.backend.main import app; TestClient(app).__enter__()"
    result = subprocess.run([sys.executable, "-c", code], cwd=repo_root, env=env, text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    assert result.returncode != 0
    assert "CLERK_AUTHORIZED_PARTIES is required" in result.stdout


def test_report_remains_verifiable_after_signing_key_reload(tmp_path, monkeypatch):
    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    pem = key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption()).decode()
    monkeypatch.setenv("REPORT_SIGNING_KEY", pem)
    routes._signing_key = None
    with _client(tmp_path, monkeypatch) as client:
        login = client.post("/api/auth/login", json={"email": "admin@bank.com", "password": "password"})
        headers = {"Authorization": f"Bearer {login.json()['accessToken']}"}
        session_id = client.post("/api/validate?demo=bank.json", headers=headers).json()["sessionId"]
        report = client.post("/api/reports", headers=headers, json={"session_id": session_id}).json()
        assert client.get(f"/api/reports/{report['report_id']}/download", headers=headers).content.startswith(b"%PDF")
        routes._signing_key = None
        assert client.post("/api/verify", headers=headers, json={"report_id": report["report_id"]}).json()["valid"] is True


def test_stale_running_sessions_are_reaped(tmp_path, monkeypatch):
    monkeypatch.delenv("ENV", raising=False)
    database.configure_database(f"sqlite:///{tmp_path / 'reaper.db'}")
    with database.SessionLocal() as db:
        repo = Repository(db)
        org, user = repo.create_organisation_and_user("reaper@example.test", "hash", "Reaper")
        session = repo.create_pending_validation_session(org.org_id, "stale.json", user.user_id)
        repo.mark_session_running(org.org_id, session.session_id)
        session.started_at = datetime.now(timezone.utc) - timedelta(hours=2)
        db.commit()
        assert repo.reap_stale_sessions(60) == 1
        assert repo.get_session(org.org_id, session.session_id).status == "FAILED"
        assert "reaped" in repo.get_session(org.org_id, session.session_id).error_message


def test_guarded_schema_initialization_is_idempotent(tmp_path):
    database.configure_database(f"sqlite:///{tmp_path / 'migration.db'}")
    database.init_db()
    database.init_db()
    columns = {column["name"] for column in inspect(database.engine).get_columns("sessions")}
    assert {"progress", "current_stage", "error_message", "started_at"} <= columns
