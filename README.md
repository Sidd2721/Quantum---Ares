# QUANTUM-ARES

QUANTUM-ARES validates infrastructure-as-code before deployment. Upload
JSON, YAML, or Terraform; the system builds one canonical graph, runs five
deterministic security engines, calculates a 0–100 Security Index, proposes
what-if remediation, and produces a signed, independently verifiable PDF.

The current branch is a real-data application: no seeded production
credentials, no bundled scan pretending to be a user result, and no claim of
blockchain anchoring. Measured values live in [`docs/CLAIMS.md`](docs/CLAIMS.md).

## Architecture

```mermaid
flowchart LR
  U[JSON / YAML / Terraform] --> P[Parser + InfraGraph]
  P --> E[Five security engines]
  E --> S[Scoring + confidence]
  S --> F[AutoFix what-if]
  F --> R[Signed PDF + public verify]
  W[React/Vite on Vercel] --> A[FastAPI /api/v1]
  A --> D[SQLite local or Neon Postgres]
  A --> P
```

The engines cover Zero-Trust (20 rules), Quantum QVI/HNDL, attack paths,
supply chain/SBOM, and NIST/DPDP/RBI compliance. The Tier-1 advisor contains
10 templates. The score is:

`SI = 0.35*ZT + 0.20*(100-QVI) + 0.25*AttackPath + 0.10*SupplyChain + 0.10*Compliance`

QVI is risk-oriented, so a higher QVI is worse. The scoring bands and their
thresholds are defined in [`docs/SCORING.md`](docs/SCORING.md).

## 90-second demo

1. Open the landing page and choose the Bank demo.
2. Sign in, register a local user, or choose **Continue as guest**. Guest mode
   creates a disposable demo account automatically; do not upload sensitive
   data in that workspace. Production never relies on a known demo password.
3. Show the graph, Security Index, five engines, QVI/HNDL findings, and the
   public-to-private attack path.
4. Open AutoFix, select `FIX-Q-CRYPTO`, and show the independently recomputed
   what-if delta.
5. Generate a signed PDF, download it, and verify the hash/signature. The
   report is explicitly labelled `not_anchored` because blockchain anchoring
   is not implemented.

## Local run

```powershell
py -3.11 -m venv .venv311
.\.venv311\Scripts\python.exe -m pip install -r requirements.txt
.\.venv311\Scripts\python.exe -m pytest -q
npm ci
npm run typecheck
npm run build
```

Start the services in separate terminals:

```powershell
.\.venv311\Scripts\python.exe -m uvicorn saas_platform.backend.main:app --port 8000
npm run dev:frontend -- --host 127.0.0.1 --port 5173
```

Run the complete local smoke flow from Git Bash on Windows:

```bash
PYTHON_BIN=/c/Users/<you>/.../.venv311/Scripts/python.exe \
  scripts/smoke.sh http://127.0.0.1:8000/api/v1 http://127.0.0.1:5173
```

Run the verification matrix:

```powershell
.\.venv311\Scripts\python.exe scripts\verify.py
```

## API v1

`/api/v1` is canonical. The older `/api` contract remains as a compatibility
layer. Authenticated resources are organization-scoped; a cross-tenant read
returns 404 so it does not disclose resource existence.

| Capability | Endpoint |
|---|---|
| Health/readiness | `GET /api/v1/health`, `GET /ready` |
| Auth | `POST /api/v1/auth/register`, `/login`, `/refresh`; `GET /auth/me` |
| Validate | `POST /api/v1/validate` or public `POST /demo/{scenario}` |
| Scan lifecycle | `GET /scans`, `/scans/{id}`, `/scans/{id}/status` |
| Findings/remediation | `/scans/{id}/patches`, `/scans/{id}/opinion`, `/whatif`, `/autofix` |
| Reports | `/reports`, `/reports/{id}/download`, `/reports/verify`, `/reports/public-verify/{id}`, `/reports/public-key` |

The generated contract is [`openapi.json`](openapi.json). Uploads are limited
to 10 MiB and allowed extensions are `.json`, `.yaml`, `.yml`, and `.tf`.
Responses include an `X-Request-ID` for support correlation; never paste bearer
tokens or report bodies into issue comments.

### Guest demo access

The login screen includes **Continue as guest** for reviewers who need to try
the product without creating an account manually. The frontend generates a
unique disposable registration identity, uses the normal `/auth/register`
contract, and labels the session as guest mode. Guest access is a convenience
for demonstrations, not an anonymous security boundary: it still creates a
normal local account, is subject to the same service limits, and must not be
used for confidential uploads. Signing out removes the local guest marker and
tokens; account retention and deletion follow the policy in
[`docs/SECURITY.md`](docs/SECURITY.md).

## Environment and deployment

Use [`docs/ENV.md`](docs/ENV.md) for the complete variable contract and
[`docs/DEPLOY.md`](docs/DEPLOY.md) for Neon, Render, Vercel, smoke, and
rollback steps. In production set `ENV=production`, `SECRET_KEY`,
`REPORT_SIGNING_KEY`, `DATABASE_URL`, and the exact Vercel production origin in
`CORS_ORIGINS`. Set Vercel `VITE_API_URL` to the Render origin without
`/api/v1`.

## Implemented versus roadmap

| Capability | Status |
|---|---|
| Five deterministic engines, score, AutoFix what-if, signed PDF | Implemented and locally tested |
| `/api/v1`, auth, tenancy, async polling, FTS health | Implemented; live provider evidence pending |
| Vercel frontend, Render Docker shape, Neon-compatible persistence | Implemented configuration; redeploy/live verification required |
| Blockchain anchoring | Roadmap; current report status is `not_anchored` |
| Neo4j and TimescaleDB scale-out | Roadmap |
| SLSA/Sigstore provenance | Roadmap |
| Air-gap bundle | Roadmap |
| Tier-2 ML retrieval | Optional roadmap; disabled by default |

## Security and limitations

Read [`docs/SECURITY.md`](docs/SECURITY.md) for the threat model and known
limitations. Raw uploaded content is processed through a temporary file and is
not intended to be retained as a user artifact; retention and deletion policy
are documented there. The current checkpoint uses guarded startup schema
initialization rather than a complete migration framework.

## Project documents

- [`docs/PROGRESS.md`](docs/PROGRESS.md) — goal-by-goal evidence and risks.
- [`docs/EVIDENCE.md`](docs/EVIDENCE.md) — trimmed command output from the
  verification harness.
- [`docs/CLAIMS.md`](docs/CLAIMS.md) — measured rules, templates, coverage,
  fixtures, and bundle values.
- [`docs/DECK_EDITS.md`](docs/DECK_EDITS.md) — exact pitch-deck corrections.
- [`docs/MIGRATION_api_to_v1.md`](docs/MIGRATION_api_to_v1.md) — client
  migration guidance.
- [`docs/METHODOLOGY.md`](docs/METHODOLOGY.md) — how scores and evidence are
  produced.
- [`CONTRIBUTING.md`](CONTRIBUTING.md) — safe local development and reporting.
