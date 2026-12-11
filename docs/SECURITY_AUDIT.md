# Security audit record

This is a reproducible tool matrix, not a claim that every dependency is
vulnerability-free. Run `python scripts/security_audit.py` from a clean checkout
and attach the trimmed output to the release evidence.

| Control | Evidence | Current status |
|---|---|---|
| Working-tree/history secret scan | `gitleaks detect --redact --source .` | PASS in G6; rerun at release |
| Upload credential guard | `pytest tests/test_g7_hardening.py -q` | PASS when the G7 commit is recorded |
| Python static analysis | `python -m bandit -r quantum_ares_core saas_platform` | PENDING until Bandit is installed |
| Python dependency audit | `python -m pip_audit -r requirements.txt` | PENDING until pip-audit is installed |
| Node dependency audit | `npm audit --audit-level=high --omit=dev` | PASS locally after the G9 router update and lodash override; rerun in release CI |
| Semgrep | `semgrep --config p/python --error ...` | PENDING until Semgrep is installed |
| Trivy filesystem scan | `trivy fs --scanners vuln,secret .` | PENDING until Trivy is installed |

The release rule is to record every tool as PASS, FAIL with a named accepted
risk, or PENDING with an owner and exact command. A missing executable is never
silently treated as a pass. Optional scanners remain PENDING in this workspace
and must be installed or explicitly carried as release evidence.
