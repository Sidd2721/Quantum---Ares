import json

from fastapi.testclient import TestClient

from saas_platform.backend.api.routes import limiter
from saas_platform.backend.db import database
from saas_platform.backend.main import app


def test_backend_auth_tenancy_upload_whatif_report_and_advisory(tmp_path, monkeypatch):
    monkeypatch.setenv("SEED_DEMO", "true")
    database.configure_database(f"sqlite:///{tmp_path / 'api.db'}")
    limiter.enabled = True

    with TestClient(app) as client:
        login = client.post("/api/auth/login", json={"email": "admin@bank.com", "password": "password"})
        assert login.status_code == 200
        token = login.json()["accessToken"]
        refresh = login.json()["refreshToken"]
        headers = {"Authorization": f"Bearer {token}"}
        assert client.get("/api/auth/me", headers=headers).status_code == 200
        assert client.post("/api/auth/refresh", json={"refreshToken": refresh}).status_code == 200
        assert client.post("/api/auth/refresh", json={"refreshToken": token}).status_code == 401

        health = client.get("/health")
        assert health.status_code == 200
        assert health.json()["db"] == "ok"
        assert health.headers["x-content-type-options"] == "nosniff"

        bad_extension = client.post("/api/validate", headers=headers, files={"file": ("bad.txt", b"x", "text/plain")})
        assert bad_extension.status_code == 422
        too_large = client.post("/api/validate", headers=headers, files={"file": ("large.json", b"x" * (10 * 1024 * 1024 + 1), "application/json")})
        assert too_large.status_code == 413

        scan = client.post("/api/validate?demo=bank.json", headers=headers)
        assert scan.status_code == 200
        session_id = scan.json()["sessionId"]
        before = client.get(f"/api/sessions/{session_id}", headers=headers).json()

        other = client.post("/api/auth/signup", json={"email": "other@example.test", "password": "long-enough-password", "name": "Other"})
        assert other.status_code == 201
        other_headers = {"Authorization": f"Bearer {other.json()['accessToken']}"}
        assert client.get(f"/api/sessions/{session_id}", headers=other_headers).status_code == 404

        whatif = client.post("/api/whatif", headers=headers, json={"session_id": session_id, "fixes": ["FIX-Q-CRYPTO"]})
        assert whatif.status_code == 200
        assert whatif.json()["delta"] == round(whatif.json()["projected_scores"]["security_index"] - whatif.json()["baseline_scores"]["security_index"], 1)
        assert client.get(f"/api/sessions/{session_id}", headers=headers).json()["scores"] == before["scores"]
        assert client.post("/api/whatif", headers=headers, json={"session_id": session_id, "fixes": ["FIX-UNKNOWN"]}).status_code == 422

        chat = client.post("/api/chat", headers=headers, json={"session_id": session_id, "question": "what are the critical findings?"})
        assert chat.status_code == 200
        assert any(rule_id in chat.json()["answer"] for rule_id in {finding["rule_id"] for finding in before["violations"]})

        report = client.post("/api/reports", headers=headers, json={"session_id": session_id})
        assert report.status_code == 200
        report_id = report.json()["report_id"]
        pdf = client.get(f"/api/reports/{report_id}/download", headers=headers)
        assert pdf.status_code == 200
        assert pdf.headers["content-type"].startswith("application/pdf")
        assert pdf.content.startswith(b"%PDF")
        assert client.post("/api/verify", headers=headers, json={"report_id": report_id}).json()["valid"] is True
        tampered = client.post("/api/verify", headers=headers, json={"report_id": report_id, "sha256": "0" * 64})
        assert tampered.status_code == 200 and tampered.json()["valid"] is False
