# G8 UX, accessibility, resilience, and truthfulness evidence

## Local evidence

| Gate | Status | Evidence |
|---|---|---|
| Public landing CTA and Judge Mode | PASS | `tests/e2e/g8-ux.spec.ts`; Bank demo and 90-second tour controls are present |
| Trust pages and glossary | PASS | Same browser test visits `/methodology` and `/glossary` |
| Public report verification shell | PASS | Same browser test visits `/verify`; report integrity API remains explicit |
| 404 route | PASS | Same browser test visits an unknown route and sees the graph-themed 404 |
| Reduced motion/focus/alerts | PASS | `python scripts/a11y_check.py` |
| Cross-browser matrix | PENDING | Run Chromium, Firefox, and WebKit in the release runner |
| axe/Lighthouse | PENDING | Install the runner and attach reports; source checks do not replace axe |
| Offline/restart/provider resilience | PENDING | Requires live Render/Neon and a controlled restart window |

The browser suite intentionally asserts only text and controls that are backed
by the current build. It does not treat an illustrative offline sample as a
real scan, and it does not claim a live deployment from local evidence.
