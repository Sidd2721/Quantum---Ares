# QUANTUM-ARES UI revamp strategy

## Objective

Make the full QUANTUM-ARES surface feel like a serious security instrument:
technical, calm, premium, and unmistakably its own. The revamp covers the
public marketing and trust pages, authentication, the dashboard shell, scan
results, reports, settings, and empty/error states. It does not change the
scan engine, API contract, authentication rules, or deployment behavior.

## Design thesis

QUANTUM-ARES is an architecture observability product, not a generic SaaS
admin panel. The interface therefore uses a dark “instrument panel” canvas,
soft liquid light, topology-inspired dot texture, and a restrained signal
palette:

- Deep ink and blue-black establish trust and reduce visual noise.
- Electric blue communicates primary interaction and graph energy.
- Mint/cyan signals live system health and successful verification.
- Violet is reserved for analytical and quantum-risk emphasis.
- Coral/red and amber remain semantic risk colors, never decorative accents.

The visual language is intentionally asymmetrical: soft gradients and glows
give the product a liquid quality, while measured borders, compact labels, and
data-dense panels preserve an operator-grade feel.

## Workstreams

### 1. Foundation

- Consolidate color roles in `src/styles/tailwind.css` and `theme.css`.
- Add shared surfaces, panels, tables, pills, actions, focus rings, motion,
  responsive breakpoints, and overflow rules in `src/styles/index.css`.
- Use Space Grotesk for display hierarchy and Manrope for readable operational
  copy.
- Preserve light and dark mode by routing page backgrounds through the same
  `--c-*` tokens.

### 2. Public experience

- Landing page: stronger hero hierarchy, topology texture, branded gradient
  actions, signal pills, and editorial section rhythm.
- Login: responsive stacked mobile composition, premium brand panel, clearer
  inputs, guest-flow disclosure, and consistent action treatment.
- Glossary, methodology, security, limitations, report verification, and 404:
  shared page headers, trust-center language, liquid panels, and readable
  narrow measures.

### 3. Workspace experience

- Dashboard shell: sticky translucent header, responsive navigation rail,
  active navigation signal, and mobile drawer behavior.
- Overview, history, upload, reports, and settings: shared page rhythm,
  glass surfaces, responsive data tables, clear empty/loading/error states,
  and action hierarchy.

### 4. Scan intelligence experience

- Validation result header and export controls use the same surface and action
  language as the rest of the product.
- Score, violation, quantum, compliance, chat, AutoFix, graph, and 3D graph
  views retain their data behavior while receiving consistent panels, chart
  surfaces, filters, states, and interaction affordances.
- Dense tables scroll inside their own container on narrow screens instead of
  expanding the page horizontally.

## Implementation rules

1. Prefer `var(--c-*)` roles over local brand literals.
2. Use hover lift only on interactive surfaces; static panels stay quiet.
3. Give every actionable control a visible hover, active, disabled, and focus
   state.
4. Pair status color with text, icon, label, or shape so meaning is not color
   dependent.
5. Keep body copy at readable sizes and preserve a 1.5+ line height.
6. Let long product and route text wrap rather than create horizontal scroll.
7. Respect `prefers-reduced-motion` and never use animation for essential
   information.
8. Keep security disclaimers and evidence language explicit; visual polish must
   not imply certification or production readiness.

## Verification matrix

| Area | Evidence | Gate |
|---|---|---|
| Type safety | `npm run typecheck` | Must pass |
| Production bundle | `npm run build` | Must pass |
| Repository hygiene | `git diff --check` | Must pass |
| Public routes | Browser review of `/`, `/login`, `/glossary`, `/verify` | No clipping or unreadable canvas |
| Responsive behavior | Mobile and desktop screenshots plus responsive CSS review | No unintended horizontal overflow |
| Authenticated routes | Route/source review for overview, history, upload, reports, settings, scans | Shared shell and state patterns present |
| Git attribution | Remote history inspection | Head commit attributed to account holder; no exact AI-agent records |
| Deployment scope | Command history | Render/deployment task not run |

## Deferred by design

Real backend-dependent scan rendering and production deployment verification
remain separate from this UI pass. They require live credentials and service
availability and are intentionally not simulated by the visual review.

# Superseded by Architect's Terminal

This strategy was the previous navy/blue/violet revamp plan. The active design source of truth is [`DESIGN.md`](../DESIGN.md) and [`design-system/quantum-ares/MASTER.md`](../design-system/quantum-ares/MASTER.md). Keep this file for historical context and verification lineage.

