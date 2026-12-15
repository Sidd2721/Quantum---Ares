from types import SimpleNamespace

from fastapi.testclient import TestClient
from sqlalchemy.exc import IntegrityError

from saas_platform.backend.auth import clerk_auth
from saas_platform.backend.db import database
from saas_platform.backend.db.repository import Repository
from saas_platform.backend.main import app


def _setup_temp_db(tmp_path, monkeypatch):
    monkeypatch.setenv("ENV", "test")
    monkeypatch.setenv("SEED_DEMO", "false")
    monkeypatch.setenv("CLERK_SECRET_KEY", "sk_test_mock_secret")
    database.configure_database(f"sqlite:///{tmp_path / 'clerk_test.db'}")
    clerk_auth._clerk_client.cache_clear()


def _mock_clerk(monkeypatch, clerk_user):
    class FakeClient:
        def authenticate_request(self, request, options):
            auth_header = request.headers.get("authorization", "")
            if not auth_header.startswith("Bearer valid-"):
                return SimpleNamespace(is_signed_in=False, payload=None, reason=SimpleNamespace(name="TOKEN_INVALID"))
            return SimpleNamespace(is_signed_in=True, payload={"sub": clerk_user.id}, reason=None)

        class users:
            @staticmethod
            def get(user_id: str):
                assert user_id == clerk_user.id
                return clerk_user

    monkeypatch.setattr(clerk_auth, "_clerk_client", lambda: FakeClient())


def _clerk_user(
    user_id: str = "user_clerk_123",
    email: str = "alice@example.com",
    verified: bool = True,
    primary_id: str | None = "email_1",
    extra_emails: list[SimpleNamespace] | None = None,
    first_name: str = "Alice",
    last_name: str = "Vance",
):
    emails = [
        SimpleNamespace(
            id="email_1",
            email_address=email,
            verification=SimpleNamespace(status="verified" if verified else "unverified"),
        )
    ]
    if extra_emails:
        emails.extend(extra_emails)
    return SimpleNamespace(
        id=user_id,
        primary_email_address_id=primary_id,
        email_addresses=emails,
        first_name=first_name,
        last_name=last_name,
    )


def test_clerk_rejects_unverified_primary_email(tmp_path, monkeypatch):
    _setup_temp_db(tmp_path, monkeypatch)
    _mock_clerk(monkeypatch, _clerk_user(verified=False))

    with TestClient(app) as client:
        resp = client.post("/api/v1/auth/clerk", headers={"Authorization": "Bearer valid-token"})
        assert resp.status_code == 422
        assert resp.json()["error"]["code"] == "CLERK_EMAIL_UNVERIFIED"


def test_clerk_rejects_missing_primary_email_even_with_secondary(tmp_path, monkeypatch):
    _setup_temp_db(tmp_path, monkeypatch)
    user = _clerk_user(
        primary_id="missing_id",
        extra_emails=[
            SimpleNamespace(
                id="email_2",
                email_address="secondary@example.com",
                verification=SimpleNamespace(status="verified"),
            )
        ],
    )
    _mock_clerk(monkeypatch, user)

    with TestClient(app) as client:
        resp = client.post("/api/v1/auth/clerk", headers={"Authorization": "Bearer valid-token"})
        assert resp.status_code == 422
        assert resp.json()["error"]["code"] == "CLERK_EMAIL_UNVERIFIED"


def test_clerk_first_signin_repeat_signin_and_email_change_preserve_workspace(tmp_path, monkeypatch):
    _setup_temp_db(tmp_path, monkeypatch)
    clerk_u = _clerk_user(user_id="user_clerk_abc", email="first@example.com")
    _mock_clerk(monkeypatch, clerk_u)

    with TestClient(app) as client:
        r1 = client.post("/api/v1/auth/clerk", headers={"Authorization": "Bearer valid-1"})
        assert r1.status_code == 200
        body1 = r1.json()
        assert body1["user"]["clerkLinked"] is True
        org_id = body1["user"]["orgId"]
        user_id = body1["user"]["id"]

        # Repeat sign-in returns same user and org
        r2 = client.post("/api/v1/auth/clerk", headers={"Authorization": "Bearer valid-2"})
        assert r2.status_code == 200
        assert r2.json()["user"]["id"] == user_id
        assert r2.json()["user"]["orgId"] == org_id

        # Email changed in Clerk for the same clerk_user_id
        _mock_clerk(monkeypatch, _clerk_user(user_id="user_clerk_abc", email="renamed@example.com"))
        r3 = client.post("/api/v1/auth/clerk", headers={"Authorization": "Bearer valid-3"})
        assert r3.status_code == 200
        assert r3.json()["user"]["id"] == user_id
        assert r3.json()["user"]["orgId"] == org_id
        assert r3.json()["user"]["email"] == "renamed@example.com"


def test_clerk_concurrent_first_signin_handles_integrity_error(tmp_path, monkeypatch):
    _setup_temp_db(tmp_path, monkeypatch)

    with database.SessionLocal() as db:
        repo = Repository(db)
        created = repo.create_or_get_clerk_user(
            clerk_user_id="user_race_1",
            email="race@example.com",
            password_hash="hashed",
            full_name="Race User",
        )

        # Simulate concurrent insert hitting IntegrityError on the second worker
        def raise_integrity(*args, **kwargs):
            raise IntegrityError("INSERT", {}, Exception("UNIQUE constraint failed"))

        monkeypatch.setattr(repo, "create_organisation_and_user", raise_integrity)
        resolved = repo.create_or_get_clerk_user(
            clerk_user_id="user_race_1",
            email="race@example.com",
            password_hash="hashed",
            full_name="Race User",
        )
        assert resolved.user_id == created.user_id
        assert resolved.org_id == created.org_id


def test_clerk_requires_explicit_linking_for_existing_password_account(tmp_path, monkeypatch):
    _setup_temp_db(tmp_path, monkeypatch)

    with TestClient(app) as client:
        reg = client.post(
            "/api/v1/auth/register",
            json={"email": "existing@bank.com", "password": "secure-password-123", "name": "Existing Admin"},
        )
        assert reg.status_code == 201
        reg_body = reg.json()
        existing_org_id = reg_body["user"]["orgId"]
        existing_role = reg_body["user"]["role"]
        jwt_token = reg_body["access_token"]

        # Unlinked Clerk login with matching email must NOT silently take over the existing workspace
        _mock_clerk(monkeypatch, _clerk_user(user_id="user_clerk_existing", email="existing@bank.com"))
        denied = client.post("/api/v1/auth/clerk", headers={"Authorization": "Bearer valid-token"})
        assert denied.status_code == 409
        assert denied.json()["error"]["code"] == "ACCOUNT_LINK_REQUIRED"

        # Mismatched email cannot be linked
        _mock_clerk(monkeypatch, _clerk_user(user_id="user_clerk_other", email="other@bank.com"))
        mismatch = client.post(
            "/api/v1/auth/clerk/link",
            headers={"Authorization": f"Bearer {jwt_token}"},
            json={"clerk_token": "valid-token"},
        )
        assert mismatch.status_code == 409
        assert mismatch.json()["error"]["code"] == "CLERK_EMAIL_MISMATCH"

        # Matching verified Clerk email links explicitly and preserves orgId + role
        _mock_clerk(monkeypatch, _clerk_user(user_id="user_clerk_existing", email="existing@bank.com"))
        linked = client.post(
            "/api/v1/auth/clerk/link",
            headers={"Authorization": f"Bearer {jwt_token}"},
            json={"clerk_token": "valid-token"},
        )
        assert linked.status_code == 200
        assert linked.json()["clerkLinked"] is True
        assert linked.json()["orgId"] == existing_org_id

        # Subsequent Clerk sign-in opens the preserved workspace and role
        clerk_login = client.post("/api/v1/auth/clerk", headers={"Authorization": "Bearer valid-token"})
        assert clerk_login.status_code == 200
        assert clerk_login.json()["user"]["orgId"] == existing_org_id
        assert clerk_login.json()["user"]["role"] == existing_role
