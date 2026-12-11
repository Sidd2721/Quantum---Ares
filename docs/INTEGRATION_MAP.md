# QUANTUM-ARES G4 integration map

**Decision date:** 2026-12-11
**Target branch:** `integrate/ultimate`
**Baseline:** `baseline-v0` / `eec6c548`

This map uses the existing group-comparison extraction recorded in
[`PROJECT_STATUS_AND_COMPARISON.md`](PROJECT_STATUS_AND_COMPARISON.md). The
reference repositories are treated as design and historical inputs; their code
paths are not trusted as production implementations.

| Candidate item | Source repository + observed commit | What it adds | Size/dependency cost | Security or delivery concern | Decision |
|---|---|---|---|---|---|
| Landing-page storytelling and product explanation | [`Quantum-ARES`](https://github.com/HusamuddinChoudhary/Quantum-ARES) @ `9ab5aac4983fc3ef16ac8839488c0f3fefa01f2f` | Strong hero, product pillars, feature narrative, and visual hierarchy | Existing React/CSS patterns; no new runtime dependency | Keep claims tied to measured rules/engines; do not copy static demo claims | **ADAPT** |
| Navy/blue theme tokens and restrained motion | `Quantum-ARES` @ `9ab5aac4983fc3ef16ac8839488c0f3fefa01f2f` | Coherent color, spacing, and motion direction | CSS-only; negligible bundle cost | Verify contrast and reduced-motion behavior locally | **ADAPT** |
| Dashboard card hierarchy and CISO presentation | [`QUANTUM`](https://github.com/HusamuddinChoudhary/QUANTUM) @ `7c6ad85160ebb3b0ac2c476a8e248403a2092d1` | Executive dashboard composition, score panels, and navigation ideas | Existing components; no dependency added | Reference contains mock sessions/violations/graph data | **ADAPT** |
| Graph zone colors and attack-path emphasis | `Quantum-ARES` @ `9ab5aac4983fc3ef16ac8839488c0f3fefa01f2f` | More legible PRIVATE/DMZ/PUBLIC visual semantics | Cytoscape already present in this repo | Must remain bound to real graph data and attack-path flags | **ACCEPT** |
| Mobile sidebar behavior | `Quantum-ARES` @ `9ab5aac4983fc3ef16ac8839488c0f3fefa01f2f` | Compact navigation pattern for small viewports | CSS and existing React state only | Preserve keyboard focus and close affordance | **ADAPT** |
| Findings search/filter presentation | `QUANTUM` @ `7c6ad85160ebb3b0ac2c476a8e248403a2092d1` | Search and severity filtering direction | Existing state and table; no new dependency | Filter must use persisted findings, not mock fixtures | **ADAPT** |
| WebSocket-named status hook | `QUANTUM` @ `7c6ad85160ebb3b0ac2c476a8e248403a2092d1` | Historical implementation idea for scan progress | No cost | It is polling, not a WebSocket, and had no bounded timeout | **REJECT**; current `useScanPolling` is explicit |
| Mock auth, mock sessions, mock graph data | `QUANTUM` @ `7c6ad85160ebb3b0ac2c476a8e248403a2092d1` | Fast visual prototyping only | Low initial cost but high replacement cost | Can mask tenancy, authorization, and data-integrity defects | **REJECT** |
| In-memory stores / unfinished organization middleware | `QUANTUM` @ `7c6ad85160ebb3b0ac2c476a8e248403a2092d1` | Earlier full-stack shape | Low dependency cost; not durable | Contains unfinished/mock paths; incompatible with release evidence | **REJECT** |
| Render service separation | `QUANTUM` @ `7c6ad85160ebb3b0ac2c476a8e248403a2092d1` | Deployment topology reference | No frontend cost; deployment configuration only | Must retain current non-root Docker, `$PORT`, health, secret, and CORS gates | **ADAPT** |
| Generated DB/Chroma, dist, large media, conflicted README | Both group snapshots | Build artifacts or incomplete repository material | Adds size and/or unstable generated state | Not source-of-truth, can carry stale or unsafe content | **REJECT** |

## Applied attribution

- The landing narrative, restrained navy/blue visual language, mobile sidebar
  behavior, and graph readability direction are adapted from the group UI
  references above; this checkout keeps its own implementation and real API
  bindings.
- The findings pagination/filter controls, CISO executive summary, and graph
  batching/search behavior are original adaptations built on the current
  tested React/Vite/Cytoscape stack.
- No group authentication, mock data, generated database, dependency stack,
  or deployment artifact was copied into the release path.

## G4 acceptance boundary

The only accepted changes are presentation and bounded graph UX. `/api/v1`
behavior, tenancy, auth, signing, and deployment contracts remain unchanged.
Any claim that requires a live Render, Vercel, or Neon account remains a G5
or G6 evidence item and is not inferred from the reference repositories.
