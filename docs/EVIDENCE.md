# QUANTUM-ARES Verification Evidence

Generated: `2026-12-11T15:32:16.994046+00:00`
Commit: `73cc8ad4c8cb02139e01cd5448ed2b7ef834c173`

| Check | Status | Command |
|---|---|---|
| V01 | **PASS** | `gitleaks detect --source <repo>` |
| V02 | **PASS** | `C:\dev\QARES\.venv311\Scripts\python.exe -m pip list --format=json` |
| V03 | **PASS** | `static source ban scan` |
| V04 | **PASS** | `pytest with coverage` |
| V05 | **PASS** | `python scripts/mutation_check.py` |
| V06 | **PASS** | `python -m quantum_ares_core.cli validate docs/examples/*.{json,yaml,tf}` |
| V07 | **PASS** | `pytest scoring semantics` |
| V08 | **PASS** | `auth, tenancy, upload, what-if, report and advisory gates` |
| V09 | **PASS** | `contract, input bounds, CORS and error-envelope gates` |
| V10 | **PASS** | `refresh-token tamper and expiry gates` |
| V11 | **PASS** | `RSA signing, verification and anchor-status gates` |
| V12 | **PASS** | `login rate-limit gate` |
| V13 | **PASS** | `production secret configuration gate` |
| V16 | **PENDING** | `RUN_E2E=true npm run test:e2e` |
| V17 | **PASS** | `docker compose config` |
| V18 | **PENDING** | `scripts/smoke.sh <BASE_API_URL> <FRONTEND_URL>` |
| V19 | **PASS** | `python scripts/measure_claims.py` |
| V14 | **PASS** | `python backend/scripts/export_openapi.py && git diff --exit-code -- openapi.json` |
| V15 | **PASS** | `npm run typecheck && npm run build` |
| V20 | **PASS** | `test required documentation` |
| V21 | **PASS** | `v1 endpoint contract and organization-isolation gates` |
| V22 | **PASS** | `v1 upload extension, 10 MiB limit, and rate-limit gates` |
| V23 | **PASS** | `v1 health/FTS, async status, detail, patches, opinion, and report gates` |
| V24 | **PASS** | `python scripts/frontend_reliability_check.py` |
| V25 | **PASS** | `python scripts/frontend_reliability_check.py` |
| V26 | **PASS** | `python scripts/frontend_reliability_check.py` |
| V27 | **PASS** | `python scripts/frontend_reliability_check.py` |
| V28 | **PASS** | `RUN_GRAPH_SCALE=true npx playwright test tests/e2e/graph-scale.spec.ts` |
| V29 | **PENDING** | `RENDER_URL=<url> VERCEL_URL=<url> RUN_LIVE=true python scripts/verify.py` |
| V30 | **PASS** | `python scripts/measure_claims.py (V19) && compare README.md with docs/CLAIMS.md` |
| V31 | **PASS** | `fresh-clone evidence recorded in docs/FRESH_CLONE_EVIDENCE.md` |
| V32 | **PASS** | `hostile-review evidence recorded in docs/HOSTILE_REVIEW.md` |
| V33 | **PASS** | `production signing, reaper, proxy, and idempotent-schema gates` |

## Trimmed command output

### V01 — PASS

```text
8:52PM INF 47 commits scanned.
8:52PM INF scanned ~1343416 bytes (1.34 MB) in 1.06s
8:52PM INF no leaks found
```

### V02 — PASS

```text
required packages present; ML packages found: 0
```

### V03 — PASS

```text
no banned patterns found
```

### V04 — PASS

```text
......................................                                   [100%]
============================== warnings summary ===============================
.venv311\Lib\site-packages\starlette\testclient.py:36
  C:\dev\QARES\.venv311\Lib\site-packages\starlette\testclient.py:36: DeprecationWarning: The anyio.abc.BlockingPortal alias is deprecated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

tests/test_api_v1.py::test_v1_contract_async_scan_search_reports_and_cross_tenant
  C:\dev\QARES\.venv311\Lib\site-packages\passlib\handlers\argon2.py:716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.metadata directly to query for argon2-cffi's packaging metadata.
    _argon2_cffi.__version__, max_version)

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html

---------- coverage: platform win32, python 3.11.9-final-0 -----------
Name                                            Stmts   Miss  Cover
-------------------------------------------------------------------
quantum_ares_core\__init__.py                       0      0   100%
quantum_ares_core\advisory\__init__.py              0      0   100%
quantum_ares_core\advisory\advisor.py              14      3    79%
quantum_ares_core\advisory\tier1_rules.py          19      5    74%
quantum_ares_core\advisory\tier2_semantic.py       53     35    34%
quantum_ares_core\autofix\__init__.py               2      0   100%
quantum_ares_core\autofix\engine.py                83     16    81%
quantum_ares_core\cli.py                           34     34     0%
quantum_ares_core\compliance\__init__.py            0      0   100%
quantum_ares_core\compliance\m
...[trimmed]
```

### V05 — PASS

```text
ZT rule id: CAUGHT
cated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

tests/test_api_v1.py::test_v1_contract_async_scan_search_reports_and_cross_tenant
  C:\dev\QARES\.venv311\Lib\site-packages\passlib\handlers\argon2.py:716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.metadata directly to query for argon2-cffi's packaging metadata.
    _argon2_cffi.__version__, max_version)

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
=========================== short test summary info ===========================
FAILED tests/test_engines.py::test_zero_trust_detects_violations_and_scores
1 failed, 37 passed, 2 warnings in 14.63s
scoring weight: CAUGHT
ated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

tests/test_api_v1.py::test_v1_contract_async_scan_search_reports_and_cross_tenant
  C:\dev\QARES\.venv311\Lib\site-packages\passlib\handlers\argon2.py:716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.metadata directly to query for argon2-cffi's packaging metadata.
    _argon2_cffi.__version__, max_version)

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
=========================== short test summary info ===========================
FAILED tests/test_engines.py::test_scoring_engine_hand_computed_and_clamping
1 failed, 37 passed, 2 warnings in 13.72s
attack-path condition: CAUGHT
716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.met
...[trimmed]
```

### V06 — PASS

```text
bank.json: exit=0
bank.yaml: exit=0
bank.tf: exit=0
hospital.json: exit=0
hospital.yaml: exit=0
hospital.tf: exit=0
government.json: exit=0
government.yaml: exit=0
government.tf: exit=0
```

### V07 — PASS

```text
.                                                                        [100%]
1 passed, 13 deselected in 1.07s
```

### V08 — PASS

```text
.                                                                        [100%]
============================== warnings summary ===============================
.venv311\Lib\site-packages\starlette\testclient.py:36
  C:\dev\QARES\.venv311\Lib\site-packages\starlette\testclient.py:36: DeprecationWarning: The anyio.abc.BlockingPortal alias is deprecated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

tests/test_backend.py::test_backend_auth_tenancy_upload_whatif_report_and_advisory
  C:\dev\QARES\.venv311\Lib\site-packages\passlib\handlers\argon2.py:716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.metadata directly to query for argon2-cffi's packaging metadata.
    _argon2_cffi.__version__, max_version)

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
1 passed, 2 warnings in 3.89s
```

### V09 — PASS

```text
.                                                                        [100%]
============================== warnings summary ===============================
.venv311\Lib\site-packages\starlette\testclient.py:36
  C:\dev\QARES\.venv311\Lib\site-packages\starlette\testclient.py:36: DeprecationWarning: The anyio.abc.BlockingPortal alias is deprecated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

tests/test_security_gates.py::test_contract_endpoints_and_cors
  C:\dev\QARES\.venv311\Lib\site-packages\passlib\handlers\argon2.py:716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.metadata directly to query for argon2-cffi's packaging metadata.
    _argon2_cffi.__version__, max_version)

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
1 passed, 3 deselected, 2 warnings in 3.69s
```

### V10 — PASS

```text
.                                                                        [100%]
============================== warnings summary ===============================
.venv311\Lib\site-packages\starlette\testclient.py:36
  C:\dev\QARES\.venv311\Lib\site-packages\starlette\testclient.py:36: DeprecationWarning: The anyio.abc.BlockingPortal alias is deprecated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

tests/test_security_gates.py::test_refresh_tampering_expiry_and_report_key_size
  C:\dev\QARES\.venv311\Lib\site-packages\passlib\handlers\argon2.py:716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.metadata directly to query for argon2-cffi's packaging metadata.
    _argon2_cffi.__version__, max_version)

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
1 passed, 3 deselected, 2 warnings in 3.75s
```

### V11 — PASS

```text
.                                                                        [100%]
============================== warnings summary ===============================
.venv311\Lib\site-packages\starlette\testclient.py:36
  C:\dev\QARES\.venv311\Lib\site-packages\starlette\testclient.py:36: DeprecationWarning: The anyio.abc.BlockingPortal alias is deprecated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

tests/test_security_gates.py::test_refresh_tampering_expiry_and_report_key_size
  C:\dev\QARES\.venv311\Lib\site-packages\passlib\handlers\argon2.py:716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.metadata directly to query for argon2-cffi's packaging metadata.
    _argon2_cffi.__version__, max_version)

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
1 passed, 3 deselected, 2 warnings in 3.83s
```

### V12 — PASS

```text
.                                                                        [100%]
============================== warnings summary ===============================
.venv311\Lib\site-packages\starlette\testclient.py:36
  C:\dev\QARES\.venv311\Lib\site-packages\starlette\testclient.py:36: DeprecationWarning: The anyio.abc.BlockingPortal alias is deprecated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

tests/test_security_gates.py::test_login_rate_limit_is_enforced
  C:\dev\QARES\.venv311\Lib\site-packages\passlib\handlers\argon2.py:716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.metadata directly to query for argon2-cffi's packaging metadata.
    _argon2_cffi.__version__, max_version)

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
1 passed, 3 deselected, 2 warnings in 3.74s
```

### V13 — PASS

```text
.                                                                        [100%]
============================== warnings summary ===============================
.venv311\Lib\site-packages\starlette\testclient.py:36
  C:\dev\QARES\.venv311\Lib\site-packages\starlette\testclient.py:36: DeprecationWarning: The anyio.abc.BlockingPortal alias is deprecated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
1 passed, 3 deselected, 1 warning in 4.52s
```

### V16 — PENDING

```text
requires running backend/frontend and an installed browser
```

### V17 — PASS

```text
name: qares
services:
  backend:
    build:
      context: C:\dev\QARES
      dockerfile: Dockerfile
    depends_on:
      db:
        condition: service_healthy
        required: true
    environment:
      CORS_ORIGINS: http://localhost
      DATABASE_URL: postgresql://quantum_ares:quantum_ares_local_only@db:5432/quantum_ares
      ENABLE_ML: "false"
      ENV: development
      MAX_UPLOAD_BYTES: "10485760"
      SECRET_KEY: local-compose-only-change-me
      SEED_DEMO: "true"
    networks:
      default: null
    ports:
      - mode: ingress
        target: 8000
        published: "8000"
        protocol: tcp
  db:
    environment:
      POSTGRES_DB: quantum_ares
      POSTGRES_PASSWORD: quantum_ares_local_only
      POSTGRES_USER: quantum_ares
    healthcheck:
      test:
        - CMD-SHELL
        - pg_isready -U quantum_ares -d quantum_ares
      timeout: 5s
      interval: 5s
      retries: 12
    image: postgres:16-alpine
    networks:
      default: null
    volumes:
      - type: volume
        source: quantum_ares_pg
        target: /var/lib/postgresql/data
        volume: {}
  frontend:
    build:
      context: C:\dev\QARES
      dockerfile: frontend.Dockerfile
      args:
        VITE_API_URL: http://localhost:8000
    depends_on:
      backend:
        condition: service_started
        required: true
    networks:
      default: null
    ports:
      - mode: ingress
        target: 80
        published: "80"
        protocol: tcp
networks:
  default:
    name: qares_default
volumes:
  quantum_ares_pg:
    name: qares_quantum_ares_pg
```

### V18 — PENDING

```text
requires running services; set RUN_SMOKE=true to execute
```

### V19 — PASS

```text
WARNING: Node count > 5000. Flagging for Neo4j routing.
CLAIMS_MEASURED
rules=20 templates=10 coverage=85% fixtures=9
benchmark_1000=3.144s peak=1MiB
benchmark_5000=16.160s peak=5MiB
benchmark_10000=31.381s peak=10MiB
```

### V14 — PASS

```text
openapi.json has no drift
```

### V15 — PASS

```text

> @quantum/ares-dashboard@0.0.1 typecheck
> tsc --noEmit --noEmit



> @quantum/ares-dashboard@0.0.1 build
> vite build

vite v6.3.5 building for production...
(node:25420) [DEP0205] DeprecationWarning: `module.register()` is deprecated. Use `module.registerHooks()` instead.
(Use `node --trace-deprecation ...` to show where the warning was created)
transforming...
âœ“ 2262 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                              0.45 kB â”‚ gzip:   0.30 kB
dist/assets/index-Dcob3k4d.css              89.46 kB â”‚ gzip:  14.45 kB
dist/assets/clock-D7z3GkHM.js                0.36 kB â”‚ gzip:   0.28 kB
dist/assets/eye-CzN-q12V.js                  0.44 kB â”‚ gzip:   0.31 kB
dist/assets/zap-DV96AG0-.js                  0.45 kB â”‚ gzip:   0.32 kB
dist/assets/download-DFjjjMB2.js             0.45 kB â”‚ gzip:   0.33 kB
dist/assets/shield-B5So-R_y.js               0.45 kB â”‚ gzip:   0.33 kB
dist/assets/file-text-BfEbVvsT.js            0.52 kB â”‚ gzip:   0.33 kB
dist/assets/useSessions-DF0iPbo2.js          0.62 kB â”‚ gzip:   0.40 kB
dist/assets/upload-BQxieXhF.js               1.30 kB â”‚ gzip:   0.52 kB
dist/assets/createLucideIcon-eDZGifDd.js     1.74 kB â”‚ gzip:   0.73 kB
dist/assets/ThreeJSHero-B4hZ9OZw.js          2.52 kB â”‚ gzip:   1.34 kB
dist/assets/ReportsTab-Cb80r83t.js           2.95 kB â”‚ gzip:   1.32 kB
dist/assets/HistoryTab-h-dxpRvG.js           7.22 kB â”‚ gzip:   2.52 kB
dist/assets/OverviewTab-jv4qa5md.js          8.38 kB â”‚ gzip:   2.92 kB
dist/assets/ThreeDGraph-CM3CosN_.js          8.41 kB â”‚ gzip:   3.60 kB
dist/assets/LoginPage-BXdZ_sTX.js            9.97 kB â”‚ gzip:   3.56 kB
dist/assets/UploadTab-DTwyx8dM.js           10.28 kB â”‚ gzip:   3.79 kB
dist/assets/DashboardPage-Tib793F4.js       1
...[trimmed]
```

### V20 — PASS

```text
all required docs exist and are non-empty
```

### V21 — PASS

```text
.                                                                        [100%]
============================== warnings summary ===============================
.venv311\Lib\site-packages\starlette\testclient.py:36
  C:\dev\QARES\.venv311\Lib\site-packages\starlette\testclient.py:36: DeprecationWarning: The anyio.abc.BlockingPortal alias is deprecated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

tests/test_api_v1.py::test_v1_contract_async_scan_search_reports_and_cross_tenant
  C:\dev\QARES\.venv311\Lib\site-packages\passlib\handlers\argon2.py:716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.metadata directly to query for argon2-cffi's packaging metadata.
    _argon2_cffi.__version__, max_version)

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
1 passed, 1 deselected, 2 warnings in 3.78s
```

### V22 — PASS

```text
.                                                                        [100%]
============================== warnings summary ===============================
.venv311\Lib\site-packages\starlette\testclient.py:36
  C:\dev\QARES\.venv311\Lib\site-packages\starlette\testclient.py:36: DeprecationWarning: The anyio.abc.BlockingPortal alias is deprecated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

tests/test_api_v1.py::test_v1_upload_limit_and_proxy_rate_key
  C:\dev\QARES\.venv311\Lib\site-packages\passlib\handlers\argon2.py:716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.metadata directly to query for argon2-cffi's packaging metadata.
    _argon2_cffi.__version__, max_version)

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
1 passed, 1 deselected, 2 warnings in 3.44s
```

### V23 — PASS

```text
.                                                                        [100%]
============================== warnings summary ===============================
.venv311\Lib\site-packages\starlette\testclient.py:36
  C:\dev\QARES\.venv311\Lib\site-packages\starlette\testclient.py:36: DeprecationWarning: The anyio.abc.BlockingPortal alias is deprecated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

tests/test_api_v1.py::test_v1_contract_async_scan_search_reports_and_cross_tenant
  C:\dev\QARES\.venv311\Lib\site-packages\passlib\handlers\argon2.py:716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.metadata directly to query for argon2-cffi's packaging metadata.
    _argon2_cffi.__version__, max_version)

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
1 passed, 1 deselected, 2 warnings in 3.83s
```

### V24 — PASS

```text
V24 PASS frontend reliability contract
```

### V25 — PASS

```text
V25 PASS frontend reliability contract
```

### V26 — PASS

```text
V26 PASS frontend reliability contract
```

### V27 — PASS

```text
V27 PASS initial_js_raw=274.99KB gzip=88.52KB delta_vs_g1=-84.8%
```

### V28 — PASS

```text
Running 1 test using 1 worker

(node:24188) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)

[1/1] tests\e2e\graph-scale.spec.ts:11:1 â€º 1000-node graph uses visible batching and remains responsive
tests\e2e\graph-scale.spec.ts:11:1 â€º 1000-node graph uses visible batching and remains responsive
V28_GRAPH_SCALE_MS=1722

  1 passed (6.4s)
```

### V29 — PENDING

```text
live Render URL, Vercel URL, Neon confirmation, and provider actions are required; see docs/DEPLOY.md
```

### V30 — PASS

```text
.\.venv311\Scripts\python.exe -c "from scripts.verify import check_v30; print(check_v30())"
Check(check_id='V30', status='PASS', command='python scripts/measure_claims.py (V19) && compare README.md with docs/CLAIMS.md', output='V19 regenerated CLAIMS.md; README measured claims match and stale production claims are absent')
```

### V31 — PASS

```text
FRESH_CLONE_STATUS=PASS; see docs/FRESH_CLONE_EVIDENCE.md
```

### V32 — PASS

```text
HOSTILE_REVIEW_STATUS=PASS
```

### V33 — PASS

```text
....                                                                     [100%]
============================== warnings summary ===============================
.venv311\Lib\site-packages\starlette\testclient.py:36
  C:\dev\QARES\.venv311\Lib\site-packages\starlette\testclient.py:36: DeprecationWarning: The anyio.abc.BlockingPortal alias is deprecated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

tests/test_prod_hardening.py::test_report_remains_verifiable_after_signing_key_reload
  C:\dev\QARES\.venv311\Lib\site-packages\passlib\handlers\argon2.py:716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.metadata directly to query for argon2-cffi's packaging metadata.
    _argon2_cffi.__version__, max_version)

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
4 passed, 2 warnings in 35.76s
```

## G5/G6 supplemental evidence

### G5 local canonical smoke

```text
PASS health
PASS register
PASS login
PASS refresh
PASS demo_validate
PASS poll
PASS scans
PASS whatif
PASS pdf
PASS verify
PASS cors_preflight
PASS frontend
SMOKE_PASS
```

The public Vercel bundle inspection recorded `HTTP 200`, `1809117` bytes,
`undefined_api_count=2`, `v1_count=0`, and `offline_sample_count=0`; live V29
remains PENDING until the current Render URL and Neon state are supplied.

### G6 independent clone

```text
fresh clone: 38 passed, 2 warnings
typecheck: PASS
build: PASS; 2262 modules transformed; built in 8.01s
Playwright: 3 passed; graph scale 2289 ms; bank flow 1 passed (8.9s)
```

The first bank-flow attempt failed because it assumed a seeded credential in a
development without `SEED_DEMO`; the README correctly makes that credential
non-production. The explicit development-only rerun passed and found/fixed the
missing v1 autofix helper import, now covered by `tests/test_api_v1.py`.
