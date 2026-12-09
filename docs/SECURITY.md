# Security model

## Threats addressed

- **Malicious uploads:** extension allowlist, 2 MB body cap, node cap, parser
  errors mapped to 422, and temporary files removed in a `finally` block.
- **Unsafe rule execution:** Zero-Trust checks use a whitelisted AST evaluator;
  imports, private attributes, arbitrary calls, and dunder traversal are rejected.
- **Authentication:** Argon2 password hashes, signed access/refresh JWTs,
  refresh-token type checking, expiration validation, and user existence checks.
- **Tenancy:** every session, graph, engine-result, and report read filters on
  the authenticated organization id in the repository layer.
- **Abuse and browser exposure:** login/validation rate limits, strict CORS from
  `CORS_ORIGINS`, and security response headers.
- **Report integrity:** canonical JSON is SHA-256 hashed and signed with
  RSA-2048. Verification recomputes the digest and validates the signature.

## Key handling

Production should set `REPORT_PRIVATE_KEY_PEM` through a secret manager or
Render secret. When it is absent, the process creates an ephemeral RSA-2048
key, logs a warning, and labels the report signer `ephemeral-rsa-2048`; those
signatures are not durable across restarts.

`SECRET_KEY` is mandatory when `ENV=production`. No repository fallback secret
is used.

## Known limitations

- `create_all` is used at this checkpoint; an Alembic migration plan is still
  required for schema evolution.
- Blockchain anchoring remains explicitly `not_anchored` unless a future
  configured integration is added.
- Tier-2 ML is optional and disabled by default to keep deployment small and
  deterministic.
- The frontend contains legacy presentation components that are being reduced
  in the frontend-completion phase; the backend API is the source of truth.
