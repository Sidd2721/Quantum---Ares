# Environment contract

QUANTUM-ARES reads configuration from the process environment. Values in this
document are names and examples only; secrets belong in the local environment,
Render secret settings, or Vercel project settings, never in Git.

## Backend

| Variable | Required | Meaning |
|---|---|---|
| `ENV` | production | `production` enables fail-fast signing-key and CORS checks. |
| `SECRET_KEY` | production | JWT signing secret. Generate with `python -c "import secrets; print(secrets.token_urlsafe(48))"`. |
| `DATABASE_URL` | production | Neon pooled PostgreSQL URL. Use `sslmode=require`; local default is SQLite. |
| `CORS_ORIGINS` | production | Comma-separated production frontend origins. Preview URLs are not allowed by policy. |
| `CLERK_SECRET_KEY` | when Clerk is enabled | Clerk backend secret used only to verify/exchange Clerk sessions. Never expose it to Vite or commit it. |
| `CLERK_AUTHORIZED_PARTIES` | when Clerk is enabled | Comma-separated exact frontend origins allowed in Clerk `azp` claims. |
| `REPORT_SIGNING_KEY` | production | RSA private key material used for durable report signatures. Generate with `openssl genrsa 2048` and store as a multiline secret. |
| `MAX_UPLOAD_BYTES` | no | Defaults to `10485760` (10 MiB). |
| `MAX_GRAPH_EDGES` | no | Maximum derived graph edges; default is 5,000 to bound engine work. |
| `ENABLE_ML` | no | Defaults to `false`; Tier-2 ML is optional and not required by the core install. |
| `SEED_DEMO` | no | Must remain `false` in production. Development-only seeded login is not a production credential. |
| `DEMO_PASSWORD` | no | Optional generated demo password input; never commit or print it. |
| `TRUST_PROXY_HEADERS` | no | Enables forwarded-client-IP handling when the deployment proxy is trusted. |
| `TRUSTED_PROXY_IPS` | no | Comma-separated proxy IPs/CIDRs allowed to supply `X-Forwarded-For`; default is loopback only. |
| `STALE_SCAN_SECONDS` | no | Defaults to `900`; startup reaps scans stuck in `running`. |
| `SCAN_TIMEOUT_SECONDS` | no | Defaults to `300`; bounds a background scan. |
| `PORT` | Render | Supplied by Render; the container command binds `${PORT:-10000}`. |

`REPORT_PRIVATE_KEY_PEM` is a legacy development fallback only. It cannot
replace `REPORT_SIGNING_KEY` when `ENV=production`.

## Frontend

| Variable | Required | Meaning |
|---|---|---|
| `VITE_API_URL` | deployment | Backend origin, without `/api/v1`; the client appends `/api/v1`. |
| `VITE_CLERK_PUBLISHABLE_KEY` | when Clerk is enabled | Public Clerk key exposed to the browser; Vite requires the `VITE_` prefix. |
| `VITE_DEMO_MODE` | no | Must be absent or `false` in production. It is only for explicitly labeled local demo behavior. |

Example local frontend configuration:

```text
VITE_API_URL=http://127.0.0.1:8000
VITE_CLERK_PUBLISHABLE_KEY=pk_test_replace_with_your_clerk_publishable_key
```

## Deployment checklist

1. Put the pooled Neon URL in Render as `DATABASE_URL`.
2. Set the exact Vercel production origin in Render `CORS_ORIGINS`.
3. Set `ENV=production`, `SECRET_KEY`, and `REPORT_SIGNING_KEY` before the
   first production boot.
4. Set Vercel `VITE_API_URL` to the Render origin and redeploy the frontend.
5. If Clerk is enabled, set `CLERK_SECRET_KEY` and `CLERK_AUTHORIZED_PARTIES`
   on the backend, and `VITE_CLERK_PUBLISHABLE_KEY` on each frontend build.
6. Run `scripts/smoke.sh <RENDER_URL>/api/v1 <VERCEL_URL>` without printing
   the response bodies, tokens, or environment values.
