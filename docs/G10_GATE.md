# G10 — Independent Verification Gate

Date: 2026-12-11  
Code candidate: `62a27ec`

This gate records an independent clean-clone run after G1–G9. It is evidence
of reproducibility, not a claim that external providers have been verified.

## Clean-clone evidence

| Control | Command or observation | Result |
|---|---|---|
| Clone source | `git clone --no-local --branch integrate/ultimate C:\dev\QARES C:\dev\qares-g10-fresh` | PASS — clean clone was captured at `50a83c8` before the deterministic test-only patch |
| Repository identity | `git rev-parse --is-inside-work-tree` → `true`; clone HEAD → `50a83c8`; final local candidate → `62a27ec` | PASS |
| Working tree | `git status --porcelain` in the fresh clone | PASS — empty |
| Python isolation | Python 3.11.9 venv; `pip install -r requirements.txt` | PASS; no ML packages |
| Backend tests | `.venv311\Scripts\python.exe -m pytest -q` | PASS — 40 passed, 2 warnings |
| Frontend install | `npm ci --ignore-scripts` | PASS — 359 packages installed |
| Frontend audit | `npm audit --audit-level=high --omit=dev` | PASS — found 0 vulnerabilities |
| Frontend build | `npm run typecheck; npm run build` | PASS — Vite build completed |

The fresh clone did not run provider-dependent browser or smoke checks because
those require the separately configured local services and deployment URLs.
Those checks are recorded in `docs/EVIDENCE.md` from the primary checkout.

After the clean-clone run, the refresh-token test was made deterministic by
changing a meaningful signature character rather than a potentially
non-canonical final base64url character. The targeted V11 test, full 40-test
suite, and final V01–V61 verifier all pass with that correction.

## Gate disposition

- Local source, API, frontend, dependency, and clean-clone controls: **PASS**.
- V01 gitleaks: **PENDING** in this workspace because the executable is not
  installed; the release runner must run the exact command in
  `docs/SECURITY_AUDIT.md`.
- V29 Render/Neon/Vercel live evidence: **PENDING** until provider URLs,
  database confirmation, deploy logs, and a post-deploy smoke run are attached.
- No production-release claim is made while either pending item remains.
