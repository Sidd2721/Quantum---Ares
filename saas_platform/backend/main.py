import logging
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from sqlalchemy import text

from saas_platform.backend.api.routes import limiter, router as api_router
from saas_platform.backend.db import database


logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO"))
logger = logging.getLogger("quantum_ares")
VERSION = "7.45"


@asynccontextmanager
async def lifespan(app: FastAPI):
    database.init_db()
    if os.getenv("SEED_DEMO", "false").lower() == "true":
        from saas_platform.backend.auth.jwt_auth import get_password_hash
        from saas_platform.backend.db.database import SessionLocal
        from saas_platform.backend.db.repository import Repository

        with SessionLocal() as db:
            Repository(db).ensure_demo_user("admin@bank.com", get_password_hash("password"), "Alex Chen", "ADMIN")
    yield


app = FastAPI(title="QUANTUM-ARES API", version=VERSION, lifespan=lifespan)
app.state.limiter = limiter
app.add_middleware(SlowAPIMiddleware)

origins = [item.strip() for item in os.getenv("CORS_ORIGINS", "http://localhost:3000,http://localhost:5173").split(",") if item.strip()]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=True, allow_methods=["GET", "POST", "OPTIONS"], allow_headers=["Authorization", "Content-Type"])


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "same-origin"
    response.headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'"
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
    return _error_response(422, {"error": {"code": "VALIDATION_ERROR", "message": str(exc.errors())}})


@app.exception_handler(RateLimitExceeded)
async def rate_limit_handler(request: Request, exc: RateLimitExceeded):
    return _error_response(429, {"error": {"code": "RATE_LIMITED", "message": "Too many requests; try again later"}})


app.include_router(api_router, prefix="/api")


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
    return {"status": "ok" if db_status == "ok" else "degraded", "version": VERSION, "db": db_status, "ml_enabled": os.getenv("ENABLE_ML", "false").lower() == "true"}
