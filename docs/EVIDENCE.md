# QUANTUM-ARES Verification Evidence

Generated: `2026-12-09T21:15:51.333518+00:00`
Commit: `99b9972a2a5106e8de65d543ade1d4f1421cd52b`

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
| V14 | **FAIL** | `python backend/scripts/export_openapi.py && git diff --exit-code -- openapi.json` |
| V15 | **PASS** | `npm run typecheck && npm run build` |
| V20 | **PENDING** | `test required documentation` |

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
...........................C:\Users\avadu\OneDrive\Desktop\Quantum_Ares\Quantum_Ares\.venv311\Lib\site-packages\coverage\inorout.py:577: CoverageWarning: Module saas_platform.backend was never imported. (module-not-imported); see https://coverage.readthedocs.io/en/7.18.0/messages.html#warning-module-not-imported
  self.warn(f"Module {pkg} was never imported.", slug="module-not-imported")
                                              [100%]

---------- coverage: platform win32, python 3.11.9-final-0 -----------
Name                                            Stmts   Miss  Cover
-------------------------------------------------------------------
quantum_ares_core\__init__.py                       0      0   100%
quantum_ares_core\advisory\__init__.py              0      0   100%
quantum_ares_core\advisory\advisor.py              14     14     0%
quantum_ares_core\advisory\tier1_rules.py          19     19     0%
quantum_ares_core\advisory\tier2_semantic.py       53     53     0%
quantum_ares_core\autofix\__init__.py               2      0   100%
quantum_ares_core\autofix\engine.py                83     17    80%
quantum_ares_core\cli.py                           34     34     0%
quantum_ares_core\compliance\__init__.py            0      0   100%
quantum_ares_core\compliance\mapper.py             33      0   100%
quantum_ares_core\confidence\__init__.py            2      0   100%
quantum_ares_core\confidence\model.py              47      2    96%
quantum_ares_core\data\__init__.py                  0      0   100%
quantum_ares_core\engines\__init__.py               0      0   100%
quantum_ares_core\engines\attack_path.py           52      2    96%
quantum_ares_core\engines\quantum.py               40      0   100%
quantum_ares_core\engines\report.py                56     56
...[trimmed]
```

### V05 — PASS

```text
ZT rule id: CAUGHT
                               [100%]
================================== FAILURES ===================================
________________ test_zero_trust_detects_violations_and_scores ________________

    def test_zero_trust_detects_violations_and_scores():
        G = GraphEngine().build_graph(_sample_vulnerable_graph())
        res = ZeroTrustEngine().validate(G)
        rule_ids = {v.rule_id for v in res.violations}
>       assert "ZT-001" in rule_ids
E       AssertionError: assert 'ZT-001' in {'ZT-001-MUTATED', 'ZT-003', 'ZT-004', 'ZT-005', 'ZT-006', 'ZT-009', ...}

tests\test_engines.py:82: AssertionError
=========================== short test summary info ===========================
FAILED tests/test_engines.py::test_zero_trust_detects_violations_and_scores
1 failed, 26 passed in 1.67s
scoring weight: CAUGHT
ngine_name="quantum", score=40.0, violations=[], metadata={"aggregate_qvi": 60.0})
        ap = EngineResult(engine_name="attack_path", score=70.0, violations=[])
        sc = EngineResult(engine_name="supply_chain", score=90.0, violations=[])
        co = EngineResult(engine_name="compliance", score=50.0, violations=[])
    
        # 0.35*80 + 0.20*(100-60) + 0.25*70 + 0.10*90 + 0.10*50
        # = 28.0 + 8.0 + 17.5 + 9.0 + 5.0 = 67.5
        out = ScoringEngine().compute(zt, qn, ap, sc, co)
>       assert out["security_index"] == 67.5
E       assert 66.7 == 67.5

tests\test_engines.py:174: AssertionError
=========================== short test summary info ===========================
FAILED tests/test_engines.py::test_scoring_engine_hand_computed_and_clamping
1 failed, 26 passed in 1.67s
attack-path condition: CAUGHT
lt = run_pipeline(filepath)
        scores = result["scores"]
        violations = result["violations"]
        rule_ids = {v.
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
1 passed, 13 deselected in 1.02s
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

### V14 — FAIL

```text
diff --git a/openapi.json b/openapi.json
index 327d845..d4e9987 100644
--- a/openapi.json
+++ b/openapi.json
@@ -2044,6 +2044,11 @@
             "type": "boolean",
             "title": "Ml Enabled",
             "default": false
+          },
+          "db": {
+            "type": "string",
+            "title": "Db",
+            "default": "ok"
           }
         },
         "type": "object",
@@ -2726,6 +2731,17 @@
               }
             ],
             "title": "Signature"
+          },
+          "canonical_json": {
+            "anyOf": [
+              {
+                "type": "string"
+              },
+              {
+                "type": "null"
+              }
+            ],
+            "title": "Canonical Json"
           }
         },
         "type": "object",
@@ -2782,6 +2798,17 @@
           "message": {
             "type": "string",
             "title": "Message"
+          },
+          "anchor_status": {
+            "anyOf": [
+              {
+                "type": "string"
+              },
+              {
+                "type": "null"
+              }
+            ],
+            "title": "Anchor Status"
           }
         },
         "type": "object",
```

### V15 — PASS

```text
> @quantum/ares-dashboard@0.0.1 typecheck
> tsc --noEmit --noEmit



> @quantum/ares-dashboard@0.0.1 build
> vite build

vite v6.3.5 building for production...
(node:20176) [DEP0205] DeprecationWarning: `module.register()` is deprecated. Use `module.registerHooks()` instead.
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
âœ“ built in 20.58s
```

### V20 — PENDING

```text
phase-6 documents pending: ['docs/SECURITY.md', 'docs/CLAIMS.md']
```
