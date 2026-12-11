from fastapi.testclient import TestClient

from saas_platform.backend.api.routes import limiter
from saas_platform.backend.db import database
from saas_platform.backend.main import app
from saas_platform.backend.security.input_guard import safe_upload_name, sensitive_markers, structural_issue


def _client(tmp_path, monkeypatch):
    monkeypatch.setenv("SEED_DEMO", "true")
    monkeypatch.delenv("ENV", raising=False)
    database.configure_database(f"sqlite:///{tmp_path / 'g7.db'}")
    limiter.enabled = True
    if hasattr(limiter._storage, "reset"):
        limiter._storage.reset()
    return TestClient(app)


def test_upload_guard_rejects_secrets_without_echoing_values(tmp_path, monkeypatch):
    content = b'{"password": "never-echo-this-secret"}'
    assert sensitive_markers(content) == ["secret_literal"]
    assert b"never-echo-this-secret" not in "secret_literal".encode()
    assert structural_issue(b"x\n" * 100_001)
    assert safe_upload_name("../../prod bank.json") == "prod_bank.json"
    with _client(tmp_path, monkeypatch) as client:
        login = client.post("/api/v1/auth/login", json={"email": "admin@bank.com", "password": "password"})
        headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
        response = client.post("/api/v1/validate", headers=headers, files={"file": ("../../prod.json", content, "application/json")})
        assert response.status_code == 400
        assert response.json()["error"]["code"] == "SENSITIVE_INPUT"
        assert "never-echo" not in response.text
