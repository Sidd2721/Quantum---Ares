# Security model and limitations

This document describes the security boundary of the current checkpoint. It
is not a claim that every production control is complete; live provider checks
and the adversarial hardening addendum remain tracked in `docs/PROGRESS.md`.

## Threat model

| Threat | Current control | Residual risk |
|---|---|---|
| Malicious or oversized upload | Extension allowlist, 10 MiB client/server cap, bounded line/edge/worker limits, temporary-file cleanup, credential-like input rejection, parser errors mapped to safe responses | Process isolation and a larger hostile corpus remain operational follow-up |
| Unsafe rule execution | Zero-Trust expressions use a whitelisted AST evaluator; imports, calls, dunders, and private traversal are rejected | The parser/engine process shares the service boundary; isolate it further for hostile multi-tenant workloads |
| Credential theft | Argon2 password hashes, signed access/refresh JWTs, expiry/type checks, refresh-token separation, and rate-limited login | Access tokens are held in browser storage for this SPA, which carries an XSS trade-off; HttpOnly-cookie migration is a future option |
| Cross-tenant disclosure | Repository reads require the authenticated organization; missing foreign resources return 404 | Full generated authorization-matrix evidence is a G7 gate |
| Abuse and browser exposure | Explicit CORS origins, login/validation rate limits, trusted proxy IP/CIDR allowlist, CSP/HSTS/Permissions headers, no-store on authenticated/PDF paths | Provider proxy CIDRs must be configured correctly at deployment |
| Report tampering | Canonical JSON receives SHA-256 and RSA-2048 signing; public-key endpoint and verification endpoint expose the result | Production requires durable `REPORT_SIGNING_KEY`; key-ring rotation is a G9 gate |
| Secret leakage in source or uploads | `.gitignore`, gitleaks scans, no committed user tokens, production secrets supplied by the platform, upload guard rejects credential-like literals without echoing values | Detection is conservative; users must still avoid uploading secrets |

## Upload and data handling

Only `.json`, `.yaml`, `.yml`, and `.tf` uploads are accepted. The limit is
`MAX_UPLOAD_BYTES=10485760` (10 MiB). The backend writes the request to a
temporary file for parsing and removes that file after the background job. The
raw uploaded content is not stored as a report artifact or logged by the
current pipeline. Scan metadata and derived results remain in the database
until the retention/deletion controls are completed in G7.

Do not upload credentials as test data. The upload guard rejects embedded AWS
keys, private-key markers, and quoted password/secret/token literals before the
temporary file is created. Rejection is safer than attempting to redact a
complex IaC document; the response contains only a generic code/message and
never the matched value.

## Authentication and tenancy

`/api/v1` is the canonical API. Login and registration return a bearer access
token plus a refresh token; protected routes require the access token. The
frontend stores the access token under `qa_token`, clears it on logout or
expiry, and performs at most one refresh attempt per request. This is a known
browser-storage trade-off: a successful XSS can read the token. CSP,
dependency review, and the G8 browser checks reduce exposure but do not change
that trade-off.

The client cannot assign its own `org_id`, role, or administrator flag through
the public signup/login payloads. Every tenant-owned session and report read
is filtered by organization id. A foreign resource is intentionally reported
as 404 rather than 403 to avoid an existence leak.

### Guest demo access

The login page offers a guest path that creates a unique disposable account
through the existing registration endpoint. It does not bypass authentication
or authorization and it does not provide data isolation beyond the normal
organization-scoped account model. Guest sessions are marked locally so the UI
can explain their disposable status; the marker is cleared on sign-out.

Guest access is intended for evaluation only. Users must not upload secrets,
personal data, or production infrastructure into a guest workspace. Operators
should apply the same registration rate limits, retention controls, and account
deletion policy to guest-created accounts as to ordinary accounts. The current
implementation does not claim automatic server-side expiry, so deployment
owners should add scheduled cleanup or an explicit guest-retention policy
before enabling the path for a high-volume public audience.

## Signing keys and report truth

`ENV=production` fails fast unless `REPORT_SIGNING_KEY` is present. Development
may use an ephemeral RSA key with a visible warning; such reports are not
expected to verify after a process restart. `REPORT_PRIVATE_KEY_PEM` is a
legacy development fallback and cannot bypass the production requirement.
Every report currently carries `anchor_status=not_anchored`; blockchain
anchoring is not implemented.

Store `SECRET_KEY`, `DATABASE_URL`, and `REPORT_SIGNING_KEY` only in the
platform secret manager. Never print them in shell transcripts, CI output,
issues, logs, or this repository. If a token is pasted into a chat or terminal
history, revoke it immediately and issue a new credential.

## Operational limitations

- Current startup schema handling uses guarded SQL/create-all compatibility;
  a complete migration framework and rollback-tested migration chain are not
  claimed.
- Tier-2 ML is optional and disabled by default; Tier-1 advisory output is
  deterministic and grounded in persisted scan results.
- Live Render/Neon evidence is pending until provider URLs and account actions
  are available.
- Account and scan deletion are available through the v1 API; retention
  scheduling and provider-level database backups remain deployment policy.
- Blockchain anchoring, Neo4j, TimescaleDB, SLSA/Sigstore provenance, and
  air-gap bundles are roadmap items.
