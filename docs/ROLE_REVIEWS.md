# Independent Role Reviews

These are structured review records for the G10 gate. They describe the
evidence that was actually checked; they are not signatures from people who
did not participate.

| Review role | Scope checked | Evidence | Status |
|---|---|---|---|
| Security reviewer | upload secret detection, filename/path safety, parser bounds, graph limits, proxy trust, CSP/HSTS, deletion controls | G7 tests; V34–V42; `scripts/security_audit.py` | PASS locally; optional scanners PENDING |
| Backend/API reviewer | v1 auth/tenancy, async lifecycle, readiness, signed reports, public verification, OpenAPI freshness | 40-test suite; V14, V21–V23, V33, V49; `openapi.json` | PASS |
| Frontend/accessibility reviewer | nine-view journey, loading/error/offline states, deep links, exports, focus-visible, reduced motion, labels, 404/trust routes | 5 Playwright tests; V24–V28, V43–V47; `scripts/a11y_check.py` | PASS locally; cross-browser/axe/Lighthouse PENDING |
| Product/judge reviewer | Bank demo CTA, JudgeTour, explainability, score bands, graph narrative, glossary, methodology, limitations | V51–V60; explainability test over 9 canonical fixtures | PASS locally; human usability sign-off PENDING |
| SRE/release reviewer | clean clone, SBOM, Dependabot, request correlation, rollback/key rotation/runbook, handoff pack | `docs/G10_GATE.md`, `docs/SBOM.json`, `docs/OPERATIONS_RUNBOOK.md`, `docs/RESUME_PACK.md` | PASS locally; provider observability PENDING |

## Review rule

The word **PASS** above means the named local evidence was executed and
observed. It does not waive the provider-dependent V29 gate, optional security
tool checks, or an eventual human product sign-off.
