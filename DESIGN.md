# QUANTUM-ARES — Architect's Terminal

QUANTUM-ARES is an engineered instrument panel for inspecting infrastructure blueprints. The interface should make the evidence feel more trustworthy, not more theatrical: warm bone neutrals, oxidized patina teal, copper risk signals, ion-blue quantum data, and deliberate mono labels.

The canonical tokens live in [`src/styles/tokens.css`](src/styles/tokens.css). The migration-safe `--c-*` aliases and `.qa-*` classes remain available while pages move onto the new primitives.

## Identity

| Role | Dark default | Light theme |
|---|---|---|
| Void/canvas | `#070B0D` | `#D9D2C4` registration field |
| Base | `#0B1215` | `#EFE9DC` bone paper |
| Panel | `#101A1E` | `#F7F3EA` paper panel |
| Raised | `#162329` | `#FFFDF7` raised paper |
| Text | `#EFE9DC` warm bone | `#12201F` ink |
| Primary patina | `#3FD1B5` | darkened `#087C6B` |
| Secondary copper | `#E08A4F` | darkened `#A85724` |
| Quantum ion | `#8FD3FF` | darkened `#176B99` |
| Critical / warning / pass | `#FF5C4D` / `#F2B84B` / `#7FD18C` | contrast-safe equivalents |

Purple, violet, indigo, pink, magenta, and fuchsia are not brand tokens. Blue-to-purple gradients, gradient headline text, fake trust logos, emoji as icons, and sparkle/magic-wand metaphors are forbidden.

## Typography

- Bricolage Grotesque Variable: display hierarchy, product mark, hero, section titles.
- Instrument Sans Variable: body, controls, forms, navigation, explanatory copy.
- JetBrains Mono Variable: scores, IDs, hashes, labels, code, evidence metadata.
- Instrument Serif Italic: one short emphasized phrase per major heading at most.

Fonts are self-hosted with `font-display: swap` and the Latin subset only. The four selected production font files total 133.87 kB raw, under the 150 kB budget.

## Surfaces and motion

Focused panels use edge-lit glass: a 1px warm line, a restrained specular highlight, subtle saturation, and an inner glow. No viewport should show more than three blur layers; large scrolling surfaces stay solid. `prefers-reduced-transparency` or missing `backdrop-filter` uses opaque panel colors.

Interactions use 160–220ms transform/opacity/border transitions. Slow mesh motion belongs behind landing/auth content only. Reduced-motion disables movement, skeleton shimmer, route motion, and decorative loops. Interactive states are available on hover, focus, active, and touch—not hover alone.

## Signature product details

- `SI // 74.2`, `NODE 17/42`, and `SCAN 0x9F2A` mono labels make evidence scannable.
- ScoreDial uses ticks, a band label, and the numeric score; it never relies on color alone.
- Blueprint grids and registration marks belong on the hero and empty states.
- A real backend stage drives scan sweep motion while validation is pending/running.
- Attack-path pulses are limited to attack-path edges and include a text narration.
- Verified reports receive a SignedSeal; unsupported anchoring remains labeled “Not anchored”.

## Page rules

Landing: use real Bank demo graph data in light SVG/canvas; keep Three.js out of the initial path. Auth: split instrument/field layout with clear guest disclosure and complete validation states. Dashboard: grouped navigation, compact mono KPIs, visible health state, and resilient empty/error states. Results: answer-first score hero, top risks, evidence, and remediation delta before deep graph detail. Verify: large VALID/INVALID result with reason, key ID, hash, and SignedSeal. Trust pages: long-form content with sticky table of contents.

## Accessibility contract

All icon-only controls have labels, all inputs have labels and autocomplete, all images have dimensions and alt text, and all async errors use `aria-live`. Focus uses `:focus-visible`, touch targets are at least 44px, severity includes icon + text + color, and headings follow semantic order. Test widths are 360, 390, 768, 1024, 1440, and 1920px. There must be no horizontal scroll.

## Verification

Run `npm run ui:check`, `npm run typecheck`, `npm run build`, the Playwright suite, axe checks, and the screenshot matrix before claiming the system is complete. Review screenshots with the squint test, swap-logo test, and template-tell checklist. Record rejected suggestions and unresolved conditions in `design-system/quantum-ares/DECISIONS.md`.
