# QUANTUM-ARES — System Architecture

This document describes the end-to-end architecture of **QUANTUM-ARES**, covering the deployment topology, frontend SPA, FastAPI backend, deterministic core analysis engines, persistence/search layer, and security boundaries.

---

## 1. System & Deployment Architecture

QUANTUM-ARES is structured as a decoupled full-stack application:
- **Frontend SPA** hosted on **Vercel** (`https://quantum-ares-l7au.vercel.app/`), built with React 18, TypeScript, Vite, Tailwind CSS v4, Cytoscape.js, and Three.js.
- **Backend API** hosted on **Render** (`https://quantum-ares-api.onrender.com`, health endpoint `/api/v1/health`) as a Dockerized FastAPI service with an in-process `ThreadPoolExecutor` for background scan execution.
- **Relational & Full-Text Persistence** backed by **Neon Serverless PostgreSQL** (`still-bar-16255423`) in production (with `tsvector` + GIN index) and **SQLite** (with FTS5 virtual tables) for local development.

> **Deployment Evidence Note:** Live Render/Neon evidence is pending until a live smoke run is recorded in `docs/evidence/V29_LIVE.md`.

```mermaid
flowchart TB
    subgraph Client["Client Browser"]
        UI["React 18 + Vite SPA<br/>(2D Cytoscape / 3D Three.js / Recharts)"]
    end

    subgraph Edge["Vercel Static Edge"]
        SPA["Static Assets + SPA Rewrite<br/>CSP, HSTS, X-Frame-Options: DENY"]
    end

    subgraph Backend["Render Docker Service — FastAPI (Uvicorn)"]
        MW["Security & Observability Middleware<br/>X-Request-ID • CORS • SlowAPI Rate Limit • Cache-Control"]
        API["/api/v1/* & /api/* Compatibility Routers<br/>Auth (JWT / Argon2 / Clerk) • Invitations • Scans • Reports"]
        POOL["Bounded ThreadPoolExecutor<br/>SCAN_TIMEOUT_SECONDS • Stale Scan Reaper"]
        CORE["quantum_ares_core<br/>Parsers • InfraGraph • 5 Engines • Scoring • AutoFix • PDF"]
    end

    subgraph Data["Persistence & Search"]
        PG[("Neon Postgres (Prod)<br/>SQLAlchemy ORM + tsvector GIN")]
        SQ[("SQLite (Local Dev)<br/>SQLAlchemy ORM + FTS5")]
    end

    UI <-->|"HTTPS / JSON + Bearer JWT"| MW
    UI -.->|"Static Bundle Load"| SPA
    MW --> API
    API -->|"Org-scoped Repository"| PG
    API -->|"Org-scoped Repository"| SQ
    API -->|"Async Scan Dispatch"| POOL
    POOL --> CORE
    CORE -->|"Persist Findings, Scores, Reports"| PG
    CORE -->|"Persist Findings, Scores, Reports"| SQ
```

---

## 2. Deterministic Analysis & Remediation Pipeline

Every infrastructure document (`.json`, `.yaml`, `.yml`, or `.tf`) passes through a pure, deterministic pipeline in `quantum_ares_core/pipeline/runner.py`. No ML/LLM packages are required in the core install (`ENABLE_ML=false` by default).

```mermaid
flowchart LR
    IN["Input IaC<br/>.json / .yaml / .yml / .tf<br/>(<= 10 MiB, Secret Guard)"] --> PARSE["Parsers<br/>json_parser • yaml_parser • terraform_parser"]
    PARSE --> GRAPH["GraphEngine<br/>Canonical InfraGraph (nx.DiGraph)<br/>MAX_GRAPH_EDGES = 5000"]

    GRAPH --> ZT["ZeroTrustEngine<br/>20 AST-sandboxed rules"]
    GRAPH --> QN["QuantumEngine<br/>QVI & HNDL exposure"]
    GRAPH --> AP["AttackPathEngine<br/>Public -> Sensitive paths (cutoff 6)"]
    GRAPH --> SC["SupplyChainEngine<br/>Container CVE match (NVD snapshot)"]

    ZT & QN & AP & SC --> COMP["ComplianceEngine<br/>NIST (50) • DPDP (35) • RBI (25)"]
    ZT & QN & AP & SC & COMP --> SCORE["ScoringEngine<br/>Security Index (0-100) + Band"]
    GRAPH --> CONF["ConfidenceModel<br/>Parser tier (40%) + Completeness (60%)"]

    SCORE & CONF --> ADV["Advisory & AutoFix<br/>10 Tier-1 templates • Non-mutating What-If"]
    ADV --> RPT["ReportGenerator<br/>ReportLab PDF + SHA-256 + RSA-2048<br/>anchor_status = not_anchored"]
```

### Pipeline Stages

1. **Pre-Parse Upload Guard (`saas_platform/backend/security/`)**:
   - Enforces extension allowlist (`.json`, `.yaml`, `.yml`, `.tf`) and `MAX_UPLOAD_BYTES=10485760` (10 MiB).
   - Rejects credential-like literals (AWS keys, private-key markers, quoted secrets/tokens/passwords) before temporary file creation without echoing matched values.
2. **Parsing & Graph Normalization (`quantum_ares_core/parsers/`, `quantum_ares_core/graph/`)**:
   - `json_parser.py`, `yaml_parser.py` (`yaml.safe_load`), and `terraform_parser.py` (`python-hcl2`) normalize resources, zones (`PUBLIC`, `DMZ`, `PRIVATE`), encryption algorithms, data sensitivity, ports, IAM roles, and container images into `InfraGraph` (`nx.DiGraph`).
3. **Five Deterministic Engines (`quantum_ares_core/engines/`, `quantum_ares_core/compliance/`)**:
   - **Zero-Trust Engine (`zero_trust.py`)**: Evaluates 20 declarative rules (`quantum_ares_core/rules/zt-rules-v1.0.json`) using `SafeRuleEvaluator` (whitelisted Python AST nodes/operators; no `eval()`/`exec()`).
   - **Quantum Risk / HNDL Engine (`quantum.py`)**: Computes per-node and aggregate Quantum Vulnerability Index (`QVI`, higher = worse) factoring sensitivity weight, cryptographic vulnerability, and data retention years (Harvest Now, Decrypt Later).
   - **Attack Path Engine (`attack_path.py`)**: Finds simple directed paths (cutoff 6) from `PUBLIC` entry nodes to `HIGH`/`CRITICAL` sensitivity targets.
   - **Supply Chain Engine (`supply_chain.py`)**: Matches node `container_image` references against the bundled `nvd_snapshot.json` CVE dataset.
   - **Compliance Engine (`compliance/mapper.py`)**: Maps engine violations to NIST (50 controls), DPDP (35 controls), and RBI (25 controls).
4. **Scoring & Confidence (`scoring.py`, `confidence/model.py`)**:
   - Computes the weighted `Security Index` (`SI = 0.35*ZT + 0.20*(100-QVI) + 0.25*AP + 0.10*SC + 0.10*CO`) clamped to `[0.0, 100.0]`, plus color bands (`green >= 80`, `yellow >= 60`, `orange >= 40`, `red < 40`).
   - Computes `Confidence` (`0.40 * parser_tier + 0.60 * graph_completeness`) as `HIGH`, `MEDIUM`, or `LOW`.
5. **Advisory & AutoFix Simulation (`advisory/`, `autofix/`)**:
   - Matches findings against 10 deterministic Tier-1 advisory templates (`tier1_rules.py`). Optional Tier-2 semantic retrieval (`tier2_semantic.py`) is disabled by default (`ENABLE_ML=false`).
   - `AutoFix` projects Security Index deltas and band transitions in-memory without mutating persisted scan state.
6. **Signed PDF Reporting & Public Verification (`report.py`)**:
   - Generates PDFs via ReportLab and signs canonical report payloads with SHA-256 + RSA-2048.
   - All reports carry `anchor_status = "not_anchored"` because blockchain anchoring remains a roadmap item.

---

## 3. Authentication, Multi-Tenancy & Request Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant SPA as React SPA (useAuth)
    participant API as FastAPI (/api/v1)
    participant Repo as SQLAlchemy Repository
    participant DB as Neon Postgres / SQLite

    User->>SPA: Sign in / Register / Continue as Guest
    SPA->>API: POST /api/v1/auth/login (or /register, /auth/clerk)
    API->>Repo: Verify Argon2 hash or Clerk JWT
    Repo->>DB: Query / Create User + Organisation
    DB-->>Repo: User + org_id
    API-->>SPA: Access JWT + Refresh JWT (or Clerk session)

    User->>SPA: Upload IaC / Trigger Bank Demo
    SPA->>API: POST /api/v1/validate (Authorization: Bearer ...)
    API->>API: Validate Org Scope, Size (<=10 MiB), Secret Guard
    API->>DB: Create ScanSession (status=QUEUED, org_id)
    API-->>SPA: 202/200 { scan_id, status, X-Request-ID }

    loop Poll Status (AbortController + Timeout)
        SPA->>API: GET /api/v1/scans/{scan_id}/status
        API->>Repo: Fetch session WHERE id=scan_id AND org_id=user.org_id
        Note over API,Repo: Cross-tenant reads return 404 (no existence leak)
        API-->>SPA: { status, progress, current_stage }
    end

    SPA->>API: GET /api/v1/scans/{scan_id}
    API-->>SPA: Full Graph, Scores, Violations, Confidence, Patches
```

---

## 4. Layer-by-Layer Component Map

### 4.1 Frontend (`src/`)

- **Routing (`src/app/routes.tsx`)**: Lazy-loaded routes split into public pages (`/`, `/login`, `/invite/:token`, `/glossary`, `/verify`, `/methodology`, `/security`, `/limitations`) and `ProtectedLayout` routes (`/dashboard`, `/dashboard/history`, `/dashboard/upload`, `/dashboard/reports`, `/dashboard/settings`, `/scans/:id/:tab?`).
- **Auth State Machine (`src/app/hooks/useAuth.tsx`, `src/app/auth/`)**: Synchronizes `checking`, `unauthenticated`, `submitting`, `error`, and `authenticated` states across tabs via `qa-auth-changed` and `qa-auth-expired` events. Supports local JWT, optional Clerk SSO, and disposable guest workspaces (`qa_guest_mode`).
- **Topology Visualization**: Interactive 2D graph (`cytoscape`) with zone filters (`PUBLIC`, `DMZ`, `PRIVATE`), attack-path isolation, fit-to-screen, and attack narrative panel, paired with a 3D visualizer (`three`).
- **Design System (`src/styles/`)**: Shared CSS custom properties in `tailwind.css` and `index.css` supporting light/dark themes, `prefers-reduced-motion`, `focus-visible` rings, and loading skeletons (`qa-skeleton`).

### 4.2 Backend (`saas_platform/backend/`)

- **Entrypoint (`main.py`)**: FastAPI `0.115.8` with `lifespan` startup checks (fails fast in `ENV=production` if `REPORT_SIGNING_KEY`, `CORS_ORIGINS`, or `CLERK_AUTHORIZED_PARTIES` when Clerk is enabled are missing), stale scan reaper, and security-header middleware.
- **API Surfaces (`api/v1.py`, `api/routes.py`)**: Canonical `/api/v1/*` routes and `/api/*` backward-compatibility aliases, standardized JSON error envelopes (`HTTPException`, `RequestValidationError`, `RateLimitExceeded`), and `SlowAPI` rate limiting.
- **Database & Full-Text Search (`db/database.py`, `db/models.py`, `db/repository.py`)**:
  - `normalize_database_url()` normalizes `postgres://` / `postgresql://` to `postgresql+psycopg2://` and enforces `sslmode=require` for non-local Postgres hosts (Neon).
  - `_apply_guarded_migrations()` safely adds known columns (`progress`, `current_stage`, `error_message`, `started_at`, `clerk_user_id`).
  - `_ensure_search_index()` creates SQLite `FTS5` virtual tables locally or PostgreSQL `tsvector` + `GIN` indexes in production.

---

## 5. Related Documentation

- [Tech Stack Reference](TECH_STACK.md)
- [Codebase Map](CODEMAP.md)
- [Scoring & Confidence Specification](SCORING.md)
- [Security Model & Threat Register](SECURITY.md)
- [Deployment Guide](DEPLOY.md)
