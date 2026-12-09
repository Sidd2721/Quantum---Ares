# Measured claims

This file records measured values, not target numbers. Re-run the commands
below after a material change.

| Metric | Measured value | Evidence |
|---|---:|---|
| Zero-Trust rules | 20 | `quantum_ares_core/rules/zt-rules-v1.0.json` |
| Tier-1 advisory templates | 10 | `quantum_ares_core/advisory/tier1_rules.py` |
| Core/API tests | 28 passed | `.venv311\Scripts\python.exe -m pytest -q` |
| Canonical fixture runs | 9/9 | `scripts/verify.py` V06 |
| ML packages in core install | 0 | `scripts/verify.py` V02 |
| Initial JS bundle | 2,210.55 kB raw / 641.64 kB gzip | `npm run build` |

Not claimed yet: 95% coverage, 100+ rules, 10K-node performance, sub-four-
minute end-to-end scans, 50 advisory templates, SLSA/Sigstore provenance, or
live blockchain anchoring. These values require separate benchmark and
provenance work before appearing in a deck or resume.

## Reproduction

```powershell
.\.venv311\Scripts\python.exe -m pytest -q
.\.venv311\Scripts\python.exe scripts\verify.py
npm run typecheck
npm run build
```
