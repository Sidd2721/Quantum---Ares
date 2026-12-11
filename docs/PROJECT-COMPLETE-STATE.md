# QUANTUM-ARES — Complete Project State

> **Snapshot:** 2026-12-12 (Asia/Calcutta)  
> **Purpose:** A detailed, evidence-backed description of the repository, its components, runtime conditions, verification state, Git history, and remaining production work.

This document is the current operational map of the repository. It describes what exists in the checked-out code, what has been verified locally, what is running now, and which conditions still prevent a production-ready claim. It is intentionally more explicit than the product README so that a contributor can understand the complete system before changing it.

## 1. Executive summary

QUANTUM-ARES is a full-stack infrastructure-assurance application. Users upload JSON, YAML, or Terraform infrastructure definitions. The backend parses the input into a canonical infrastructure graph, runs deterministic security and compliance engines, stores an explainable result, and can generate a signed PDF report. The React frontend exposes the public product surface, authentication, upload workflow, scan history, result visualizations, remediation projections, and report verification.

The repository is currently a strong local release candidate:

- The frontend is React 18 + TypeScript + Vite and contains public pages, an authenticated dashboard, results panels, reusable UI primitives, responsive layouts, and light/dark theme support.
- The backend is FastAPI + SQLAlchemy with JWT authentication, organization-scoped persistence, scan processing, report generation, health/readiness endpoints, security middleware, and a compatibility API surface.
- The core package contains parsers, graph construction, five analysis dimensions, scoring, confidence, advisory text, AutoFix projections, compliance mapping, and report support.
- Local backend health, type checking, production build, Python tests, and the complete shell smoke flow have passed in this workspace.
- `main` and `finish/quantum-ares` currently point to the same pushed commit, and pull request #19 is merged.
- The repository history currently contains zero exact `AI Agent <agent@quantum-ares.local>` author records on `origin/main`. GitHub’s contribution activity may still display older immutable pull-request activity separately from the current branch log.
- Production readiness is not yet proven. It still depends on a real PostgreSQL/Neon database, durable secrets and report-signing keys, exact production CORS, live deployment checks, and a clean environment using the supported Python version.

## 2. Current status at a glance

| Area | Current condition | Evidence / interpretation |
|---|---|---|
| Repository | Clean local working tree at snapshot time | `git status -sb` reported `main...origin/main` with no file changes before this documentation commit |
| Current commit | `9927826d7e955ee713eeb1690fdf07fc47573aa9` | `chore(repo): stop tracking generated Python bytecode` |
| Branches | `main` and `finish/quantum-ares` point to the same commit | Both local branches and both remote refs were aligned at the snapshot |
| Remote history | 113 commits before this report | This documentation change will add one new commit |
| Commit identity | `Av27 (Avadut) <avadutsakpal6428@gmail.com>` | Current and new commits use the account-holder identity configured for the repository |
| Exact legacy AI author records | 0 on `origin/main` | Checked with `git log origin/main --format='%an|%ae'` |
| Pull request #19 | Merged | Base `main`, head `finish/quantum-ares`, merged 2026-12-11 20:39 UTC |
| Frontend source | Present and buildable | React/Vite source under `src/`; `npm run typecheck` and `npm run build` passed |
| Frontend local server | Running on `http://127.0.0.1:5174` for the current verification session | Started with `VITE_API_URL=http://127.0.0.1:8000` |
| Backend local server | Running on `http://127.0.0.1:8000` for the current verification session | FastAPI/Uvicorn health check returned HTTP 200 |
| Database | Local SQLite | Default `sqlite:///./quantum_ares.db`; health reported `db=ok` |
| Full-text search | Available locally | Health reported `fts=ok`; SQLite FTS5 is used when available |
| ML | Disabled by default | Health reported `ml_enabled=false`; optional Tier-2 retrieval is not required for the deterministic path |
| Reports | Locally functional with an ephemeral development key | Smoke test created and verified a report; production requires a durable signing key |
| Render | Not run in this pass | No Render deployment task was executed, as requested |

The new report itself is documentation only; it does not change application behavior.

## 3. System architecture

```mermaid
flowchart LR
    B[Browser / React + Vite] -->|JWT or guest session| A[FastAPI /api/v1]
    A --> AUTH[Auth + org middleware]
    A --> DB[(SQLite local / PostgreSQL production)]
    A --> JOB[Background scan task]
    JOB --> PARSE[JSON / YAML / Terraform parsers]
    PARSE --> GRAPH[Canonical InfraGraph]
    GRAPH --> ZT[Zero-Trust rules]
    GRAPH --> Q[Quantum risk / HNDL]
    GRAPH --> AP[Attack-path analysis]
    GRAPH --> SC[Supply-chain / SBOM]
    GRAPH --> COMP[NIST / DPDP / RBI mapping]
    ZT --> SCORE[Weighted score + confidence]
    Q --> SCORE
    AP --> SCORE
    SC --> SCORE
    COMP --> SCORE
    SCORE --> FIND[Findings + evidence + advisories]
    FIND --> FIX[AutoFix / what-if projection]
    FIND --> REPORT[RSA-signed PDF report]
    REPORT --> VERIFY[Public hash/signature verification]
    DB --> B
    FIND --> B
```

### End-to-end data flow

1. The user opens a public or authenticated React route.
2. `src/services/api.ts` chooses the backend origin from `VITE_API_URL`; if it is absent, it falls back to the current browser origin.
3. The user signs in, creates a disposable demo account, or submits an authenticated upload.
4. FastAPI validates the request, checks upload type and size, rejects credential-like literals, and creates an organization-scoped session.
5. The background worker loads the input and selects the JSON, YAML, or Terraform parser.
6. The parser normalizes resources, relationships, trust boundaries, and evidence into `InfraGraph`.
7. The deterministic engines evaluate the graph and produce dimension scores, violations, evidence, and recommended fixes.
8. The scoring layer calculates the Security Index and confidence information.
9. The repository persists session progress, current stage, engine outputs, findings, and report metadata.
10. The frontend polls the scan status, then loads the detail payload and renders the result tabs.
11. AutoFix and what-if flows project score changes without mutating the stored scan.
12. Report creation produces a SHA-256 digest and RSA-signed PDF metadata; the public verification route checks the report signature/hash contract.

## 4. Frontend components

### 4.1 Application shell and lifecycle

| Component | Location | Responsibility | Current condition |
|---|---|---|---|
| Browser entry | `src/main.tsx` | Mounts the React application and global providers | Present and included in the production build |
| Root application | `src/app/App.tsx` | Composes theme, auth, routing, error boundary, and network status behavior | Present; the root boundary prevents one component error from blanking the entire app |
| Router | `src/app/routes.tsx` | Maps public and protected URLs to pages | Present; protected routes redirect unauthenticated users to login |
| Header | `src/app/components/layout/Header.tsx` | Product navigation, theme toggle, auth state, backend health indicator | Uses `useBackendHealth` and shared design tokens |
| Sidebar | `src/app/components/layout/Sidebar.tsx` | Dashboard navigation and responsive collapse behavior | Present for authenticated workspace routes |
| Theme provider | `src/app/hooks/useTheme.ts` | Persists light/dark preference and applies theme class | Present; theme uses local storage and CSS variables |
| Auth provider/hook | `src/app/hooks/useAuth.ts` | Stores auth state, login/signup/guest flow, logout, and expiry handling | Present; token storage is centralized through `authStorage` |
| Error boundary | `src/app/components/ErrorBoundary.tsx` | Shows a recoverable UI when a render error occurs | Present |
| Network status | `src/app/components/NetworkStatus.tsx` | Shows a browser-offline banner when the browser reports no network | Present |

### 4.2 Public pages

| Route | Component | What it provides | Condition |
|---|---|---|---|
| `/` | `HomePage.tsx` | Product positioning, Security Index explanation, four assurance pillars, Bank demo entry point, tour CTA, and responsive landing sections | Renders successfully in the local browser. The terminal API is healthy; an isolated in-app browser observed the intentional “Offline sample” fallback, so this distinction is recorded rather than hidden |
| `/login` | `LoginPage.tsx` | Sign in, sign up, disposable guest access, and demo query handling | Uses the real auth service when the API is reachable |
| `/glossary` | `GlossaryPage.tsx` | Plain-language explanations of security and infrastructure terminology | Static content page |
| `/methodology` | `TrustDocsPage.tsx` | Score construction, analysis method, and evidence boundaries | Static trust documentation |
| `/security` | `TrustDocsPage.tsx` | Security controls and operational boundaries | Static trust documentation |
| `/limitations` | `TrustDocsPage.tsx` | Known limitations, unsupported claims, and roadmap boundaries | Static trust documentation |
| `/verify` | `ReportVerifyPage.tsx` | Public report identifier/hash verification experience | Renders without authentication; verification requires a valid report identifier |
| `*` | `NotFoundPage.tsx` | Branded not-found experience with safe navigation back to the product | Present |

### 4.3 Authenticated workspace

| Route / component | Responsibility | Key data |
|---|---|---|
| `DashboardPage.tsx` | Protected dashboard shell and tab outlet | Authenticated user/session context |
| `OverviewTab.tsx` | Security Index summary, recent validations, KPI cards, and next actions | Scan list and aggregate display data |
| `HistoryTab.tsx` | Searchable/paginated validation history and deep-link navigation | `GET /scans` |
| `UploadTab.tsx` | Upload JSON/YAML/Terraform or start a supported demo scenario | `POST /validate` or demo queue flow |
| `ReportsTab.tsx` | Report inventory, creation, download, and verification actions | `GET /reports`, report endpoints |
| `SettingsPage.tsx` | Workspace/account preferences and user-facing configuration surface | Auth/user context; it does not expose secrets |
| `ScanDeepLinkPage.tsx` | Shareable scan route at `/scans/:id/:tab?` and `/dashboard/scans/:id/:tab?` | Scan status/detail and selected result tab |

### 4.4 Results components

| Component | Purpose | Current condition |
|---|---|---|
| `ValidationResults.tsx` | Result composition and severity summary | Updated in the premium UI pass and typechecks |
| `ScoreDashboard.tsx` | Security Index and dimension score presentation | Uses shared score/color semantics |
| `GraphView.tsx` | 2D topology/relationship graph | Uses Cytoscape-backed visual data |
| `ThreeDGraph.tsx` | Optional 3D topology exploration | Uses Three.js; should be treated as a richer visualization, not a separate source of truth |
| `ViolationPanel.tsx` | Finding list, severity, evidence, and remediation context | Driven by API finding data |
| `QuantumPanel.tsx` | Quantum risk/HNDL explanation | Presents QVI/HNDL evidence and migration guidance |
| `CompliancePanel.tsx` | NIST/DPDP/RBI control mapping | Presents control coverage and gaps |
| `AutoFixPanel.tsx` | Selectable remediation projections and what-if deltas | Projection path is designed not to mutate the stored scan |
| `ChatInterface.tsx` | Contextual assistant surface for scan interpretation | Uses the chat hook and backend contract where configured |

### 4.5 Hooks

| Hook | Role |
|---|---|
| `useAuth` | Authenticated user, guest mode, signup/login/logout, token-expiry event handling |
| `useBackendHealth` | Polls `/api/v1/health` and exposes checking/online/degraded/offline state |
| `useChat` | Scan-context assistant state and request lifecycle |
| `useGraphContext` | Shared graph selection/filter state for result visualizations |
| `useScanPolling` | Polls a queued scan until complete/failed and exposes progress |
| `useSessions` | Loads and manages scan/session lists |
| `useTheme` | Theme persistence and theme switching |
| `useWebSocket` | Optional realtime connection abstraction; the primary verified scan path remains HTTP polling |

### 4.6 Services and client contract

`src/services/api.ts` is the common request layer. It provides:

- `API_BASE_URL = <origin>/api/v1` where `<origin>` is `VITE_API_URL` without a trailing slash or `/api/v1` suffix.
- A 15-second request timeout.
- GET retries with bounded backoff.
- Access-token injection and one refresh attempt after a 401.
- Response parsing into `ApiError` with status/code/details/offline information.
- Local-storage keys `qa_token`, `qa_refresh_token`, `qa_user`, and `qa_guest_mode`.
- Explicit clearing of current and legacy token keys on logout/session expiry.

`src/services/auth.service.ts` owns auth endpoint calls. `src/services/scan.service.ts` owns health, validation, scan lifecycle, findings, AutoFix/what-if, reports, and report verification calls. `src/types/api.types.ts` keeps the frontend contract typed, while `openapi.json` is the checked-in generated contract snapshot.

### 4.7 UI primitives, styles, and assets

`src/app/components/ui/` contains Radix-style primitives for buttons, cards, dialogs, menus, tabs, tables, forms, tooltips, progress indicators, sheets, drawers, and related controls. These are the building blocks used by the public and authenticated surfaces.

The visual system is split into:

- `src/styles/tailwind.css` — shared Tailwind v4 token and utility layer.
- `src/styles/theme.css` — CSS variable themes for light/dark surfaces, ink, navigation, accent, status, borders, radii, and shadows.
- `src/styles/index.css` — global reset, layout helpers, glass/liquid surfaces, focus states, scrollbars, reduced motion, responsive rules, and reusable QA classes such as `qa-panel`, `qa-kpi-card`, `qa-primary-action`, and `qa-page`.
- `src/styles/fonts.css` — Manrope for readable UI copy and Space Grotesk for display/technical hierarchy.
- `src/app/data/glossary.ts` and `src/app/data/scoring.ts` — frontend explanatory/scoring display data.
- `src/assets/logo.png` and public assets — branding/static assets.

The current design direction is documented in [`DESIGN.md`](../DESIGN.md) and [`UI-REVAMP-STRATEGY.md`](UI-REVAMP-STRATEGY.md). The implementation uses deep ink/navy surfaces, electric blue/cyan/mint accents, violet support color, glass borders, restrained gradients, visible focus rings, hover lift, responsive behavior, and reduced-motion fallbacks. Color should continue to communicate meaning: success, warning, danger, and neutral states must not be replaced by decorative gradients.

## 5. Backend components

### 5.1 Application entry and API routing

| Component | Location | Responsibility |
|---|---|---|
| FastAPI application | `saas_platform/backend/main.py` | Creates the app, lifespan, middleware, security headers, CORS, health/readiness routes, and router registration |
| Canonical v1 router | `saas_platform/backend/api/v1.py` | Versioned API composition and route inclusion |
| Route handlers | `saas_platform/backend/api/routes.py` | Auth, validation, scans, findings, AutoFix/what-if, reports, and public verification behavior |
| Schemas | `saas_platform/backend/api/schemas.py` | Pydantic request/response models and API validation |
| Status helpers | `saas_platform/backend/api/status.py` | Status/progress normalization and response helpers |
| Compatibility `/api` surface | Backend route inclusion | Older clients can continue using the compatibility surface while `/api/v1` remains canonical |

### 5.2 Authentication and tenancy

`saas_platform/backend/auth/jwt_auth.py` implements Argon2 password hashing and access/refresh JWT behavior. Tokens have type and expiry checks. Refresh tokens are exchanged for new access tokens; a refresh failure clears the client session.

`saas_platform/backend/auth/org_middleware.py` carries organization identity through requests. Repository reads and writes are organization-scoped. Cross-tenant resource reads intentionally return a not-found style result rather than confirming that another organization owns a resource.

Guest/demo access creates a disposable normal account. It is a convenience path, not an anonymous security boundary, and confidential infrastructure must not be uploaded to it.

### 5.3 Database and repository

| File | Responsibility |
|---|---|
| `db/database.py` | SQLAlchemy engine/session setup, database URL normalization, table creation, guarded migrations, and SQLite/PostgreSQL full-text setup |
| `db/models.py` | ORM models for users, organizations, sessions, findings, reports, and related persisted state |
| `db/repository.py` | Organization-scoped persistence/query operations |
| `db/schema.sql` | SQL reference/schema support |

Database behavior:

- If `DATABASE_URL` is not set, local development uses `sqlite:///./quantum_ares.db`.
- Postgres URLs are normalized to the `postgresql+psycopg2` SQLAlchemy driver.
- Startup creates tables and applies guarded additions for scan progress/current stage/error/start time fields.
- SQLite uses FTS5 when available; PostgreSQL can use its text-search path.
- Local health currently reports `db=ok` and `fts=ok`.
- Local SQLite files are runtime artifacts and are ignored; they are not deployment data.

### 5.4 Background processing

`saas_platform/backend/tasks/background.py` and `tasks/engine_tasks.py` execute scan processing and maintain session status. The lifecycle is normally `pending → running → complete` or `failed`. The API persists progress so the frontend can poll rather than relying on a long-running request.

### 5.5 Security middleware and input controls

`saas_platform/backend/security/input_guard.py` applies input safety checks. The current boundary includes:

- Allowed infrastructure file formats: JSON, YAML/YML, and Terraform.
- Upload limit: 10 MiB.
- Rejection of credential-like literals before deeper parsing.
- CORS configured from `CORS_ORIGINS`; local verification explicitly allowed `http://127.0.0.1:5174` and `http://127.0.0.1:5173`.
- Security headers and request identifiers.
- Rate limiting via `slowapi` where configured.
- Production-mode requirements for secret keys, database URL, exact CORS, and durable report signing material.

## 6. Core analysis package

The `quantum_ares_core/` package is the domain layer. It should remain independent from presentation concerns so the CLI, API, tests, and future workers can share the same analysis behavior.

### 6.1 Pipeline and parsers

| Area | Files | Function |
|---|---|---|
| Pipeline | `pipeline/runner.py` | Orchestrates parse, graph, engines, scoring, findings, and report-ready output |
| JSON | `parsers/json_parser.py` | Parses JSON infrastructure documents |
| YAML | `parsers/yaml_parser.py` | Parses YAML/YML infrastructure documents |
| Terraform | `parsers/terraform_parser.py` | Parses Terraform/HCL infrastructure documents |
| CLI | `cli.py` | Command-line entry point for local analysis flows |

### 6.2 Graph and engines

| Dimension | Files | What it evaluates |
|---|---|---|
| Graph model | `graph/models.py`, `graph/engine.py` | Canonical resources, edges, boundaries, topology, and evidence |
| Zero Trust | `engines/zero_trust.py`, `advisory/tier1_rules.py` | Trust boundaries and deterministic rule violations |
| Quantum risk | `engines/quantum.py` | Cryptography, HNDL exposure, and QVI-style risk signals |
| Attack path | `engines/attack_path.py` | Reachability and exploitable path relationships |
| Supply chain | `engines/supply_chain.py`, `data/nvd_snapshot.json` | Dependency/SBOM and known-vulnerability signals |
| Compliance | `compliance/mapper.py` | NIST, DPDP, RBI, and related control mapping |
| Scoring | `engines/scoring.py` | Weighted Security Index and dimension normalization |
| Confidence | `confidence/model.py` | Evidence/coverage confidence signals |
| Advisory | `advisory/advisor.py`, `advisory/tier2_semantic.py` | Explanations, remediation language, and optional semantic assistance |
| AutoFix | `autofix/engine.py` | Safe fix projections and remaining-violation calculations |
| Reports | `engines/report.py` | Report data and signed evidence support |

The documented score formula is:

```text
SI = 0.35*ZT + 0.20*(100-QVI) + 0.25*AttackPath
     + 0.10*SupplyChain + 0.10*Compliance
```

QVI is risk-oriented, so a higher QVI reduces the final score. Thresholds and scoring bands are documented in `docs/SCORING.md` and should be changed there and in tests together.

### 6.3 Rules, snapshots, and demos

- `rules/zt-rules-v1.0.json` contains versioned Zero Trust rule definitions.
- `data/nvd_snapshot.json` is a local vulnerability snapshot used by deterministic supply-chain checks; it is not a live vulnerability feed.
- `advisory/tier2_semantic.py` is optional and must not be treated as a required production dependency when ML is disabled.
- `saas_platform/backend/demo/demo_bank.json`, `demo_govt.json`, and `demo_hospital.json` provide deterministic demo inputs for local/evaluation flows.

## 7. API surface

The canonical contract is `/api/v1`. `openapi.json` is the checked-in snapshot used for contract review.

| Capability | Endpoint family | Condition |
|---|---|---|
| Health | `GET /api/v1/health` | Public; currently returns `status`, `db`, `fts`, `version`, and `ml_enabled` is available from the application health context |
| Readiness | `GET /ready` | Checks service readiness conditions |
| Authentication | `POST /api/v1/auth/register`, `/login`, `/refresh`; `GET /api/v1/auth/me` | Registration/login issue or refresh JWTs |
| Validation | `POST /api/v1/validate`, demo queue routes | Authenticated upload/demo flow |
| Scan list/detail | `GET /api/v1/scans`, `/scans/{id}`, `/scans/{id}/status` | Organization-scoped; status is pollable |
| Findings | `/scans/{id}/patches`, `/scans/{id}/opinion` | Organization-scoped remediation/evidence data |
| What-if | `POST /api/v1/whatif` | Projects selected fixes without mutating the stored scan |
| AutoFix | `POST /api/v1/autofix` | Applies the supported projection/response contract for selected fixes |
| Reports | `GET/POST /api/v1/reports`, download route | Report inventory, creation, and download |
| Verification | `POST /api/v1/reports/verify`, `GET /api/v1/reports/public-verify/{id}` | Internal/public signature and hash verification |

Each response is intended to include an `X-Request-ID` for support correlation. The exact payload contract should be checked against `openapi.json` and the API contract documents before adding or changing endpoints.

## 8. Configuration and deployment components

| File / directory | Role | Current condition |
|---|---|---|
| `package.json` | Frontend scripts and JS dependency manifest | `dev:frontend`, `typecheck`, `build`, and `test:e2e` are defined |
| `package-lock.json` | Locked npm dependency tree | Present |
| `requirements.txt` | Python runtime/test dependency contract | Present; see Python 3.14 caveat below |
| `requirements-ml.txt` | Optional ML dependency set | Not required for deterministic local verification |
| `Dockerfile` | Backend/container build shape | Present |
| `frontend.Dockerfile` | Frontend container build shape | Present |
| `docker-compose.yml` | Local multi-service composition | Present; requires Docker and environment-specific behavior |
| `nginx.conf` | Static/frontend proxy support | Present |
| `render.yaml` | Render service definitions/environment wiring | Present but not executed in this pass |
| `vercel.json` | SPA rewrite and frontend deployment headers | Present |
| `.github/workflows/` | CI/reliability/security automation | Present; check workflow files for the exact current matrix |
| `scripts/verify.py` | Verification/reporting checks | Present |
| `scripts/smoke.sh` | End-to-end shell smoke flow | Passed locally with Git Bash and `PYTHON_BIN=py` |
| `scripts/mutation_test.py` | Mutation/testing support | Present |
| `scripts/sbom.py` | SBOM support | Present |
| `.gitignore` | Runtime/generated artifact exclusion | Includes `__pycache__/` and `*.py[cod]`; the latest cleanup commit removed tracked bytecode |

### Required production configuration

Production must provide `ENV=production`, a strong `SECRET_KEY`, a valid `DATABASE_URL`, exact `CORS_ORIGINS`, and a durable `REPORT_SIGNING_KEY`. The frontend deployment must set `VITE_API_URL` to the backend origin without `/api/v1`. Secrets, tokens, database URLs, and report bodies must never be committed.

## 9. Test and verification evidence

The following checks were run in the current workspace before this documentation update:

| Check | Result | Meaning |
|---|---|---|
| `npm run typecheck` | PASS | TypeScript source has no reported type errors |
| `npm run build` | PASS | Vite production bundle completed |
| `py -m pytest -q` | PASS: 40 passed, 56 warnings | Python unit, API, security, parser, engine, and hardening coverage passed |
| `git diff --check` | PASS | No whitespace errors in the reviewed changes |
| Git Bash `scripts/smoke.sh` | PASS: health, register, login, refresh, demo validation, poll, scans, what-if, PDF, verify, CORS, frontend | Full local API-to-SPA flow passed |
| Backend `GET /health` | HTTP 200 | `status=ok`, `db=ok`, `fts=ok`, version `7.45` |
| Frontend `/` | HTTP 200 | Vite served the SPA entry point |
| Browser landing route | Rendered | Public landing page and Bank demo CTA were visible in local browser verification |
| Browser verify route | Rendered in earlier live pass | `/verify` public report verification UI rendered |

The 56 warnings are non-fatal deprecation/version warnings from the local dependency set, including FastAPI TestClient/httpx, slowapi coroutine detection, passlib/argon2 version reporting, and jose UTC handling. They should be revisited during dependency upgrades, but they did not fail the test suite.

### Runtime verification nuance

The terminal-side backend and CORS probes both succeed from this machine. The isolated in-app browser used for visual verification rendered the landing page but showed the page’s intentional `Offline sample` banner. This is not evidence that the backend is down: the same snapshot returned HTTP 200 from PowerShell and passed the smoke flow. It is a runtime-boundary condition worth checking in a normal browser session or a clean single-process start, especially when more than one local Vite/Uvicorn process is running.

## 10. Current local runbook

Use separate terminals from the repository root.

### Backend

```powershell
$env:CORS_ORIGINS='http://127.0.0.1:5173,http://127.0.0.1:5174'
py -m uvicorn saas_platform.backend.main:app --host 127.0.0.1 --port 8000
```

### Frontend with an explicit API origin

```powershell
$env:VITE_API_URL='http://127.0.0.1:8000'
npm run dev:frontend -- --host 127.0.0.1 --port 5174
```

The explicit API origin matters. Without it, the frontend falls back to its own origin and calls `http://127.0.0.1:<frontend-port>/api/v1`, which is not the backend in this two-process setup.

### Verification

```powershell
npm run typecheck
npm run build
py -m pytest -q
py scripts/verify.py
```

From Git Bash, after both services are up:

```bash
PYTHON_BIN=py scripts/smoke.sh \
  http://127.0.0.1:8000/api/v1 \
  http://127.0.0.1:5174
```

The smoke flow exercises disposable registration, login, refresh, Bank demo processing, polling, scan retrieval, what-if, PDF creation, PDF verification, CORS, and the SPA route. It intentionally avoids printing tokens or report bodies.

## 11. Known limitations and open conditions

1. **Production infrastructure is not verified.** Local SQLite and local HTTP health do not prove Neon/PostgreSQL, Render, or Vercel health.
2. **Report signing is ephemeral locally unless configured.** Restarting a process with a new ephemeral key can invalidate restart-sensitive verification expectations. Set a durable `REPORT_SIGNING_KEY` in production.
3. **ML is disabled.** The deterministic engine path is the supported baseline. Optional Tier-2 retrieval/semantic assistance is not a proof of the deterministic score.
4. **The vulnerability snapshot is static.** `nvd_snapshot.json` is not a live CVE feed.
5. **Guest accounts are disposable, not anonymous isolation.** Do not use them for confidential infrastructure.
6. **Browser token storage has an XSS trade-off.** The current controls reduce exposure but do not remove the trade-off.
7. **Python 3.14 dependency installation is imperfect locally.** A clean `pip install -r requirements.txt` attempted to build `psycopg2-binary` without `pg_config`; local verification proceeded with installed runtime packages and SQLite. The supported development path is Python 3.11+ as documented, with a clean Python 3.11 virtual environment preferred.
8. **E2E browser tests were not rerun in this latest documentation pass.** The latest evidence is the passing Python suite, TypeScript check, production build, smoke flow, HTTP probes, and manual route rendering.
9. **Render was intentionally not run.** Deployment checks remain a separate task requiring environment access and production configuration.
10. **GitHub activity and Git history are different views.** Current branch history has the corrected account-holder attribution, but GitHub may retain contribution/activity entries created by older pull-request commits because commit IDs and event records are immutable after publication.

## 12. Git and merge state

The current source state was merged through pull request #19:

- PR title: `Quantum Ares: integrate verified feature branch`
- Base: `main`
- Head: `finish/quantum-ares`
- State: merged
- Current branch refs: `main` and `finish/quantum-ares` aligned to `9927826`
- Latest cleanup: generated Python bytecode was removed from tracking; `.gitignore` already excludes future bytecode
- Current commit count on `origin/main` before this report: 113
- Exact legacy `AI Agent|agent@quantum-ares.local` records on `origin/main`: 0

The backup branches created during the attribution/conflict work remain local safety references. They are not part of the active product branch and should not be deleted without a separate explicit cleanup decision.

## 13. Documentation index

| Document | Use it for |
|---|---|
| `README.md` | Product overview, routes, local setup, API summary, limitations |
| `DESIGN.md` | Visual language, typography, tokens, responsive and interaction rules |
| `docs/UI-REVAMP-STRATEGY.md` | Premium UI workstreams and verification matrix |
| `docs/ENV.md` | Environment variables and deployment configuration |
| `docs/DEPLOY.md` | Neon, Render, Vercel, smoke, and rollback guidance |
| `docs/SECURITY.md` | Threat model, controls, and residual risks |
| `docs/EVIDENCE.md` | Evidence and verification records |
| `docs/PROGRESS.md` | Goal-by-goal delivery progress and risks |
| `docs/CLAIMS.md` | Measured claims, fixtures, and coverage boundaries |
| `docs/PROJECT_STATUS_AND_COMPARISON.md` | Workspace audit and comparison notes |
| `docs/LOCAL_RUN_LOG.md` | Prior local execution notes |
| `openapi.json` | Generated API contract snapshot |
| `CONTRIBUTING.md` | Development and contribution conventions |
| `CHANGELOG.md` | Release/change history |

## 14. Safe next steps

1. Start from a clean Python 3.11 environment and run the full documented install.
2. Stop duplicate local dev processes, start one backend and one frontend with explicit `CORS_ORIGINS` and `VITE_API_URL`, and repeat the browser health check.
3. Re-run the E2E Playwright suite if browser-level regression evidence is required.
4. Configure a real PostgreSQL/Neon database, durable secrets, and a durable report-signing key in a protected deployment environment.
5. Run the deployment-specific smoke and rollback checks only when Render/Vercel/Neon credentials and approval are available.

