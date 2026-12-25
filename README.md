# COSMOS — BEYOND THE KNOWN

Cinematic 3D space exploration experience. Vanilla JavaScript, Three.js,
GSAP 3 + ScrollTrigger, Lenis, GLSL where useful, bundled with Vite.

## Status

Sections are built one at a time, after reference analysis and explicit
approval.

- [x] Project structure and design tokens
- [x] Shared Three.js runtime (single render loop, resize, visibility, disposal)
- [x] Shared motion pipeline (GSAP + ScrollTrigger + Lenis, reduced-motion aware)
- [x] Reference system (12 section folders) and manifest
- [x] Section 01 — Cinematic Loading / Awakening
- [x] Section 02 — Navigation / Command Interface
- [x] Section 03 — 3D Earth Hero
- [x] Section 04 — Universe Introduction / Earth Transition (awaiting user review)
- [x] Section 05 — Cosmic Journey (awaiting user review)
- [x] Section 06 — Interactive Solar System (awaiting user review)
- [x] Stage 1 — Earth → Departure continuous flight + basic Journey Map (awaiting user review)
- [ ] Sections 07–12 — awaiting references

### Pending assets

- **Loading background:** save as `public/assets/loading-bg.webp` (or `.png`).
  The loader probes for it at runtime and switches from the procedural
  starfield fallback automatically — no rebuild needed.
- **Destination ids:** the dock links to `#solar-system`, `#planets`,
  `#deep-space`, `#missions`, `#about` and `#cosmos-journey`. `#home` and
  `#cosmos-journey` exist today; the rest activate as each section is built
  with the matching id.
- **Globe interaction:** the hero keeps `touch-action: pan-y`, so vertical
  swipes scroll the page; a globe-shaped hit surface with `touch-action: none`
  gives touch both-axis drag only on the Earth itself.
- **Nebula asset:** no longer used — Section 04 now uses the procedural star
  canvas from the loading screen. The files remain in
  `src/assets/textures/universe/` if they are needed later.
- **Planet texture credit:** all Section 06 maps are Solar System Scope
  **CC BY 4.0** — see `src/assets/textures/planets/ATTRIBUTION.md`. A visible
  credit is required in the footer.
- **Cloud map credit:** the Earth cloud texture is CC BY 4.0 (see below) and
  needs the same footer credit.

## Getting started

Dependencies are installed.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build
npm run preview
```

## Structure

```
index.html                     entry document
src/
  main.js                      bootstrap
  core/
    three-app.js               renderer, camera, rAF loop, resize, disposal
    motion.js                  GSAP + ScrollTrigger + Lenis registration
    route.js                   expedition route (Journey Map source of truth)
  scene/
    environment.js             nebula shader backdrop, debris/dust, haze
  sections/
    loading/                   Section 01 — loader, progress gate, starfield
    hero/                      Section 03 — Earth, shaders, aperture, copy
    universe/                  Section 04 — scroll runway, stars, discovery points
    cosmic/                    Section 05 — three-region scroll journey
    solar/                     Section 06 — system scene, planet rail, data drawer
    journey-map/               Navigation — floating Map button, route rail, chart overlay
  styles/
    tokens.css                 colour, type, spacing, motion tokens
    base.css                   reset and document shell
  assets/textures/earth/       equirectangular maps + ATTRIBUTION.md
references/animations/01..12/  animation references, by section
docs/animation-reference-manifest.md
```

## Earth textures

Sourced 2026-12-08 from Wikimedia Commons (NASA public domain, plus one CC BY
4.0 cloud map) because NASA's image host was unreachable from this machine.
Desktop 3840 × 1920, mobile 2048 × 1024. Full source and licence details:
[`src/assets/textures/earth/ATTRIBUTION.md`](src/assets/textures/earth/ATTRIBUTION.md).

## Rules followed in this repo

- No React, Next.js or other frameworks.
- No manufactured or substituted assets. The three Earth maps were downloaded
  only with explicit authorization, with sources and licences recorded.
- One animation system per property: GSAP for DOM, the Three.js loop for 3D —
  never both driving the same property.
- `prefers-reduced-motion` respected; motion is disabled, not merely shortened.
- Three.js resources disposed on teardown; no duplicate render loops.

## Typography

| Role | Family | Token |
| --- | --- | --- |
| Display — hero headlines, section titles, planet names | **Space Grotesk** (300/400/500) | `--font-display` |
| Body/UI — paragraphs, navigation, buttons, panels | **Inter** (400/500) | `--font-text` |
| Technical — coordinates, measurements, IDs, statistics labels | **Space Mono** (400) | `--font-mono` |

Loaded from Google Fonts (`display=swap`) with `preconnect`. The loading
screen's completion gate includes `document.fonts.ready`, so the wordmark does
not restyle mid-animation on a cold cache.

If self-hosted `.woff2` files are supplied later, they replace the stylesheet
link and tokens only — no component changes required.
