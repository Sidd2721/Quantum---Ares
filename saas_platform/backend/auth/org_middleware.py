from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request

from saas_platform.backend.auth.jwt_auth import decode_token


class OrgMiddleware(BaseHTTPMiddleware):
    """Expose the verified tenant claim to middleware-aware integrations.

    Tenant filtering remains explicit in Repository queries so SQLite and Neon
    behave identically and no request value is interpolated into SQL.
    """

    async def dispatch(self, request: Request, call_next):
        authorization = request.headers.get("Authorization", "")
        if authorization.startswith("Bearer "):
            try:
                request.state.org_id = decode_token(authorization[7:]).get("org_id")
            except Exception:
                request.state.org_id = None
        return await call_next(request)
