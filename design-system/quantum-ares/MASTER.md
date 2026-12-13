# QUANTUM-ARES — Architect's Terminal Design System

Status: U1 foundation  
Source of truth: `src/styles/tokens.css`  
Fallback note: the requested `ui-ux-pro-max` search skill was not present in the checkout, so this system follows the mission's hard constraints and the local Web Interface Guidelines review rules.

## Product character

QUANTUM-ARES is an engineered instrument panel for inspecting infrastructure blueprints. It should feel calm, precise, and authored: oxidized teal signals, copper warnings, warm bone neutrals, and ion-blue technical data on a dark void. Decorative energy is subordinate to evidence and task completion.

## Visual tokens

- Dark default: void `#070B0D`, base `#0B1215`, panel `#101A1E`, raised `#162329`.
- Warm light theme: bone `#EFE9DC`, paper `#F7F3EA`, ink `#12201F`.
- Primary patina: `#3FD1B5`; secondary copper: `#E08A4F`; quantum ion: `#8FD3FF`.
- Semantic states: flare `#FF5C4D`, amber `#F2B84B`, moss `#7FD18C`.
- Body: Instrument Sans. Display: Bricolage Grotesque. Mono: JetBrains Mono. Accent: one italic Instrument Serif phrase per major heading at most.
- Motion: 160ms interaction, 220ms base transition, 480ms slow reveal; reduced-motion disables movement.

## Surface rules

Use an edge-lit panel for focused content, not every container. A glass surface may use blur, saturation, a one-pixel line, and an inner glow. Do not stack more than three blur layers in a viewport and never blur large scrolling regions. When transparency is reduced or backdrop-filter is unsupported, use an opaque panel token.

## Signature details

- Mono micro-labels for score, scan, node, hash, and status identifiers.
- Blueprint grid and registration marks for hero/empty states.
- Instrument-style score dial with a visible band label and numerical score.
- Scan sweep only while a real validation is pending/running.
- Attack-path pulse only on the graph's attack-path edges.
- Signed seal on verified reports; “Not anchored” remains explicit.
- Key hints are compact mono chips and never replace visible labels.

## Accessibility contract

Every icon-only button has an accessible label. Every form control has a label and appropriate autocomplete. Focus is visible with `:focus-visible`. Severity uses icon plus text plus color. Touch targets are at least 44px. Layouts are tested at 360, 390, 768, 1024, 1440, and 1920px with no horizontal scroll. Reduced motion and reduced transparency have explicit fallbacks.

## Page composition

Landing and auth may use a slow mesh behind the foreground; dashboard and results stay instrument-like and information-dense. Avoid repeated icon/title/sentence cards. Prefer diagrams, annotated metrics, tables, timelines, score bands, and answer-first result headers.

## Migration contract

Existing `--c-*` variables and `.qa-*` classes remain aliases during migration. New primitives may use `--qa-*` tokens directly. A component is ready to move when its visual semantics are tokenized, its loading/empty/error states exist, and its keyboard path is verified.
