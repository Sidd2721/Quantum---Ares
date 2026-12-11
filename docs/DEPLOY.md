# QUANTUM-ARES deployment

The repository root is the Vite frontend and `saas_platform/backend` is the
FastAPI backend. Render runs the root `Dockerfile`; Vercel serves the root
`dist/` output. The full variable contract is in [`ENV.md`](ENV.md).

## Neon Postgres

1. Create a Neon project and database.
2. Copy the pooled connection string, retaining `sslmode=require`.
3. In Render, set `DATABASE_URL` to that value.
4. Keep the database branch and restore procedure documented for the operator;
   never put the URL in Git or an issue.

## Render backend

1. Create a Docker Web Service from this repository, or apply `render.yaml`.
2. Use the repository-root `Dockerfile` and let Render provide `$PORT`.
3. Set `ENV=production`, `SECRET_KEY`, `DATABASE_URL`, `CORS_ORIGINS`, and
   `REPORT_SIGNING_KEY` as secret values. Keep `ENABLE_ML=false`,
   `SEED_DEMO=false`, and `MAX_UPLOAD_BYTES=10485760`.
4. Set the health check to `/api/v1/health`.
5. Confirm the service returns `status=ok`, `db=ok`, and `fts=ok` or the
   explicitly documented `fts=disabled` fallback.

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
4. Deploy the production branch and copy the resulting production origin into
   Render `CORS_ORIGINS`.
5. Redeploy the backend after changing CORS. Preview origins are intentionally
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
