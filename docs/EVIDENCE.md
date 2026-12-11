# QUANTUM-ARES Verification Evidence

Generated: `2026-12-11T14:07:27.354191+00:00`
Commit: `645fcc87b525c91f6f021ff68d6e758345af2009`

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
| V33 | **PASS** | `production signing, reaper, proxy, and idempotent-schema gates` |

## Trimmed command output

### V01 — PASS

```text
7:33PM INF Unknown SCM platform. Use --platform to include links in findings. host=
7:33PM INF 43 commits scanned.
7:33PM INF scanned ~1169420 bytes (1.17 MB) in 1.14s
7:33PM INF no leaks found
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
1 failed, 37 passed, 2 warnings in 14.64s
scoring weight: CAUGHT
ated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

tests/test_api_v1.py::test_v1_contract_async_scan_search_reports_and_cross_tenant
  C:\dev\QARES\.venv311\Lib\site-packages\passlib\handlers\argon2.py:716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.metadata directly to query for argon2-cffi's packaging metadata.
    _argon2_cffi.__version__, max_version)

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
=========================== short test summary info ===========================
FAILED tests/test_engines.py::test_scoring_engine_hand_computed_and_clamping
1 failed, 37 passed, 2 warnings in 13.67s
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
1 passed, 13 deselected in 1.10s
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
1 passed, 2 warnings in 3.99s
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
1 passed, 3 deselected, 2 warnings in 3.71s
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
1 passed, 3 deselected, 2 warnings in 3.60s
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
1 passed, 3 deselected, 2 warnings in 3.57s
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
1 passed, 3 deselected, 2 warnings in 3.49s
```

### V13 — PASS

```text
.                                                                        [100%]
============================== warnings summary ===============================
.venv311\Lib\site-packages\starlette\testclient.py:36
  C:\dev\QARES\.venv311\Lib\site-packages\starlette\testclient.py:36: DeprecationWarning: The anyio.abc.BlockingPortal alias is deprecated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
1 passed, 3 deselected, 1 warning in 4.08s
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
benchmark_1000=2.835s peak=1MiB
benchmark_5000=15.053s peak=5MiB
benchmark_10000=30.427s peak=10MiB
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
(node:6244) [DEP0205] DeprecationWarning: `module.register()` is deprecated. Use `module.registerHooks()` instead.
(Use `node --trace-deprecation ...` to show where the warning was created)
transforming...
âœ“ 2256 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                     0.45 kB â”‚ gzip:   0.30 kB
dist/assets/index-NgpZIa4C.css     89.43 kB â”‚ gzip:  14.44 kB
dist/assets/index-C6c4ZrFh.js   1,809.12 kB â”‚ gzip: 510.00 kB
âœ“ built in 11.28s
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
1 passed, 1 deselected, 2 warnings in 3.83s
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
1 passed, 1 deselected, 2 warnings in 3.26s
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
1 passed, 1 deselected, 2 warnings in 3.70s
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
4 passed, 2 warnings in 7.57s
```
