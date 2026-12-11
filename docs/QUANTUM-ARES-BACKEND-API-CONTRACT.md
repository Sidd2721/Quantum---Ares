# QUANTUM-ARES Backend API Contract

## Contract decision

`/api/v1` is the canonical public contract. The existing `/api` routes remain
available as a backward-compatible legacy layer for the shipped frontend.

## Public v1 endpoints

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/api/v1/auth/login` | No | Login and bearer token |
| POST | `/api/v1/auth/register` | No | Create an organization and user |
| POST | `/api/v1/auth/refresh` | Refresh token | Issue a new access token |
| GET | `/api/v1/auth/me` | Yes | Current user |
| GET | `/api/v1/health` | No | Database and FTS readiness |
| POST | `/api/v1/validate` | Yes | Queue a scan |
| POST | `/api/v1/demo/{scenario}` | No | Queue a labelled public demo |
| GET | `/api/v1/scans` | Yes | Paginated/searchable scan list |
| GET | `/api/v1/scans/{id}` | Yes | Full scan detail |
| GET | `/api/v1/scans/{id}/status` | Yes | Lowercase lifecycle status |
| GET | `/api/v1/scans/{id}/patches` | Yes | Auto-fix patch registry |
| GET | `/api/v1/scans/{id}/opinion` | Yes | Grounded scan opinion |
| POST | `/api/v1/whatif` | Yes | Projected remediation delta |
| GET/POST | `/api/v1/autofix` | Yes | List or project fixes |
| GET/POST | `/api/v1/reports` | Yes | List or create reports |
| GET | `/api/v1/reports/{id}/download` | Yes | Signed PDF download |
| GET | `/api/v1/reports/public-key` | No | Active signing public key |
| POST | `/api/v1/reports/verify` | Yes | Verify a stored report |
| POST | `/api/v1/verify` | Yes | Compatibility verify route |

## Login response

```json
{
  "access_token": "<bearer-token>",
  "token_type": "bearer",
  "expires_in": 86400
}
```

Additional compatibility fields may be returned for the current frontend.

## Health response

```json
{
  "status": "ok",
  "db": "ok",
  "fts": "ok",
  "version": "7.45"
}
```

`fts` is the result of a real SQLite FTS5 or PostgreSQL tsvector/GIN probe. It
may be `disabled` when the configured database cannot provide the index.

## Queue response

```json
{
  "scan_id": "uuid",
  "status": "pending",
  "message": "scan queued"
}
```

The background lifecycle is:

```text
pending -> running -> complete
pending -> running -> failed
```

The public status values are exactly:

```text
pending | running | complete | failed
```

## Scan detail

Completed scans include:

```text
id
org_id
name
status
graph_json
findings
security_index
score_breakdown
risk_summary
ai_opinions
auto_fix_patches
created_at
completed_at
```

## Security and errors

- Protected routes require `Authorization: Bearer <access_token>`.
- Cross-tenant resources return 404, avoiding existence leaks.
- Invalid credentials return 401.
- Invalid input returns a structured error envelope.
- Oversized uploads return 413.
- Rate limits return 429.
- Unexpected production errors return a generic 500 envelope.
- Upload types are `.json`, `.yaml`, `.yml`, and `.tf`.
- The upload limit is 10 MiB (`10485760` bytes).
- Production requires `REPORT_SIGNING_KEY` and explicit `CORS_ORIGINS`.
- The client token convention is `qa_token`; localStorage XSS trade-offs are
  documented in `SECURITY.md`.

## Compatibility rule

The legacy `/api` contract is not silently rewritten. Adapters translate
legacy sessions/camelCase/uppercase statuses to v1 scans/snake_case/lowercase
statuses. OpenAPI is generated from the running application so the two route
families cannot drift from the deployed code.
