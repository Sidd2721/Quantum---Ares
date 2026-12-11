# QUANTUM-ARES release notes

## Candidate: v1.0.0-rc1

This candidate is intended for review, not automatic merge. It contains the
real-data v1 API, async scan polling, five deterministic engines, signed PDF
verification, responsive results views, and reproducible local verification.

### Verified locally

- Python 3.11 test suite: 38 passed.
- Canonical local v1 smoke: register, login, refresh, demo validation, polling,
  detail, what-if, PDF, signature verification, CORS, and SPA rewrite passed.
- Frontend typecheck/build and Playwright reliability/graph-scale checks pass.
- Gitleaks history/tree scan found no leaks in the current checkout.

### Review limits

Live Render/Neon evidence is pending. The currently public Vercel deployment
was observed to be stale and must be redeployed from this branch. Blockchain
anchoring, durable key rotation, Neo4j/TimescaleDB, SLSA/Sigstore, air-gap
bundles, and Tier-2 ML remain roadmap items.
