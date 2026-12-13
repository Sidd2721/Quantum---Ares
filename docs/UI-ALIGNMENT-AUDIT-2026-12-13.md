# QUANTUM·ARES UI alignment and runtime audit

Date: 2026-12-13
Environment: local Vite frontend at `http://127.0.0.1:5173` and API at `http://127.0.0.1:8000`
Branch: `feat/premium-ui`

## Executive result

The reported issues were reproduced from the attached screenshots and traced to concrete layout and runtime causes. The fixes are now organized around the page shell, the homepage composition, the upload surface, the Bank Demo data path, and the 3D result renderer.

| Area | Reproduced problem | Root cause | Resolution |
|---|---|---|---|
| Homepage feature section | Six cards rendered as four columns, leaving an unbalanced two-card tail and a large empty region. | `auto-fit` expanded the grid to four columns on wide screens. | Fixed desktop layout to three columns, tablet to two, and mobile to one. |
| Upload surface | The dashed upload panel appeared as a detached vertical/horizontal rounded shape. | The clickable file surface was a `<label>` with the browser default `display: inline`; its border/background fragmented across inline line boxes. | The label is now an explicit centered grid surface with a single continuous border, focus-within ring, and the same file-input semantics. |
| Workspace navigation | Users had no explicit home icon to return to the dashboard. | Sidebar Overview used a dashboard glyph and the header had no home affordance. | Added an accessible Home icon link in the workspace header and changed the Overview glyph to Home; both route to `/dashboard`. |
| Homepage identity | The homepage header showed only text; the scalable project mark was absent. | The raster logo was used only by the sidebar. | Added a reusable inline SVG `BrandMark` to the homepage glass navigation. |
| Bank Demo | The demo path needed proof from launch through completed results. | Existing coverage exercised the demo but did not assert the 3D tab. | Runtime scrape confirms the live Bank Demo completes with six nodes and five links; E2E now asserts the 3D canvas and data-flow legend. |
| 3D result graph | In the light theme the graph canvas was beige and additive glow washed out the nodes; labels/data movement were hard to read. | Renderer clear color and fog inherited the light-theme `--qa-void`, and edges had no moving data indicators. | Renderer now uses a dedicated dark visualization surface, high-contrast node palette, premium label plates, animated flow particles, attack-path color, and a visible DATA FLOW / RISK PATH legend. |
| Project background | The prior field was too subtle to read as a deliberate product component. | Background existed as low-opacity decoration without a focal object. | Added `ArchitectureField` for the full-bleed project topology background, `SignalCore3D` for a visible dimensional assurance core, and `SignalFieldBackdrop` with grid, haze, wave, scanline, and telemetry-node layers in the feature section. |
| Anchor navigation | Direct hash URLs loaded at the top of the document and fixed navigation could cover a section heading. | React mounted the hash targets after the browser’s native hash scroll, with no fixed-header offset. | Added hash re-alignment after mount/state changes and `scroll-margin-top`; the desktop hero also reserves model clearance so its sync panel cannot cross into the next section. |
| 3D graph controls | The graph was visually rich but canvas-only; users had no clear way to reset, zoom, pause, or hide labels. | Camera state and label sprites were internal to the renderer. | Added a keyboard-accessible control rail for reset, zoom, labels, and orbit state, plus a four-card reading guide beneath the graph. |
| Cursor consistency | Custom cursor behavior was limited to the homepage surface and competed with native canvas/text-pointer behavior. | Cursor activation depended on a page-local data attribute and treated text inputs as interactive targets. | Mounted one global cursor at the app shell, hid native cursors only for actionable fine-pointer controls/canvas, retained text cursors, and disabled it for touch/reduced motion. |
| Workspace density | Result tabs wrapped and the report action could split into an oversized two-line control at narrower effective widths. | Tabs allowed wrapping and the report button had no no-wrap/flex constraint. | Tabs now scroll horizontally as one aligned rail; report actions stay compact and no-wrap. |

## Component inventory

### Homepage

- `HomeGlassNav` — centered liquid-glass navigation rail with bounded grid alignment, theme state, desktop links, mobile sheet, and accessible menu state.
- `BrandMark` — scalable inline SVG project mark.
- `ArchitectureField` — CSS 3D perspective architecture map with grid plane, nodes, orbit rings, signal links, and security core.
- `SignalCore3D` — visible 3D assurance core with orbiting rings, telemetry tags, glow, and reduced-motion fallback.
- `GlassFeatureCard` — six proximity-glass cards with pointer-following highlight and depth lift.
- `SignalCursor` — app-wide fine-pointer signal cursor with touch/reduced-motion fallback and text-input preservation.
- `SignalFieldBackdrop` — CSS signal field combining proximity-grid geometry, luminous haze, orbital waves, scanline, and telemetry-node layers.
- `DemoTopology` — accessible Bank Demo topology SVG.
- `ProjectSyncPanel` — live evidence synchronization panel connecting topology intake, engines, and signed output.

### Workspace and results

- `Header` — workspace title, Home return control, live backend status, theme control, and notifications.
- `Sidebar` — Overview/Home, History, Upload, Reports, Settings, identity, and logout actions.
- `UploadTab` — continuous file drop surface, demo fixtures, progress state, and result handoff.
- `ValidationResults` — score summary, exports, result tabs, and lazy visualization loading.
- `ThreeDGraph` — responsive WebGL topology, labeled nodes, moving flow particles, risk path, selection drawer, resize observer, reduced-motion mode, control rail, and reading guide.
- `GraphControlRail` / `GraphReadingGuide` — reset/zoom/orbit/label controls and plain-language graph interpretation below the canvas.
- `GraphView`, `ScoreDashboard`, `ViolationPanel`, `QuantumPanel`, `AutoFixPanel`, `CompliancePanel`, and `ChatInterface` — existing result surfaces covered by the browser suite.

## Scrape matrix

The homepage was rendered at each breakpoint below. The scrape asserted header/topology overlap, hero-copy/topology overlap, document width overflow, component presence, and navigation state.

| Viewport | Header/topology overlap | Hero/topology overlap | Horizontal overflow | Result |
|---:|---:|---:|---:|---|
| 1920×900 | none | none | none | pass |
| 1440×900 | none | none | none | pass |
| 1280×720 | none | none | none | pass |
| 1024×768 | none | none | none | pass |
| 768×900 | none | none | none | pass |
| 390×844 | none | none | none | pass |

Additional interaction checks:

- Mobile menu opens with `aria-expanded="true"`, exposes four links including an explicit Home destination, and closes after navigation.
- Scrolled homepage navigation has a blurred liquid-glass background.
- Feature-card hover changes both transform and pointer-light opacity.
- `prefers-reduced-motion: reduce` disables the architecture field, core motion, topology attack animation, and 3D graph motion.
- Bank Demo 3D canvas rendered at approximately `974×560` in the desktop runtime scrape with no console or page errors; controls toggled labels/orbit and reset successfully.
- Workspace Home `/`, Overview `/dashboard`, and header Back to dashboard navigation were browser-checked.
- Result tabs remain one horizontal scroll rail at narrower widths; report action remains a single-line control.

## Verification commands

```powershell
npm run typecheck
npm run ui:check
npm run build
$env:PLAYWRIGHT_BASE_URL='http://127.0.0.1:5173'; npm run test:e2e
py -m pytest -q
git diff --check
```

Expected current gates:

- TypeScript: pass.
- UI audit: semantic palette clean.
- Production build: pass with emitted hashed assets.
- Browser suite: all tests pass, including Bank Demo 3D canvas, controls, and reading-guide assertions.
- Backend suite: 40 tests pass; existing dependency deprecation warnings are non-blocking.
