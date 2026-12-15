# QUANTUM-ARES Verification Evidence

Generated: `2026-12-15T10:42:15.986904+00:00`
Commit: `2d9a87466575cbdf1fd48670c137d0e38110f9fd`

| Check | Status | Command |
|---|---|---|
| V01 | **PASS** | `gitleaks git <repo>` |
| V02 | **PASS** | `C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares\.venv311\Scripts\python.exe -m pip list --format=json` |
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
| V14 | **FAIL** | `python backend/scripts/export_openapi.py && git diff --exit-code -- openapi.json` |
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
| V34 | **PASS** | `G7 upload secret, filename, parser-bound, and non-echoing gates` |
| V35 | **PASS** | `inspect upload secret guard and sanitized metadata` |
| V36 | **PASS** | `inspect trusted proxy IP/CIDR allowlist` |
| V37 | **PASS** | `node scripts/check_vercel.mjs` |
| V38 | **PASS** | `inspect bounded edge/worker limits and signed-output filename controls` |
| V39 | **PASS** | `inspect account and tenant scan deletion controls` |
| V40 | **PASS** | `inspect production security headers and no-store behavior` |
| V41 | **PASS** | `python scripts/security_audit.py` |
| V42 | **PASS** | `python scripts/security_audit.py` |
| V43 | **PENDING** | `RUN_E2E=true npx playwright test tests/e2e/g8-ux.spec.ts` |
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

### V01 — PASS

```text
[90m4:07PM[0m [32mINF[0m [1m207 commits scanned.[0m
[90m4:07PM[0m [32mINF[0m [1mscanned ~4767900 bytes (4.77 MB) in 2.5s[0m
[90m4:07PM[0m [32mINF[0m [1mno leaks found[0m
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
................................................                         [100%]
============================== warnings summary ===============================
.venv311\Lib\site-packages\starlette\testclient.py:36
  C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares\.venv311\Lib\site-packages\starlette\testclient.py:36: DeprecationWarning: The anyio.abc.BlockingPortal alias is deprecated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

tests/test_api_v1.py::test_v1_contract_async_scan_search_reports_and_cross_tenant
  C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares\.venv311\Lib\site-packages\passlib\handlers\argon2.py:716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.metadata directly to query for argon2-cffi's packaging metadata.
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
quantum_
...[trimmed]
```

### V05 — PASS

```text
ZT rule id: CAUGHT
nstead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

tests/test_api_v1.py::test_v1_contract_async_scan_search_reports_and_cross_tenant
  C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares\.venv311\Lib\site-packages\passlib\handlers\argon2.py:716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.metadata directly to query for argon2-cffi's packaging metadata.
    _argon2_cffi.__version__, max_version)

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
=========================== short test summary info ===========================
FAILED tests/test_engines.py::test_zero_trust_detects_violations_and_scores
1 failed, 47 passed, 2 warnings in 18.27s
scoring weight: CAUGHT
stead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

tests/test_api_v1.py::test_v1_contract_async_scan_search_reports_and_cross_tenant
  C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares\.venv311\Lib\site-packages\passlib\handlers\argon2.py:716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.metadata directly to query for argon2-cffi's packaging metadata.
    _argon2_cffi.__version__, max_version)

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
=========================== short test summary info ===========================
FAILED tests/test_engines.py::test_scoring_engine_hand_computed_and_clamping
1 failed, 47 passed, 2 warnings in 23.30s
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
1 passed, 13 deselected in 0.97s
```

### V08 — PASS

```text
.                                                                        [100%]
============================== warnings summary ===============================
.venv311\Lib\site-packages\starlette\testclient.py:36
  C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares\.venv311\Lib\site-packages\starlette\testclient.py:36: DeprecationWarning: The anyio.abc.BlockingPortal alias is deprecated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

tests/test_backend.py::test_backend_auth_tenancy_upload_whatif_report_and_advisory
  C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares\.venv311\Lib\site-packages\passlib\handlers\argon2.py:716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.metadata directly to query for argon2-cffi's packaging metadata.
    _argon2_cffi.__version__, max_version)

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
1 passed, 2 warnings in 3.43s
```

### V09 — PASS

```text
.                                                                        [100%]
============================== warnings summary ===============================
.venv311\Lib\site-packages\starlette\testclient.py:36
  C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares\.venv311\Lib\site-packages\starlette\testclient.py:36: DeprecationWarning: The anyio.abc.BlockingPortal alias is deprecated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

tests/test_security_gates.py::test_contract_endpoints_and_cors
  C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares\.venv311\Lib\site-packages\passlib\handlers\argon2.py:716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.metadata directly to query for argon2-cffi's packaging metadata.
    _argon2_cffi.__version__, max_version)

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
1 passed, 3 deselected, 2 warnings in 3.76s
```

### V10 — PASS

```text
.                                                                        [100%]
============================== warnings summary ===============================
.venv311\Lib\site-packages\starlette\testclient.py:36
  C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares\.venv311\Lib\site-packages\starlette\testclient.py:36: DeprecationWarning: The anyio.abc.BlockingPortal alias is deprecated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

tests/test_security_gates.py::test_refresh_tampering_expiry_and_report_key_size
  C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares\.venv311\Lib\site-packages\passlib\handlers\argon2.py:716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.metadata directly to query for argon2-cffi's packaging metadata.
    _argon2_cffi.__version__, max_version)

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
1 passed, 3 deselected, 2 warnings in 4.19s
```

### V11 — PASS

```text
.                                                                        [100%]
============================== warnings summary ===============================
.venv311\Lib\site-packages\starlette\testclient.py:36
  C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares\.venv311\Lib\site-packages\starlette\testclient.py:36: DeprecationWarning: The anyio.abc.BlockingPortal alias is deprecated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

tests/test_security_gates.py::test_refresh_tampering_expiry_and_report_key_size
  C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares\.venv311\Lib\site-packages\passlib\handlers\argon2.py:716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.metadata directly to query for argon2-cffi's packaging metadata.
    _argon2_cffi.__version__, max_version)

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
1 passed, 3 deselected, 2 warnings in 4.18s
```

### V12 — PASS

```text
.                                                                        [100%]
============================== warnings summary ===============================
.venv311\Lib\site-packages\starlette\testclient.py:36
  C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares\.venv311\Lib\site-packages\starlette\testclient.py:36: DeprecationWarning: The anyio.abc.BlockingPortal alias is deprecated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

tests/test_security_gates.py::test_login_rate_limit_is_enforced
  C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares\.venv311\Lib\site-packages\passlib\handlers\argon2.py:716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.metadata directly to query for argon2-cffi's packaging metadata.
    _argon2_cffi.__version__, max_version)

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
1 passed, 3 deselected, 2 warnings in 4.32s
```

### V13 — PASS

```text
.                                                                        [100%]
============================== warnings summary ===============================
.venv311\Lib\site-packages\starlette\testclient.py:36
  C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares\.venv311\Lib\site-packages\starlette\testclient.py:36: DeprecationWarning: The anyio.abc.BlockingPortal alias is deprecated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
1 passed, 3 deselected, 1 warning in 5.13s
```

### V16 — PENDING

```text
requires running backend/frontend and an installed browser
```

### V17 — PASS

```text
name: quantum_ares
services:
  backend:
    build:
      context: C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares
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
      context: C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares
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
    name: quantum_ares_default
volumes:
  quantum_ares_pg:
    name: quantum_ares_quantum_ares_pg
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
benchmark_1000=3.486s peak=1MiB
benchmark_5000=17.035s peak=5MiB
benchmark_10000=22.894s peak=10MiB
```

### V14 — FAIL

```text
warning: in the working copy of 'openapi.json', CRLF will be replaced by LF the next time Git touches it
diff --git a/openapi.json b/openapi.json
index 2ef0cf6..18663e6 100644
--- a/openapi.json
+++ b/openapi.json
@@ -1036,6 +1036,176 @@
         ]
       }
     },
+    "/api/v1/invitations": {
+      "get": {
+        "summary": "List Invitations",
+        "operationId": "list_invitations_api_v1_invitations_get",
+        "responses": {
+          "200": {
+            "description": "Successful Response",
+            "content": {
+              "application/json": {
+                "schema": {}
+              }
+            }
+          }
+        },
+        "security": [
+          {
+            "HTTPBearer": []
+          }
+        ]
+      },
+      "post": {
+        "summary": "Create Invitation",
+        "operationId": "create_invitation_api_v1_invitations_post",
+        "requestBody": {
+          "content": {
+            "application/json": {
+              "schema": {
+                "$ref": "#/components/schemas/InvitationCreateRequest"
+              }
+            }
+          },
+          "required": true
+        },
+        "responses": {
+          "201": {
+            "description": "Successful Response",
+            "content": {
+              "application/json": {
+                "schema": {}
+              }
+            }
+          },
+          "422": {
+            "description": "Validation Error",
+            "content": {
+              "application/json": {
+                "schema": {
+                  "$ref": "#/components/schemas/HTTPValidationError"
+                }
+              }
+            }
+          }
+        },
+        "security": [
+          {
+            "HTTPBearer": []
+          }
+        ]
+      }
...[trimmed]
```

### V15 — PASS

```text

> @quantum/ares-dashboard@0.0.1 typecheck
> tsc --noEmit --noEmit



> @quantum/ares-dashboard@0.0.1 prebuild
> node scripts/check_vercel.mjs

Ten Clerk configuration cases, SPA rewrite and six security headers verified

> @quantum/ares-dashboard@0.0.1 build
> vite build

[36mvite v6.3.5 [32mbuilding for production...[36m[39m
(node:19004) [DEP0205] DeprecationWarning: `module.register()` is deprecated. Use `module.registerHooks()` instead.
(Use `node --trace-deprecation ...` to show where the warning was created)
transforming...
[32m✓[39m 2361 modules transformed.
rendering chunks...
computing gzip size...
[2mdist/[22m[32mindex.html                                                   [39m[1m[2m  1.31 kB[22m[1m[22m[2m │ gzip:   0.62 kB[22m
[2mdist/[22m[32massets/instrument-serif-latin-400-italic-DKMiL14s.woff2      [39m[1m[2m 22.13 kB[22m[1m[22m
[2mdist/[22m[32massets/instrument-sans-latin-wght-normal-BbzFLZTg.woff2      [39m[1m[2m 30.09 kB[22m[1m[22m
[2mdist/[22m[32massets/jetbrains-mono-latin-wght-normal-B9CIFXIH.woff2       [39m[1m[2m 40.40 kB[22m[1m[22m
[2mdist/[22m[32massets/bricolage-grotesque-latin-wght-normal-CSj8YlpE.woff2  [39m[1m[2m 41.25 kB[22m[1m[22m
[2mdist/[22m[32massets/logo-DXWHxs-A.png                                     [39m[1m[2m496.97 kB[22m[1m[22m
[2mdist/[22m[35massets/index-BU-Du3Lv.css                                    [39m[1m[2m167.50 kB[22m[1m[22m[2m │ gzip:  27.35 kB[22m
[2mdist/[22m[36massets/theme-colors-xtndn698.js                              [39m[1m[2m  0.15 kB[22m[1m[22m[2m │ gzip:   0.14 kB[22m
[2mdist/[22m[36massets/check-DOqMWXRD.js                                     [39m[1m[2m  0.30 kB[22m[1m[22m[2m │ gzip:   0.25 kB[22m
[2mdist/[22m[36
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
  C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares\.venv311\Lib\site-packages\starlette\testclient.py:36: DeprecationWarning: The anyio.abc.BlockingPortal alias is deprecated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

tests/test_api_v1.py::test_v1_contract_async_scan_search_reports_and_cross_tenant
  C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares\.venv311\Lib\site-packages\passlib\handlers\argon2.py:716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.metadata directly to query for argon2-cffi's packaging metadata.
    _argon2_cffi.__version__, max_version)

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
1 passed, 1 deselected, 2 warnings in 3.38s
```

### V22 — PASS

```text
.                                                                        [100%]
============================== warnings summary ===============================
.venv311\Lib\site-packages\starlette\testclient.py:36
  C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares\.venv311\Lib\site-packages\starlette\testclient.py:36: DeprecationWarning: The anyio.abc.BlockingPortal alias is deprecated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

tests/test_api_v1.py::test_v1_upload_limit_and_proxy_rate_key
  C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares\.venv311\Lib\site-packages\passlib\handlers\argon2.py:716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.metadata directly to query for argon2-cffi's packaging metadata.
    _argon2_cffi.__version__, max_version)

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
1 passed, 1 deselected, 2 warnings in 4.02s
```

### V23 — PASS

```text
.                                                                        [100%]
============================== warnings summary ===============================
.venv311\Lib\site-packages\starlette\testclient.py:36
  C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares\.venv311\Lib\site-packages\starlette\testclient.py:36: DeprecationWarning: The anyio.abc.BlockingPortal alias is deprecated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

tests/test_api_v1.py::test_v1_contract_async_scan_search_reports_and_cross_tenant
  C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares\.venv311\Lib\site-packages\passlib\handlers\argon2.py:716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.metadata directly to query for argon2-cffi's packaging metadata.
    _argon2_cffi.__version__, max_version)

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
1 passed, 1 deselected, 2 warnings in 4.48s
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
V27 PASS initial_js_raw=382.59KB gzip=115.89KB delta_vs_g1=-78.9%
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
.....                                                                    [100%]
============================== warnings summary ===============================
.venv311\Lib\site-packages\starlette\testclient.py:36
  C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares\.venv311\Lib\site-packages\starlette\testclient.py:36: DeprecationWarning: The anyio.abc.BlockingPortal alias is deprecated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

tests/test_prod_hardening.py::test_report_remains_verifiable_after_signing_key_reload
  C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares\.venv311\Lib\site-packages\passlib\handlers\argon2.py:716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.metadata directly to query for argon2-cffi's packaging metadata.
    _argon2_cffi.__version__, max_version)

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
5 passed, 2 warnings in 12.63s
```

### V34 — PASS

```text
.                                                                        [100%]
============================== warnings summary ===============================
.venv311\Lib\site-packages\starlette\testclient.py:36
  C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares\.venv311\Lib\site-packages\starlette\testclient.py:36: DeprecationWarning: The anyio.abc.BlockingPortal alias is deprecated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

tests/test_g7_hardening.py::test_upload_guard_rejects_secrets_without_echoing_values
  C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares\.venv311\Lib\site-packages\passlib\handlers\argon2.py:716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.metadata directly to query for argon2-cffi's packaging metadata.
    _argon2_cffi.__version__, max_version)

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
1 passed, 2 warnings in 3.84s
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
Ten Clerk configuration cases, SPA rewrite and six security headers verified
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

### V43 — PENDING

```text
requires a running frontend and browser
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
1 passed in 2.85s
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
