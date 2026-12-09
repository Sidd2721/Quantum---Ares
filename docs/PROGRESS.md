# QUANTUM-ARES — Progress Log

## Current Phase: Phase 0 — Recon, Baseline & Audit (`COMPLETE`)

- **Branch:** `finish/quantum-ares`
- **Baseline Tag:** `pre-cleanup` (`fa05eb8`)
- **Base Decision:** Option B — `https://github.com/Sidd2721/Quantum---Ares` (`fa05eb8`) cloned to `C:\dev\Quantum_Ares` (OneDrive directory out of scope due to cloud file dehydration).

---

## Phase 0 Gate Evidence

| Check | Result | Notes |
|---|---|---|
| Git clone & tag | **PASS** | HEAD `fa05eb8`, branch `finish/quantum-ares`, tag `pre-cleanup` |
| Python 3.11 `.venv` | **PARTIAL** | Non-ML deps + `networkx pyyaml python-hcl2 reportlab cryptography rapidfuzz greenlet` installed; `sentence-transformers`/`chromadb` timed out downloading PyTorch |
| CLI `validate demo_bank.json` | **FAIL (expected defect)** | Exit 1: `InfraGraph: nodes Field required, edges Field required` (schema mismatch) |
| Backend `GET /health` | **PASS** | `200 {"status":"ok"}` |
| Backend `POST /api/auth/login` | **FAIL (defect)** | `401 Unauthorized` for `admin@bank.com`/`password` |
| Backend `POST /api/validate?demo=demo_bank.json` | **FAIL (defect)** | `404 Not Found` (`routes.py:110` expects `Form` + auth) |
| `pytest` | **NONE** | 0 `*test*.py` files in repo |
| `npm ci` | **PASS** | Exit 0 (6 `allow-scripts` warnings) |
| `npx tsc --noEmit` | **FAIL (defect)** | Exit 1 (`typescript` not installed in `package.json`) |
| `npm run build` | **PASS** | Exit 0 (`vite v6.3.5`, `2503 modules transformed`, `16.47s`, `dist/assets/index-B-bNChhj.js 2,210.55 kB`) |
| Secret scan (tree + `git log -p`) | **PASS (1 warning)** | 0 `.env`/`token.json`/key files; 0 real API keys; hardcoded fallback `SECRET_KEY` in `jwt_auth.py:13` |
| `.gitignore` verification | **PASS (updated)** | Added `.venv/`, `venv/`, `*.db*`, `token.json`, `*.pdf`, `chroma_db/` alongside `node_modules/`, `dist/`, `.env` |

---

## Open Risks

1. **ML Dependencies (`sentence-transformers` / `chromadb`)**: Heavy PyTorch download times out on `pip install -r requirements.txt`; `tier2_semantic.py` must remain optional/lazy-loaded with graceful fallback.
2. **Auth Login Defect**: `admin@bank.com`/`password` returns `401` on `/api/auth/login` — blocks authenticated E2E testing until fixed.
3. **Demo vs Core Schema Mismatch**: `demo_*.json` files use frontend graph schema (`label`, `source`/`target`, `riskLevel`) incompatible with `InfraGraph` (`name`, `source_id`/`target_id`, `protocol`, `port`, `auth_required`, `trust_level`).
4. **Missing `typescript` devDependency**: `npx tsc --noEmit` cannot run until `typescript` is added.
5. **In-Memory State & Stubs**: `SESSIONS_CACHE`, `MOCK_USERS`, `/validate` upload stub, `/whatif` stub, `/reports` stub, and unmounted `websocket.py` require full implementation.
