# Definition of Done checklist — G6 baseline

The supplied Professional Goal checklist was not present as a file in this
fresh clone, so this checklist transcribes the authoritative completion
prompts and records only evidence available in this repository.

| Area | Check | Status | Evidence |
|---|---|---|---|
| Product | IaC upload produces graph, five engines, score, what-if, signed PDF | PASS | V06, V08, V21, local smoke |
| API | `/api/v1` contract is additive and `/api` remains compatible | PASS | OpenAPI V14, V21–V23 |
| Auth | Signup/login/refresh/me, expiry handling, org-scoped reads | PASS locally | V08, V10, V21; rotation/reuse remains G7 |
| Upload | `.json/.yaml/.yml/.tf`, 10 MiB boundary, safe error | PASS | V22 and backend tests |
| Async lifecycle | pending → running → complete/failed with persisted status | PASS | V23 and local smoke |
| Frontend | nine result views, API service, polling, error/offline states | PASS locally | V24–V27, Playwright reliability |
| Graph | search/focus, zones, attack path, pagination, >1,000 batching | PASS locally | V28, graph-scale Playwright |
| Reports | signed download, public key, verify, not_anchored truth | PASS locally | V33, local smoke |
| Deployment | Render Docker shape, Vercel rewrite, Neon instructions | PASS configuration | `Dockerfile`, `render.yaml`, `vercel.json`, `docs/DEPLOY.md` |
| Live operations | HTTPS, CORS, rate limit, persistence, restart, logs, cold start | PENDING | V29; Render/Neon inputs required |
| Security hardening | adversarial corpus, output injection, retention, CSP, tool triage | PENDING | G7–G9 |
| Documentation | README, env, deploy, security, migration, claims, deck edits | PASS | V20/V30 after this goal |
| Independent repeat | fresh clone follows README and reproduces checks | PASS locally | V31 and `docs/FRESH_CLONE_EVIDENCE.md`; live/provider checks remain pending |
| Release | clean branch, remote push, PR, tag, final traceability | PENDING | G14; user approvals required |
