# QUANTUM-ARES — Detailed Tech Stack Reference

This document catalogs every technology, library, runtime, and infrastructure service used across the **QUANTUM-ARES** frontend, backend, core analysis engines, persistence layer, and verification pipeline, along with exact pinned versions from `package.json` and `requirements.txt`.

---

## 1. Frontend Stack (`src/`, `package.json`)

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| **UI Framework** | React & React DOM | `18.3.1` | Component-driven SPA with lazy-loaded route chunks |
| **Language** | TypeScript | `5.6.3` | Strict static typing (`npm run typecheck` via `tsc --noEmit`) |
| **Build Tool** | Vite (`@vitejs/plugin-react`) | `6.3.5` / `4.7.0` | Fast HMR dev server and optimized production bundle |
| **Routing** | React Router | `7.18.7` | Client-side routing, `ProtectedLayout`, deep-link scan tabs |
| **Styling** | Tailwind CSS (`@tailwindcss/vite`) | `4.1.12` | Utility-first styling paired with CSS design tokens (`src/styles/tailwind.css`) |
| **Component Primitives** | Radix UI (`@radix-ui/react-*`) | `1.1.x – 2.2.x` | Accessible dialogs, tabs, tooltips, selects, accordions, popovers |
| **Icons** | Lucide React | `0.487.0` | Consistent vector iconography |
| **2D Graph Engine** | Cytoscape.js | `3.33.1` | Interactive topology graph, zone filtering, attack-path highlighting |
| **3D Graph Engine** | Three.js | `0.183.2` | Optional 3D infrastructure topology visualization |
| **Charts** | Recharts | `2.15.2` | Security Index breakdowns, trend charts, score visualizations |
| **Motion & Feedback** | Motion / Sonner / Vaul | `12.23.24` / `2.0.3` / `1.1.2` | Animations (respecting `prefers-reduced-motion`), toasts, drawers |
| **Forms & Command** | React Hook Form / cmdk | `7.55.0` / `1.1.1` | Form validation and command palette interactions |
| **Auth (Optional SSO)** | Clerk React (`@clerk/react`) | `6.22.1` | Optional SSO integration alongside local JWT + guest mode |
| **Neon Tooling** | `@neon/config` / `@neon/env` | `1.14.22` / `2.1.25` | Neon configuration and environment helpers |
| **Typography** | Fontsource (`Bricolage Grotesque`, `Instrument Sans`, `Instrument Serif`, `JetBrains Mono`) | `5.3.x` | Self-hosted variable & serif/mono fonts (no external Google Fonts runtime dependency) |
| **Theme Management** | `next-themes` | `0.4.6` | Light/dark theme persistence |
| **E2E Testing** | Playwright (`@playwright/test`) | `1.65.2` | Browser verification for guest login, graph scale, and G8 UX flows |

---

## 2. Backend API Stack (`saas_platform/backend/`, `requirements.txt`)

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| **Runtime** | Python | `3.11+` | Core runtime for API and deterministic analysis engines |
| **Web Framework** | FastAPI | `0.115.8` | Typed REST API (`/api/v1/*` and `/api/*` compatibility), OpenAPI generation |
| **ASGI Server** | Uvicorn (`uvicorn[standard]`) | `0.34.0` | High-performance async HTTP server |
| **Validation** | Pydantic | `2.14.4` | Request/response schema validation and serialization |
| **ORM & Migrations** | SQLAlchemy (+ `greenlet`) | `2.1.10` / `3.5.6` | Multi-tenant repository pattern, connection pooling (`pool_pre_ping`), guarded schema migrations |
| **Database Driver** | `psycopg2-binary` | `2.9.10` | PostgreSQL connectivity for Neon (`sslmode=require`) and Docker Postgres |
| **Rate Limiting** | SlowAPI | `0.1.9` | Per-endpoint request throttling (login, validation, API abuse protection) |
| **Password Hashing** | `passlib[argon2]` + `argon2-cffi` | `1.7.4` / `25.1.0` | Memory-hard Argon2 password hashing |
| **JWT & Crypto** | `python-jose[cryptography]` + `cryptography` | `3.3.0` / `48.0.1` | Access/refresh JWT signing & RSA-2048/SHA-256 report signing & verification |
| **SSO (Optional)** | `clerk-backend-api` | `6.0.1` | Server-side Clerk token verification and account linking |
| **PDF Generation** | ReportLab | `5.1.3` | Deterministic, downloadable security assessment PDFs |
| **Multipart Uploads** | `python-multipart` | `0.0.20` | Streaming `.json` / `.yaml` / `.tf` file uploads (capped at 10 MiB) |
| **HTTP Client** | `httpx` | `0.28.1` | FastAPI `TestClient` transport and outbound HTTP verification |

---

## 3. Core Analysis & Graph Engines (`quantum_ares_core/`)

| Component | Technology | Version | Purpose |
|---|---|---|---|
| **Graph Engine** | NetworkX | `3.6.1` | Directed `InfraGraph` (`nx.DiGraph`), simple-path traversal (attack paths), centrality/connectivity |
| **Numeric Compute** | NumPy | `2.4.6` | Deterministic scoring and statistical calculations |
| **YAML Parser** | PyYAML (`yaml.safe_load`) | `6.0.4` | Safe YAML infrastructure parsing (no unsafe arbitrary object deserialization) |
| **Terraform Parser** | `python-hcl2` | `8.2.0` | HCL2 `.tf` infrastructure parsing |
| **String Matching** | RapidFuzz | `3.14.7` | Fast fuzzy matching for supply-chain image/CVE and advisory lookups |
| **Rule Sandbox** | Python `ast` stdlib | Built-in | `SafeRuleEvaluator` whitelist for Zero-Trust rules (20 rules; zero `eval()`/`exec()`) |
| **Optional Tier-2 ML** | `sentence-transformers`, `chromadb`, `torch` | `requirements-ml.txt` | **Disabled by default** (`ENABLE_ML=false`, 0 ML packages in core install); optional semantic advisory retrieval |

---

## 4. Persistence, Search & Infrastructure

| Area | Technology | Details |
|---|---|---|
| **Production Database** | Neon Serverless PostgreSQL | Project `still-bar-16255423`; TLS (`sslmode=require`), `tsvector` generated column + `GIN` index (`scan_search`) |
| **Local Database** | SQLite | File-backed (`quantum_ares.db`) with `FTS5` virtual table (`scan_search`) for zero-setup local dev |
| **Frontend Hosting** | Vercel | Static SPA hosting (`https://quantum-ares-l7au.vercel.app/`) with `vercel.json` SPA rewrites & CSP/HSTS headers |
| **Backend Hosting** | Render | Dockerized FastAPI service (`https://quantum-ares-api.onrender.com`, health `/api/v1/health`) configured via `render.yaml` |
| **Containerization** | Docker & Docker Compose | `Dockerfile` (backend), `frontend.Dockerfile` + `nginx.conf` (frontend), `docker-compose.yml` (Postgres 16 + API + Nginx) |
| **CI & Verification** | GitHub Actions, Pytest (`8.3.5` + `pytest-cov 6.0.0`), `scripts/verify.py` | 62 automated verification checks (`V01–V62`), OpenAPI drift detection, SBOM (`docs/SBOM.json`), `gitleaks` secret scanning |

---

## 5. Related Documentation

- [System Architecture](ARCHITECTURE.md)
- [Measured Claims](CLAIMS.md)
- [Environment Contract](ENV.md)
- [Deployment Guide](DEPLOY.md)
