# QUANTUM-ARES

> **Architecture is the new perimeter.**

**QUANTUM-ARES** is a deterministic infrastructure assurance platform for validating **JSON**, **YAML**, and **Terraform (HCL2)** topologies before deployment. It parses infrastructure-as-code into a canonical directed graph (`InfraGraph`), evaluates it across five deterministic security engines, computes an explainable `0–100` **Security Index** with confidence scoring, simulates non-mutating **AutoFix** remediations, and produces **RSA-2048 signed PDF reports** with public verification.

This repository contains the full-stack release candidate: a **React 18 + TypeScript + Vite** SPA, a **FastAPI + SQLAlchemy** backend, the **`quantum_ares_core`** analysis package, local SQLite / production Neon PostgreSQL persistence, CI/verification gates (`V01–V62`), and Docker/Render/Vercel deployment manifests.

---

## Live Deployments

| Surface | Provider | URL / Identifier | Notes |
|---|---|---|---|
| **Frontend SPA** | Vercel | https://quantum-ares-l7au.vercel.app/ | Static Vite SPA with CSP, HSTS, and SPA rewrites |
| **Backend API** | Render | https://quantum-ares-api.onrender.com | Health: https://quantum-ares-api.onrender.com/api/v1/health |
| **Database** | Neon Postgres | `still-bar-16255423` | Serverless PostgreSQL with `sslmode=require` & `tsvector` GIN search |

> **Truthfulness note:** Live Render/Neon evidence is pending until a live smoke run is recorded in `docs/evidence/V29_LIVE.md`. Treat local verification evidence and live deployment evidence as separate claims.

---

## What the Product Does

1. **Ingests infrastructure safely** — accepts `.json`, `.yaml`, `.yml`, and `.tf` files up to `10 MiB` (`MAX_UPLOAD_BYTES=10485760`), rejecting credential-like literals before temporary file creation.
2. **Builds one canonical graph** — normalizes cloud/network resources, trust zones (`PUBLIC`, `DMZ`, `PRIVATE`), encryption algorithms, sensitivity tiers, ports, IAM roles, and container images into a shared `InfraGraph` (`networkx.DiGraph`, bounded at `MAX_GRAPH_EDGES=5000`).
3. **Runs five deterministic engines** — Zero-Trust (AST-sandboxed rules), Quantum Risk / QVI / HNDL, Attack Path traversal, Supply Chain / NVD CVE matching, and NIST/DPDP/RBI compliance mapping.
4. **Explains the score** — computes a deterministic `0–100` **Security Index** and a **Confidence** rating (`HIGH`, `MEDIUM`, `LOW`) from parser tier and graph completeness.
5. **Simulates remediation** — **AutoFix** and **What-If** flows project score deltas and band transitions in memory without mutating persisted scan state.
6. **Produces verifiable evidence** — generates ReportLab PDFs with canonical SHA-256 hashes and RSA-2048 signatures, exposes a public verification endpoint, and explicitly labels unanchored reports as `not_anchored`.

---

## Architecture Diagrams

For a deeper component-by-component breakdown, see [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

### 1. System & Deployment Architecture

```mermaid
flowchart TB
    subgraph Client["Client Browser"]
        UI["React 18 + Vite SPA<br/>(Cytoscape 2D • Three.js 3D • Recharts)"]
    end

    subgraph Edge["Vercel Static Edge"]
        SPA["Static Assets + SPA Rewrite<br/>CSP • HSTS • X-Frame-Options: DENY"]
    end

    subgraph Backend["Render Docker Service — FastAPI (Uvicorn)"]
        MW["Middleware Layer<br/>X-Request-ID • CORS • SlowAPI Rate Limit • Cache-Control"]
        API["/api/v1/* & /api/* Compatibility Routers<br/>Auth (JWT / Argon2 / Clerk) • Invitations • Scans • Reports"]
        POOL["Bounded ThreadPoolExecutor<br/>SCAN_TIMEOUT_SECONDS • Stale Scan Reaper"]
        CORE["quantum_ares_core<br/>Parsers • InfraGraph • 5 Engines • Scoring • AutoFix • PDF"]
    end

    subgraph Data["Persistence & Full-Text Search"]
        PG[("Neon Postgres (Prod)<br/>SQLAlchemy ORM + tsvector GIN")]
        SQ[("SQLite (Local Dev)<br/>SQLAlchemy ORM + FTS5")]
    end

    UI <-->|"HTTPS JSON + Bearer JWT"| MW
    UI -.->|"Static Bundle Load"| SPA
    MW --> API
    API -->|"Org-scoped Repository"| PG
    API -->|"Org-scoped Repository"| SQ
    API -->|"Async Scan Dispatch"| POOL
    POOL --> CORE
    CORE -->|"Persist Findings, Scores, Reports"| PG
    CORE -->|"Persist Findings, Scores, Reports"| SQ
```

### 2. Deterministic Analysis & Remediation Pipeline

```mermaid
flowchart LR
    IN["Input IaC<br/>.json / .yaml / .yml / .tf<br/>(<= 10 MiB, Secret Guard)"] --> PARSE["Parsers<br/>json_parser • yaml_parser • terraform_parser"]
    PARSE --> GRAPH["GraphEngine<br/>Canonical InfraGraph (nx.DiGraph)"]

    GRAPH --> ZT["ZeroTrustEngine<br/>20 AST-sandboxed rules"]
    GRAPH --> QN["QuantumEngine<br/>QVI & HNDL exposure"]
    GRAPH --> AP["AttackPathEngine<br/>Public -> Sensitive paths"]
    GRAPH --> SC["SupplyChainEngine<br/>Container CVE match"]

    ZT & QN & AP & SC --> COMP["ComplianceEngine<br/>NIST (50) • DPDP (35) • RBI (25)"]
    ZT & QN & AP & SC & COMP --> SCORE["ScoringEngine<br/>Security Index (0-100) + Band"]
    GRAPH --> CONF["ConfidenceModel<br/>Parser tier (40%) + Completeness (60%)"]

    SCORE & CONF --> ADV["Advisory & AutoFix<br/>10 Tier-1 templates • What-If delta"]
    ADV --> RPT["ReportGenerator<br/>ReportLab PDF + SHA-256 + RSA-2048<br/>anchor_status = not_anchored"]
```

### 3. Authentication & Multi-Tenant Request Lifecycle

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
    API-->>SPA: Access JWT + Refresh JWT

    User->>SPA: Upload IaC or Run Bank Demo
    SPA->>API: POST /api/v1/validate (Bearer JWT)
    API->>DB: Create ScanSession (org_id, status=QUEUED)
    API-->>SPA: { scan_id, status, X-Request-ID }

    loop Poll Status (AbortController + Timeout)
        SPA->>API: GET /api/v1/scans/{scan_id}/status
        API->>Repo: Fetch WHERE id=scan_id AND org_id=user.org_id
        Note over API,Repo: Cross-tenant reads return 404 (no existence leak)
        API-->>SPA: { status, progress, current_stage }
    end
```

---

## Tech Stack

For the complete pinned dependency inventory and rationale, see [`docs/TECH_STACK.md`](docs/TECH_STACK.md).

### Frontend (`src/`, `package.json`)
- **Core:** React `18.3.1`, TypeScript `5.6.3`, Vite `6.3.5`, React Router `7.18.7`.
- **Styling & UI:** Tailwind CSS `4.1.12` (`src/styles/tailwind.css` shared token layer), Radix UI primitives, Lucide React `0.487.0`, `next-themes` `0.4.6`, Motion `12.23.24`, Sonner `2.0.3`, self-hosted Fontsource fonts (`Bricolage Grotesque`, `Instrument Sans`, `Instrument Serif`, `JetBrains Mono`).
- **Visualization:** Cytoscape.js `3.33.1` (2D interactive topology, zone filtering, attack-path isolation), Three.js `0.183.2` (3D topology view), Recharts `2.15.2` (score/trend charts).
- **Auth & E2E:** `@clerk/react` `6.22.1` (optional SSO alongside local JWT + disposable guest mode), Playwright `1.65.2`.

### Backend (`saas_platform/backend/`, `requirements.txt`)
- **API & Server:** Python `3.11+`, FastAPI `0.115.8`, Uvicorn `0.34.0`, Pydantic `2.14.4`, SlowAPI `0.1.9`, `python-multipart` `0.0.20`.
- **Auth & Crypto:** `passlib[argon2]` `1.7.4`, `argon2-cffi` `25.1.0`, `python-jose[cryptography]` `3.3.0`, `cryptography` `48.0.1` (RSA-2048/SHA-256), `clerk-backend-api` `6.0.1`.
- **Reporting:** ReportLab `5.1.3`.

### Core Engines (`quantum_ares_core/`)
- **Graph & Numerics:** NetworkX `3.6.1`, NumPy `2.4.6`, RapidFuzz `3.14.7`.
- **Parsers:** `json` stdlib, PyYAML `6.0.4` (`yaml.safe_load`), `python-hcl2` `8.2.0`.
- **Rule & Advisory Catalog:** The measured release catalog contains **20 rules** (`quantum_ares_core/rules/zt-rules-v1.0.json`, evaluated via an AST whitelist) and **10 templates** (`quantum_ares_core/advisory/tier1_rules.py` Tier-1 advisory catalog). Tier-2 ML retrieval (`requirements-ml.txt`) is optional and disabled by default (`ENABLE_ML=false`, 0 ML packages in core install).

### Persistence, Infrastructure & Quality
- **Databases:** Neon Serverless PostgreSQL (`psycopg2-binary` `2.9.10`, `tsvector` + GIN index) in production; SQLite (`FTS5` virtual table) for local development; SQLAlchemy `2.1.10` ORM.
- **Deployment & CI:** Vercel (`vercel.json`), Render (`render.yaml`, `Dockerfile`), Docker Compose (`docker-compose.yml`, `frontend.Dockerfile`, `nginx.conf`), GitHub Actions, Pytest `8.3.5` + `pytest-cov` `6.0.0`, and `scripts/verify.py` (`V01–V62`).

---

## Scoring & Confidence Formula

All scores are deterministic floats clamped to `[0.0, 100.0]` and rounded to 1 decimal place (`docs/SCORING.md`):

```text
SI = 0.35*ZT + 0.20*(100-QVI) + 0.25*AttackPath
     + 0.10*SupplyChain + 0.10*Compliance
```

- **Direction:** `ZT`, `AttackPath`, `SupplyChain`, `Compliance`, and `SI` are higher = safer; **`QVI` is risk-oriented** (higher = worse).
- **Color bands:** `green` (`>= 80.0`), `yellow` (`>= 60.0`), `orange` (`>= 40.0`), `red` (`< 40.0`).
- **Confidence:** `0.40 * parser_tier_score + 0.60 * completeness_score` (`HIGH >= 80.0`, `MEDIUM >= 50.0`, `LOW < 50.0`).

---

## Product Surface

### Public Routes

| Route | Purpose |
|---|---|
| `/` | Product landing page, value proposition, 90-second JudgeTour, Bank demo CTA |
| `/login` | Sign in, sign up, or disposable guest workspace access |
| `/invite/:token` | Organization invitation preview and acceptance |
| `/glossary` | Plain-language security terminology (`HNDL`, `ML-KEM`, `SBOM`, `blast radius`) |
| `/verify` | Public report hash/signature verification |
| `/methodology` | Scoring and analysis methodology |
| `/security` | Security controls and operational boundaries |
| `/limitations` | Known limitations and roadmap boundaries |

### Authenticated Dashboard Routes (`ProtectedLayout`)

| Route | Purpose |
|---|---|
| `/dashboard` | Security Index overview and recent validations |
| `/dashboard/history` | Validation history, full-text search, and session navigation |
| `/dashboard/upload` | Upload `.json`/`.yaml`/`.tf` or start a demo validation |
| `/dashboard/reports` | Signed report inventory and PDF downloads |
| `/dashboard/settings` | Workspace/account controls, invitations, and account deletion |
| `/scans/:id/:tab?` | Shareable scan deep links (`overview`, `graph`, `findings`, `quantum`, `autofix`, `compliance`, `report`) |

---

## API Contract

The canonical API is `/api/v1` (with `/api` kept as a compatibility layer); the generated schema snapshot is [`openapi.json`](openapi.json).

| Domain | Endpoints |
|---|---|
| **Health & Readiness** | `GET /api/v1/health`, `GET /ready` |
| **Authentication** | `POST /api/v1/auth/register` (`/signup`), `POST /api/v1/auth/login`, `/refresh`, `/clerk`, `/clerk/link`; `GET /api/v1/auth/me`; `DELETE /api/v1/auth/me` |
| **Invitations** | `GET /api/v1/invitations`, `POST /api/v1/invitations`, `DELETE /api/v1/invitations/{id}`, `GET /api/v1/invitations/preview/{token}`, `POST /api/v1/invitations/accept` |
| **Validation & Demo** | `POST /api/v1/validate`, `GET /api/v1/demo`, `POST /api/v1/demo/{scenario}` |
| **Scans & Findings** | `GET /api/v1/scans`, `GET /api/v1/scans/{id}/status`, `GET /api/v1/scans/{id}`, `GET /api/v1/scans/{id}/patches`, `GET /api/v1/scans/{id}/opinion`, `DELETE /api/v1/scans/{id}` |
| **Remediation & Chat** | `POST /api/v1/whatif`, `GET /api/v1/autofix` (`/autofix/fixes`), `POST /api/v1/autofix`, `POST /api/v1/chat` |
| **Reports & Verify** | `GET /api/v1/reports`, `POST /api/v1/reports`, `GET /api/v1/reports/{id}/download`, `POST /api/v1/reports/verify`, `POST /api/v1/verify`, `GET /api/v1/reports/public-key`, `GET /api/v1/reports/public-verify/{id}` |

Authenticated resources are organization-scoped. Cross-tenant reads return `404` rather than disclosing existence. Every response carries an `X-Request-ID` header for support correlation.

---

## Repository Structure

```text
.
├── quantum_ares_core/          # Parsers, InfraGraph, 5 deterministic engines, scoring, AutoFix, PDF
│   ├── advisory/               # Tier-1 (10 templates) & optional Tier-2 semantic advisory
│   ├── autofix/                # Non-mutating what-if & remediation projection engine
│   ├── compliance/             # NIST (50), DPDP (35), RBI (25) control mapper
│   ├── confidence/             # Parser-tier + graph-completeness confidence model
│   ├── data/                   # Bundled NVD snapshot & reference datasets
│   ├── engines/                # zero_trust, quantum, attack_path, supply_chain, scoring, report
│   ├── graph/                  # GraphEngine & Pydantic InfraGraph models
│   ├── parsers/                # JSON, YAML (safe_load), and Terraform (HCL2) parsers
│   ├── pipeline/               # End-to-end deterministic pipeline runner
│   └── rules/                  # zt-rules-v1.0.json (20 declarative Zero-Trust rules)
├── saas_platform/backend/      # FastAPI application, auth, DB repositories, async workers
│   ├── api/                    # /api/v1 & /api routes, schemas, status payloads
│   ├── auth/                   # JWT, Argon2, Clerk verification
│   ├── db/                     # SQLAlchemy models, guarded migrations, FTS5/tsvector search
│   ├── demo/                   # Bank, Hospital, Government demo loaders
│   ├── security/               # Upload guard, secret literal scanner, trusted proxy checks
│   └── tasks/                  # Bounded ThreadPoolExecutor & stale scan reaper
├── src/                        # React + TypeScript frontend
│   ├── app/                    # Pages, dashboard tabs, graph visualizers, auth hooks, router
│   ├── design/                 # Reusable UI design primitives (Controls, Feedback, Score, Surface)
│   ├── lib/                    # API helpers and theme color utilities
│   ├── services/               # Typed API, auth, and scan client services
│   ├── styles/                 # Shared CSS design tokens & Tailwind v4 entry
│   └── types/                  # TypeScript API response/request contracts
├── tests/                      # Unit, security, API contract, explainability, and Playwright E2E tests
├── scripts/                    # Verification matrix (verify.py), claims, smoke, SBOM, a11y checks
├── docs/                       # Architecture, tech stack, contracts, evidence, deploy, security
├── Dockerfile                  # Backend container image
├── frontend.Dockerfile         # Nginx-served frontend container image
├── docker-compose.yml          # Local Postgres 16 + FastAPI + Nginx stack
├── render.yaml                 # Render backend & static service manifest
├── vercel.json                 # Vercel SPA rewrite & security headers
└── openapi.json                # Generated OpenAPI contract snapshot
```

---

## Local Development & Verification

### Prerequisites

- Python `3.11+`
- Node.js `20+` and `npm`
- Git
- Optional: Docker Desktop for `docker compose up`

### Install

```powershell
py -3.11 -m venv .venv311
.\.venv311\Scripts\python.exe -m pip install -r requirements.txt
npm ci
```

### Start Locally

Run the backend and frontend in separate terminals:

```powershell
$env:CORS_ORIGINS='http://127.0.0.1:5173'
.\.venv311\Scripts\python.exe -m uvicorn saas_platform.backend.main:app --host 127.0.0.1 --port 8000

$env:VITE_API_URL='http://127.0.0.1:8000'
npm run dev:frontend -- --host 127.0.0.1 --port 5173
```

Or start both concurrently:

```powershell
npm run dev
```

Default local URLs:
- **Frontend:** `http://127.0.0.1:5173`
- **Backend API:** `http://127.0.0.1:8000`
- **Interactive API Docs:** `http://127.0.0.1:8000/docs`

### Verification Commands

```powershell
npm run typecheck
npm run build
.\.venv311\Scripts\python.exe -m pytest -q
.\.venv311\Scripts\python.exe scripts\verify.py
```

Full end-to-end smoke flow (Git Bash, with both services running):

```bash
PYTHON_BIN=/c/Users/<you>/.../.venv311/Scripts/python.exe \
  scripts/smoke.sh \
  http://127.0.0.1:8000/api/v1 \
  http://127.0.0.1:5173
```

---

## Configuration & Deployment

Read [`docs/ENV.md`](docs/ENV.md) for the complete environment variable contract and [`docs/DEPLOY.md`](docs/DEPLOY.md) for Neon, Render, Vercel, smoke, and rollback procedures.

Production requires `ENV=production`, `SECRET_KEY`, `DATABASE_URL`, exact `CORS_ORIGINS`, and a durable `REPORT_SIGNING_KEY`. Configure Vercel `VITE_API_URL` with the backend origin without `/api/v1`. Never commit `.env.local`, `.neon`, tokens, report bodies, or connection strings.

---

## Security Boundaries & Limitations

- **Upload & secret guard:** Uploads are allowlisted and capped at `10 MiB`; credential-like literals are rejected before parsing without echoing matched values.
- **Sandboxed rules:** Rule evaluation uses an AST whitelist; imports, calls, dunder access, and private traversal are rejected.
- **Report signing & anchoring:** Reports are SHA-256 hashed and RSA-2048 signed. Development may use ephemeral keys; production requires a durable `REPORT_SIGNING_KEY`. Reports that are not anchored are explicitly labeled `not_anchored`.
- **Guest workspace:** Guest access creates a disposable normal account; it is not an anonymous security boundary and must not receive confidential infrastructure.
- **Browser token trade-off:** Storing JWTs in browser storage carries an XSS trade-off; CSP and dependency checks reduce exposure but do not remove it.
- **Roadmap items:** Blockchain anchoring, Neo4j/TimescaleDB scale-out, air-gap bundles, and Tier-2 ML retrieval remain roadmap items unless explicitly configured.

See [`docs/SECURITY.md`](docs/SECURITY.md) for the full threat model and residual risk register.

---

## Project Documentation

- [`docs/README.md`](docs/README.md) — organized documentation hub indexing all guides, audits, and evidence.
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — system, pipeline, and auth Mermaid diagrams + component breakdown.
- [`docs/TECH_STACK.md`](docs/TECH_STACK.md) — full pinned dependency inventory across all layers.
- [`docs/BENCHMARK_REPORT.md`](docs/BENCHMARK_REPORT.md) — pipeline profiling, optimizations, and variance metrics.
- [`docs/CLAIMS.md`](docs/CLAIMS.md) — auto-generated measured rules, templates, coverage, fixtures, and benchmarks.
- [`docs/EVIDENCE.md`](docs/EVIDENCE.md) — recorded verification matrix output (`V01–V62`).
- [`docs/SCORING.md`](docs/SCORING.md) — Security Index, QVI, and Confidence formulas.
- [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md) — generated `/api/v1` contract notes.
- [`docs/ENV.md`](docs/ENV.md) & [`docs/DEPLOY.md`](docs/DEPLOY.md) — environment variables and deployment runbooks.
- [`docs/SECURITY.md`](docs/SECURITY.md) — threat model, trust boundaries, and limitations.
- [`docs/QUANTUM-ARES-INTEGRATION-ROADMAP.md`](docs/QUANTUM-ARES-INTEGRATION-ROADMAP.md) — phased reliability and product roadmap.
- [`DESIGN.md`](DESIGN.md) & [`docs/CODEMAP.md`](docs/CODEMAP.md) — UI tokens, visual direction, and frontend codemap.
- [`CONTRIBUTING.md`](CONTRIBUTING.md) — development and reporting guidelines.

---

## Delivery Status

The repository is a verified local release candidate with API-backed flows, `84%` test coverage, and 62 automated verification checks. Production readiness still depends on live Neon/Render verification, durable signing keys, `gitleaks` availability, and live smoke evidence.
