# QUANTUM-ARES Integration Roadmap

## Current baseline

The tested baseline is React/Vite plus FastAPI/SQLAlchemy. It already supports real authentication, organization-scoped sessions, JSON/YAML/Terraform parsing, deterministic engines, polling, AutoFix what-if, signed reports, Docker, Render configuration, Vercel configuration, CI, and local E2E/smoke verification.

## Phase A — Close release blockers

| Action | Acceptance evidence |
|---|---|
| Provision Neon and Render | Render `/health` reports `status=ok`, `db=ok`; live URL recorded without secrets |
| Configure Vercel API origin and backend CORS | browser login/demo flow succeeds from the deployed origin |
| Install gitleaks | V01 PASS for tree and history |
| Configure persistent report key | two separate process restarts verify the same signed report key |
| Re-run live smoke | health, login, demo, sessions, what-if, PDF, signature, CORS, SPA all pass |

## Phase B — Freeze the API boundary

1. Obtain a decision on current `/api` versus supplied `/api/v1`.
2. If compatibility is required, add a versioned adapter rather than changing current clients.
3. Generate OpenAPI for both surfaces and add contract tests.
4. Verify tenant isolation using two organizations and direct identifier access attempts.

## Phase C — Reliability

1. Replace `useWebSocket` naming with `useSessionPolling` unless a real WebSocket endpoint is introduced.
2. Add AbortController cleanup, 300-attempt timeout, capped exponential backoff, and visible offline/retry state.
3. Add file type/size validation in the browser and align it with the backend limit.
4. Add ErrorBoundary and focused API-wrapper tests.
5. Add health status feedback to the shell without blocking public navigation.

## Phase D — Scale and accessibility

1. Keep the backend node limit explicit and add a large-graph UX: batching, clustering, or a reduced-detail mode.
2. Add findings search, severity filters, pagination/virtualization, and stable deep links.
3. Audit keyboard navigation, focus order, labels, landmarks, contrast, and mobile layout.
4. Measure browser performance separately from core pipeline benchmarks.

## Phase E — Public frontend modernization decision

The group documents recommend Next.js for SSR and SEO. Treat that as an option, not a prerequisite. First prove whether public-page SEO and TTFB justify the migration. If selected:

- build a parallel public shell;
- reuse the tested API contract and auth behavior;
- preserve the current dashboard until full E2E parity passes;
- deploy staging first;
- switch traffic only after rollback and monitoring are verified.

## Release gates

- No unapproved API breaking change.
- No mock data in production paths.
- No secrets in source, history, deployment logs, or evidence.
- Local and live smoke results recorded separately.
- Main, deployed frontend, and deployed backend identify the same reviewed release.

