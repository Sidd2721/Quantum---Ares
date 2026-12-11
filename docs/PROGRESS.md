# QUANTUM-ARES — Progress Log

## Guest login — 2026-12-11

- Added a visible **Continue as guest** action to the login screen.
- Guest access creates a unique disposable registration identity through the
  normal authentication API, persists a local guest marker, and routes the
  reviewer into the dashboard.
- Added a Playwright journey covering the guest action and dashboard landing;
  the source verifier records this as V62.
- The feature is explicitly documented as evaluation-only. It does not claim
  anonymous access or automatic server-side expiry; production operators must
  configure registration limits and retention/cleanup policy.

## Current Phase: Ultimate completion — G2 complete (`LOCAL COMPLETE; LIVE CHECKPOINT PENDING`)

- **Working repo:** `C:\dev\QARES`
- **Branch:** `integrate/ultimate`
- **Baseline Tag:** `baseline-v0` (`eec6c548`)
- **Canonical origin:** `https://github.com/Sidd2721/Quantum---Ares`
- **Read-only source preserved:** `C:\dev\Quantum_Ares`; no changes were made there.

---

## Phase 1A Gate Evidence

| Check | Result | Notes |
|---|---|---|
| Contracts & OpenAPI | **PASS** | `docs/API_CONTRACT.md`, `saas_platform/backend/api/schemas.py`, `backend/scripts/export_openapi.py` -> `openapi.json` (17 paths, 41 schemas) |
| Dependencies (`requirements.txt`) | **PASS** | 20 pinned core/test packages (no torch/ML); verified in fresh Python 3.11 venv (`ML_PKGS_FOUND=0`); `requirements-ml.txt` + `ENABLE_ML=false` fallback in `tier2_semantic.py` |
| Safe ZT Evaluator & Engines | **PASS** | `SafeRuleEvaluator` AST whitelist in `zero_trust.py` (rejects `__import__`/dunders/calls); `ScoringEngine` clamped `[0, 100]`; `ConfidenceModel`; `AutoFix` (`FIX_REGISTRY` + deep-clone); `docs/SCORING.md` |
| Parsers & Canonical Fixtures | **PASS** | `json_parser.py`, `yaml_parser.py` (`safe_load`), `terraform_parser.py` (HCL2 list-of-dicts + edge extraction + `0.0.0.0/0` `PUBLIC` zone); 9/9 CLI `validate` runs exit 0 on `docs/examples/{bank,hospital,government}.{json,yaml,tf}` |
| `pytest --cov=quantum_ares_core` | **PASS** | 32/32 passed, 86% total coverage across core/API tests |
| Mutation Checks (3/3) | **PASS** | ZT-001 rule break, Scoring weight break, AttackPath `PUBLIC` break all caught by pytest and reverted |

---

## Phase 0 Gate Evidence

| Check | Result | Notes |
|---|---|---|
| Git clone & tag | **PASS** | HEAD `fa05eb8`, branch `finish/quantum-ares`, tag `pre-cleanup` |
| Python 3.11 `.venv` | **PARTIAL** | Non-ML deps + `networkx pyyaml python-hcl2 reportlab cryptography rapidfuzz greenlet` installed; `sentence-transformers`/`chromadb` timed out downloading PyTorch |
| CLI `validate demo_bank.json` | **FAIL (expected defect)** | Exit 1: `InfraGraph: nodes Field required, edges Field required` (schema mismatch) |
| Backend `GET /health` | **PASS** | `200 {"status":"ok"}` |
| Backend `POST /api/auth/login` | **FAIL (defect)** | `401 Unauthorized` for `admin@bank.com`/`password` |
| Backend `POST /api/validate?demo=demo_bank.json` | **FAIL (defect)** | `404 Not Found` (`routes.py:110` expects `Form` + auth) |
| `pytest` | **NONE** | 0 `*test*.py` files in repo |
| `npm ci` | **PASS** | Exit 0 (6 `allow-scripts` warnings) |
| `npx tsc --noEmit` | **FAIL (defect)** | Exit 1 (`typescript` not installed in `package.json`) |
| `npm run build` | **PASS** | Exit 0 (`vite v6.3.5`, `2503 modules transformed`, `16.47s`, `dist/assets/index-B-bNChhj.js 2,210.55 kB`) |
| Secret scan (tree + `git log -p`) | **PASS (1 warning)** | 0 `.env`/`token.json`/key files; 0 real API keys; hardcoded fallback `SECRET_KEY` in `jwt_auth.py:13` |
| `.gitignore` verification | **PASS (updated)** | Added `.venv/`, `venv/`, `*.db*`, `token.json`, `*.pdf`, `chroma_db/` alongside `node_modules/`, `dist/`, `.env` |

---

## Open Risks

1. **ML Dependencies (`sentence-transformers` / `chromadb`)**: intentionally optional; `ENABLE_ML=false` keeps the core install free of Torch.
2. **Live deployment:** Neon/Render/Vercel URLs and live smoke evidence are still pending the H1 human checkpoint.
3. **Durable report keys:** local runs use an ephemeral RSA key unless `REPORT_PRIVATE_KEY_PEM` is configured.
4. **Migrations and anchoring:** `create_all` is used for the checkpoint; live blockchain anchoring is not implemented.
5. **Frontend fallback:** the deployed flow is real-API backed; a bundled offline result path is still a follow-on item and is not claimed as complete.

## Workspace recovery and installation gate

Recovered into C:/Users/avadu/OneDrive/Desktop/Quantum_Ares/Quantum_Ares. The sibling _backup_old_checkout/tree preserves the working files and _backup_old_checkout/all-refs.bundle preserves all Git refs. Source main fa05eb8 fast-forwarded to 94249b6, including 6fe903c. GitHub clone failed at DNS resolution, so the new checkout used the local bundle. Origin is the public GitHub URL.

The backup preserves uncommitted database.py, repository.py and changes to models.py under saas_platform/backend/db for review in Phase 1B. The clean port contains the exact committed Phase 1A tree.

The new Python 3.11.9 environment installed all pinned non-ML requirements from cached wheels. The current suite has 28 passing tests; bank JSON returns SI 56.6 with 14 violations. No live deployment has been verified yet.

## Workspace mission recovery and current evidence

- **Writable repo:** `C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares`
- **Read-only source:** `C:\dev\Quantum_Ares` (not modified)
- **Backup:** `C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\_backup_old_checkout\tree`
- **History bundle:** `C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\_backup_old_checkout\all-refs.bundle` (verified; refs through `94249b6`)
- **Port:** committed Phase 0/1A history (`6fe903c`, `94249b6`) is present on `finish/quantum-ares`; only the old checkout's uncommitted Phase 1B `database.py` and `repository.py` were intentionally left in backup until reviewed.
- **Harness:** `scripts/verify.py` writes `docs/EVIDENCE.md`; `scripts/mutation_check.py` catches 3/3 engine regressions.
- **Current evidence:** V02–V15, V19, and V20 pass in the latest completed local run; V01 is PENDING because the `gitleaks` executable is not installed; V16 is green when run with local services; V17 is green for `docker compose config`; V18 remains environment-dependent; live Vercel/Render/Neon evidence remains pending.
- **Phase 1B implementation:** SQLAlchemy repository, Argon2/JWT auth, refresh validation, org-scoped reads, upload hardening, rate limits, security headers, real API pipeline, AutoFix what-if, PDF/signature/verify endpoints, grounded advisory, and local integration tests are implemented.
- **Phase 2–6 implementation:** Docker/Compose/Render service, root Vercel SPA rewrite, Neon/Render/Vercel deployment guide, typed frontend build gate, real status polling, AutoFix UI, signed-report UI, Playwright E2E, CI, and generated claims measurements are present.
- **Frontend evidence:** `npm run typecheck` passes; `npm run build` passes with `1,809.10 kB` raw JS / `509.99 kB` gzip; local Playwright passes the bank demo → graph → score → AutoFix delta → PDF download flow in `5.5s`.
- **Local smoke evidence:** `scripts/smoke.sh http://127.0.0.1:8000 http://127.0.0.1:5173` -> `PASS health`, `PASS login`, `PASS demo_validate`, `PASS sessions`, `PASS whatif`, `PASS pdf`, `PASS verify`, `PASS cors_preflight`, `PASS frontend`, `SMOKE_PASS`.

## Local run and deployment handoff — 2026-12-10

- Local services were rerun from the writable checkout: backend `127.0.0.1:8000`, frontend `127.0.0.1:5174` because an unrelated process occupied `5173`.
- The smoke suite passed all nine checks; Playwright passed the bank demo → graph → score → AutoFix → signed PDF flow.
- The corrected Windows verification harness now selects Git Bash and records V16/V18 as **PASS** when the services are running. V02–V20 are green in the latest run; V01 remains **PENDING** because `gitleaks` is unavailable.
- Detailed commands and trimmed real output are recorded in [`docs/LOCAL_RUN_LOG.md`](LOCAL_RUN_LOG.md).
- Vercel frontend deployment is **Ready** at [quantum-ares.vercel.app](https://quantum-ares.vercel.app). Render/Neon remain the live backend checkpoint.

The remaining external gate is H1/H2 deployment setup: Neon database and
Render URL are required before live backend smoke and full deployment claims
can be made. The Vercel frontend URL is now recorded above.

## G5 — deploy and live verification — 2026-12-11

- Added [`docs/ENV.md`](ENV.md) and corrected [`docs/DEPLOY.md`](DEPLOY.md) to
  use the canonical `/api/v1` health path, `REPORT_SIGNING_KEY`, 10 MiB upload
  limit, production `SEED_DEMO=false`, pooled Neon URL, and Render/Vercel
  redeploy steps.
- Replaced `scripts/smoke.sh` with a v1 smoke flow that creates a disposable
  user, exercises register/login/refresh, queues the bank demo, polls to
  completion, checks detail/what-if, signs and verifies a PDF, checks CORS,
  and validates the SPA rewrite without printing tokens or response bodies.
- Local evidence: `scripts/smoke.sh http://127.0.0.1:8000/api/v1
  http://127.0.0.1:5178` returned PASS for health, register, login, refresh,
  demo_validate, poll, scans, whatif, pdf, verify, cors_preflight, frontend,
  and `SMOKE_PASS`.
- Public Vercel inspection found the currently deployed bundle is stale:
  `1809117` UTF-8 bytes, `undefined/api` twice, zero `api/v1` references, and
  zero `Offline sample` labels. It is not evidence of the current branch.
- V29 live verification is **PENDING**: the user must provide the current
  Render API URL and confirm Neon is connected, then redeploy the current
  `integrate/ultimate` branch and run the exact live smoke command in
  `docs/DEPLOY.md`. No live backend or Neon claim is made.

## G1 freeze, baseline, and production-gap review — 2026-12-11

- Fresh clone created at `C:\dev\QARES` from the canonical repository, pinned at `eec6c548`; branch `integrate/ultimate` and tag `baseline-v0` created.
- The OneDrive checkout was not modified. Its uncommitted README/docs/verification artifacts were copied into the fresh clone for continuity.
- Python 3.11 environment, pinned requirements, `npm ci`, TypeScript, and Vite build completed.
- `pytest -q` passed: 32 tests, 2 warnings.
- Gitleaks 8.30.1 passed both working-tree and all-history scans: no leaks in 42 commits.
- Baseline verifier with gitleaks on PATH: V01–V15, V17, V19, and V20 PASS; V16 and V18 are PENDING until local services/browser are started.
- The first verifier run reported a transient V11 failure; the targeted security test passed, and a fresh verifier run passed V11.
- Added `docs/PROD_GAPS.md` with file/line findings for G2; no G2 production fixes were made during G1.
- `npm ci` reported 20 audit vulnerabilities (2 low, 2 moderate, 12 high, 4 critical); this is an open supply-chain risk for G9.

## Status and group-comparison audit — 2026-12-11

- Read the authoritative goal file and all four referenced implementation reports in full.
- Cloned the two group repositories read-only under `_group_review` and compared their architecture, UI, API, deployment, mock-data, and test/documentation posture with this checkout.
- Fresh local matrix: V02–V20 **PASS**, V01 **PENDING** because `gitleaks` is not installed; V16 E2E and V18 smoke both passed against the current checkout.
- Added [`PROJECT_STATUS_AND_COMPARISON.md`](PROJECT_STATUS_AND_COMPARISON.md), [`QUANTUM-ARES-BACKEND-API-CONTRACT.md`](QUANTUM-ARES-BACKEND-API-CONTRACT.md), and [`QUANTUM-ARES-INTEGRATION-ROADMAP.md`](QUANTUM-ARES-INTEGRATION-ROADMAP.md).
- Identified the important compatibility decision: the current tested API is `/api` with session/camelCase responses, while the supplied group contract is `/api/v1` with scan/snake_case responses. No silent breaking rewrite was made.

## G2 — API v1 and production hardening — 2026-12-11

- Added the additive `/api/v1` contract while preserving `/api` compatibility.
- Added organization-scoped scan listing/search, detail, status polling, patches,
  opinion, what-if, autofix, reports, signed downloads, public-key discovery,
  and report verification.
- Added an in-process bounded background queue with `pending -> running ->
  complete|failed`, persisted progress/error fields, and startup stale-scan
  reaping. No Celery or Redis was introduced.
- Added real SQLite FTS5 probing and PostgreSQL tsvector/GIN schema support,
  guarded idempotent migrations, 10 MiB upload enforcement, proxy-aware rate
  limiting, production signing-key enforcement, security headers, and the v1
  health check path.
- Added generated TypeScript v1 response types and regenerated `openapi.json`
  from the actual FastAPI app (43 paths, 25 schemas).
- Evidence: `pytest -q` = **38 passed**; typecheck and Vite build = **PASS**;
  V21, V22, V23, and V33 = **PASS**. V16 and V18 remain **PENDING** until the
  local services/browser are started for the final live-style checks.
- Known risks carried forward: npm audit reports 20 vulnerabilities and live
  Render/Neon evidence is still pending. These are scheduled for the hardening
  and deployment gates rather than being represented as complete.

## G3 — Frontend reliability and nine-view state coverage — 2026-12-11

- Added `src/services/api.ts` as the single v1 client: one base URL, bearer
  headers, 15-second timeout, bounded idempotent-GET backoff, normalized API
  errors, and a single-refresh 401 path that clears `qa_token` and emits one
  expiry event instead of looping.
- Added `auth.service.ts` and `scan.service.ts`; components no longer own API
  endpoint strings. Auth restores through `/auth/me`, logout clears v1 and
  legacy storage keys, and protected routes redirect after expiry.
- Replaced the WebSocket-named hook with `useScanPolling`: 2-second polling,
  300-attempt explicit timeout, terminal failed/complete states, last useful
  error retention, abort-on-unmount, and full-detail fetch after completion.
- Added client-side extension/10 MiB checks, server-error display, an
  ErrorBoundary, offline banner, 30-second backend health indicator, explicit
  loading/empty/error states, keyboard labels, and responsive mobile navigation.
- Added route-level lazy loading plus deferred Cytoscape, Three.js, and the
  landing hero. Vite reports an initial JS chunk of **281.59 kB raw / 90.90 kB
  gzip** (the verifier reports 274.99 KiB / 88.52 KiB); G1 baseline was
  1,809.12 kB raw (−84.4%).
- Visual check at a 319px viewport initially found 526px document overflow;
  the responsive hero/navigation fix reduced document width to exactly 319px
  with overflow **false**.
- Added the mocked v1 Playwright reliability flow covering pending → running →
  complete, result views, reports empty state, offline banner, and zero console
  errors. Result: **2 passed**. Full backend suite remains **38 passed**.
- V24–V27 frontend reliability/build gates are implemented and pass locally.

## G4 — selective integration and graph scale — 2026-12-11

- Added [`INTEGRATION_MAP.md`](INTEGRATION_MAP.md) with source repository,
  observed commit, cost/risk, and ACCEPT/ADAPT/REJECT decisions. Mock auth,
  mock data, unfinished middleware, generated stores, dist/media, and the
  conflicted README are explicitly rejected.
- Adapted only the visual/product ideas that fit the current real-data stack:
  CISO executive summary on Score, severity semantics including remediated,
  responsive result layout, findings pagination, graph node search/focus, and
  visible large-graph batching.
- Graph scale uses 250-node batches once a result exceeds 1,000 nodes, filters
  edges to the visible batch, exposes `PUBLIC`/`DMZ`/`PRIVATE` colors and red
  attack paths, and preserves node search/focus.
- V28 Playwright scale evidence: a real mocked v1 1,000-node graph rendered
  through the application with a visible `0/1000 → 1000/1000` batching state in
  **1,977 ms**, no timeout, and no browser failure. The 10-second responsiveness
  guard passed. This is browser evidence for batching/responsiveness, not a
  claim that 1,000 nodes render within 500 ms.

## G6 — docs, honesty, and two-pass sign-off — 2026-12-11

- Rewrote `README.md` around the real product flow, architecture, v1 API,
  local run, deployment, rollback, and Implemented-versus-Roadmap claims.
- Added `docs/ENV.md`, `docs/MIGRATION_api_to_v1.md`, `docs/DECK_EDITS.md`,
  `docs/RELEASE_NOTES.md`, `CHANGELOG.md`, and the expanded threat model in
  `docs/SECURITY.md`.
- Added the QA checklist and hostile-review record. The review explicitly keeps
  G7/G8/G9 P1 items open rather than claiming final release readiness.
- Extended `scripts/verify.py` with V29 live evidence, V30 claims consistency,
  V31 fresh-clone evidence, and V32 hostile-review evidence. Missing account or
  independent-run inputs are reported as PENDING with exact commands.
- The previous matrix found and sanitized a generated JWT in historical G4
  evidence; the rewritten history now passes gitleaks with no leaks.
- Independent fresh-clone evidence is recorded in
  [`FRESH_CLONE_EVIDENCE.md`](FRESH_CLONE_EVIDENCE.md): 38 tests, typecheck,
  build, verifier, and the development-only seeded browser flow passed. The
  run found and fixed the missing v1 `/autofix` helper import, with a regression
  assertion in `tests/test_api_v1.py`.
- G6 commit is complete; G11–G13 must run before G7. Live/provider evidence
  remains PENDING and is not represented as a release pass.

## G11 — cold-user journey, explainability, and answer-first results — 2026-12-11

- Added a first-10-seconds landing flow with a one-click Bank demo CTA, a
  labelled offline sample when health does not answer within three seconds,
  and a six-step Judge Mode tour covering score, attack path, quantum risk,
  compliance, AutoFix delta, and signed reports.
- Added persisted scan lifecycle stages (`parse`, `graph`, `zero-trust`,
  `quantum`, `attack-path`, `supply-chain`, `compliance`, `scoring`) with
  backend percent/stage payloads, elapsed-time polling, failed-scan retry copy,
  and additive finding explainability fields over all nine canonical fixtures.
- Added score bands and a deterministic executive summary with an inverted QVI
  treatment, severity-ranked top risks, and plain-language glossary/deep-link
  routes. The stable shareable route is `/scans/:id/:tab?`; the dashboard form
  remains supported for in-app navigation.
- Evidence: `pytest -q` = **39 passed, 2 warnings**; typecheck and Vite build
  pass; the real local bank demo → graph → score → AutoFix → signed PDF flow
  passes in **8.9s**; the mocked v1 reliability/offline suite passes **2/2**;
  G11 verifier checks V51, V52, V53, V54, and V57 pass after the final rerun.
- G11 is intentionally local/provider-independent. Live Render/Neon/Vercel
  verification remains pending until the deployment checkpoint is supplied.

## G12 — interaction UX, exports, and integration surfaces — 2026-12-11

- Added graph zone filtering, attack-path-only filtering, fit-to-view, a red
  path narrative, node details, and accessible graph controls.
- Added an evidence-labelled compliance matrix, interactive HNDL confidentiality
  horizon input with a migration plan, richer AutoFix projection output with
  projected band/remaining findings, and JSON/CSV/SARIF export actions.
- Added tenant-scoped `DELETE /api/v1/scans/{id}` with derived report/evidence
  cleanup, report verification from the reports view, and public integrity-only
  verification at `/verify` backed by `/api/v1/reports/public-verify/{id}`.
- Added [`CI_INTEGRATION.md`](CI_INTEGRATION.md) with a token-safe CI polling
  pattern and SARIF handoff guidance. Backend API, typecheck, and the existing
  real browser suite remain green after these changes.

## G13 — product polish, trust docs, and repository readiness — 2026-12-11

- Added reduced-motion behavior, focus-visible styling, a shared skeleton
  loading treatment, a real 404 page, theme metadata, Open Graph/Twitter
  metadata, a manifest, robots policy, and sitemap.
- Added public methodology, security, limitations, glossary, and report
  verification surfaces. Copy distinguishes measured behavior, evidence, and
  roadmap items instead of implying certification or blockchain anchoring.
- Added `CONTRIBUTING.md`, bug/feature issue templates, and methodology docs
  for a safer first contribution. G13 checks V59 and V60 are green.
- Production build and typecheck pass after the polish pass. Live provider
  deployment remains an explicit pending gate.

## G7 — adversarial input and security hardening — 2026-12-11

- Added trusted proxy IP/CIDR enforcement, bounded parser line count, bounded
  graph edges, bounded worker execution timeout, sanitized uploaded filenames,
  and a non-logging credential-like upload guard. The guard rejects AWS access
  keys, private-key markers, and quoted password/secret/token literals before
  persistence and never echoes the matched value.
- Added organization account deletion and tenant scan deletion with derived
  graph/engine/report/search cleanup, plus a settings UI that requires an
  explicit confirmation.
- Added production CSP/HSTS/Permissions headers and the optional-tool security
  audit runner. The targeted hardening suite passes **7 tests, 2 warnings**.
- G7 V34–V42 are the recorded controls; optional Bandit, pip-audit, Semgrep,
  Trivy, and npm audit remain PENDING until installed in the release runner.

## G8 — independent UX, accessibility, resilience, and truthfulness — 2026-12-11

- Added `scripts/a11y_check.py` and removed the last `dangerouslySetInnerHTML`
  use from the UI helper in favor of React-escaped style text.
- Added a separate public browser journey for landing CTA, Judge Mode entry,
  glossary, methodology, report verification, 404 behavior, and zero console
  errors. Local result: **1 passed in 7.1s**.
- Added [`G8_UX_EVIDENCE.md`](G8_UX_EVIDENCE.md), which records local PASS
  evidence and keeps axe/Lighthouse, Firefox/WebKit, and live restart/provider
  checks explicitly PENDING until those environments are available.
- G8 V43–V47 are the recorded gates; local source accessibility checks PASS.

## G9 — operational readiness, supply-chain traceability, and handoff — 2026-12-11

- Added `X-Request-ID` response correlation and a database-backed `/ready`
  endpoint, plus an operations runbook covering rollback, stale scans, key
  rotation, recovery, and retention responsibilities.
- Added a generated CycloneDX-style [`SBOM.json`](SBOM.json), Dependabot config,
  `.gitattributes`, dependency/license posture, and a deterministic generator
  command. The direct React Router dependency is now 7.18.7 and the transitive
  Recharts lodash dependency is pinned to 4.18.1 through an npm override;
  `npm audit --audit-level=high --omit=dev` now reports **0 vulnerabilities**.
  Optional Bandit, pip-audit, Semgrep, and Trivy checks remain explicit PENDING
  controls until their executables are installed in release CI.
- Added judge and resume packs so a reviewer can reproduce the 90-second flow
  and the next agent can resume without touching the read-only legacy checkout.
- G9 V48–V50 are the recorded repository/operations gates. Provider live
  evidence and the final remote/tag/PR gate remain for G10/G14.

## G10 — independent verification and release scorecard — 2026-12-11

- Created `docs/G10_GATE.md`, `docs/ROLE_REVIEWS.md`, and
  `docs/G10_SCORECARD.md` with explicit local PASS/PENDING dispositions.
- Cloned the candidate into `C:\dev\qares-g10-fresh` with `--no-local`; the
  fresh tree was clean at `50a83c8`, Python 3.11.9 installed the pinned
  requirements without ML packages, the backend suite passed **40 tests**, the
  frontend typecheck/build passed, and production-only npm audit reported zero
  vulnerabilities. The final candidate then applied the deterministic
  refresh-token tamper-test correction in `62a27ec` and reran V11 plus the
  full matrix successfully.
- Added verifier V61 for the independent gate records. The next release step
  is a branch push/draft review; provider V29 and release-tag decisions remain
  explicitly blocked on actual Render/Neon/Vercel evidence.

## G14 — GitHub handoff — 2026-12-11

- Pushed `integrate/ultimate` at `85fc48b` and created ancestry-correct
  `codex/ultimate-pr` from GitHub `main`.
- Opened draft [PR #2](https://github.com/Sidd2721/Quantum---Ares/pull/2).
- No production tag or deployment claim was made while V01 gitleaks and V29
  provider evidence remain pending. `docs/G14_HANDOFF.md` contains the exact
  completion checklist.
