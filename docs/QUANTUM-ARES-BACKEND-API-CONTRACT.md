# QUANTUM-ARES Backend API Contract Review

This file records the contract decision required by the supplied integration documents. The current, generated contract is [`API_CONTRACT.md`](API_CONTRACT.md) and is verified against [`openapi.json`](../openapi.json).

## Current canonical contract

- Base path: `/api`; root health is `/health`.
- Authentication response: `accessToken`, `refreshToken`, and `user`.
- Core resource name: `session`, not `scan`.
- Status values: `PENDING`, `RUNNING`, `COMPLETE`, `FAILED`.
- Upload input: multipart `file` or a permitted demo scenario.
- Result payload: `graph`, `scores`, `violations`, `attack_paths`, `qvi_results`, `sbom`, `compliance`, and `metadata`.
- Equivalent remediation/advisory routes: `/api/autofix`, `/api/whatif`, and `/api/chat`.

## Supplied external contract

The supplied documents describe `/api/v1` with `scan` resources, snake_case login fields, `fts` health, lowercase statuses, `qa_token`, `/patches`, and `/opinion`. That is not wire-compatible with the current API.

## Decision and safe migration rule

The current contract must remain stable for the shipped frontend. If another group client requires `/api/v1`, implement a separate compatibility router with explicit request/response adapters:

1. Keep `/api` unchanged.
2. Add `/api/v1/auth/login`, `/health`, `/validate`, `/scans`, `/scans/{id}`, `/status`, `/patches`, and `/opinion` only through adapter functions.
3. Translate `sessionId ↔ scan_id`, camelCase ↔ snake_case, uppercase ↔ lowercase statuses, and result field names.
4. Define the `fts` health meaning; do not return a fabricated value.
5. Add contract tests for valid responses, 401, 404, 413, pagination, and organization isolation.
6. Update the frontend only after both contracts pass against the same backend.

Until that work is authorized and tested, the `/api/v1` document is a compatibility target, not a claim about the deployed current API.

