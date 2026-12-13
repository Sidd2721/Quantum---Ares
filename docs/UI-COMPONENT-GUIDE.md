# QUANTUM-ARES UI component guide

This guide is the local implementation contract for the Architect's Terminal system. The upstream UI UX Pro Max repository is a process reference; this file is the product-specific contract for QUANTUM-ARES.

## Import boundaries

- Product primitives live in `src/design/` and are imported from `src/design/index.ts`.
- Route-level composition belongs in `src/app/pages/`.
- Feature-specific components belong under `src/app/components/<feature>/`.
- `src/app/components/ui/` is legacy/generated infrastructure. Add a file there only when a feature truly needs that Radix behavior and record the reason in `design-system/quantum-ares/DECISIONS.md`.
- All visual colors must resolve through `src/styles/tokens.css`; use `themeColor()` only where a renderer such as Three.js or Cytoscape needs a resolved runtime color.

## Primitive vocabulary

| Primitive | Use it for | Required behavior |
|---|---|---|
| `Surface` / `Panel` | Focused content surfaces | Keep blur layers sparse; use `solid` for long scrolling or dense content. |
| `PageHeader` / `Section` | Route hierarchy | One clear page title, supporting copy, and an answer-first action. |
| `Button` / `IconButton` | Actions | 44px minimum target, visible focus, label on icon-only controls. |
| `Input` / `PasswordInput` | Forms | Visible label, autocomplete, error/hint relationship, preserved input on errors. |
| `SeverityPill` / `BandChip` | Findings and score bands | Icon + text + color; never color alone. |
| `ScoreDial` / `Meter` | Score and progress | Numerical value and accessible progress semantics remain visible. |
| `EmptyState` / `ErrorState` | No data and interruption | Explain what happened and provide the next recoverable action. |
| `SignedSeal` | Report trust state | Say “Signed · Verified” or the invalid state explicitly; never imply anchoring. |

## Layout rules

- Use a deliberate composition: a result header, one primary evidence surface, then supporting detail.
- Avoid repeated icon/title/copy card grids. Prefer timelines, annotated diagrams, tables, score bands, and compact evidence rows.
- A surface may use one edge line, one restrained glow, and one blur layer. Do not stack more than three blur layers in a viewport.
- Preserve content at 360px, 390px, 768px, 1024px, 1440px, and 1920px. Long labels wrap; chips do not clip.
- Use `var(--qa-font-display)` for hierarchy, `var(--qa-font-body)` for copy and controls, and `var(--qa-font-mono)` for IDs, labels, hashes, and values.

## State contract

Every data-driven feature should define these states before it is considered complete:

1. Loading: stable skeleton geometry, no layout jump, reduced-motion fallback.
2. Empty: explain why the view is empty and give one next step.
3. Error: preserve user input, name the failure class, and provide retry/recovery.
4. Ready: expose the primary result before secondary controls.
5. Partial: label stale, missing, or unsupported evidence instead of silently hiding it.

## Verification

Run these gates after a visual batch:

```powershell
npm run ui:check
npm run typecheck
npm run build
npm run test:e2e
```

The UI check rejects legacy fonts, forbidden palette families, emoji icons, and hard-coded colors outside token files. Manual review still covers keyboard focus, contrast in both themes, reduced motion/transparency, responsive wrapping, and the squint/swap-logo/template-tell checks.

## External implementation references

The [UI UX Pro Max skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) was reviewed as a process guide for inspecting the existing system first, migrating semantic roles in small batches, and validating contrast, focus, responsive behavior, themes, and reduced motion. It was not installed or vendored into this repository.

The data-heavy surfaces also reference [TanStack Table](https://github.com/TanStack/table) for headless table state and semantic markup, and [TanStack Virtual](https://github.com/TanStack/virtual) for the future virtualization boundary. The current bounded API results do not justify adding either dependency yet.

Melon UI's glass, status-grid, cursor, and interaction catalog was used as a visual reference for the Project Sync panel and signal cursor. Obscura was reviewed as a browser-automation reference for repeatable localhost review. Neither dependency or repository is copied into the application; the implementation remains native React/CSS with the local accessibility contract.
