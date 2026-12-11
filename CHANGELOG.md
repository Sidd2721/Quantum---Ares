# Changelog

## Unreleased — `integrate/ultimate`

- Added the additive `/api/v1` contract with async scan lifecycle, tenant
  filters, health/FTS reporting, reports, verification, and what-if routes.
- Added production configuration gates for CORS, durable report signing, the
  10 MiB upload limit, stale-scan reaping, guarded schema setup, and Render's
  `$PORT`.
- Added a single frontend API service, bounded polling, auth-expiry handling,
  route-level lazy loading, error/offline states, and responsive navigation.
- Added selective group-idea integration, graph search/focus, large-graph
  batching, findings pagination, severity semantics, and an executive score
  summary without importing mock auth or mock stores.
- Added the v1 local smoke flow, measured claims, deployment environment
  contract, migration guide, security model, and sign-off evidence.

## Historical baseline

The original v7.45 application and Phase 1A recovery history are preserved in
the repository history and the `baseline-v0` tag. See `docs/PROGRESS.md` for
the recovery and evidence trail.
