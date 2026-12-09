"""Export the canonical QUANTUM-ARES OpenAPI 3.1 schema to openapi.json."""

import argparse
import json
import sys
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, File, Form, UploadFile

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from saas_platform.backend.api.schemas import (  # noqa: E402
    AuthResponse,
    AutoFixApplyRequest,
    AutoFixApplyResponse,
    AutoFixListResponse,
    ChatRequest,
    ChatResponse,
    DemoListResponse,
    DemoRunResponse,
    ErrorResponse,
    HealthResponse,
    LoginRequest,
    RefreshRequest,
    RefreshResponse,
    ReportGenerateRequest,
    ReportGenerateResponse,
    ReportListResponse,
    RootResponse,
    SessionDetailResponse,
    SessionListResponse,
    SessionStatusResponse,
    SignupRequest,
    ValidateResponse,
    VerifyRequest,
    VerifyResponse,
    WhatIfRequest,
    WhatIfResponse,
)

DEFAULT_ERROR_RESPONSES = {
    400: {"model": ErrorResponse, "description": "Invalid input"},
    401: {"model": ErrorResponse, "description": "Unauthorized"},
    404: {"model": ErrorResponse, "description": "Resource not found"},
    422: {"model": ErrorResponse, "description": "Validation error"},
    500: {"model": ErrorResponse, "description": "Internal server error"},
}


def build_contract_app() -> FastAPI:
    """Build a FastAPI app declaring all canonical endpoints and schemas."""
    app = FastAPI(
        title="QUANTUM-ARES API",
        version="7.45",
        description="Canonical API contract for QUANTUM-ARES SaaS Platform.",
        responses=DEFAULT_ERROR_RESPONSES,
    )

    @app.get("/", response_model=RootResponse, tags=["health"])
    def root() -> RootResponse:
        return RootResponse(status="Quantum-Ares Backend Running")

    @app.get("/health", response_model=HealthResponse, tags=["health"])
    def health() -> HealthResponse:
        return HealthResponse(status="ok", version="7.45", ml_enabled=False)

    @app.post("/api/auth/signup", response_model=AuthResponse, tags=["auth"])
    def signup(payload: SignupRequest): ...

    @app.post("/api/auth/login", response_model=AuthResponse, tags=["auth"])
    def login(payload: LoginRequest): ...

    @app.post("/api/auth/refresh", response_model=RefreshResponse, tags=["auth"])
    def refresh(payload: RefreshRequest): ...

    @app.post("/api/validate", response_model=ValidateResponse, tags=["validate"])
    def validate_infra(
        file: Optional[UploadFile] = File(None),
        demo: Optional[str] = Form(None),
    ): ...

    @app.get("/api/demo", response_model=DemoListResponse, tags=["demo"])
    def list_demos(): ...

    @app.post("/api/demo/{scenario}", response_model=DemoRunResponse, tags=["demo"])
    def run_demo(scenario: str): ...

    @app.get("/api/sessions", response_model=SessionListResponse, tags=["sessions"])
    def list_sessions(limit: int = 10, offset: int = 0): ...

    @app.get("/api/sessions/{session_id}", response_model=SessionDetailResponse, tags=["sessions"])
    def get_session(session_id: str): ...

    @app.get(
        "/api/sessions/{session_id}/status",
        response_model=SessionStatusResponse,
        tags=["status"],
    )
    def get_session_status(session_id: str): ...

    @app.post("/api/whatif", response_model=WhatIfResponse, tags=["whatif"])
    def whatif(payload: WhatIfRequest): ...

    @app.get("/api/autofix", response_model=AutoFixListResponse, tags=["autofix"])
    def list_autofixes(): ...

    @app.post("/api/autofix", response_model=AutoFixApplyResponse, tags=["autofix"])
    def apply_autofix(payload: AutoFixApplyRequest): ...

    @app.post("/api/chat", response_model=ChatResponse, tags=["chat"])
    def chat(payload: ChatRequest): ...

    @app.get("/api/reports", response_model=ReportListResponse, tags=["reports"])
    def list_reports(): ...

    @app.post("/api/reports", response_model=ReportGenerateResponse, tags=["reports"])
    def generate_report(payload: ReportGenerateRequest): ...

    @app.get("/api/reports/{report_id}/download", tags=["reports"])
    def download_report(report_id: str): ...

    @app.post("/api/verify", response_model=VerifyResponse, tags=["verify"])
    def verify_report(payload: VerifyRequest): ...

    return app


def export_openapi(output_path: Path) -> Path:
    """Write the OpenAPI schema JSON to output_path and return it."""
    app = build_contract_app()
    schema = app.openapi()
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps(schema, indent=2) + "\n", encoding="utf-8")
    return output_path


def main() -> None:
    parser = argparse.ArgumentParser(description="Export QUANTUM-ARES OpenAPI schema.")
    parser.add_argument(
        "--output",
        type=Path,
        default=REPO_ROOT / "openapi.json",
        help="Output path for openapi.json (default: <repo_root>/openapi.json)",
    )
    args = parser.parse_args()
    out = export_openapi(args.output)
    data = json.loads(out.read_text(encoding="utf-8"))
    paths_count = len(data.get("paths", {}))
    schemas_count = len(data.get("components", {}).get("schemas", {}))
    print(f"Exported OpenAPI {data.get('openapi')} to {out} ({paths_count} paths, {schemas_count} schemas)")


if __name__ == "__main__":
    main()
