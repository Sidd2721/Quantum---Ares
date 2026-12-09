# QUANTUM-ARES deployment

The repository root is the Vite frontend and `saas_platform/backend` is the
FastAPI backend. The backend is packaged by `Dockerfile`; Vercel serves the
static `dist/` output.

## Neon Postgres

1. Create a Neon project and database.
2. Copy the pooled connection string from Neon.
3. In Render, set `DATABASE_URL` to that value. The application normalizes
   `postgres://`/`postgresql://` to `postgresql+psycopg2://` and adds
   `sslmode=require` for remote databases.

## Render backend

1. Create a Web Service from this repository.
2. Choose Docker and use the repository `Dockerfile`, or apply `render.yaml`
   as a Blueprint.
3. Set these environment variables:

   - `ENV=production`
   - `SECRET_KEY=<long random value>`
   - `DATABASE_URL=<Neon connection string>`
   - `CORS_ORIGINS=<Vercel production URL>`
   - `ENABLE_ML=false`
   - `SEED_DEMO=true` for the demo login only

4. Confirm Render health checks `GET /health` and returns `status=ok`, a
   version, and `db=ok`.

## Vercel frontend

1. Import the same repository into Vercel.
2. Keep the project root at the repository root (the Vite app lives at root,
   not in a nested duplicate frontend directory).
3. Build command: `npm run build`; output directory: `dist`.
4. Set `VITE_API_URL` to the Render backend origin, without `/api`.
5. Deploy and add the Vercel URL to Render's `CORS_ORIGINS`.
6. Redeploy the backend after changing CORS so the browser can call it.

## Local verification

```text
python -m uvicorn saas_platform.backend.main:app --port 8000
npm run dev:frontend -- --host 127.0.0.1
scripts/smoke.sh http://127.0.0.1:8000 http://127.0.0.1:5173
```

The smoke script exercises health, login, a real demo pipeline, sessions,
what-if scoring, PDF generation, signature verification, CORS, and the SPA
rewrite. Render free instances can take roughly 30–50 seconds to wake; the
frontend should show a retry/waking state while waiting.

## Keep-alive note

For a demo or judging window, an external uptime pinger may call `GET /health`
at a modest interval. This reduces cold starts but is not a production
availability guarantee; observe the provider's terms and limits.
