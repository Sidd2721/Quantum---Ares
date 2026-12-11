# QUANTUM-ARES Verification Evidence

Generated: `2026-12-11T17:48:31.517410+00:00`
Commit: `1135d8d4f6070260789f66a975a08832a037ef0f`

| Check | Status | Command |
|---|---|---|
| V01 | **PENDING** | `gitleaks detect --source <repo>` |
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
| V16 | **PASS** | `RUN_E2E=true npm run test:e2e` |
| V17 | **PASS** | `docker compose config` |
| V18 | **PASS** | `bash scripts/smoke.sh <BASE_API_URL> <FRONTEND_URL>` |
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
| V34 | **PASS** | `G7 upload secret, filename, parser-bound, and non-echoing gates` |
| V35 | **PASS** | `inspect upload secret guard and sanitized metadata` |
| V36 | **PASS** | `inspect trusted proxy IP/CIDR allowlist` |
| V37 | **PASS** | `parse vercel.json security headers` |
| V38 | **PASS** | `inspect bounded edge/worker limits and signed-output filename controls` |
| V39 | **PASS** | `inspect account and tenant scan deletion controls` |
| V40 | **PASS** | `inspect production security headers and no-store behavior` |
| V41 | **PASS** | `python scripts/security_audit.py` |
| V42 | **PASS** | `python scripts/security_audit.py` |
| V43 | **PASS** | `RUN_E2E=true npx playwright test tests/e2e/g8-ux.spec.ts` |
| V44 | **PASS** | `python scripts/a11y_check.py` |
| V45 | **PASS** | `inspect frontend timeout, abort, offline, and retry controls` |
| V46 | **PASS** | `inspect README/security truthfulness` |
| V47 | **PASS** | `inspect docs/G8_UX_EVIDENCE.md` |
| V48 | **PASS** | `python scripts/generate_sbom.py and inspect dependency metadata` |
| V49 | **PASS** | `inspect request ID and readiness endpoints` |
| V50 | **PASS** | `inspect operations, judge, and handoff packs` |
| V51 | **PASS** | `inspect landing CTA, JudgeTour, health timeout, and offline label` |
| V52 | **PASS** | `finding explainability over all nine canonical fixtures` |
| V53 | **PASS** | `inspect protected scan deep-link routes and post-login return path` |
| V54 | **PASS** | `inspect backend stage payload and frontend elapsed-time stepper` |
| V55 | **PASS** | `inspect graph legend, filters, fit control, and attack narrative` |
| V56 | **PASS** | `inspect AutoFix projection, band delta, reset, and HNDL migration UX` |
| V57 | **PASS** | `inspect public glossary route and plain-language definitions` |
| V58 | **PASS** | `CI integration, public report verification, and scan deletion contract` |
| V59 | **PASS** | `inspect reduced-motion, focus-visible, skeleton, metadata, 404, and trust routes` |
| V60 | **PASS** | `repository first-impression and public metadata files` |
| V61 | **PASS** | `independent G10 gate and role-review evidence` |
| V62 | **PASS** | `guest login and disposable demo workspace contract` |

## Trimmed command output

### V01 — PENDING

```text
gitleaks is not installed; tree/history scan pending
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
........................................                                 [100%]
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
1 failed, 39 passed, 2 warnings in 16.20s
scoring weight: CAUGHT
ated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

tests/test_api_v1.py::test_v1_contract_async_scan_search_reports_and_cross_tenant
  C:\dev\QARES\.venv311\Lib\site-packages\passlib\handlers\argon2.py:716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.metadata directly to query for argon2-cffi's packaging metadata.
    _argon2_cffi.__version__, max_version)

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
=========================== short test summary info ===========================
FAILED tests/test_engines.py::test_scoring_engine_hand_computed_and_clamping
1 failed, 39 passed, 2 warnings in 14.48s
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
1 passed, 13 deselected in 1.09s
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
1 passed, 2 warnings in 4.33s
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
1 passed, 3 deselected, 2 warnings in 4.51s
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
1 passed, 3 deselected, 2 warnings in 4.60s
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
1 passed, 3 deselected, 2 warnings in 3.86s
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
1 passed, 3 deselected, 1 warning in 4.50s
```

### V16 — PASS

```text
> @quantum/ares-dashboard@0.0.1 test:e2e
> playwright test


Running 6 tests using 5 workers

(node:20672) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)

(node:33080) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)

(node:1152) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)

(node:7908) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)

(node:16908) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)

[1/6] tests\e2e\graph-scale.spec.ts:11:1 â€º 1000-node graph uses visible batching and remains responsive
[2/6] tests\e2e\guest-login.spec.ts:3:1 â€º guest login creates a disposable demo workspace
[3/6] tests\e2e\g8-ux.spec.ts:3:1 â€º public trust surfaces, 404, glossary, and report verification are usable
[4/6] tests\e2e\frontend-reliability.spec.ts:13:1 â€º v1 frontend pending-to-complete flow renders the result views
[5/6] tests\e2e\quantum-ares.spec.ts:3:1 â€º bank demo renders graph, score, AutoFix delta and signed PDF download
tests\e2e\graph-scale.spec.ts:11:1 â€º 1000-node graph uses visible batching and remains responsive
V28_GRAPH_SCALE_MS=3121

[6/6] tests\e2e\frontend-reliability.spec.ts:55:1 â€º offline banner and client upload validation are visible
  6 passed (12.5s)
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

### V18 — PASS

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

### V19 — PASS

```text
WARNING: Node count > 5000. Flagging for Neo4j routing.
CLAIMS_MEASURED
rules=20 templates=10 coverage=85% fixtures=9
benchmark_1000=3.033s peak=1MiB
benchmark_5000=15.690s peak=5MiB
benchmark_10000=30.936s peak=10MiB
```

### V14 — PASS

```text
warning: in the working copy of 'openapi.json', CRLF will be replaced by LF the next time Git touches it
```

### V15 — PASS

```text

> @quantum/ares-dashboard@0.0.1 typecheck
> tsc --noEmit --noEmit



> @quantum/ares-dashboard@0.0.1 build
> vite build

vite v6.3.5 building for production...
(node:26704) [DEP0205] DeprecationWarning: `module.register()` is deprecated. Use `module.registerHooks()` instead.
(Use `node --trace-deprecation ...` to show where the warning was created)
transforming...
âœ“ 2272 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                              1.32 kB â”‚ gzip:   0.62 kB
dist/assets/index-BjYgpjp-.css              90.11 kB â”‚ gzip:  14.68 kB
dist/assets/clock-BIQRmxZh.js                0.36 kB â”‚ gzip:   0.28 kB
dist/assets/eye-BjWUZnhi.js                  0.44 kB â”‚ gzip:   0.31 kB
dist/assets/zap-Bx9OiLKZ.js                  0.45 kB â”‚ gzip:   0.32 kB
dist/assets/download-Cd-w-tSq.js             0.45 kB â”‚ gzip:   0.33 kB
dist/assets/shield-DtgJ9gw-.js               0.45 kB â”‚ gzip:   0.34 kB
dist/assets/file-text-kvdSPu_3.js            0.52 kB â”‚ gzip:   0.33 kB
dist/assets/useSessions-CMYcpgN9.js          0.62 kB â”‚ gzip:   0.40 kB
dist/assets/NotFoundPage-C9OAdbpN.js         0.66 kB â”‚ gzip:   0.40 kB
dist/assets/ScanDeepLinkPage-lhPPMksi.js     0.73 kB â”‚ gzip:   0.50 kB
dist/assets/upload-B56RE6uh.js               1.30 kB â”‚ gzip:   0.52 kB
dist/assets/SettingsPage-Bc3u2D8d.js         1.41 kB â”‚ gzip:   0.78 kB
dist/assets/ReportVerifyPage-CFt6qm7H.js     1.63 kB â”‚ gzip:   0.88 kB
dist/assets/createLucideIcon-BEz9BAgC.js     1.74 kB â”‚ gzip:   0.73 kB
dist/assets/GlossaryPage-CY5RdkiM.js         2.16 kB â”‚ gzip:   1.20 kB
dist/assets/ThreeJSHero-CJdsDQiP.js          2.52 kB â”‚ gzip:   1.34 kB
dist/assets/TrustDocsPage-DIdx_pfh.js        2.77 kB â”‚ gzip:   1.42 kB
dist/assets/ReportsTab-UgMMR4sV.js
...[trimme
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
1 passed, 1 deselected, 2 warnings in 3.27s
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
1 passed, 1 deselected, 2 warnings in 3.78s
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
V27 PASS initial_js_raw=284.50KB gzip=91.65KB delta_vs_g1=-84.3%
```

### V28 — PASS

```text
Running 1 test using 1 worker

(node:20868) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)

[1/1] tests\e2e\graph-scale.spec.ts:11:1 â€º 1000-node graph uses visible batching and remains responsive
tests\e2e\graph-scale.spec.ts:11:1 â€º 1000-node graph uses visible batching and remains responsive
V28_GRAPH_SCALE_MS=1869

  1 passed (5.6s)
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
4 passed, 2 warnings in 7.64s
```

### V34 — PASS

```text
.                                                                        [100%]
============================== warnings summary ===============================
.venv311\Lib\site-packages\starlette\testclient.py:36
  C:\dev\QARES\.venv311\Lib\site-packages\starlette\testclient.py:36: DeprecationWarning: The anyio.abc.BlockingPortal alias is deprecated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

tests/test_g7_hardening.py::test_upload_guard_rejects_secrets_without_echoing_values
  C:\dev\QARES\.venv311\Lib\site-packages\passlib\handlers\argon2.py:716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.metadata directly to query for argon2-cffi's packaging metadata.
    _argon2_cffi.__version__, max_version)

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
1 passed, 2 warnings in 3.47s
```

### V35 — PASS

```text
required product contract is present
```

### V36 — PASS

```text
required product contract is present
```

### V37 — PASS

```text
missing=[]
```

### V38 — PASS

```text
required product contract is present
```

### V39 — PASS

```text
required product contract is present
```

### V40 — PASS

```text
required product contract is present
```

### V41 — PASS

```text
security tool matrix and triage policy recorded
```

### V42 — PASS

```text
optional security tool runner present
```

### V43 — PASS

```text
Running 1 test using 1 worker

(node:23756) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)

[1/1] tests\e2e\g8-ux.spec.ts:3:1 â€º public trust surfaces, 404, glossary, and report verification are usable
  1 passed (2.6s)
```

### V44 — PASS

```text
focus-visible PASS
reduced-motion PASS
alerts PASS
labels PASS
no-dangerous-html PASS
truthful-anchor PASS
```

### V45 — PASS

```text
required product contract is present
```

### V46 — PASS

```text
missing=[]
```

### V47 — PASS

```text
G8 local evidence and provider-dependent pending matrix recorded
```

### V48 — PASS

```text
SBOM, Dependabot, attributes, and dependency policy present
```

### V49 — PASS

```text
required product contract is present
```

### V50 — PASS

```text
G9 operational and handoff packs present
```

### V51 — PASS

```text
required product contract is present
```

### V52 — PASS

```text
.                                                                        [100%]
1 passed in 3.19s
```

### V53 — PASS

```text
required product contract is present
```

### V54 — PASS

```text
required product contract is present
```

### V55 — PASS

```text
required product contract is present
```

### V56 — PASS

```text
required product contract is present
```

### V57 — PASS

```text
required product contract is present
```

### V58 — PASS

```text
required G12 integration surfaces are present
```

### V59 — PASS

```text
required product contract is present
```

### V60 — PASS

```text
contributing, issue templates, trust docs, manifest, robots, and sitemap exist
```

### V61 — PASS

```text
clean-clone, role-review, and scorecard records exist
```

### V62 — PASS

```text
guest action, disposable registration, storage marker, and E2E coverage exist
```
