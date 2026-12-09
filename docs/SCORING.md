# Quantum-Ares Scoring & Confidence Specification

## Score Semantics

All scores are deterministic floating-point values clamped to `[0.0, 100.0]` and rounded to 1 decimal place (`round(x, 1)`).

| Metric | Range | Direction | Meaning |
| --- | --- | --- | --- |
| `zt_score` (Zero Trust) | `0.0 - 100.0` | Higher = safer | Resistance to Zero Trust policy violations |
| `qvi` (Quantum Vulnerability Index) | `0.0 - 100.0` | **Higher = worse** | Exposure to quantum decryption / HNDL risk |
| `attack_path_score` (AP) | `0.0 - 100.0` | Higher = safer | Resistance to public-to-sensitive attack paths |
| `supply_chain_score` (SC) | `0.0 - 100.0` | Higher = safer | Absence of known CVEs in container images |
| `compliance_score` (CO) | `0.0 - 100.0` | Higher = safer | Average compliance across NIST, DPDP, and RBI |
| `security_index` (SI) | `0.0 - 100.0` | Higher = safer | Weighted composite posture score |
| `confidence.score` | `0.0 - 100.0` | Higher = more reliable | Assessment reliability from parser tier & graph completeness |

## Composite Security Index Formula

Implemented in `quantum_ares_core/engines/scoring.py` (`ScoringEngine.compute`):

```text
SI = 0.35 * clamp(ZT)
   + 0.20 * (100.0 - clamp(QVI))
   + 0.25 * clamp(AP)
   + 0.10 * clamp(SC)
   + 0.10 * clamp(CO)
```

- **Clamping**: Every input component (`ZT`, `QVI`, `AP`, `SC`, `CO`) and the resulting `SI` are clamped to `[0.0, 100.0]` before rounding.
- **Rounding**: All output fields (`security_index`, `zt_score`, `qvi`, `attack_path_score`, `supply_chain_score`, `compliance_score`) are rounded to 1 decimal place.
- **Color Bands** (evaluated on the clamped, rounded `security_index`):
  - `>= 80.0`: `green`
  - `>= 60.0`: `yellow`
  - `>= 40.0`: `orange`
  - `< 40.0`: `red`

## Component Formulas

1. **Zero Trust (`ZeroTrustEngine`)**:
   - `ZT = max(0.0, 100.0 - (CRITICAL * 15 + HIGH * 8 + MEDIUM * 3 + LOW * 1))`
   - Rules in `quantum_ares_core/rules/zt-rules-v1.0.json` are evaluated via `SafeRuleEvaluator` (whitelisted AST nodes/operators; no `eval()`).

2. **Quantum Vulnerability (`QuantumEngine`)**:
   - Per-node `QVI_node = min(100.0, sensitivity_weight * encryption_vulnerability * 100 * (1 + retention_years * 0.05))`
   - `aggregate_qvi = sum(QVI_node) / node_count` (or `0.0` if empty)
   - Engine score: `max(0.0, 100.0 - aggregate_qvi)`

3. **Attack Path (`AttackPathEngine`)**:
   - Evaluates simple paths (cutoff 6) from `PUBLIC` nodes to `HIGH`/`CRITICAL` sensitivity targets.
   - `AP = max(0.0, 100.0 - (crit_paths * 20 + high_paths * 10 + med_paths * 4))`

4. **Supply Chain (`SupplyChainEngine`)**:
   - Matches container images against `nvd_snapshot.json`.
   - `SC = max(0.0, 100.0 - (crit_cves * 20 + high_cves * 8 + med_cves * 3))`

5. **Compliance (`ComplianceEngine`)**:
   - Maps violations to NIST (`50` controls), DPDP (`35` controls), and RBI (`25` controls).
   - `CO = (nist_percent + dpdp_percent + rbi_percent) / 3`

## Confidence Model (`ConfidenceModel`)

Implemented in `quantum_ares_core/confidence/model.py`:

```text
confidence = 0.40 * parser_tier_score + 0.60 * completeness_score
```

- **Parser Tier Scores**:
  - `json`, `graph`, `in_memory`: `100.0`
  - `yaml`, `yml`: `95.0`
  - `terraform`, `tf`: `85.0`
  - unknown: `60.0`
- **Graph Completeness** (`0.0` if `node_count == 0`):
  - `0.50 * core_attr_coverage` (`type`, `zone`, `encryption_type`, `data_sensitivity`)
  - `+ 0.30 * edge_connectivity_coverage` (`connected_nodes / node_count`, or `100.0` for single-node graphs)
  - `+ 0.20 * enrichment_coverage` (nodes with `iam_roles`, `ports`, or `container_image`)
- **Confidence Levels**: `HIGH` (`>= 80.0`), `MEDIUM` (`>= 50.0`), `LOW` (`< 50.0`).

## Determinism

- All engines, `ScoringEngine`, `ConfidenceModel`, and `AutoFix` (`apply_fixes`) are pure, deterministic functions of their inputs with no randomness or wall-clock dependencies.
- `ZeroTrustEngine` sorts affected node IDs (`sorted(set(node_ids))`) for deterministic violation ordering.
