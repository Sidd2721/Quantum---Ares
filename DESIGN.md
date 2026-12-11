# QUANTUM-ARES interface system

This document records the implementation-ready visual system used by the
current React/Vite interface. It is derived from the local product surface and
the visual review performed against the landing page and login page at
`http://127.0.0.1:5173`. No external reference site was supplied or used.

## Direction

QUANTUM-ARES should feel like a calm security operations instrument: precise,
technical, premium, and trustworthy. The visual language uses deep ink/navy
surfaces, electric blue for primary action, cyan for system health, and violet
only as a secondary analytical highlight. Motion is purposeful and reduced when
the user requests less motion.

## Tokens

The source of truth is `src/styles/tailwind.css`.

| Role | Light | Dark |
|---|---|---|
| Canvas | `#f5f8fc` | `#07111f` |
| Secondary canvas | `#edf3fa` | `#0b1a30` |
| Card | translucent white | translucent navy |
| Primary ink | `#0b1628` | `#f4f8ff` |
| Primary action | `#2563eb` | `#65b8ff` |
| Health/cyan | `#0ea5a4` | `#2dd4bf` |
| Secondary violet | `#7c5cff` | `#a78bfa` |
| Muted text | `#43546b` | `#b5c7df` |

Shared radius, gradient, shadow, border, and focus variables are also defined
there. Components should use `var(--c-*)` tokens instead of introducing local
brand colors.

## Typography

- Display: **Space Grotesk**, used for product marks, hero headlines, score values, and
  section titles.
- Body: **Manrope**, used for navigation, labels, paragraphs, data, and forms.
- Body copy should remain at least 14–16px with 1.5+ line height.
- Uppercase labels use restrained tracking and should not replace descriptive
  text for meaning.

## Component behavior

- Cards use a translucent surface, a quiet border, a large soft shadow, and a
  2–4px hover lift only when they are interactive.
- Primary buttons use the brand gradient, a cyan/blue glow, a visible focus
  ring, and a small hover lift. Disabled controls reduce opacity and do not
  move.
- Navigation items use a subtle surface highlight and a 3px active rail.
- Inputs use the elevated surface, a clear border, and a four-pixel focus halo.
- Status is communicated with label + icon/dot + color, never color alone.
- Tables gain a soft row highlight; horizontal overflow is contained on narrow
  screens.

## Layout rules

- Desktop dashboard: fixed 240px navigation rail with a sticky 68px header.
- Mobile dashboard: navigation becomes a slide-in panel with an overlay;
  controls remain touch-friendly.
- Landing sections use a constrained readable measure and fluid grids.
- Hero headings use responsive sizing and `overflow-wrap` so long product copy
  never creates horizontal scrolling.
- Decorative particles, rings, and scan-line effects are background texture;
  they never carry essential information.

## Accessibility and motion

- `:focus-visible` is always visible with the shared accent ring.
- Contrast is kept high for body copy and controls in both themes.
- The global stylesheet honors `prefers-reduced-motion: reduce`.
- Inputs retain labels and controls retain accessible names.
- Hover effects are paired with focus and active states for keyboard and touch
  users.

## Review notes

The initial visual inspection found a mobile hero heading clipping at the
viewport edge, an unrelated gold dark-mode accent, and inconsistent card/control
depth. The current implementation addresses those issues through shared tokens,
responsive hero sizing, consistent surfaces, and shared interaction states.
