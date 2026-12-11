# Production Gap Review (G1)

This is a read-only review of the baseline before G2 hardening. Findings are
grounded in the current source tree and are not a substitute for live
deployment verification.

| ID | Evidence | Risk | G2 disposition |
| --- | --- | --- | --- |
| PG-01 | `saas_platform/backend/main.py:76` mounts only `/api`; no `/api/v1` router exists. | The required public contract is unavailable. | Add additive `/api/v1` compatibility routes while preserving `/api`. |
| PG-02 | `saas_platform/backend/main.py:84-93` exposes `/health` and omits `fts`; `render.yaml:8` points Render at `/health`. | Health and deployment contract do not match the required v1 probe. | Add `/api/v1/health`, a real FTS probe, and update the Render health path. |
| PG-03 | `saas_platform/backend/api/routes.py:66,288-290` enforces a 2 MiB upload limit and reports 2 MB. | Violates the 10 MB contract. | Set the limit from the production decision and test 10 MB plus one byte. |
| PG-04 | `saas_platform/backend/api/routes.py:264-296` runs `_run_file` synchronously inside the request. | Long scans can block requests and do not provide pending/running lifecycle semantics. | Add bounded background execution, persisted status, error capture, and stale-run reaping. |
| PG-05 | `saas_platform/backend/api/routes.py:179-189` reads `REPORT_PRIVATE_KEY_PEM` and silently generates an ephemeral RSA key when absent. | Reports may not verify across restarts in production. | Require `REPORT_SIGNING_KEY` in production and expose a public-key endpoint. |
| PG-06 | `saas_platform/backend/main.py:25-31` seeds `admin@bank.com` with a known password when `SEED_DEMO=true`; `render.yaml:14-15` enables it in production. | Known production credentials are a critical security risk. | Disable seeded credentials in production; keep demos unauthenticated or use a random env password. |
| PG-07 | `saas_platform/backend/api/routes.py:64` uses `slowapi.util.get_remote_address` without an explicit trusted-proxy policy. | Rate limits may key on the proxy rather than the real client IP. | Add trusted forwarded-header handling and a test using `X-Forwarded-For`. |
| PG-08 | `saas_platform/backend/db/database.py:42-44` uses `Base.metadata.create_all`. | This is not a guarded migration strategy for evolving Neon schemas. | Add idempotent guarded SQL for required schema changes and test twice. |
| PG-09 | `saas_platform/backend/db/database.py:17-20,26` already adds `sslmode=require` and `pool_pre_ping=True` for non-local PostgreSQL. | Positive baseline; the production URL and pooled Neon path still need live verification. | Preserve and verify with production-like configuration. |
| PG-10 | `Dockerfile:1-22` uses Python 3.11-slim, a non-root user, and `$PORT`, but has no Docker `HEALTHCHECK`. | Container health is less observable and the deployment gate is incomplete. | Add a lightweight healthcheck without exposing secrets. |
| PG-11 | `vercel.json:1-3` contains only an SPA rewrite. | Required frontend security headers are not configured here. | Add documented security headers and validate them in a deployed response. |
| PG-12 | `saas_platform/backend/api/routes.py:168-172,256-261` exposes uppercase internal statuses and only reports 0/100 progress. | It does not match the v1 lowercase status/progress contract. | Centralize mapping to `pending/running/complete/failed` and persist stage/progress. |
| PG-13 | `saas_platform/backend/tasks/engine_tasks.py:1-23` is synchronous compatibility code; no stale-running reaper is present. | Restarted or stuck scans can remain misleadingly active. | Add startup reaping with a bounded timeout and a stored failure message. |
| PG-14 | `tests/test_security_gates.py` passes in isolation, while the baseline verifier reported a V11 failure once. | The verification gate may be order- or state-sensitive. | Re-run in a fresh process, isolate state, and make the verifier fail deterministically. |
| PG-15 | Fresh `npm ci` reported 20 vulnerabilities: 2 low, 2 moderate, 12 high, 4 critical. | Frontend supply-chain risk is not release-ready. | Run npm audit/SBOM triage; fix or justify every high/critical finding. |

## Positive baseline findings

- `Dockerfile` already uses a non-root application user.
- PostgreSQL URLs are normalized and use `pool_pre_ping`.
- Production `SECRET_KEY` is already required by `jwt_auth.py`.
- Error responses are wrapped in an `error.code`/`error.message` envelope.
- Tenant resource lookups use organization scope and return 404 when absent.
- The baseline test suite passed 32 tests.
- Gitleaks 8.30.1 found no leaks in the working tree or 42 commits.

## Verification note

G1 does not fix these findings. G2 owns backend contract and production
hardening. Any change must preserve the existing tests and add focused tests
for the relevant decision or gap.
