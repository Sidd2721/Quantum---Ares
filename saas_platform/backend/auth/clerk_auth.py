"""Optional Clerk session verification and durable local-user linking."""

import logging
import os
import secrets
from functools import lru_cache
from typing import Any

import httpx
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


def _is_verified_email(email_obj: Any) -> bool:
    verification = getattr(email_obj, "verification", None)
    status = getattr(verification, "status", None)
    status_value = getattr(status, "value", status)
    return str(status_value or "").strip().lower() == "verified"


def _identity_from_clerk_user(clerk_user: Any) -> tuple[str, str]:
    primary_email_id = getattr(clerk_user, "primary_email_address_id", None)
    email_addresses = getattr(clerk_user, "email_addresses", []) or []
    primary_item = next(
        (item for item in email_addresses if primary_email_id and getattr(item, "id", None) == primary_email_id),
        None,
    )
    email = getattr(primary_item, "email_address", "") if primary_item is not None else ""
    if not email or not _is_verified_email(primary_item):
        raise HTTPException(
            status_code=422,
            detail={
                "error": {
                    "code": "CLERK_EMAIL_UNVERIFIED",
                    "message": "Your Clerk primary email address must be verified before signing in.",
                }
            },
        )
    name = " ".join(
        part for part in (getattr(clerk_user, "first_name", None), getattr(clerk_user, "last_name", None)) if part
    ).strip()
    return email.strip().lower(), name or email.split("@", 1)[0]


def _verify_clerk_request(request: Any) -> tuple[str, str, str]:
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
    clerk_user_id = str(state.payload["sub"])
    try:
        clerk_user = _clerk_client().users.get(user_id=clerk_user_id)
        email, full_name = _identity_from_clerk_user(clerk_user)
    except HTTPException:
        raise
    except Exception as exc:
        logger.warning("Clerk user lookup failed: %s", exc.__class__.__name__)
        raise HTTPException(status_code=401, detail="Unable to load the Clerk user profile") from exc
    return clerk_user_id, email, full_name


def resolve_clerk_user(request: Request, repository: Repository) -> User:
    """Verify a Clerk bearer session and return/create its local tenant user."""

    clerk_user_id, email, full_name = _verify_clerk_request(request)
    user = repository.get_user_by_clerk_id(clerk_user_id)
    if user is not None:
        return repository.update_user_email_if_unused(user, email)

    existing_by_email = repository.get_user_by_email(email)
    if existing_by_email is not None:
        if existing_by_email.clerk_user_id and existing_by_email.clerk_user_id != clerk_user_id:
            raise HTTPException(
                status_code=409,
                detail={
                    "error": {
                        "code": "CLERK_ACCOUNT_CONFLICT",
                        "message": "This email is already linked to a different Clerk account.",
                    }
                },
            )
        raise HTTPException(
            status_code=409,
            detail={
                "error": {
                    "code": "ACCOUNT_LINK_REQUIRED",
                    "message": (
                        "An existing QUANTUM-ARES workspace account uses this email. "
                        "Sign in with your password and link Clerk in Workspace Settings."
                    ),
                }
            },
        )

    # The generated password only satisfies the legacy local-user schema; it
    # is never returned or used for Clerk sessions.
    return repository.create_or_get_clerk_user(
        clerk_user_id=clerk_user_id,
        email=email,
        password_hash=get_password_hash(secrets.token_urlsafe(32)),
        full_name=full_name,
        role="ANALYST",
        org_name=f"{full_name}'s Organisation",
    )


def verify_clerk_token(request: Request, clerk_token: str) -> tuple[str, str, str]:
    """Verify an explicit Clerk session token against the request origin."""

    token = (clerk_token or "").strip()
    if not token:
        raise HTTPException(status_code=400, detail="Clerk session token is required")

    headers = {"authorization": f"Bearer {token}"}
    origin = request.headers.get("origin")
    if origin:
        headers["origin"] = origin
    synthetic_request = httpx.Request("POST", str(request.url), headers=headers)
    return _verify_clerk_request(synthetic_request)


def link_clerk_to_user(request: Request, clerk_token: str, repository: Repository, current_user: User) -> User:
    """Explicitly link a verified Clerk identity to an already-authenticated local user."""

    clerk_user_id, email, _ = verify_clerk_token(request, clerk_token)
    if email != current_user.email.strip().lower():
        raise HTTPException(
            status_code=409,
            detail={
                "error": {
                    "code": "CLERK_EMAIL_MISMATCH",
                    "message": "Your verified Clerk primary email must match your workspace account email to link.",
                }
            },
        )
    existing_by_clerk = repository.get_user_by_clerk_id(clerk_user_id)
    if existing_by_clerk is not None and str(existing_by_clerk.user_id) != str(current_user.user_id):
        raise HTTPException(
            status_code=409,
            detail={
                "error": {
                    "code": "CLERK_ACCOUNT_CONFLICT",
                    "message": "This Clerk account is already linked to another workspace.",
                }
            },
        )
    if current_user.clerk_user_id and str(current_user.clerk_user_id) != clerk_user_id:
        raise HTTPException(
            status_code=409,
            detail={
                "error": {
                    "code": "CLERK_ACCOUNT_CONFLICT",
                    "message": "This workspace account is already linked to a different Clerk identity.",
                }
            },
        )
    return repository.link_clerk_user(current_user, clerk_user_id)
