# Contributing to QUANTUM-ARES

1. Create a focused branch from `integrate/ultimate` (or the current release
   branch) and explain the user-facing or security impact in the PR.
2. Use Python 3.11, install `requirements.txt`, and run `pytest -q`.
3. Run `npm ci`, `npm run typecheck`, and `npm run build` for frontend changes.
4. Add or update a fixture/test for parser, engine, API, or UI behavior. Never
   commit tokens, `.env` files, databases, generated PDFs, or user topology.
5. Keep PASS/PENDING evidence honest in `docs/EVIDENCE.md`; provider-dependent
   checks need a reproducible URL and timestamp.

Security reports should not be opened as public issues. Use the repository
security contact or a private maintainer channel and include reproduction
steps without real credentials or customer data.
