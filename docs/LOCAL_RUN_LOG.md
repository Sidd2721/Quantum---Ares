# QUANTUM-ARES — Local Run and GitHub Handoff Log

Run date: `2026-12-10`  
Repository: `C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares`  
Branch: `finish/quantum-ares`

## Runtime setup

- Backend: `http://127.0.0.1:8000`
- Frontend: `http://127.0.0.1:5174`
- `5173` was already occupied by an unrelated process from `C:\Users\avadu\OneDrive\Desktop\3d`; it was not stopped or modified.
- Local verification used a fresh SQLite file (`local_run.db`), `SEED_DEMO=true`, `ENABLE_ML=false`, and a local-only secret. No local secret or token is committed.
- The read-only source at `C:\dev\Quantum_Ares` was not modified.

## Commands and real output

### Backend and frontend

```text
\.venv311\Scripts\python.exe -m uvicorn saas_platform.backend.main:app --host 127.0.0.1 --port 8000
INFO:     Application startup complete.
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)

$env:VITE_API_URL='http://127.0.0.1:8000'; npm run dev:frontend -- --host 127.0.0.1 --port 5174
VITE v6.3.5  ready in 668 ms
➜  Local:   http://127.0.0.1:5174/
```

### Local smoke suite

Command:

```text
bash scripts/smoke.sh http://127.0.0.1:8000 http://127.0.0.1:5174
```

Output:

```text
PASS health
PASS login
PASS demo_validate
PASS sessions
PASS whatif
PASS pdf
PASS verify
PASS cors_preflight
PASS frontend
SMOKE_PASS
```

### Browser flow

Command:

```text
$env:PLAYWRIGHT_BASE_URL='http://127.0.0.1:5174'; npm run test:e2e
```

Output:

```text
Running 1 test using 1 worker
[1/1] tests\\e2e\\quantum-ares.spec.ts:3:1 › bank demo renders graph, score, AutoFix delta and signed PDF download
1 passed (7.3s)
```

The flow covers login, bank demo loading, graph rendering, score view, AutoFix delta, signed PDF download, and zero browser console errors.

### Full verification matrix

Command:

```text
RUN_E2E=true RUN_SMOKE=true PLAYWRIGHT_BASE_URL=http://127.0.0.1:5174 SMOKE_API_URL=http://127.0.0.1:8000 SMOKE_FRONTEND_URL=http://127.0.0.1:5174 .venv311\\Scripts\\python.exe scripts\\verify.py
```

Result:

```text
V01 PENDING: gitleaks is not installed; tree/history scan pending
V02 PASS: required packages present; ML packages found: 0
V03 PASS: no banned patterns found
V04 PASS: pytest with coverage
V05 PASS: mutation check, 3/3 regressions caught
V06 PASS: 9/9 JSON/YAML/Terraform fixtures
V07 PASS: scoring semantics
V08 PASS: auth, tenancy, upload, what-if, report and advisory gates
V09 PASS: contract, input bounds, CORS and error-envelope gates
V10 PASS: refresh-token tamper and expiry gates
V11 PASS: RSA signing, verification and anchor-status gates
V12 PASS: login rate-limit gate
V13 PASS: production secret configuration gate
V14 PASS: OpenAPI has no drift
V15 PASS: typecheck and production build
V16 PASS: Playwright E2E, 1 passed (5.8s)
V17 PASS: docker compose config
V18 PASS: local smoke suite, SMOKE_PASS
V19 PASS: claims measured; rules=20 templates=10 coverage=86% fixtures=9
V20 PASS: required documentation
```

V19 benchmark evidence from the same run: `1000=3.247s / 1MiB`, `5000=16.635s / 5MiB`, `10000=34.871s / 10MiB`.

## Frontend deployment evidence

- Vercel project: `quantum-ares`
- Deployment status: `Ready`
- Alias: [https://quantum-ares.vercel.app](https://quantum-ares.vercel.app)
- Inspect record: [Vercel deployment details](https://vercel.com/avadutsakpal6428-7119s-projects/quantum-ares/GBUCBxvADALnFSYVtNoa6gogdY3d)
- The deployment was created from the current local source. The connected GitHub repository still needs the current branch pushed before Git-based automatic deployments represent this state.

## Remaining external gates

- V01 needs a gitleaks installation or an equivalent approved history scan.
- Render backend and Neon database are not yet live; no live backend claim is made.
- The GitHub credential pasted in the original request must be revoked. It was not used, stored, or committed by this project.

