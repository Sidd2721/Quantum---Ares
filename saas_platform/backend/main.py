import logging
import os
import uuid
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from sqlalchemy import text

from saas_platform.backend.api.routes import limiter, router as api_router
from saas_platform.backend.api.v1 import router as v1_router
from saas_platform.backend.db import database
from saas_platform.backend.db.repository import Repository


logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO"))
logger = logging.getLogger("quantum_ares")
VERSION = "7.45"


@asynccontextmanager
async def lifespan(app: FastAPI):
    database.init_db()
    environment = os.getenv("ENV", "development").lower()
    if environment == "production" and not os.getenv("REPORT_SIGNING_KEY"):
        raise RuntimeError("REPORT_SIGNING_KEY is required when ENV=production")
    if environment == "production" and not os.getenv("CORS_ORIGINS"):
        raise RuntimeError("CORS_ORIGINS is required when ENV=production")
    if environment == "production" and os.getenv("CLERK_SECRET_KEY") and not os.getenv("CLERK_AUTHORIZED_PARTIES"):
        raise RuntimeError("CLERK_AUTHORIZED_PARTIES is required when Clerk authentication is enabled")
    with database.SessionLocal() as db:
        Repository(db).reap_stale_sessions(int(os.getenv("STALE_SCAN_SECONDS", "900")))
    if environment != "production" and os.getenv("SEED_DEMO", "false").lower() == "true":
        from saas_platform.backend.auth.jwt_auth import get_password_hash

        with database.SessionLocal() as db:
            Repository(db).ensure_demo_user("admin@bank.com", get_password_hash("password"), "Alex Chen", "ADMIN")
    yield


app = FastAPI(title="QUANTUM-ARES API", version=VERSION, lifespan=lifespan)
app.state.limiter = limiter
app.add_middleware(SlowAPIMiddleware)

origins = [item.strip() for item in os.getenv("CORS_ORIGINS", "http://localhost:3000,http://localhost:5173").split(",") if item.strip()]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=True, allow_methods=["GET", "POST", "DELETE", "OPTIONS"], allow_headers=["Authorization", "Content-Type"])


@app.middleware("http")
async def security_headers(request: Request, call_next):
    incoming_id = request.headers.get("x-request-id", "")
    request_id = incoming_id[:80] if incoming_id and incoming_id.replace("-", "").isalnum() else str(uuid.uuid4())
    response = await call_next(request)
    response.headers["X-Request-ID"] = request_id
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "same-origin"
    response.headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    if os.getenv("ENV", "development").lower() == "production":
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    if request.url.path.startswith("/api/") and (request.headers.get("authorization") or request.url.path.endswith("/download")):
        response.headers["Cache-Control"] = "no-store"
    logger.info("request_id=%s method=%s path=%s status=%s", request_id, request.method, request.url.path, response.status_code)
    return response


def _error_response(status_code: int, detail) -> JSONResponse:
    if isinstance(detail, dict) and "error" in detail:
        payload = detail
    else:
        payload = {"error": {"code": f"HTTP_{status_code}", "message": str(detail)}}
    return JSONResponse(status_code=status_code, content=payload)


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    return _error_response(exc.status_code, exc.detail)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    status_code = 400 if request.url.path.startswith("/api/v1/") else 422
    return _error_response(status_code, {"error": {"code": "VALIDATION_ERROR", "message": str(exc.errors())}})


@app.exception_handler(RateLimitExceeded)
async def rate_limit_handler(request: Request, exc: RateLimitExceeded):
    return _error_response(429, {"error": {"code": "RATE_LIMITED", "message": "Too many requests; try again later"}})


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    logger.exception("unhandled request error: %s", exc)
    return _error_response(500, {"error": {"code": "INTERNAL_ERROR", "message": "Internal server error"}})


app.include_router(api_router, prefix="/api")
app.include_router(v1_router, prefix="/api/v1")


@app.get("/")
def root():
    return {"status": "Quantum-Ares Backend Running", "version": VERSION}


@app.get("/health")
def health():
    try:
        with database.engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        db_status = "ok"
    except Exception as exc:
        logger.exception("health database check failed: %s", exc)
        db_status = "error"
    return {"status": "ok" if db_status == "ok" else "degraded", "version": VERSION, "db": db_status, "fts": database.fts_status(), "ml_enabled": os.getenv("ENABLE_ML", "false").lower() == "true"}


@app.get("/ready")
def ready():
    try:
        with database.engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        return {"ready": True, "db": "ok", "request_contract": "v1"}
    except Exception:
        return JSONResponse(status_code=503, content={"ready": False, "db": "error"})
