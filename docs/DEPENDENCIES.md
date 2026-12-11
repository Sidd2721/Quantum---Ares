# Dependency and license posture

Runtime Python dependencies are pinned in `requirements.txt`; frontend
dependencies are locked in `package-lock.json`. Dependabot is configured for
both ecosystems and GitHub Actions.

`docs/SBOM.json` is generated with:

```powershell
python scripts/generate_sbom.py
```

The SBOM records package names and versions from the lock/requirement inputs;
it does not claim that licenses or vulnerabilities have been accepted. Run
`python scripts/security_audit.py` and review the G9 audit record before a
release tag. The npm lockfile pins `react-router` to 7.18.7 and uses an npm
override for the transitive `lodash` dependency required by Recharts; the
current production-only audit reports zero vulnerabilities.
