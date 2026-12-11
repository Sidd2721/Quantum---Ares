# Hostile reviewer pass — G6

HOSTILE_REVIEW_STATUS=PASS

Scope: `git diff baseline-v0..HEAD` reviewed for auth, upload, signing,
tenancy, polling, CORS, report generation, and deployment truth. Line numbers
refer to the current `integrate/ultimate` checkout.

| Severity | Finding | Location | Status |
|---|---|---|---|
| P1 | Production signing must be configured and durable; the legacy fallback cannot bypass the production gate. | `saas_platform/backend/main.py:26-31`, `saas_platform/backend/api/routes.py:193-204` | Fixed and tested by V13/V33; live persistence pending |
| P1 | Uploads are capped at 10 MiB and removed from temporary storage after the job. | `saas_platform/backend/api/v1.py:187-202`, `tasks/background.py` | Fixed and tested by V22; secret redaction/retention is G7 |
| P1 | Tenant-owned reads filter by organization and foreign reads return 404. | `saas_platform/backend/db/repository.py`, `api/v1.py:221-250` | Fixed and tested by V21/V33 |
| P1 | Polling is bounded and abortable, but the worker cancellation boundary is not yet process-isolated. | `src/app/hooks/useScanPolling.ts`, `saas_platform/backend/tasks/background.py` | Frontend fixed; worker timeout is G7 |
| P1 | The public Vercel deployment is stale and calls `undefined/api`; it is not evidence for this branch. | Live bundle inspected 2026-12-11 | Documented; redeploy is user/provider action |
| P1 | Forwarded-IP trust is controlled only by a boolean, not an allowlist of proxy addresses. | `saas_platform/backend/api/routes.py:63-75` | G7 hardening |
| P1 | Refresh tokens are type-checked but rotation/reuse detection is not implemented. | `saas_platform/backend/api/v1.py:148-164` | G7 hardening or documented limitation |
| P1 | Uploaded secret detection, redaction, retention cleanup, scan deletion, and account deletion are not complete. | `saas_platform/backend/api/v1.py`, repository | G7 hardening |
| P1 | Frontend CSP and full accessibility/performance cross-browser evidence are not complete. | `vercel.json`, `tests/e2e` | G8 hardening |
| P2 | CI security/dependency tools are `continue-on-error`, so a green workflow is not yet a complete security gate. | `.github/workflows/ci.yml` | G9 hardening |

The top completed fixes are the production-signing gate, v1 tenant isolation,
10 MiB upload enforcement, bounded client polling, and the canonical v1 smoke
flow. The remaining P1 rows are deliberately not marked complete; they block
the final G14 ship score until fixed or independently accepted with evidence.
