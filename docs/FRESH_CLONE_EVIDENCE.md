# G6 independent fresh-clone evidence

FRESH_CLONE_STATUS=PASS

The checkout was cloned from the current local `integrate/ultimate` HEAD into
`C:\dev\qares-fresh-g6`, outside the working repository. The G6 run used only
the README workflow plus the explicit local development-only seed needed by
the legacy browser scenario; no source or database from the parent checkout was
copied.

## Trimmed output

```text
git clone --no-local --branch integrate/ultimate C:\dev\QARES C:\dev\qares-fresh-g6
pytest -q                         38 passed, 2 warnings in 18.81s
npm run typecheck                 PASS
npm run build                     PASS; 2262 modules transformed; built in 8.01s
npx playwright test ...           3 passed; graph scale 2289 ms
npx playwright test quantum-ares  1 passed (8.9s)
python scripts/verify.py          V01-V15 PASS; V17 PASS; V19-V27 PASS;
                                  V30 PASS; V32 PASS; V33 PASS;
                                  V16/V18/V28/V29/V31 PENDING by environment/input
```

The first browser attempt correctly failed at the login flow because the
README does not promise a seeded production credential. With a development
only `SEED_DEMO=true` backend and `VITE_API_URL=http://127.0.0.1:8010`, the
same bank-demo/graph/score/autofix/PDF flow passed. That run also found a real
POST `/api/v1/autofix` `NameError`; the shared helper import and regression
assertion are included in this G6 commit.
