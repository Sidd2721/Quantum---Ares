import time

from fastapi.testclient import TestClient

from saas_platform.backend.api.routes import limiter
from saas_platform.backend.db import database
from saas_platform.backend.main import app


def _client(tmp_path, monkeypatch):
    monkeypatch.setenv("SEED_DEMO", "true")
    monkeypatch.delenv("ENV", raising=False)
    database.configure_database(f"sqlite:///{tmp_path / 'v1.db'}")
    limiter.enabled = True
    if hasattr(limiter._storage, "reset"):
        limiter._storage.reset()
    return TestClient(app)


def test_v1_contract_async_scan_search_reports_and_cross_tenant(tmp_path, monkeypatch):
    with _client(tmp_path, monkeypatch) as client:
        health = client.get("/api/v1/health")
        assert health.status_code == 200
        assert health.json()["db"] == "ok"
        assert health.json()["fts"] == "ok"
        ready = client.get("/ready", headers={"X-Request-ID": "g9-test-1"})
        assert ready.status_code == 200
        assert ready.json()["ready"] is True
        assert ready.headers["X-Request-ID"] == "g9-test-1"

        login = client.post("/api/v1/auth/login", json={"email": "admin@bank.com", "password": "password"})
        assert login.status_code == 200
        assert login.json()["token_type"] == "bearer"
        assert login.json()["expires_in"] == 86400
        headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

        queued = client.post("/api/v1/validate", headers=headers, data={"name": "bank-v1", "evidence_source": "fixture"}, files={"file": ("bank.json", b'{"nodes": [], "edges": []}', "application/json")})
        assert queued.status_code == 200
        body = queued.json()
        assert body["status"] == "pending"
        scan_id = body["scan_id"]

        status = None
        for _ in range(100):
            status = client.get(f"/api/v1/scans/{scan_id}/status", headers=headers).json()
            if status["status"] in {"complete", "failed"}:
                break
            time.sleep(0.05)
        assert status["status"] == "complete", status
        assert status["progress"] == 100
        assert status["stage"] == "scoring"
        assert {item["state"] for item in status["stages"]} == {"complete"}

        detail = client.get(f"/api/v1/scans/{scan_id}", headers=headers)
        assert detail.status_code == 200
        assert {"graph_json", "findings", "security_index", "score_breakdown", "risk_summary", "ai_opinions", "auto_fix_patches", "created_at", "completed_at"} <= detail.json().keys()
        assert detail.json()["status"] == "complete"
        assert detail.json()["percent"] == 100

        listing = client.get("/api/v1/scans?page=1&limit=20&q=bank", headers=headers)
        assert listing.status_code == 200
        assert listing.json()["total"] >= 1
        assert client.get(f"/api/v1/scans/{scan_id}/patches", headers=headers).status_code == 200
        assert client.get(f"/api/v1/scans/{scan_id}/opinion", headers=headers).status_code == 200
        what_if = client.post("/api/v1/whatif", headers=headers, json={"session_id": scan_id, "fixes": ["FIX-Q-CRYPTO"]})
        assert what_if.status_code == 200
        autofix = client.post("/api/v1/autofix", headers=headers, json={"session_id": scan_id, "fix_ids": ["FIX-Q-CRYPTO"]})
        assert autofix.status_code == 200
        assert "delta" in autofix.json()

        public_key = client.get("/api/v1/reports/public-key")
        assert public_key.status_code == 200
        assert public_key.json()["public_key"].startswith("-----BEGIN PUBLIC KEY-----")

        report = client.post("/api/v1/reports", headers=headers, json={"session_id": scan_id})
        assert report.status_code == 200
        report_id = report.json()["report_id"]
        assert client.get(f"/api/v1/reports/{report_id}/download", headers=headers).content.startswith(b"%PDF")
        assert client.post("/api/v1/verify", headers=headers, json={"report_id": report_id}).json()["valid"] is True
        public_verify = client.get(f"/api/v1/reports/public-verify/{report_id}")
        assert public_verify.status_code == 200
        assert public_verify.json()["valid"] is True

        other = client.post("/api/v1/auth/register", json={"email": "v1-other@example.test", "password": "long-enough-password", "name": "Other"})
        assert other.status_code == 201
        other_headers = {"Authorization": f"Bearer {other.json()['access_token']}"}
        assert client.get(f"/api/v1/scans/{scan_id}", headers=other_headers).status_code == 404
        assert client.delete("/api/v1/auth/me", headers=other_headers).status_code == 204
        assert client.post("/api/v1/auth/login", json={"email": "v1-other@example.test", "password": "long-enough-password"}).status_code == 401
        assert client.delete(f"/api/v1/scans/{scan_id}", headers=headers).status_code == 204
        assert client.get(f"/api/v1/scans/{scan_id}", headers=headers).status_code == 404


def test_v1_upload_limit_and_proxy_rate_key(tmp_path, monkeypatch):
    monkeypatch.setenv("TRUST_PROXY_HEADERS", "true")
    monkeypatch.setenv("TRUSTED_PROXY_IPS", "testclient")
    with _client(tmp_path, monkeypatch) as client:
        login = client.post("/api/v1/auth/login", json={"email": "admin@bank.com", "password": "password"})
        headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
        oversized = client.post("/api/v1/validate", headers=headers, files={"file": ("large.json", b"x" * (10 * 1024 * 1024 + 1), "application/json")})
        assert oversized.status_code == 413

        for _ in range(5):
            assert client.post("/api/v1/auth/login", headers={"X-Forwarded-For": "203.0.113.20"}, json={"email": "nobody@example.test", "password": "wrong"}).status_code == 401
        assert client.post("/api/v1/auth/login", headers={"X-Forwarded-For": "203.0.113.20"}, json={"email": "nobody@example.test", "password": "wrong"}).status_code == 429
