# QUANTUM-ARES Verification Evidence

Generated: `2026-12-09T21:24:23.920464+00:00`
Commit: `a71af309c161ac4aee93c8a27bd9b4ea53e4137f`

| Check | Status | Command |
|---|---|---|
| V01 | **PENDING** | `gitleaks detect --source <repo>` |
| V02 | **PASS** | `C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares\.venv311\Scripts\python.exe -m pip list --format=json` |
| V03 | **PASS** | `static source ban scan` |
| V04 | **PASS** | `pytest with coverage` |
| V05 | **PASS** | `python scripts/mutation_check.py` |
| V06 | **PASS** | `python -m quantum_ares_core.cli validate docs/examples/*.{json,yaml,tf}` |
| V07 | **PASS** | `pytest scoring semantics` |
| V08 | **PENDING** | `phase-specific verification` |
| V09 | **PENDING** | `phase-specific verification` |
| V10 | **PENDING** | `phase-specific verification` |
| V11 | **PENDING** | `phase-specific verification` |
| V12 | **PENDING** | `phase-specific verification` |
| V13 | **PENDING** | `phase-specific verification` |
| V16 | **PENDING** | `phase-specific verification` |
| V17 | **PENDING** | `phase-specific verification` |
| V18 | **PENDING** | `phase-specific verification` |
| V19 | **PENDING** | `phase-specific verification` |
| V14 | **PASS** | `python backend/scripts/export_openapi.py && git diff --exit-code -- openapi.json` |
| V15 | **PASS** | `npm run typecheck && npm run build` |
| V20 | **PASS** | `test required documentation` |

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
............................                                             [100%]
============================== warnings summary ===============================
.venv311\Lib\site-packages\starlette\testclient.py:36
  C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares\.venv311\Lib\site-packages\starlette\testclient.py:36: DeprecationWarning: The anyio.abc.BlockingPortal alias is deprecated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

tests/test_backend.py::test_backend_auth_tenancy_upload_whatif_report_and_advisory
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
quantum
...[trimmed]
```

### V05 — PASS

```text
ZT rule id: CAUGHT
nstead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

tests/test_backend.py::test_backend_auth_tenancy_upload_whatif_report_and_advisory
  C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares\.venv311\Lib\site-packages\passlib\handlers\argon2.py:716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.metadata directly to query for argon2-cffi's packaging metadata.
    _argon2_cffi.__version__, max_version)

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
=========================== short test summary info ===========================
FAILED tests/test_engines.py::test_zero_trust_detects_violations_and_scores
1 failed, 27 passed, 2 warnings in 6.13s
scoring weight: CAUGHT
stead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

tests/test_backend.py::test_backend_auth_tenancy_upload_whatif_report_and_advisory
  C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares\.venv311\Lib\site-packages\passlib\handlers\argon2.py:716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.metadata directly to query for argon2-cffi's packaging metadata.
    _argon2_cffi.__version__, max_version)

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
=========================== short test summary info ===========================
FAILED tests/test_engines.py::test_scoring_engine_hand_computed_and_clamping
1 failed, 27 passed, 2 warnings in 5.39s
attack-path condition: CAUGHT
:716: DeprecationWarning: Accessing argon2.__version__ is deprecated and will be removed in a future release. Use importlib.me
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
1 passed, 13 deselected in 0.92s
```

### V08 — PENDING

```text
not applicable until its implementation phase
```

### V09 — PENDING

```text
not applicable until its implementation phase
```

### V10 — PENDING

```text
not applicable until its implementation phase
```

### V11 — PENDING

```text
not applicable until its implementation phase
```

### V12 — PENDING

```text
not applicable until its implementation phase
```

### V13 — PENDING

```text
not applicable until its implementation phase
```

### V16 — PENDING

```text
not applicable until its implementation phase
```

### V17 — PENDING

```text
not applicable until its implementation phase
```

### V18 — PENDING

```text
not applicable until its implementation phase
```

### V19 — PENDING

```text
not applicable until its implementation phase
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
(node:11816) [DEP0205] DeprecationWarning: `module.register()` is deprecated. Use `module.registerHooks()` instead.
(Use `node --trace-deprecation ...` to show where the warning was created)
transforming...
âœ“ 2503 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                              0.45 kB â”‚ gzip:   0.30 kB
dist/assets/index-nTU0ErZF.css              89.56 kB â”‚ gzip:  14.48 kB
dist/assets/purify.es-CFh60W_8.js           22.77 kB â”‚ gzip:   8.79 kB
dist/assets/index.es-Bgn5vDU7.js           159.38 kB â”‚ gzip:  53.43 kB
dist/assets/html2canvas.esm-QH1iLAAe.js    202.38 kB â”‚ gzip:  48.04 kB
dist/assets/index-Bx4Cbh7l.js            2,210.88 kB â”‚ gzip: 641.73 kB

(!) Some chunks are larger than 2000 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rollupOptions.output.manualChunks to improve chunking: https://rollupjs.org/configuration-options/#output-manualchunks
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
âœ“ built in 18.19s
```

### V20 — PASS

```text
all required docs exist and are non-empty
```
