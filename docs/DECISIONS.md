# Architecture and Production Decisions

## D1 — Upload limit

The client and server enforce a 10 MiB (`10485760` byte) upload limit. The
existing node cap and parser execution budget remain separate controls.

## D2 — API compatibility

`/api/v1` is the canonical public contract. The existing `/api` routes remain
as a compatibility layer for the shipped frontend. v1 adapts scan/snake_case/
lowercase-status responses without silently changing the legacy wire contract.

Cross-tenant resources return 404 to avoid existence leaks; role or permission
failures use 403 when applicable.

## D3 — Search health

The v1 health endpoint probes a real SQLite FTS5 search structure locally and a
PostgreSQL tsvector/GIN structure on PostgreSQL. It reports `disabled` when the
configured search capability is unavailable; it never hardcodes `fts: ok`.

## D4 — Demo data

Public demos are explicitly labelled demo/offline scenarios. Production does
not seed a known password. User scan data is never replaced with demo output.

## D5 — Claims

Measured claims remain 20 rules, 10 templates, and HTTP polling. Any future
50-rule claim is roadmap-only until measured.

## D6 — Tokens

The v1 access-token field is `access_token` and the client convention is
`qa_token`. Access tokens default to the documented 86400-second lifetime;
refresh handling remains separate. Storing tokens in localStorage carries an
XSS trade-off documented in `SECURITY.md`.

## D7 — Status mapping

Legacy uppercase persistence values are translated in one tested mapping to
the v1 values `pending`, `running`, `complete`, and `failed`.

## D8 — No framework or queue migration

No framework migration or Celery/Redis adoption is part of this release.

## D9 — Report signing

Production requires `REPORT_SIGNING_KEY`. Development may use an ephemeral key
with a warning. Reports store their public key so an existing report remains
verifiable after a process restart; `/api/v1/reports/public-key` exposes the
active key and key id.

## D10 — Rate limiting

The rate limiter uses the forwarded client address only when
`TRUST_PROXY_HEADERS=true`; otherwise it uses the direct connection address.
Render is configured to trust its proxy boundary, and the behavior is tested.

## D11 — Seeded credentials

`SEED_DEMO` is disabled in the production Render manifest. Public demos use a
generated password that is never returned to the caller.

## D12 — Stale scans

Startup reaps running scans older than `STALE_SCAN_SECONDS` and records a
failure message visible through the status endpoint.

## D13 — Database

PostgreSQL URLs are normalized with `sslmode=require` for non-local databases,
`pool_pre_ping` remains enabled, and known additive columns are added with
guarded migrations before search-index initialization.

## D14 — Production CORS

Production CORS is supplied explicitly through `CORS_ORIGINS`. Preview origins
are not implicitly allowed; the production Vercel origin must be configured by
the deployment owner.
