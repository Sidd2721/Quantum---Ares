# QUANTUM-ARES Verification Evidence

Generated: `2026-12-11T16:17:35.031742+00:00`
Commit: `d1275a8fad4e8f0497d5a29bffc138f098ad7f94`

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
| V28 | **PENDING** | `RUN_GRAPH_SCALE=true npx playwright test tests/e2e/graph-scale.spec.ts` |
| V29 | **PENDING** | `RENDER_URL=<url> VERCEL_URL=<url> RUN_LIVE=true python scripts/verify.py` |
| V30 | **PASS** | `python scripts/measure_claims.py (V19) && compare README.md with docs/CLAIMS.md` |
| V31 | **PASS** | `fresh-clone evidence recorded in docs/FRESH_CLONE_EVIDENCE.md` |
| V32 | **PASS** | `hostile-review evidence recorded in docs/HOSTILE_REVIEW.md` |
| V33 | **PASS** | `production signing, reaper, proxy, and idempotent-schema gates` |
| V51 | **PASS** | `inspect landing CTA, JudgeTour, health timeout, and offline label` |
| V52 | **PASS** | `finding explainability over all nine canonical fixtures` |
| V53 | **PASS** | `inspect protected scan deep-link routes and post-login return path` |
| V54 | **PASS** | `inspect backend stage payload and frontend elapsed-time stepper` |
| V57 | **PASS** | `inspect public glossary route and plain-language definitions` |

## Trimmed command output

### V01 — PASS

```text
9:44PM INF 48 commits scanned.
9:44PM INF scanned ~1372596 bytes (1.37 MB) in 805ms
9:44PM INF no leaks found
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
.......................................                                  [100%]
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
1 failed, 38 passed, 2 warnings in 11.15s
scoring weight: CAUGHT
ated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

tests/test_api_v1.py::test_v1_contract_async_scan_search_reports_and_cross_tenant
  C:\dev\QARES\.venv311\Lib\site-packages\passlib\handlers\argon2.py:716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.metadata directly to query for argon2-cffi's packaging metadata.
    _argon2_cffi.__version__, max_version)

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
=========================== short test summary info ===========================
FAILED tests/test_engines.py::test_scoring_engine_hand_computed_and_clamping
1 failed, 38 passed, 2 warnings in 10.75s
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
1 passed, 13 deselected in 0.85s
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
1 passed, 2 warnings in 3.00s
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
1 passed, 3 deselected, 2 warnings in 2.88s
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
1 passed, 3 deselected, 2 warnings in 2.79s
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
1 passed, 3 deselected, 2 warnings in 2.85s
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
1 passed, 3 deselected, 2 warnings in 2.84s
```

### V13 — PASS

```text
.                                                                        [100%]
============================== warnings summary ===============================
.venv311\Lib\site-packages\starlette\testclient.py:36
  C:\dev\QARES\.venv311\Lib\site-packages\starlette\testclient.py:36: DeprecationWarning: The anyio.abc.BlockingPortal alias is deprecated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
1 passed, 3 deselected, 1 warning in 3.43s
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
benchmark_1000=2.080s peak=1MiB
benchmark_5000=10.633s peak=5MiB
benchmark_10000=21.704s peak=10MiB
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
(node:27004) [DEP0205] DeprecationWarning: `module.register()` is deprecated. Use `module.registerHooks()` instead.
(Use `node --trace-deprecation ...` to show where the warning was created)
transforming...
âœ“ 2267 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                              0.45 kB â”‚ gzip:   0.30 kB
dist/assets/index-B716SW-2.css              89.50 kB â”‚ gzip:  14.46 kB
dist/assets/clock-CIXlpm5c.js                0.36 kB â”‚ gzip:   0.28 kB
dist/assets/eye-CMoQB9x9.js                  0.44 kB â”‚ gzip:   0.31 kB
dist/assets/zap-CSpy8ug9.js                  0.45 kB â”‚ gzip:   0.32 kB
dist/assets/download-DG8C5Q0a.js             0.45 kB â”‚ gzip:   0.33 kB
dist/assets/shield-D-vWX3RJ.js               0.45 kB â”‚ gzip:   0.34 kB
dist/assets/file-text-CT7U8nS5.js            0.52 kB â”‚ gzip:   0.33 kB
dist/assets/useSessions-0oqlCuqm.js          0.62 kB â”‚ gzip:   0.40 kB
dist/assets/ScanDeepLinkPage-D7_aNVv7.js     0.72 kB â”‚ gzip:   0.49 kB
dist/assets/upload-DO8bBnu2.js               1.30 kB â”‚ gzip:   0.52 kB
dist/assets/createLucideIcon-DqJ0_Yb1.js     1.74 kB â”‚ gzip:   0.73 kB
dist/assets/GlossaryPage-CT2nfxt1.js         2.16 kB â”‚ gzip:   1.20 kB
dist/assets/ThreeJSHero-BK8apnAp.js          2.52 kB â”‚ gzip:   1.35 kB
dist/assets/ReportsTab-GnHIyba8.js           2.95 kB â”‚ gzip:   1.32 kB
dist/assets/HistoryTab-gSS8In9h.js           7.22 kB â”‚ gzip:   2.52 kB
dist/assets/OverviewTab-Dnq2gKI3.js          8.38 kB â”‚ gzip:   2.92 kB
dist/assets/ThreeDGraph-Bv4bZaGk.js          8.41 kB â”‚ gzip:   3.60 kB
dist/assets/LoginPage-DGJ5I0ZM.js           1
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
1 passed, 1 deselected, 2 warnings in 3.10s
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
1 passed, 1 deselected, 2 warnings in 2.88s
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
1 passed, 1 deselected, 2 warnings in 3.16s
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
V27 PASS initial_js_raw=276.37KB gzip=89.04KB delta_vs_g1=-84.7%
```

### V28 — PENDING

```text
requires a running frontend and browser
```

### V29 — PENDING

```text
live Render URL, Vercel URL, Neon confirmation, and provider actions are required; see docs/DEPLOY.md
```

### V30 — PASS

```text
V19 regenerated CLAIMS.md; README measured claims match and stale production claims are absent
```

### V31 — PASS

```text
FRESH_CLONE_STATUS=PASS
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
4 passed, 2 warnings in 6.24s
```

### V51 — PASS

```text
required product contract is present
```

### V52 — PASS

```text
.                                                                        [100%]
1 passed in 2.56s
```

### V53 — PASS

```text
required product contract is present
```

### V54 — PASS

```text
required product contract is present
```

### V57 — PASS

```text
required product contract is present
```
