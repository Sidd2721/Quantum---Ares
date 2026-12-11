import json
import os
import subprocess
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

from cryptography.hazmat.primitives import serialization
from fastapi.testclient import TestClient
from jose import jwt

from saas_platform.backend.api import routes
from saas_platform.backend.api.routes import limiter
from saas_platform.backend.auth.jwt_auth import ALGORITHM, SECRET_KEY
from saas_platform.backend.db import database
from saas_platform.backend.main import app


def _client(tmp_path, monkeypatch):
    monkeypatch.setenv("SEED_DEMO", "true")
    database.configure_database(f"sqlite:///{tmp_path / 'security.db'}")
    limiter.enabled = True
    if hasattr(limiter._storage, "reset"):
        limiter._storage.reset()
    return TestClient(app)


def _login(client):
    response = client.post("/api/auth/login", json={"email": "admin@bank.com", "password": "password"})
    assert response.status_code == 200
    return {"Authorization": f"Bearer {response.json()['accessToken']}"}


def test_contract_endpoints_and_cors(tmp_path, monkeypatch):
    with _client(tmp_path, monkeypatch) as client:
        headers = _login(client)
        demos = client.get("/api/demo", headers=headers)
        assert demos.status_code == 200
        assert {item["id"] for item in demos.json()["scenarios"]} == {"bank", "hospital", "government"}

        validation = client.post("/api/validate?demo=bank.json", headers=headers)
        assert validation.status_code == 200
        session_id = validation.json()["sessionId"]
        status = client.get(f"/api/sessions/{session_id}/status", headers=headers)
        assert status.status_code == 200
        assert status.json()["status"] == "COMPLETE"

        fixes = client.get("/api/autofix", headers=headers)
        assert fixes.status_code == 200 and fixes.json()["fixes"]
        applied = client.post("/api/autofix", headers=headers, json={"session_id": session_id, "fix_ids": ["FIX-Q-CRYPTO"]})
        assert applied.status_code == 200
        assert applied.json()["session_id"] == session_id
        assert "updated_scores" in applied.json()

        malformed = client.post("/api/validate", headers=headers, files={"file": ("broken.json", b"{not-json", "application/json")})
        assert malformed.status_code == 422
        assert "error" in malformed.json()

        oversized_graph = {
            "nodes": [
                {"id": f"node-{i}", "name": f"Node {i}", "type": "server", "zone": "PRIVATE", "encryption_type": "AES-256", "data_sensitivity": "LOW"}
                for i in range(1001)
            ],
            "edges": [],
        }
        capped = client.post("/api/validate", headers=headers, files={"file": ("too-many.json", json.dumps(oversized_graph), "application/json")})
        assert capped.status_code == 422
        assert "node limit" in capped.json()["error"]["message"]

        allowed = client.options("/api/auth/login", headers={"Origin": "http://localhost:5173", "Access-Control-Request-Method": "POST"})
        assert allowed.headers.get("access-control-allow-origin") == "http://localhost:5173"
        rejected = client.options("/api/auth/login", headers={"Origin": "https://evil.example", "Access-Control-Request-Method": "POST"})
        assert "access-control-allow-origin" not in rejected.headers


def test_refresh_tampering_expiry_and_report_key_size(tmp_path, monkeypatch):
    with _client(tmp_path, monkeypatch) as client:
        headers = _login(client)
        login = client.post("/api/auth/login", json={"email": "admin@bank.com", "password": "password"}).json()
        token_parts = login["refreshToken"].split(".")
        signature = token_parts[-1]
        token_parts[-1] = ("a" if signature[0] != "a" else "b") + signature[1:]
        tampered = ".".join(token_parts)
        assert client.post("/api/auth/refresh", json={"refreshToken": tampered}).status_code == 401
        expired = jwt.encode({"sub": "expired", "type": "refresh", "exp": datetime.now(timezone.utc) - timedelta(seconds=1)}, SECRET_KEY, algorithm=ALGORITHM)
        assert client.post("/api/auth/refresh", json={"refreshToken": expired}).status_code == 401

        session_id = client.post("/api/validate?demo=bank.json", headers=headers).json()["sessionId"]
        report = client.post("/api/reports", headers=headers, json={"session_id": session_id})
        assert report.status_code == 200
        report_id = report.json()["report_id"]
        record = database.SessionLocal().query(__import__("saas_platform.backend.db.models", fromlist=["Report"]).Report).filter_by(report_id=report_id).one()
        public_key = serialization.load_pem_public_key(record.signature_public_key.encode())
        assert public_key.key_size == 2048
        assert record.anchor_status == "not_anchored"


def test_production_secret_is_required(tmp_path):
    env = os.environ.copy()
    env.pop("SECRET_KEY", None)
    env["ENV"] = "production"
    repo_root = Path(__file__).resolve().parents[1]
    result = subprocess.run([sys.executable, "-c", "import saas_platform.backend.auth.jwt_auth"], env=env, cwd=repo_root, text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    assert result.returncode != 0
    assert "SECRET_KEY is required" in result.stdout


def test_login_rate_limit_is_enforced(tmp_path, monkeypatch):
    with _client(tmp_path, monkeypatch) as client:
        responses = [client.post("/api/auth/login", json={"email": "admin@bank.com", "password": "password"}) for _ in range(6)]
        assert [response.status_code for response in responses[:5]] == [200] * 5
        assert responses[5].status_code == 429
