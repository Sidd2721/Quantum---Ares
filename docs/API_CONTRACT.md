# QUANTUM-ARES — API Contract (v7.45)

This document defines the canonical HTTP API contract for the QUANTUM-ARES SaaS Backend (`saas_platform/backend`). All request and response models are enforced via Pydantic v2 in `saas_platform/backend/api/schemas.py` and exported to `openapi.json`.

---

## 1. Conventions & Uniform Error Shape

- **Base URL:** `/api` (except `/health` and `/`, which are mounted at root)
- **Authentication:** `Authorization: Bearer <accessToken>` (HS256 JWT) for all protected endpoints.
- **Content-Type:** `application/json` (except `POST /api/validate` which accepts `multipart/form-data`, and `GET /api/reports/{report_id}/download` which returns `application/pdf`).

### Uniform Error Envelope
All `4xx` and `5xx` error responses MUST return the following JSON shape (`ErrorResponse`):

```json
{
  "error": {
    "code": "STRING_ERROR_CODE",
    "message": "Human-readable explanation of the error."
  }
}
```

Common error codes:
- `VALIDATION_ERROR` (`422`)
- `AUTH_INVALID_CREDENTIALS` (`401`)
- `AUTH_TOKEN_EXPIRED` (`401`)
- `AUTH_USER_EXISTS` (`409`)
- `RESOURCE_NOT_FOUND` (`404`)
- `INVALID_INPUT` (`400`)
- `RATE_LIMIT_EXCEEDED` (`429`)
- `INTERNAL_ERROR` (`500`)

---

## 2. Endpoints

### Health & Heartbeat
| Method | Path | Auth | Request | Response |
|---|---|---|---|---|
| `GET` | `/` | No | — | `RootResponse` |
| `GET` | `/health` | No | — | `HealthResponse` |

### Authentication
| Method | Path | Auth | Request | Response |
|---|---|---|---|---|
| `POST` | `/api/auth/signup` | No | `SignupRequest` | `AuthResponse` |
| `POST` | `/api/auth/login` | No | `LoginRequest` | `AuthResponse` |
| `POST` | `/api/auth/refresh` | No | `RefreshRequest` | `RefreshResponse` |

### Validation & Demo Scenarios
| Method | Path | Auth | Request | Response |
|---|---|---|---|---|
| `POST` | `/api/validate` | Yes | `multipart/form-data` (`file` or `demo`) | `ValidateResponse` |
| `GET` | `/api/demo` | Yes | — | `DemoListResponse` |
| `POST` | `/api/demo/{scenario}` | Yes | — | `DemoRunResponse` |

### Sessions & Status
| Method | Path | Auth | Request | Response |
|---|---|---|---|---|
| `GET` | `/api/sessions` | Yes | Query: `limit`, `offset` | `SessionListResponse` |
| `GET` | `/api/sessions/{session_id}` | Yes | — | `SessionDetailResponse` |
| `GET` | `/api/sessions/{session_id}/status` | Yes | — | `SessionStatusResponse` |

### What-If & AutoFix
| Method | Path | Auth | Request | Response |
|---|---|---|---|---|
| `POST` | `/api/whatif` | Yes | `WhatIfRequest` | `WhatIfResponse` |
| `GET` | `/api/autofix` | Yes | — | `AutoFixListResponse` |
| `POST` | `/api/autofix` | Yes | `AutoFixApplyRequest` | `AutoFixApplyResponse` |

### AI Security Advisor
| Method | Path | Auth | Request | Response |
|---|---|---|---|---|
| `POST` | `/api/chat` | Yes | `ChatRequest` | `ChatResponse` |

> Note: Tier 2 semantic search (`quantum_ares_core/advisory/tier2_semantic.py`) is gated behind `ENABLE_ML=true` (defaults to `false`). When `ENABLE_ML=false` or ML dependencies are absent, Tier 1 rule-based advisory remains active and Tier 2 degrades gracefully.

### Reports & Verification
| Method | Path | Auth | Request | Response |
|---|---|---|---|---|
| `GET` | `/api/reports` | Yes | — | `ReportListResponse` |
| `POST` | `/api/reports` | Yes | `ReportGenerateRequest` | `ReportGenerateResponse` |
| `GET` | `/api/reports/{report_id}/download` | Yes | — | Binary PDF (`application/pdf`) |
| `POST` | `/api/verify` | Yes | `VerifyRequest` | `VerifyResponse` |

---

## 3. Score Semantics (`ScoresSchema`)

All scores are floats in `[0.0, 100.0]`:
- `zt_score`, `attack_path_score`, `supply_chain_score`, `compliance_score`, `security_index`, `confidence_score`: **higher = safer / better**.
- `qvi` (Quantum Vulnerability Index): **higher = worse** (more vulnerable to quantum decryption).
- Composite Security Index:
  $$\text{SI} = 0.35 \cdot \text{ZT} + 0.20 \cdot (100 - \text{QVI}) + 0.25 \cdot \text{AP} + 0.10 \cdot \text{SC} + 0.10 \cdot \text{CO}$$
