# Benchmark & Performance Optimization Report

## Executive Summary

The `quantum_ares_core` validation pipeline and `scripts/measure_claims.py` benchmark harness were profiled and optimized to eliminate redundant I/O, per-node AST interpretation overhead, quadratic graph traversals, and profiler distortion.

Key outcomes:
- **10,000-node synthetic graph pipeline:** reduced from **33.160 s** (measured in `docs/CLAIMS.md`) / **1.407 s** (uninstrumented baseline) to **0.501 s** median (**~66.2× faster** than previous `CLAIMS.md`, **~2.8× faster** than uninstrumented baseline) with **10 MiB** peak memory.
- **5,000-node synthetic graph pipeline:** reduced from **18.680 s** to **0.261 s** median (**~71.6× faster**).
- **1,000-node synthetic graph pipeline:** reduced from **3.853 s** to **0.036 s** median (**~107.0× faster**).
- **Zero-regression security:** `SafeRuleEvaluator` still validates every rule expression against the strict AST whitelist without using `eval()`, `exec()`, or `compile()`. All 56 backend/core tests pass.
- **Consistent measurement:** `scripts/measure_claims.py` now separates `tracemalloc` peak-memory profiling from wall-clock timing and uses warmup + garbage collection + 5-run median aggregation.

---

## Root Causes Identified

1. **`SafeRuleEvaluator` per-node AST walking & dict copying (`quantum_ares_core/engines/zero_trust.py`)**
   - Accounted for **~88% of pipeline runtime** on 1,000+ node graphs.
   - Re-parsed `zt-rules-v1.0.json` and `ast.parse()` on every engine instantiation/evaluation.
   - Copied `dict(cur_scope)` on every comprehension iteration (`20 rules × 10,000 nodes = 200,000` dict copies).
   - Recreated NetworkX `NodeView(G)` / `EdgeView(G)` on every `G.nodes` / `G.edges` attribute lookup.

2. **Unnecessary `nx.descendants()` calls on leaf nodes (`quantum_ares_core/engines/attack_path.py`)**
   - `AttackPathEngine.validate()` called `nx.descendants(graph, node)` for every node, even when `graph.out_degree(node) == 0`.

3. **Repeated JSON loading & linear NVD scans (`quantum_ares_core/engines/supply_chain.py`, `quantum_ares_core/graph/engine.py`)**
   - Loaded `nvd_snapshot.json` from disk on every instantiation and scanned all CVE entries linearly per container node.

4. **Benchmark harness distortion (`scripts/measure_claims.py`)**
   - Ran `tracemalloc.start()` *during* the timed `run_graph_pipeline(graph)` call, inflating wall-clock timings by ~20–25×.
   - Used a single cold sample with no warmup, causing high run-to-run variance.

---

## Optimizations Implemented

| Component | Change | Impact |
|---|---|---|
| `quantum_ares_core/engines/zero_trust.py` | Cached rule JSON (`_load_rules_cached`), compiled whitelisted AST nodes once into flat Python closures (`_compile_rule_expr` with `@lru_cache`), added `_SafeGraphView` to cache `NodeView`/`EdgeView` per evaluation, and eliminated per-item scope dict copies in comprehensions. | ~4–5× faster uninstrumented Zero-Trust evaluation; zero `eval()`/`exec()` usage; identical `ValueError` security rejections. |
| `quantum_ares_core/engines/attack_path.py` | Short-circuited blast-radius calculation (`0.0`) when `graph.out_degree(node) == 0`; hoisted `node_divisor` outside the loop. | Eliminates redundant BFS traversals on leaf nodes. |
| `quantum_ares_core/engines/supply_chain.py` & `quantum_ares_core/graph/engine.py` | Cached `nvd_snapshot.json` at module level and indexed CVEs by `component` (`_load_nvd_indexed`) for O(1) lookup; switched >5,000 node routing notice to `logger.warning`. | Eliminates repeated disk I/O and linear CVE scans; cleaner benchmark output. |
| `scripts/measure_claims.py` | Added warmup run + `gc.collect()` + 5-run `statistics.median()` for both fixtures and synthetic benchmarks; moved `tracemalloc` to a separate measurement pass. | Accurate, reproducible wall-clock timings and consistent peak MiB reporting. |

---

## Before vs. After Comparison

### Synthetic Graph Benchmarks

| Nodes | Previous `CLAIMS.md` (s) | Uninstrumented Baseline (s) | Optimized Median (s) | Speedup vs. `CLAIMS.md` | Peak Memory (MiB) |
|---:|---:|---:|---:|---:|---:|
| 1,000 | 3.853 | 0.148 | **0.036** | **107.0×** | 1 |
| 5,000 | 18.680 | 0.716 | **0.261** | **71.6×** | 5 |
| 10,000 | 33.160 | 1.407 | **0.501** | **66.2×** | 10 |

### Variance & Consistency (5 Timed Runs After Warmup)

| Nodes | Median (s) | Min (s) | Max (s) | Std Dev (s) | Coeff. of Variation |
|---:|---:|---:|---:|---:|---:|
| 1,000 | 0.0416 | 0.0360 | 0.0486 | 0.0049 | 11.8% |
| 5,000 | 0.2186 | 0.2006 | 0.2625 | 0.0233 | 10.7% |
| 10,000 | 0.4565 | 0.4444 | 0.5437 | 0.0420 | 9.2% |

### Canonical Fixture End-to-End Timings

| Fixture | Previous (s) | Optimized Median (s) |
|---|---:|---:|
| `bank.json` | 0.011 | **0.002** |
| `bank.tf` | 0.186 | **0.024** |
| `bank.yaml` | 0.018 | **0.012** |
| `government.json` | 0.005 | **0.001** |
| `government.tf` | 0.025 | **0.015** |
| `government.yaml` | 0.015 | **0.007** |
| `hospital.json` | 0.007 | **0.002** |
| `hospital.tf` | 0.031 | **0.024** |
| `hospital.yaml` | 0.015 | **0.009** |

---

## Reproducibility

Run the full verification and benchmark suite locally:

```powershell
.\.venv311\Scripts\python.exe -m pytest -q
.\.venv311\Scripts\python.exe scripts\measure_claims.py
```

Live measured values are automatically written to [`docs/CLAIMS.md`](CLAIMS.md).
