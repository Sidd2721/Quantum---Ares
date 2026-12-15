# QUANTUM-ARES deployment

The repository root is the Vite frontend and `saas_platform/backend` is the
FastAPI backend. Render uses two services: a Docker web service for the API and
a static site for the Vite SPA. Vercel can also serve the same `dist/` output.
The full variable contract is in [`ENV.md`](ENV.md).

## Neon Postgres

1. Create a Neon project and database.
2. Copy the pooled connection string, retaining `sslmode=require`.
3. In Render, set `DATABASE_URL` to that value.
4. Keep the database branch and restore procedure documented for the operator;
   never put the URL in Git or an issue.

## Render backend

1. Create a Docker Web Service from this repository, or apply the backend
   service in `render.yaml`.
2. Use the repository-root `Dockerfile` and let Render provide `$PORT`.
3. Set `ENV=production`, `SECRET_KEY`, `DATABASE_URL`, `CORS_ORIGINS`, and
   `REPORT_SIGNING_KEY` as secret values. Keep `ENABLE_ML=false`,
   `SEED_DEMO=false`, and `MAX_UPLOAD_BYTES=10485760`.
4. Set the health check to `/api/v1/health`.
5. Confirm the service returns `status=ok`, `db=ok`, and `fts=ok` or the
   explicitly documented `fts=disabled` fallback.

## Render frontend

The frontend must be a separate Render **Static Site**, not a Node web service
and not the FastAPI service. The frontend entry in `render.yaml` is the
canonical configuration:

```yaml
runtime: static
buildCommand: npm ci && npm run build
staticPublishPath: ./dist
routes:
  - type: rewrite
    source: /*
    destination: /index.html
```

The rewrite is required because React Router owns paths such as `/login`,
`/dashboard`, and `/dashboard/upload`; without it, refreshing a deep link asks
the CDN for a physical file and returns `404`. Render evaluates the rewrite
after checking for real assets, so hashed files in `dist/assets` continue to
load normally.

Set the static site build variable `VITE_API_URL` to the backend origin without
`/api/v1`. Vite embeds it at build time, so changing it requires a new frontend
build. After Render assigns the frontend URL, add that exact origin alongside
the Vercel origin in the backend `CORS_ORIGINS` value.

For Clerk sign-in, set `VITE_CLERK_PUBLISHABLE_KEY` on the static site and set
`CLERK_SECRET_KEY` plus `CLERK_AUTHORIZED_PARTIES` on the backend. The latter
must contain the exact Vercel and Render frontend origins, comma-separated. The
publishable key may be present in the browser bundle; the secret key must stay
in Render's backend environment only. The Clerk exchange endpoint verifies the
Clerk session and then returns the existing QUANTUM-ARES JWT pair.

Generate local secret material without storing it in the repository:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
openssl genrsa 2048
```

## Vercel frontend

1. Import the repository into Vercel with the project root at the repository
   root.
2. Use `npm run build` and `dist`.
3. Set `VITE_API_URL` to the Render backend origin, without `/api/v1`.
4. In Vercel Production set `VITE_CLERK_PUBLISHABLE_KEY` from the live Clerk instance.
   Use the matching backend instance and authorized origins described above.
   For an isolated demo with a test Clerk instance and a separate demo backend,
   set `CLERK_DEMO_MODE=true` and the matching test publishable key in the same
   Vercel environment. Remove the flag before switching to live authentication.
   By default the build rejects missing or development keys in production and checks the
   allowed Clerk script hostname against the publishable key. `vercel.json` may
   list both the Preview (`*.clerk.accounts.dev`) and Production (`clerk.<your-domain>`)
   script origins in `script-src` so Preview and Production builds both pass
   `scripts/check_vercel.mjs` and serve valid CSP headers.
   Existing email/password users can link their Clerk identity explicitly in
   Workspace Settings (`/dashboard/settings`) after signing in with their password.
5. Deploy the production branch and copy the resulting production origin into
   Render `CORS_ORIGINS`.
6. Redeploy the backend after changing CORS. Preview origins are intentionally
   not allowed by the production policy.

`vercel.json` provides the SPA rewrite and baseline security headers. The live
deployment must be inspected after every redeploy; a green Vercel build alone
does not prove that its bundle points at the current API.

## Verification

Local services:

```text
python -m uvicorn saas_platform.backend.main:app --port 8000
npm run dev:frontend -- --host 127.0.0.1 --port 5173
```

Canonical smoke command (run from Git Bash on Windows):

```bash
PYTHON_BIN=/c/Users/<you>/.../.venv311/Scripts/python.exe \
  scripts/smoke.sh http://127.0.0.1:8000/api/v1 http://127.0.0.1:5173
```

The smoke flow registers a disposable user, logs in, refreshes, queues the
bank demo, polls to completion, checks detail/what-if, creates and verifies a
signed PDF, checks CORS, and exercises the SPA root and dashboard rewrite. It
does not print tokens or response bodies.

For live verification, use the same command with the Render URL and Vercel
production URL only after confirming Neon is connected:

```bash
scripts/smoke.sh https://<render-service>.onrender.com/api/v1 https://<production>.vercel.app
```

## Rollback

Redeploy the last known-good Render deployment and Vercel production
deployment, then rerun the smoke command. Do not rotate `REPORT_SIGNING_KEY`
during a routine rollback; report signatures must remain verifiable across the
restart. See the runbook added in the operations hardening goal for incident
and database-restore procedures.
