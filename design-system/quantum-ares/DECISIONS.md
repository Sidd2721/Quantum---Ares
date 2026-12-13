# Design decisions

## 2026-12-13 — Architect's Terminal replaces the blue/violet system

The previous system used navy, electric blue, and violet. It is superseded by warm bone neutrals, oxidized patina teal, copper, and ion blue so the product reads as an authored security instrument rather than a generic AI dashboard.

## 2026-12-13 — Skill fallback recorded

The requested `ui-ux-pro-max` `search.py` was not present in the repository or available user skill roots. No skill installation was performed. The hard constraints from the project brief are therefore the binding design input; the local Web Interface Guidelines skill is used for accessibility review.

## 2026-12-13 — Instrument Serif is static

No `@fontsource-variable/instrument-serif` package exists. The available `@fontsource/instrument-serif` static italic package is used only for the accent face. Its payload is 22.13 kB in the production build; the four selected Latin font files total 133.87 kB raw, under the 150 kB font budget.

## Rejected suggestions

- Purple/violet/indigo accents: rejected by the hard palette constraint and removed from canonical tokens.
- Remote Google Fonts: rejected because production needs self-hosted, cacheable fonts and a deterministic CSP.
- Decorative landing Three.js scene: retained only as a temporary compatibility path; U4 must replace it with a real-data SVG/canvas graph and keep Three.js lazy to 3D results.
