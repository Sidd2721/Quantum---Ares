# Design decisions

## 2026-12-13 — Architect's Terminal replaces the blue/violet system

The previous system used navy, electric blue, and violet. It is superseded by warm bone neutrals, oxidized patina teal, copper, and ion blue so the product reads as an authored security instrument rather than a generic AI dashboard.

## 2026-12-13 — Skill fallback recorded

The requested `ui-ux-pro-max` `search.py` was not present in the repository or available user skill roots. The upstream [UI UX Pro Max repository](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) was reviewed directly as a guide. Its useful operating rules are now represented locally as semantic tokens, small-batch theme migration, a dev-only kit, and a pre-delivery UI check. No skill installation was performed; the project brief remains the binding product input, with the local Web Interface Guidelines skill used for accessibility review.

## 2026-12-13 — Upstream process adapted, not copied

The upstream guide recommends first inspecting framework/routes/tokens, reusing semantic roles, migrating hard-coded values incrementally, and verifying contrast, focus, responsive behavior, reduced motion, and theme variants. QUANTUM-ARES adopts those checks while keeping its own Architect's Terminal palette, font budget, graph evidence model, and no-purple constraint. The dev kit at `/dev/kit` is the local visual contract; `npm run ui:check` is the repeatable static guardrail.

## 2026-12-13 — Instrument Serif is static

No `@fontsource-variable/instrument-serif` package exists. The available `@fontsource/instrument-serif` static italic package is used only for the accent face. Its payload is 22.13 kB in the production build; the four selected Latin font files total 133.87 kB raw, under the 150 kB font budget.

## Rejected suggestions

- Purple/violet/indigo accents: rejected by the hard palette constraint and removed from canonical tokens.
- Remote Google Fonts: rejected because production needs self-hosted, cacheable fonts and a deterministic CSP.
- Decorative landing Three.js scene: removed from the landing route and replaced with the stable bank topology fixture; Three.js remains lazy for the 3D results view.
- TanStack Table and TanStack Virtual: reviewed as references for headless table semantics, stable row rendering, and virtualization boundaries. The current session/history/graph surfaces use bounded datasets and existing batching, so no dependency was added yet; adoption remains a focused follow-up if production datasets exceed those bounds.
- Melon UI and Obscura: reviewed as references for glass panels, status-led component composition, cursor affordances, and repeatable browser review. QUANTUM-ARES adapts those ideas into tokenized CSS, accessible native controls, reduced-motion fallbacks, and Playwright localhost verification; neither project is installed or copied into the product.
