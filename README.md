# QUANTUM-ARES

> **Architecture is the new perimeter.**

QUANTUM-ARES is an infrastructure assurance platform for validating JSON,
YAML, and Terraform before deployment. It turns infrastructure-as-code into a
canonical graph, evaluates that graph with deterministic security engines, and
returns explainable findings, a 0–100 Security Index, remediation simulations,
and signed evidence that can be independently verified.

This repository contains the current full-stack release candidate: a React +
Vite interface, a FastAPI + SQLAlchemy backend, deterministic analysis engines,
local/Postgres persistence, signed PDF reporting, CI, and deployment manifests.

## Live deployments

- **Frontend (Vercel):** https://quantum-ares-l7au.vercel.app
- **Backend API (Render):** https://quantum-ares-api.onrender.com (health: https://quantum-ares-api.onrender.com/api/v1/health)

## What the product does

1. **Ingests infrastructure** — accepts `.json`, `.yaml`, `.yml`, and `.tf`
   documents with a 10 MiB upload limit.
2. **Builds one graph** — normalizes resources, relationships, trust
   boundaries, and evidence into a shared `InfraGraph` model.
3. **Runs five engines** — Zero-Trust, Quantum Risk/QVI/HNDL, Attack Path,
   Supply Chain/SBOM, and NIST/DPDP/RBI compliance analysis.
4. **Explains the score** — calculates a Security Index from the documented
   weighted engine dimensions rather than presenting an opaque model output.
5. **Simulates remediation** — AutoFix and what-if flows project a safe change
   without mutating the stored scan.
6. **Produces evidence** — generates RSA-signed PDF reports, exposes a public
   verification flow, and labels unsupported anchoring claims explicitly.

The current score formula is:

```text
SI = 0.35*ZT + 0.20*(100-QVI) + 0.25*AttackPath
     + 0.10*SupplyChain + 0.10*Compliance
```

QVI is risk-oriented, so a higher QVI value increases risk. Scoring bands and
thresholds are defined in [`docs/SCORING.md`](docs/SCORING.md).

## Product surface

### Public routes

| Route | Purpose |
|---|---|
| `/` | Product landing page, value proposition, Bank demo entry point |
| `/login` | Sign in, sign up, or disposable guest access |
| `/glossary` | Plain-language security terminology |
| `/verify` | Public report hash/signature verification |
| `/methodology` | Scoring and analysis methodology |
| `/security` | Security controls and operational boundaries |
| `/limitations` | Known limitations and roadmap boundaries |

### Authenticated dashboard

| Route | Purpose |
|---|---|
| `/dashboard` | Security Index overview and recent validations |
| `/dashboard/history` | Validation history and session navigation |
| `/dashboard/upload` | Upload or start a demo validation |
| `/dashboard/reports` | Signed report inventory and downloads |
| `/dashboard/settings` | Workspace/account controls |
| `/scans/:id/:tab?` | Shareable scan deep links |

## Architecture

```mermaid
flowchart LR
  U[JSON / YAML / Terraform] --> P[Parsers + InfraGraph]
  P --> E[Five deterministic engines]
  E --> S[Scoring + confidence]
  S --> W[AutoFix what-if]
  W --> R[Signed PDF + public verify]
  UI[React / Vite] --> API[FastAPI /api/v1]
  API --> DB[SQLite local or Neon Postgres]
  API --> P
```

### Frontend

- React 18, TypeScript, Vite, React Router, Radix primitives, Tailwind CSS
  v4, Lucide icons, Recharts, Cytoscape, and Three.js.
- `src/styles/tailwind.css` is the shared visual token layer for surfaces,
  text, borders, status colors, focus rings, gradients, and theme modes.
- The public landing page uses a restrained navy/blue/cyan visual language;
  the dashboard uses the same tokens for cards, tables, controls, graphs, and
  report surfaces.
- Theme state is persisted in local storage and supports light/dark modes.
- The UI includes reduced-motion handling, visible keyboard focus, responsive
  navigation, backend health status, error boundaries, and a disposable guest
  demo path.

### Backend

- `saas_platform/backend` exposes FastAPI routes under `/api/v1` and keeps the
  older `/api` surface as a compatibility layer.
- SQLAlchemy repositories enforce organization-scoped reads and writes.
- Auth uses Argon2 password hashes, access/refresh JWTs, expiry/type checks,
  refresh handling, CORS, rate limits, upload bounds, and security headers.
- Background processing persists session state, engine results, findings,
  AutoFix projections, reports, and verification metadata.

### Core engines

The `quantum_ares_core` package contains parsers, graph construction,
deterministic engines, scoring, confidence, AutoFix, advisory templates,
compliance checks, and report support. Tier-2 ML retrieval is optional and is
disabled by default in the core install. The measured release catalog contains
20 rules and 10 templates: the Zero-Trust rule set and Tier-1 advisory catalog.

## Repository structure

```text
.
├── quantum_ares_core/          # Parsers, graph model, engines, scoring
├── saas_platform/backend/      # FastAPI routes, auth, DB, workers
├── src/app/                    # React pages, dashboard, results, UI parts
├── src/styles/                 # Theme tokens, Tailwind entry, global CSS
├── tests/                      # Python unit, security, contract, E2E tests
├── scripts/                    # Verification, smoke, mutation, SBOM helpers
├── docs/                       # Contracts, evidence, deployment, security
├── Dockerfile                  # Backend/container deployment shape
├── docker-compose.yml          # Local service composition
├── render.yaml                 # Render service configuration
├── vercel.json                 # Vite SPA rewrite and headers
└── openapi.json                # Generated API contract snapshot
```

## Local development

### Prerequisites

- Python 3.11+
- Node.js 20+ and npm
- Git
- Optional: Docker Desktop for the composed local stack

### Install

```powershell
py -3.11 -m venv .venv311
.\.venv311\Scripts\python.exe -m pip install -r requirements.txt
npm ci
```

### Start locally

Run the backend and frontend in separate terminals:

```powershell
$env:CORS_ORIGINS='http://127.0.0.1:5173'
.\.venv311\Scripts\python.exe -m uvicorn saas_platform.backend.main:app --host 127.0.0.1 --port 8000

$env:VITE_API_URL='http://127.0.0.1:8000'
npm run dev:frontend -- --host 127.0.0.1 --port 5173
```

Or start both through the project script:

```powershell
npm run dev
```

The default local URLs are:

- Frontend: `http://127.0.0.1:5173`
- API: `http://127.0.0.1:8000`
- API docs: `http://127.0.0.1:8000/api/docs`

### Verification commands

```powershell
npm run typecheck
npm run build
.\.venv311\Scripts\python.exe -m pytest -q
.\.venv311\Scripts\python.exe scripts\verify.py
```

The complete smoke flow can be run from Git Bash after both services are up:

```bash
PYTHON_BIN=/c/Users/<you>/.../.venv311/Scripts/python.exe \
  scripts/smoke.sh \
  http://127.0.0.1:8000/api/v1 \
  http://127.0.0.1:5173
```

The smoke flow covers disposable registration, login, refresh, Bank demo
processing, polling, scan details, what-if, signed PDF creation and
verification, CORS, and SPA routes. It does not print tokens or report bodies.

## API contract

The canonical API is `/api/v1`; the generated snapshot is
[`openapi.json`](openapi.json). Key endpoints include:

| Capability | Endpoint |
|---|---|
| Health/readiness | `GET /api/v1/health`, `GET /ready` |
| Authentication | `POST /api/v1/auth/register`, `/login`, `/refresh`; `GET /auth/me` |
| Validation | `POST /api/v1/validate`, `POST /api/v1/demo/{scenario}` |
| Scan lifecycle | `GET /api/v1/scans`, `/scans/{id}`, `/scans/{id}/status` |
| Findings/remediation | `/scans/{id}/patches`, `/scans/{id}/opinion`, `/whatif`, `/autofix` |
| Reports | `/reports`, `/reports/{id}/download`, `/reports/verify`, `/reports/public-verify/{id}` |

Authenticated resources are organization-scoped. Cross-tenant reads return
404 rather than disclosing whether another organization owns a resource.
Every response includes an `X-Request-ID` for support correlation.

## Configuration and deployment

Read [`docs/ENV.md`](docs/ENV.md) for the complete variable contract and
[`docs/DEPLOY.md`](docs/DEPLOY.md) for Neon, Render, Vercel, smoke, and
rollback procedures.

Production requires `ENV=production`, `SECRET_KEY`, `DATABASE_URL`, exact
`CORS_ORIGINS`, and a durable `REPORT_SIGNING_KEY`. Configure Vercel
`VITE_API_URL` with the backend origin without `/api/v1`. Never commit secrets,
tokens, report bodies, or connection strings.

## Security boundaries and limitations

- Uploads are allowlisted and capped at 10 MiB; credential-like literals are
  rejected before parsing.
- Rule evaluation uses an AST whitelist; imports, calls, dunder access, and
  private traversal are rejected.
- Reports are SHA-256 hashed and RSA-signed. Development may use ephemeral
  keys; production requires a durable signing key for restart-safe verification.
- Reports that are not anchored are explicitly labeled `not_anchored`; the
  release does not imply blockchain anchoring where it is not configured.
- Guest access creates a disposable normal account; it is not an anonymous
  security boundary and must not receive confidential infrastructure.
- Browser token storage carries an XSS trade-off; CSP and dependency checks
  reduce exposure but do not remove it.
- Blockchain anchoring, Neo4j/TimescaleDB scale-out, air-gap bundles, and
  Tier-2 ML retrieval remain roadmap items unless explicitly configured.

See [`docs/SECURITY.md`](docs/SECURITY.md) for the threat model and residual
risk register.

## Project documentation

- [`docs/README.md`](docs/README.md) — organized documentation hub indexing architecture, API, security, benchmarks, deployment, and audits.
- [`docs/BENCHMARK_REPORT.md`](docs/BENCHMARK_REPORT.md) — detailed pipeline profiling, optimization analysis, before/after timings, and variance metrics.
- [`DESIGN.md`](DESIGN.md) — interface direction, tokens, typography, interaction rules, and responsive review notes.
- [`docs/UI-REVAMP-STRATEGY.md`](docs/UI-REVAMP-STRATEGY.md) — the revamp thesis, workstreams, implementation rules, and verification matrix.
- [`docs/CODEMAP.md`](docs/CODEMAP.md) — the frontend tree, route/component map, U0 baseline metrics, import evidence, and refactor seams.
- [`docs/PROJECT-COMPLETE-STATE.md`](docs/PROJECT-COMPLETE-STATE.md) — the detailed component map, runtime conditions, verification evidence, Git state, and remaining limitations.
- [`docs/PROJECT_STATUS_AND_COMPARISON.md`](docs/PROJECT_STATUS_AND_COMPARISON.md) — workspace audit and group comparison.
- [`docs/PROGRESS.md`](docs/PROGRESS.md) — goal-by-goal delivery evidence and risks.
- [`docs/EVIDENCE.md`](docs/EVIDENCE.md) — recorded verification output.
- [`docs/CLAIMS.md`](docs/CLAIMS.md) — measured rules, templates, coverage, fixtures, and benchmarks.
- [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md) — current generated contract notes.
- [`docs/QUANTUM-ARES-BACKEND-API-CONTRACT.md`](docs/QUANTUM-ARES-BACKEND-API-CONTRACT.md) — compatibility target and migration rule.
- [`docs/QUANTUM-ARES-INTEGRATION-ROADMAP.md`](docs/QUANTUM-ARES-INTEGRATION-ROADMAP.md) — phased reliability and product roadmap.
- [`docs/METHODOLOGY.md`](docs/METHODOLOGY.md) — score and evidence methodology.
- [`CONTRIBUTING.md`](CONTRIBUTING.md) — development and reporting guidelines.

## Delivery status

The repository is a credible local release candidate with real API-backed
flows and verification coverage. A production-ready deployment still depends
on live Neon/Render configuration, durable signing keys, gitleaks availability,
and live smoke verification. Treat local test evidence and deployment evidence
as separate claims.
