# QUANTUM-ARES — Codebase Audit (Phase 0)

**Target Repo:** `C:\dev\Quantum_Ares` (cloned from `https://github.com/Sidd2721/Quantum---Ares` at `fa05eb8`)  
**Branch / Tag:** `finish/quantum-ares` / `pre-cleanup` (`fa05eb8`)  
**Base Decision:** **Option B** — `Sidd2721/Quantum---Ares` (`fa05eb8`). Local OneDrive directory (`c:\Users\avadu\OneDrive\Desktop\Quantum_Ares`) was dehydrated (`The cloud file provider is not running`, 1011/1051 non-vendor files unreadable, `.git/index` unreadable) and is out of scope.

---

## 1. Repository Tree Map (`fa05eb8`)

```text
Quantum_Ares/
├── quantum_ares_core/
│   ├── cli.py                  # CLI entrypoint (validate, report stub)
│   ├── advisory/
│   │   ├── advisor.py          # Tier 1 -> Tier 2 orchestrator
│   │   ├── tier1_rules.py      # Fuzzy-matched keyword templates (rapidfuzz)
│   │   └── tier2_semantic.py   # SentenceTransformer + ChromaDB RAG
│   ├── compliance/
│   │   └── mapper.py           # NIST / DPDP / RBI compliance mapper
│   ├── data/
│   │   ├── nvd_snapshot.json   # Local CVE snapshot (42L)
│   │   └── chroma_db/          # Pre-seeded Chroma SQLite/bin files (tracked)
│   ├── engines/
│   │   ├── attack_path.py      # NetworkX simple paths + blast radius
│   │   ├── quantum.py          # QVI + HNDL risk year
│   │   ├── report.py           # ReportLab PDF + RSA signing + demo polygon anchor
│   │   ├── scoring.py          # Weighted Security Index
│   │   ├── supply_chain.py     # NVD CVE match + CycloneDX 1.5 SBOM
│   │   └── zero_trust.py       # eval() over zt-rules-v1.0.json
│   ├── graph/
│   │   ├── engine.py           # GraphEngine (parse_file, build_graph, NVD enrich)
│   │   └── models.py           # Pydantic: InfraNode, InfraEdge, InfraGraph, ViolationFinding, EngineResult
│   ├── parsers/
│   │   ├── json_parser.py      # InfraGraph(**json.load(f))
│   │   ├── terraform_parser.py # 3-tier HCL2 / regex / fallback parser
│   │   └── yaml_parser.py      # InfraGraph(**yaml.safe_load(f))
│   └── rules/
│       └── zt-rules-v1.0.json  # Zero-Trust rule definitions (310L)
├── saas_platform/backend/
│   ├── main.py                 # FastAPI app, CORS, /health, /api router
│   ├── api/
│   │   ├── routes.py           # Auth, sessions, validate, chat, whatif, reports
│   │   └── status polling      # persisted session status endpoint
│   ├── auth/
│   │   ├── jwt_auth.py         # Argon2 + HS256 JWT
│   │   └── org_middleware.py   # Starlette OrgMiddleware + unconfigured get_db()
│   ├── db/
│   │   ├── models.py           # SQLAlchemy Postgres models (UUID/JSONB)
│   │   └── schema.sql          # DDL + RLS policies + immutable audit_log rules
│   ├── demo/
│   │   ├── demo_bank.json      # Demo payload (frontend schema)
│   │   ├── demo_govt.json      # Demo payload (frontend schema)
│   │   └── demo_hospital.json  # Demo payload (frontend schema)
│   └── tasks/
│       └── engine_tasks.py     # Celery chord stubs
├── src/
│   ├── main.tsx, app/App.tsx, app/routes.tsx
│   ├── lib/api.ts              # Fetch wrapper with 401 refresh
│   ├── app/hooks/              # useAuth, useChat, useGraphContext, useSessions, useTheme, useWebSocket
│   ├── app/pages/              # HomePage, LoginPage, DashboardPage
│   ├── app/components/         # dashboard/*, results/*, home/*, layout/*, ui/*
│   ├── app/data/               # removed unused legacy mock data in Phase 4
│   └── imports/                # quantum-ares-landing.tsx (401L design spec)
├── package.json, package-lock.json, vite.config.ts, index.html
├── requirements.txt, render.yaml, start.bat, README.md
└── QUANTUM_ARES_v745_ShipReady_Report.docx
```

---

## 2. Per-Module Status (`file:line` Evidence)

### `quantum_ares_core/`
| Module | Status | Evidence |
|---|---|---|
| `graph/models.py` | **Works** | `quantum_ares_core/graph/models.py:4-44` defines `InfraNode`, `InfraEdge`, `InfraGraph`, `ViolationFinding`, `EngineResult`. |
| `graph/engine.py` | **Works** | `quantum_ares_core/graph/engine.py:20-62` parses `.json`/`.yaml`/`.tf` and builds `nx.DiGraph` with NVD CVSS enrichment. |
| `parsers/json_parser.py` | **Works** | `quantum_ares_core/parsers/json_parser.py:4-7` loads JSON into `InfraGraph(**data)` (strict schema; rejects demo JSON format). |
| `parsers/yaml_parser.py` | **Works (needs `pyyaml`)** | `quantum_ares_core/parsers/yaml_parser.py:1-7` imports `yaml` (undeclared in `requirements.txt`). |
| `parsers/terraform_parser.py` | **Broken (Tier 1) / Stub** | `quantum_ares_core/parsers/terraform_parser.py:24` calls `data.get('resource', {}).items()`, but `hcl2.loads()` returns `resource` as a `list` of dicts, raising `AttributeError` and silently falling back to regex (`:38-50`); `edges` (`:14`) is never populated. |
| `engines/zero_trust.py` | **Works (unsafe `eval`)** | `quantum_ares_core/engines/zero_trust.py:26` evaluates `rule["check"]` via `eval(..., {"__builtins__": {}}, eval_locals)`. |
| `engines/quantum.py` | **Works** | `quantum_ares_core/engines/quantum.py:17-88` computes per-node QVI, `risk_year`, and `Q-VULN` violations. |
| `engines/attack_path.py` | **Works** | `quantum_ares_core/engines/attack_path.py:6-95` computes simple paths (`PUBLIC` -> `HIGH`/`CRITICAL` sensitivity, cutoff 6) and blast radius. |
| `engines/supply_chain.py` | **Works** | `quantum_ares_core/engines/supply_chain.py:19-78` matches `container_image` against `nvd_snapshot.json` and emits CycloneDX 1.5 SBOM. |
| `engines/scoring.py` | **Works** | `quantum_ares_core/engines/scoring.py:4-40` computes weighted `security_index`. |
| `compliance/mapper.py` | **Works** | `quantum_ares_core/compliance/mapper.py:31-79` maps `rule_id`/`mitre_technique_id` to NIST/DPDP/RBI. |
| `engines/report.py` | **Partial / Stub** | `quantum_ares_core/engines/report.py:14-63` builds 2-page ReportLab PDF; `:81-85` `anchor_blockchain` only returns `0xdemo_...` or `"0xreal_tx_hash_placeholder"`. |
| `advisory/tier1_rules.py` | **Works (needs `rapidfuzz`)** | `quantum_ares_core/advisory/tier1_rules.py:1,67-88` fuzzy-matches 10 templates; `:90-110` defaults to dummy placeholders when `session_context` lacks keys. |
| `advisory/tier2_semantic.py` | **Heavy / Blocked in baseline** | `quantum_ares_core/advisory/tier2_semantic.py:19-21` loads `sentence-transformers` + PyTorch (timed out in baseline `pip install`). |
| `cli.py` | **Partial** | `quantum_ares_core/cli.py:12-62` `validate` works for `InfraGraph` files (fails on `demo_bank.json` schema); `report` (`:55-57`) is a `print("...coming soon")` stub. |

### `saas_platform/backend/`
| Module | Status | Evidence |
|---|---|---|
| `main.py` | **Works** | `saas_platform/backend/main.py` initializes the database, mounts API routes, applies CORS/security headers, and exposes health/error handlers. |
| `auth/jwt_auth.py` | **Broken / Insecure fallback** | `saas_platform/backend/auth/jwt_auth.py:13-14` hardcodes fallback `SECRET_KEY` and uses `HS256`; baseline `POST /api/auth/login` with `admin@bank.com`/`password` returned `401 Unauthorized` (passlib/argon2 runtime mismatch). |
| `auth/org_middleware.py` | **Stub / Broken without `greenlet`** | `saas_platform/backend/auth/org_middleware.py:3` requires `greenlet`; `:29-31` `get_db()` raises `NotImplementedError`; `:39` interpolates `org_id` directly into SQL `text(...)`. |
| `api/routes.py` | **Mostly Stubs** | `routes.py:14,18` in-memory `SESSIONS_CACHE` & `MOCK_USERS`; `:83-88` `/auth/refresh` ignores refresh token & hardcodes `admin-id`; `:124-132` `/validate` upload returns dummy empty graph & `50/50` scores; `:151-156` `/whatif` returns hardcoded `{new_score: 75.0, delta: +15.0}`; `:159-166` `/reports` returns `[]` and `/reports/{id}/download` returns JSON `{"detail": "PDF binary content"}`. |
| `api/websocket.py` | **Removed in Phase 3** | Unmounted Redis Pub/Sub code was replaced by persisted status polling at `GET /api/sessions/{id}/status`; no Redis dependency remains. |
| `db/models.py` & `db/schema.sql` | **Unwired** | `db/models.py:1-82` defines Postgres-only (`UUID`, `JSONB`) models; no repository layer or SQLAlchemy session factory exists. |
| `tasks/engine_tasks.py` | **Stub** | `tasks/engine_tasks.py:15-54` all Celery tasks return hardcoded scores (`85.0`, `70.0`, `90.0`, `60.0`, `75.0`) and are never called. |

### `src/` (Frontend)
| Module | Status | Evidence |
|---|---|---|
| `lib/api.ts` | **Partial** | `src/lib/api.ts:1` constructs `${import.meta.env.VITE_API_URL}/api` (breaks if env var unset); untyped `Promise<any>`. |
| `hooks/useAuth.ts` | **Works (against API)** | `src/app/hooks/useAuth.ts:16-50` calls `/auth/login` and `/auth/signup`. |
| `hooks/useSessions.ts` | **Works (against API)** | `src/app/hooks/useSessions.ts:8-35` calls `/sessions`, `/validate`, `/sessions/${id}`. |
| `hooks/useGraphContext.tsx` | **Schema-coupled to demo JSON** | `src/app/hooks/useGraphContext.tsx:53-68` expects `v.node_id`, `v.engine`, `v.remediation` (demo JSON), not `ViolationFinding` (`affected_node_ids`, `remediation_steps`). |
| `hooks/useWebSocket.ts` | **Simulated fallback** | `src/app/hooks/useWebSocket.ts:25-48` falls back to `setInterval` simulation when WS fails; `:71` fixed falsy `0` check. |
| `components/dashboard/*` | **Partial / Broken PDF links** | `HistoryTab.tsx:176`, `OverviewTab.tsx:161`, `ValidationResults.tsx:72` open `/api/reports/${report_id}/download` (returns JSON stub; `report_id` undefined); `ReportsTab.tsx` uses client-side `jspdf` instead. |

---

## 3. Re-Verified Known Defects (Static + Baseline)

1. **`POST /api/auth/login` returns `401 Unauthorized`** for `admin@bank.com` / `password` in baseline uvicorn run.
2. **Demo JSON vs `InfraGraph` schema mismatch**: `cli.py validate saas_platform/backend/demo/demo_bank.json` fails with `2 validation errors for InfraGraph: nodes Field required, edges Field required` (`demo_bank.json` nests `graph.nodes`/`graph.edges` with `label`/`cvss`/`source`/`target`/`riskLevel`).
3. **Missing `requirements.txt` dependencies**: `cli.py` fails with `ModuleNotFoundError: No module named 'hcl2'` (`terraform_parser.py:2`), and `org_middleware.py:3` fails with `ImportError: ... requires 'greenlet'`.
4. **Terraform HCL2 Tier-1 bug**: `terraform_parser.py:24` treats `data['resource']` as `dict` instead of `list` (from `python-hcl2`), always falling back to regex and producing zero edges.
5. **Upload validation is a dummy stub**: `routes.py:124-132` ignores uploaded `.json`/`.yaml`/`.tf` files and stores empty graph + `zt_score: 50, qvi: 50`.
6. **PDF download mismatch**: Backend `/api/reports/{id}/download` returns JSON `{"detail": "PDF binary content"}` while `HistoryTab`/`OverviewTab`/`ValidationResults` open it in a new tab.
7. **`tsc --noEmit` fails (exit 1)**: `typescript` is not declared in `package.json`.
8. **Hardcoded `SECRET_KEY` fallback** in `jwt_auth.py:13` and unverified `/auth/refresh` in `routes.py:83-88`.
9. **Zero automated tests**: `pytest` finds 0 `*test*.py` files.

---

## 4. Dependency Diff (Imported vs Declared)

### Python (`requirements.txt`)
- **Declared (11):** `fastapi`, `uvicorn[standard]`, `python-jose[cryptography]`, `passlib[argon2]`, `argon2-cffi`, `python-multipart`, `pydantic`, `sqlalchemy`, `sentence-transformers`, `chromadb`, `numpy`.
- **Imported in code but MISSING from `requirements.txt` (9):**
  - `networkx` (`graph/engine.py`, `engines/*.py`)
  - `pyyaml` (`parsers/yaml_parser.py`)
  - `python-hcl2` (`parsers/terraform_parser.py`)
  - `reportlab` (`engines/report.py`)
  - `cryptography` (`engines/report.py`)
  - `rapidfuzz` (`advisory/tier1_rules.py`)
  - `greenlet` (`sqlalchemy.ext.asyncio` in `auth/org_middleware.py`)
  - `celery` (`tasks/engine_tasks.py`)
  - `redis` (removed with unmounted websocket code)

### Node (`package.json`)
- **Missing devDependency:** `typescript` (causes `npx tsc --noEmit` to fail).
- **Unused in `src/` (candidates for removal):** `@emotion/react`, `@emotion/styled`, `@mui/icons-material`, `@mui/material`, `@popperjs/core`, `date-fns`, `react-dnd`, `react-dnd-html5-backend`, `react-popper`, `react-responsive-masonry`, `react-slick`, `@types/cors`, `@types/express`, `prisma`, `tsx`.

---

## 5. Missing vs Target Architecture

- **Autofix Engine**: No automated remediation/patch generator (e.g., rewriting IaC / graph nodes + re-scoring).
- **Confidence Model**: No confidence scoring on parser extraction (Tier 1 HCL2 vs Tier 2 regex vs Tier 3 fallback) or findings.
- **DB Repository Layer**: `db/models.py` is unwired; no async SQLAlchemy engine/session factory or CRUD repositories (currently `SESSIONS_CACHE` & `MOCK_USERS` dicts).
- **Real `/api/validate` for Uploads**: Must parse uploaded `.json`/`.yaml`/`.tf` via `GraphEngine`, run all 5 engines + `ScoringEngine`, and persist results.
- **PDF & Verify Endpoints**: Wire `ReportEngine.generate()` + `sign_report()` to `GET /api/reports/{id}/download` (streaming `application/pdf`) and add report/signature verification endpoint.
- **Status Polling / Live Progress**: `GET /api/sessions/{id}/status` is used by the frontend; the fake progress timer and Redis websocket dependency are removed.
- **Terraform Edges**: Extract resource references/dependencies in `terraform_parser.py` to populate `InfraEdge`s.
- **Typed API Client**: Replace `Promise<any>` in `src/lib/api.ts` with typed DTOs matching backend schemas.
- **Automated Tests**: Unit + integration test suite (`pytest` for core engines, parsers, API auth/validate/report; frontend typecheck/smoke tests).

---

## 6. Deletion / Cleanup List (for Next Phase — DO NOT delete in Phase 0)

| Target | Reason |
|---|---|
| `src/imports/quantum-ares-landing.tsx` | Removed after `pre-cleanup`; 401L design/prompt specification text was not imported anywhere. |
| `src/app/data/mockGraphData.ts`, `mockSessions.ts`, `mockViolations.ts` | Removed in Phase 4 after repository-wide zero-import check; production reads persisted API data. |
| `quantum_ares_core.egg-info/` | Build artifact committed to git; should be regenerated/ignored. |
| `QUANTUM_ARES_v745_ShipReady_Report.docx` | Binary documentation artifact in repo root. |
| `quantum_ares_core/data/chroma_db/` (git-tracked) | Generated ChromaDB binary/sqlite files tracked in repo; untrack and keep gitignored. |
| Unused npm deps in `package.json` | `@mui/*`, `@emotion/*`, `@popperjs/core`, `react-dnd*`, `react-popper`, `react-responsive-masonry`, `react-slick`, `date-fns`, `prisma`, `tsx`, `@types/cors`, `@types/express`. |

## Clerk deployment configuration

Replace root vercel.json with vercel.ts so each deployment allows only its configured Clerk origin. Preserve the SPA rewrite and all security headers. V37 checks the generated configuration.
Move vercel.ts to scripts/clerk-policy.mjs. Deployment 7pen2CgpKnseqtk87NLx7kMkaaRu rejected the computed header value. Use literal vercel.json and validate it at build time.
