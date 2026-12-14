"""Optional Clerk session verification and local-user linking."""

import logging
import os
import secrets
from functools import lru_cache
from typing import Any

from clerk_backend_api import Clerk
from clerk_backend_api.security.types import AuthenticateRequestOptions
from fastapi import HTTPException, Request

from saas_platform.backend.auth.jwt_auth import get_password_hash
from saas_platform.backend.db.models import User
from saas_platform.backend.db.repository import Repository


logger = logging.getLogger("quantum_ares.clerk")


def clerk_is_configured() -> bool:
    return bool(os.getenv("CLERK_SECRET_KEY", "").strip())


@lru_cache(maxsize=1)
def _clerk_client() -> Clerk:
    secret_key = os.getenv("CLERK_SECRET_KEY", "").strip()
    if not secret_key:
        raise RuntimeError("CLERK_SECRET_KEY is not configured")
    return Clerk(bearer_auth=secret_key)


def _authorized_parties() -> list[str]:
    return [item.strip().rstrip("/") for item in os.getenv("CLERK_AUTHORIZED_PARTIES", "").split(",") if item.strip()]


def _identity_from_clerk_user(clerk_user: Any) -> tuple[str, str]:
    primary_email_id = getattr(clerk_user, "primary_email_address_id", None)
    email_addresses = getattr(clerk_user, "email_addresses", []) or []
    email = next((getattr(item, "email_address", "") for item in email_addresses if getattr(item, "id", None) == primary_email_id), "")
    email = email or next((getattr(item, "email_address", "") for item in email_addresses), "")
    name = " ".join(part for part in (getattr(clerk_user, "first_name", None), getattr(clerk_user, "last_name", None)) if part).strip()
    if not email:
        raise HTTPException(status_code=422, detail="Your Clerk account does not have a verified email address")
    return email.strip().lower(), name or email.split("@", 1)[0]


def resolve_clerk_user(request: Request, repository: Repository) -> User:
    """Verify a Clerk bearer session and return/create its local tenant user."""

    if not clerk_is_configured():
        raise HTTPException(status_code=503, detail="Clerk authentication is not configured on this backend")
    try:
        state = _clerk_client().authenticate_request(
            request,
            AuthenticateRequestOptions(
                authorized_parties=_authorized_parties() or None,
                accepts_token=["session_token"],
            ),
        )
    except Exception as exc:
        logger.warning("Clerk session verification failed: %s", exc.__class__.__name__)
        raise HTTPException(status_code=401, detail="Clerk session could not be verified") from exc
    if not state.is_signed_in or not state.payload or not state.payload.get("sub"):
        reason = getattr(getattr(state, "reason", None), "name", None) or "unauthorized"
        raise HTTPException(status_code=401, detail=f"Clerk authentication failed: {reason}")
    try:
        clerk_user = _clerk_client().users.get(user_id=str(state.payload["sub"]))
        email, full_name = _identity_from_clerk_user(clerk_user)
    except HTTPException:
        raise
    except Exception as exc:
        logger.warning("Clerk user lookup failed: %s", exc.__class__.__name__)
        raise HTTPException(status_code=401, detail="Unable to load the Clerk user profile") from exc
    user = repository.get_user_by_email(email)
    if user is not None:
        return user
    # The generated password only satisfies the legacy local-user schema; it
    # is never returned or used for Clerk sessions.
    _, user = repository.create_organisation_and_user(
        email,
        get_password_hash(secrets.token_urlsafe(32)),
        full_name,
        role="ANALYST",
        org_name=f"{full_name}'s Organisation",
    )
    return user
