# QUANTUM-ARES Frontend Codemap and U0 Baseline

> Snapshot: 2026-12-13
> Branch: `feat/premium-ui`, based on `main` at `efe658d`
> Scope: U0 repository map, baseline measurements, dependency inventory, and known refactor seams.

This is the working map for the Architect's Terminal redesign. It records what is present before the design-system rewrite so later phases can prove which code moved, which behavior stayed stable, and whether performance improved.

## Baseline gates

| Command | Result | Evidence |
|---|---|---|
| `npm ci --ignore-scripts` | PASS after stopping stale Vite processes | 359 packages added; 18 npm audit findings reported by npm |
| `npm run typecheck` | PASS | `tsc --noEmit` exited 0 |
| `npm run build` | PASS | Vite 6.3.5 transformed 2,272 modules |
| `py -m pytest -q` | PASS | `40 passed, 57 warnings` |
| `npm run test:e2e` with `SEED_DEMO=true` | PASS | `6 passed` |
| Graph scale test | PASS in isolated rerun | `V28_GRAPH_SCALE_MS=2240`; a concurrent run measured 10,070 ms, so this remains a watch item |
| `git diff --check` | PASS for the current change set | No whitespace errors |

### Baseline bundle metric

The Vite production build reports the entry chunk as:

```text
dist/assets/index-zpUEoI6i.js  291.48 kB  |  gzip: 94.20 kB
```

This is the baseline entry-chunk reference for U1–U7. Route chunks are separately emitted; the landing chunk was 31.42 kB raw / 8.69 kB gzip. The final report must compare the same build output rather than comparing unlike environments.

### Required local run

Use one backend and one frontend process. The explicit API origin prevents the frontend from falling back to its own Vite port:

```powershell
# Terminal 1 — development backend and deterministic E2E fixture
$env:CORS_ORIGINS='http://127.0.0.1:5173'
$env:SEED_DEMO='true'
py -m uvicorn saas_platform.backend.main:app --host 127.0.0.1 --port 8000

# Terminal 2 — frontend bound to the backend origin
$env:VITE_API_URL='http://127.0.0.1:8000'
npm run dev:frontend -- --host 127.0.0.1 --port 5173
```

`SEED_DEMO=true` is development/test-only. It creates the fixture used by the live bank-demo E2E test; it must remain disabled in production. The U0 diagnostic change adds the API base and last error class (`cors/network`, `timeout`, or `5xx`) to the dashboard health indicator tooltip in development builds.

## Repository shape

```text
.
├── src/
│   ├── main.tsx                  # React entry point
│   ├── app/
│   │   ├── App.tsx               # providers, Suspense, error boundary
│   │   ├── routes.tsx             # public/protected route map
│   │   ├── pages/                 # route-level screens
│   │   ├── components/
│   │   │   ├── layout/            # Header, Sidebar
│   │   │   ├── dashboard/         # Overview, History, Upload, Reports
│   │   │   ├── results/           # score, graph, findings, remediation
│   │   │   ├── home/              # tour and data-backed landing topology
│   │   │   └── ui/                # generated Radix-style primitives
│   │   ├── hooks/                 # auth, health, polling, sessions, theme
│   │   └── data/                  # glossary and score display data
│   ├── services/                  # API, auth, scan service
│   ├── types/                     # API response types
│   ├── lib/                       # shared API helper
│   └── styles/                    # Tailwind entry, theme, global CSS, fonts
├── saas_platform/backend/         # FastAPI API, auth, DB, tasks
├── quantum_ares_core/             # parsers, graph, engines, scoring
├── tests/                         # Python and Playwright tests
├── scripts/                       # smoke, verification, audit, SBOM helpers
├── docs/                          # contracts, evidence, operations, design
├── vercel.json                    # current SPA rewrite/security headers
└── package.json                   # Vite/TypeScript/test scripts
```

## Route map

| Route | Source | Auth | Primary responsibility |
|---|---|---:|---|
| `/` | `pages/HomePage.tsx` | No | Product landing, Bank demo CTA, feature narrative |
| `/login` | `pages/LoginPage.tsx` | No | Sign in, sign up, disposable guest path |
| `/glossary` | `pages/GlossaryPage.tsx` | No | Security terminology |
| `/verify` | `pages/ReportVerifyPage.tsx` | No | Public report verification |
| `/methodology` | `pages/TrustDocsPage.tsx` | No | Score methodology |
| `/security` | `pages/TrustDocsPage.tsx` | No | Security boundaries |
| `/limitations` | `pages/TrustDocsPage.tsx` | No | Limitations and roadmap |
| `/dashboard` | `pages/DashboardPage.tsx` + `OverviewTab` | Yes | Workspace overview |
| `/dashboard/history` | `HistoryTab.tsx` | Yes | Scan history/search |
| `/dashboard/upload` | `UploadTab.tsx` | Yes | Upload or demo validation |
| `/dashboard/reports` | `ReportsTab.tsx` | Yes | Report inventory/download |
| `/dashboard/settings` | `SettingsPage.tsx` | Yes | Workspace controls |
| `/dashboard/scans/:id/:tab?` | `ScanDeepLinkPage.tsx` | Yes | Protected scan deep link |
| `/scans/:id/:tab?` | `ScanDeepLinkPage.tsx` | Yes | Shareable scan deep link |
| `*` | `NotFoundPage.tsx` | No | Branded fallback |

## Route and application components

The `LOC` column is the source line count at the U0 snapshot. `Imports` is the number of top-level import statements. `Local` is the count of relative imports, and is a refactor signal rather than a dependency-quality score.

| File | LOC | Imports | Local | Notes |
|---|---:|---:|---:|---|
| `src/main.tsx` | 5 | 0 | 1 | Entry mount |
| `src/app/App.tsx` | 33 | 8 | 5 | Suspense, providers, error boundary |
| `src/app/routes.tsx` | 69 | 3 | 1 | All route declarations; lazy page imports |
| `src/app/pages/HomePage.tsx` | 670 | 7 | 4 | Largest public page; landing narrative and data-backed topology |
| `src/app/pages/LoginPage.tsx` | 363 | 4 | 1 | Tokenized split auth surface with protected-destination preservation |
| `src/app/pages/DashboardPage.tsx` | 30 | 4 | 2 | Dashboard shell |
| `src/app/pages/GlossaryPage.tsx` | 11 | 1 | 1 | Responsive indexed glossary cards |
| `src/app/pages/TrustDocsPage.tsx` | 11 | 1 | 0 | Three pathname-selected trust-center panel sets |
| `src/app/pages/ReportVerifyPage.tsx` | 21 | 3 | 2 | Public verification form and signed result state |
| `src/app/pages/ScanDeepLinkPage.tsx` | 18 | 5 | 3 | Scan route wrapper |
| `src/app/pages/SettingsPage.tsx` | 18 | 4 | 2 | Destructive workspace control panel |
| `src/app/pages/NotFoundPage.tsx` | 4 | 1 | 0 | Graph-themed fallback card |
| `src/app/components/layout/Header.tsx` | 95 | 4 | 2 | Tokenized health indicator, theme, controls |
| `src/app/components/layout/Sidebar.tsx` | 155 | 3 | 1 | Tokenized responsive dashboard navigation |
| `src/app/components/NetworkStatus.tsx` | 13 | 1 | 0 | Browser offline banner |
| `src/app/components/ErrorBoundary.tsx` | 23 | 1 | 0 | Render failure fallback |
| `src/app/components/home/JudgeTour.tsx` | 26 | 1 | 0 | Guided landing tour |
| `src/app/components/home/DemoTopology.tsx` | 151 | 3 | 0 | Accessible bank demo topology rendered from the stable fixture |
| `src/app/components/dashboard/OverviewTab.tsx` | 199 | 5 | 2 | Command center, posture cards, recent evidence |
| `src/app/components/dashboard/HistoryTab.tsx` | 194 | 6 | 3 | Bounded semantic history table and result drill-in |
| `src/app/components/dashboard/UploadTab.tsx` | 249 | 8 | 5 | Premium upload/demo workflow and telemetry |
| `src/app/components/dashboard/ReportsTab.tsx` | 69 | 4 | 2 | Signed report archive, verify, download |
| `src/app/components/results/ValidationResults.tsx` | 176 | 12 | 10 | Result shell, export, lazy views, tab state |
| `src/app/components/results/GraphView.tsx` | 652 | 4 | 1 | Cytoscape graph; largest logic file |
| `src/app/components/results/ThreeDGraph.tsx` | 274 | 3 | 1 | Three.js result graph |
| `src/app/components/results/ScoreDashboard.tsx` | 116 | 4 | 2 | Executive score surface and engine telemetry |
| `src/app/components/results/ViolationPanel.tsx` | 157 | 3 | 1 | Keyboard-selectable findings registry |
| `src/app/components/results/QuantumPanel.tsx` | 141 | 3 | 1 | Quantum risk/HNDL |
| `src/app/components/results/AutoFixPanel.tsx` | 57 | 5 | 4 | Fix projection |
| `src/app/components/results/CompliancePanel.tsx` | 22 | 1 | 1 | Compliance mapping |
| `src/app/components/results/ChatInterface.tsx` | 160 | 3 | 1 | Assistant surface |

## Hooks, services, and data

| File | LOC | Imports | Local | Responsibility |
|---|---:|---:|---:|---|
| `hooks/useAuth.ts` | 36 | 2 | 1 | Auth state and session restore |
| `hooks/useBackendHealth.ts` | 47 | 3 | 2 | Health polling and dev diagnostics |
| `hooks/useScanPolling.ts` | 99 | 4 | 3 | Pending/running/complete lifecycle |
| `hooks/useSessions.ts` | 49 | 3 | 2 | Scan list state |
| `hooks/useGraphContext.tsx` | 116 | 3 | 2 | Graph nodes, edges, selection |
| `hooks/useChat.ts` | 27 | 2 | 1 | Assistant state |
| `hooks/useTheme.tsx` | 44 | 1 | 0 | Theme persistence |
| `hooks/useWebSocket.ts` | 38 | 2 | 1 | Optional realtime abstraction |
| `services/api.ts` | 186 | 1 | 1 | Request, timeout, retry, refresh |
| `services/auth.service.ts` | 75 | 2 | 2 | Register/login/guest/logout |
| `services/scan.service.ts` | 60 | 2 | 2 | Health, scans, reports, fixes |
| `types/api.types.ts` | 70 | 0 | 0 | API contract types |
| `app/data/glossary.ts` | 18 | 0 | 0 | Glossary data |
| `app/data/scoring.ts` | 14 | 0 | 0 | Score display data |
| `lib/api.ts` | 92 | 0 | 0 | Legacy/shared API helper; inspect before consolidation |

## UI primitive inventory

`src/app/components/ui/` now contains the generated Radix/shadcn-style files with direct non-primitive source references: `alert`, `badge`, `button`, `card`, `chart`, `checkbox`, `dialog`, `form`, `input`, `label`, `progress`, `select`, `sidebar`, `skeleton`, `sonner`, `table`, and `toggle`, plus their supporting utilities. The zero-reference candidates from U0 were removed in U2 after a non-primitive import scan found no references.

```text
No zero-reference primitive remains in the tracked UI folder after U2 cleanup.
```

The scan is intentionally conservative: a zero hit means “no current source reference found.” Removal was limited to files with no non-primitive source references and no package export dependency.

## Files over 300 lines

| File | LOC | Why it matters |
|---|---:|---|
| `src/app/components/ui/sidebar.tsx` | 672 | Generated primitive; likely removable or replaceable by a small app-specific navigation primitive |
| `src/app/components/results/GraphView.tsx` | ~153 | Token-driven Cytoscape renderer, filtering, batching, and side panel; compact enough for focused U5 extraction |
| `src/app/pages/HomePage.tsx` | 670 | Mixes landing content, inline styles, demo auth, hero, stats, and responsive CSS; split by feature |
| `src/app/pages/LoginPage.tsx` | 363 | Auth state and form composition; visuals now use the shared token layer |
| `src/app/components/ui/chart.tsx` | 313 | Generated chart wrapper; use only if the results/dashboard composition still needs it |

## Dependency evidence

The static source-import scan found these declared runtime packages with zero direct references in `src/`: `@popperjs/core`, `react-dnd`, `react-dnd-html5-backend`, `react-popper`, `react-responsive-masonry`, `react-slick`, and `date-fns`. U2 removed those seven packages. `tw-animate-css` remains because it is imported by `src/styles/tailwind.css`.

Packages with direct source references include React/React DOM, React Router, Lucide, Cytoscape, Three.js, Recharts, Sonner, Radix wrappers, `cmdk`, `react-hook-form`, `motion`, `next-themes`, and the UI utility packages. Counts include wrapper files, so they are evidence for review rather than an automated deletion rule.

## Duplicated style and architecture seams

- `src/styles/theme.css` and `src/styles/tailwind.css` both define base theme/chart/sidebar variables. U1 should establish `src/styles/tokens.css` and preserve legacy aliases during migration.
- `HomePage`, `LoginPage`, `Header`, `Sidebar`, and result panels each define local `const C` palette objects and inline layout styles. The shared token layer now exists; remaining migration is incremental by surface.
- `Manrope` and `Space Grotesk` are repeated in global CSS and inline component styles. U1 replaces both with self-hosted design fonts and removes all old references.
- Glass surfaces, gradients, border radii, focus rings, and shadows are repeated as inline values and `.qa-*` global classes. Keep aliases, then consolidate gradually so behavior does not change in one opaque rewrite.
- `GraphView` and the 3D results view contain visualization detail that is not part of the analysis source of truth. The landing topology now uses the stable bank fixture; Three.js remains limited to the results route.

## Tooling condition

The requested `ui-ux-pro-max` `search.py` was not found in the repository or local agent folders. It is not installed in the current checkout. The upstream repository was used as an external design reference rather than vendored or installed. Its guidance is recorded in `docs/UI-COMPONENT-GUIDE.md` and `design-system/quantum-ares/DECISIONS.md`; no installation was performed.

```powershell
npx ui-ux-pro-max-cli init --ai <agent>
```

The local checks provide the enforceable project guardrails: semantic tokens, self-hosted fonts, contrast pairs, focus states, reduced-motion handling, and a production build gate.

## Current implementation result

The design-system migration, unused-infrastructure cleanup, token-driven graph renderer, auth/session flow, deep-link preservation, data-backed landing topology, dashboard/results surfaces, public trust surfaces, and login experience are implemented in focused commits. The topology uses the bank demo fixture (`src/app/data/bankDemoGraph.ts`) and the UI is covered by the browser suite. Final release work is limited to the complete verification matrix and final repository-history confirmation; see `docs/UI-IMPLEMENTATION-STATUS.md` for the detailed component inventory.
