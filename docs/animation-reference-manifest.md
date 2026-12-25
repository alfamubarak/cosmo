# COSMOS — Animation Reference Manifest

Maintained by Claude Code. Updated whenever references are received, analysed,
approved or implemented.

**Last updated:** 2026-12-08
**References received:** 2 (1 live URL inspected, 1 background still supplied inline)
**Approved motion direction:** Not established

---

## 1. Rules

- Reference files are owned by the user. They are **never renamed, deleted,
  moved or overwritten** without explicit permission.
- Filenames are recorded exactly as supplied.
- If a reference cannot be opened, played or reached (broken video, private
  URL, blocked site), that is recorded as `Inaccessible` — it is never treated
  as analysed.
- No implementation begins for a section until its analysis is approved.
- The technical approach recorded here is the agreed approach, not a guess to
  be silently changed during implementation.

## 2. Reference ID scheme

`S<nn>-R<nn>` — section number, then reference number within that section.

Example: `S03-R02` is the second reference received for Section 03 (3D Earth
Hero). IDs are permanent once assigned.

## 3. Status vocabulary

| Status | Meaning |
| --- | --- |
| `Awaiting` | No reference received yet |
| `Received` | File present, not yet inspected |
| `Inaccessible` | Could not be opened, played or reached |
| `Analysed` | Breakdown complete, awaiting user approval |
| `Approved` | Analysis approved, implementation queued |
| `In progress` | Implementation underway |
| `Implemented` | Built and tested, awaiting user review |
| `Merged` | Approved into the final motion direction |

---

## 4. Reference register

| ID | Section | File | Source | Animation type | Reproduce | Modify | Technique | Analysis | Approval | Implementation |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S01-R01 | 01 | URL (no file) — `https://www.awwwards.com/inspiration/loading-animation-neoleaf-1` | NeoLeaf by ByteTown — `https://neoleaf.bytetown.agency` | Loading sequence: progress fill, numeric counter, logo reveal, exit | The *principle*: a determinate fill synced to a numeric counter, then a brand mark resolve, then an overlay exit | Real asset loading drives progress (source uses a fixed 3 s timeline); COSMOS wordmark instead of a masked logo; violet/blue light instead of white liquid; no copying of their markup, mask artwork or code | GSAP ticker + CSS mask on a gradient wordmark; exit timeline; asset-gated progress | Analysed from live site source; animation not viewed | Approved | Approved by user 2026-12-09 |
| S01-R02 | 01 | Inline image only — original file pending | User-supplied | Background still for the loading screen | Deep starfield with faint violet/blue nebula as the loading environment | Runtime probe picks it up automatically; procedural canvas starfield stays as fallback | `background-image` on the backdrop; canvas fallback | Seen inline; original-resolution file not yet in repo | Approved | Wired — fallback active until file supplied |
| S03-R01 | 03 | URL (no file) — `https://www.awwwards.com/inspiration/rotating-globe-reveal-switched-on` | Switched On / Patricia Zart — `https://lab.patricia-zart.de/switched-on/demo/` | Scroll-driven globe reveal: circular mask, scale-in, white→dark transition, rotating globe | The reveal choreography: aperture mask, globe scale-in, environment resolving around it | Three.js Earth instead of a 300-frame canvas sequence; dark aperture instead of a white flash; no scroll-driven rotation yet (reserved for Section 04) | Three.js sphere + atmosphere sprite + GSAP entrance timeline | Analysed from live source; animation itself not viewed | Approved | Approved by user 2026-12-09 |
| S03-R02 | 03 | Inline image only — perspective Earth render | User-supplied | Earth appearance target: day/night terminator, blue atmospheric rim, cloud masses, city lights, stars | Lighting direction, terminator softness, atmosphere colour, night-side behaviour | Art direction only; real equirectangular maps sourced separately | Day/night shader (sun-dot blend), cloud shell, sprite halo | Seen inline | Approved | Implemented — approved 2026-12-09 (textures via Wikimedia: NASA public domain + one CC BY cloud map) |
| S02-R01 | 02 | URL (no file) — `https://www.awwwards.com/inspiration/scroll-navigation-12` | Poppr — `https://www.poppr.be` | Scroll-responsive navigation with a full-screen menu transition | Transition discipline: transparent over hero, resolves to solid on scroll, smooth menu entrance | Icon dock instead of letter-by-letter striped hover; no full-screen menu on desktop; COSMOS destinations | GSAP entrance + scroll listener + IntersectionObserver active state; CSS glass dock | Analysed from live source; animation itself not viewed | Approved | Approved by user 2026-12-09 |
| S04-R01 | 04 | Video extracted from Awwwards page (`67eb931c105fe584050325.mp4`, 12 s, 1600×1200) | NORD ID for SKF — `skf.com/group/fighting-friction/01` | Scroll-scrubbed 3D film: dark planet limb, sunlight rim sweeping across, headline fading, camera moving over the surface into object close-ups | The scroll→camera relationship and the horizon/rim light reveal; text dissolving rather than animating out | Real Three.js Earth receding on scroll instead of a video sequence; nebula destination instead of a moon-energy campaign; COSMOS copy and three discovery points | Scroll-position-driven camera and opacity (rAF-throttled); CSS sticky stage; fixed canvas; Lenis | **Video downloaded and frames inspected** (0.2–11 s) | Approved | Implemented — awaiting review |
| S04-R02 | 04 | Inline image (PNG 2100×2460) saved and optimised | User-supplied | Full-bleed nebula still for the universe introduction | The nebula as the destination environment and colour anchor | Will be darkened/vignetted for text legibility; not used as a 3D asset | CSS background with scroll-driven opacity and scale | Seen and optimised (`src/assets/textures/universe/`) | Approved | Implemented — provenance still unconfirmed |
| S06-R01 | 06 | URL (no file) — `https://solar-system-3d-opal.vercel.app` | Sanghel González — React Three Fiber solar system | Full-screen interactive system: left planet rail, camera focus, right data panel, pause and speed controls | The interaction set: select → camera move → data panel; planet rail; overview return | Prev/next controls added (not in source); COSMOS palette/type; pause only, no speed slider; no scroll hijack | Three.js scene inside the existing renderer (swapped render target); raycasting; damped camera focus; DOM panel | Live site rendered and inspected; UI text and buttons captured | Approved | Implemented — awaiting review |
| S05-R01 | 05 | Video extracted from Awwwards page (`6679194b632bc550075761.mp4`, 3.3 s, Wix Studio "A Cosmic Scroll Journey") | Wix Studio — `wix.com/studio/design/inspiration/space` | Scroll-driven typographic assembly: scattered words (SPACE / MEETS / DESIGN) converge to a line, then wireframe spheres drift with depth parallax | Word-assembly reveal and floating parallax objects; generous negative space | Dark COSMOS palette; NASA imagery in fixed 2:3 portals instead of wireframe spheres; three stops (Nebulae, Galaxies, Deep Space) | Sticky 360svh stage; progress from scroll position (same pattern as universe.js); transform/opacity only | **Video downloaded and 12 frames inspected** | Approved | Implemented — awaiting review |

---

## 5. Section inventory

| # | Section | Folder | References | Analysis | Approval | Implementation |
| --- | --- | --- | --- | --- | --- | --- |
| 01 | Cinematic Loading / Awakening | `references/animations/01-loading/` | 2 | Approved | Approved | Approved by user 2026-12-09 |
| 02 | Navigation / Command Interface | `references/animations/02-navigation/` | 1 | Approved | Approved | Approved by user 2026-12-09 |
| 03 | 3D Earth Hero | `references/animations/03-earth-hero/` | 2 | Approved | Approved | Approved by user 2026-12-09 |
| 04 | Universe Introduction / Earth Transition | `references/animations/04-universe-transition/` | 2 | Approved | Approved | Implemented — awaiting review |
| 05 | Cosmic Journey | `references/animations/05-cosmic-journey/` | 1 | Approved | Approved | Implemented — awaiting review |
| 06 | Interactive Solar System | `references/animations/06-solar-system/` | 1 | Approved | Approved | Implemented — awaiting review |
| 07 | Planet Explorer | `references/animations/07-planet-explorer/` | 0 | Awaiting | — | Not started |
| 08 | Space Missions | `references/animations/08-space-missions/` | 0 | Awaiting | — | Not started |
| 09 | Deep Space | `references/animations/09-deep-space/` | 0 | Awaiting | — | Not started |
| 10 | Cosmic Discoveries / Statistics | `references/animations/10-statistics/` | 0 | Awaiting | — | Not started |
| 11 | Final CTA | `references/animations/11-final-cta/` | 0 | Awaiting | — | Not started |
| 12 | Footer | `references/animations/12-footer/` | 0 | Awaiting | — | Not started |

---

## 6. Conflicting / duplicate references

None identified — no references received.

When references conflict (e.g. two different camera movements for the same
section), both are recorded here with the proposed resolution and the user's
decision.

| ID A | ID B | Conflict | Proposed resolution | User decision |
| --- | --- | --- | --- | --- |
| — | — | — | — | — |

---

## 7. Approved motion direction

To be written after the user approves the overall direction. It will define the
shared motion language (easing vocabulary, duration bands, camera rules,
typography reveals, reduced-motion behaviour) that every section follows.

**Status:** Not established.

---

## 8. Changelog

| Date | Change |
| --- | --- |
| 2026-12-08 | Manifest created. 12 section folders prepared. No references received. |
| 2026-12-08 | S01-R01 (NeoLeaf loader URL) and S01-R02 (loading background still) received. Source code inspected; animation itself not viewed. Analysis awaiting approval. |
| 2026-12-08 | Section 01 approved by user. Loading screen implemented. Found and fixed a `@property --progress` inheritance bug through screenshot verification. Background image file still pending — procedural fallback active. |
| 2026-12-08 | S03-R01 (Switched On globe reveal URL) and S03-R02 (Earth appearance render) received. Live demo source inspected; visual capture failed. Section 03 analysis awaits approval and equirectangular Earth textures. |
| 2026-12-08 | Section 03 approved with upper-left copy / Earth lower-right and NASA texture sourcing. Textures downloaded via Wikimedia (NASA host unreachable). Hero implemented: day/night shader, cloud shell, atmosphere sprite, aperture reveal, parallax, mobile maps. Two shader bugs found by screenshot verification: reversed smoothstep edges and a hard-edged atmosphere shell. Awaiting review. |
| 2026-12-08 | Section 02 approved as a bottom icon dock; Lucide info/rocket authorised for About/Missions. Navigation implemented with GSAP entrance, scroll glass state, IntersectionObserver active highlighting and mobile icon row. Awaiting review. |
| 2026-12-08 | Hero refined on request: lede and both hero CTAs removed. Earth is now directly manipulable — press scale, drag yaw/pitch, fling inertia, automatic spin resumes after 1.2 s idle. |
| 2026-12-08 | Touch drag extended to both axes. Initially scoped to a projected hit surface; later replaced with `touch-action: none` on the whole hero. |
| 2026-12-08 | Critical bug found by instrumenting synthetic input: the loader's `display:flex` overrode `[hidden]`, so the opacity-0 overlay kept swallowing all pointer events after the reveal — this is why globe drag (and every nav click) failed. Fixed with `.loading[hidden] { display: none }`. Mouse and touch drag then verified with 14/14 pointermove events, drag class applied, scrollY 0. |
| 2026-12-08 | Navigation refined: Explore item removed; Explore Now now carries the telescope icon. Dock is 7 items. Drag sensitivities raised (yaw 0.007 rad/px, pitch 0.0035 rad/px, limit ±0.5 rad) with slow tilt settle. |
| 2026-12-09 | User confirmed Sections 01, 02 and 03 work as intended. Statuses marked approved. Next: Section 04, awaiting references. |
| 2026-12-09 | S04-R01 and S04-R02 received. The Awwwards video URL was exposed this time; downloaded 12 s clip and inspected frames. Nebula image saved (2100×2460) and optimised. Section 04 analysis awaiting approval. |
| 2026-12-09 | Section 04 approved and implemented: 220svh sticky runway, Earth recedes on scroll, nebula resolves, three discovery points stagger. Progress is computed from scroll position rather than ScrollTrigger callbacks because a direct anchor jump lands exactly on a boundary and emitted no update; this fixed a stale pin state and an un-receded Earth. Copy gated until pinned to avoid colliding with the dock. Globe hit surface restored for both-axis touch drag while page scrolling remains. Verified desktop/mobile states, CTA anchor landing and reduced motion. Awaiting review. |
| 2026-12-09 | Section 06 reference URL inspected live: React Three Fiber app with planet rail, camera focus, data panel, pause/speed. Textures sourced (Solar System Scope, CC BY 4.0) and staged; grayscale bump maps derived for Mercury/Mars. Analysis awaiting approval. |
| 2026-12-09 | Section 06 approved and implemented. Shared renderer switches to the solar scene while in view; lazy texture loading with idle warm-up; planet rail, raycast, focus camera (instant target tracking), data drawer with prev/next, pause, overview; artistic scale noted in UI. Verified desktop and mobile incl. panel above the dock; no console errors. Awaiting review. |
| 2026-12-09 | Section 04 background swapped on request: the nebula photo is replaced by the loading screen's procedural star canvas. Nebula image remains in assets but unused; Section 04 licence question is now moot. |
| 2026-12-09 | Solar System hover names added: raycast hover shows a cursor-anchored, viewport-clamped name tag; hidden on UI hover, selection, pointer leave and section exit. Verified by synthetic hover scan — all eight planets return their names. |
| 2026-12-09 | Fixed focus-camera shaking: the two candidate camera sides were re-scored every frame, so near a tie the camera flipped between them. The side is now chosen once per selection. A 90-frame position sample shows a continuous path (max step 0.083 units) with no jumps. |
| 2026-12-09 | Orbital motion while focused refined: instead of freezing, the system drifts at 15% speed so it keeps a subtle sense of life without swinging the data view. Axial spin is unchanged; clearing the selection restores full speed. Verified: focused camera advanced 0.65 units over 90 frames, max step 0.0125. |
| 2026-12-24 | Section 05 Cosmic Journey approved and implemented between Sections 04 and 06 (`id="galaxies"`): 360svh sticky stage, three stops (Nebulae / Galaxies / Deep Space), word-assembly headlines, 2:3 NASA image portals with parallax, per-stop tints, shared star canvas. Handoff fixed so stops never overlap mid-transition; copy/meta wait for assembly. NASA/ESA/CSA images staged (public domain). Verified desktop/mobile progress states, no overflow, reduced motion static stack, no console errors. Awaiting review. |
| 2026-12-25 | Reference `spaceodyssey3d.com/en` inspected (live + screenshot): continuous scroll flight, left numbered route rail, rich nebula field. Stage 1 approved and implemented: (1) Earth→Departure flight — curved camera pull-back with FOV widening, Earth accelerating out of frame, 3 parallax star layers, instanced debris + dust in the camera corridor, nebula haze, always-on animated fbm nebula shader, ambient camera drift/roll, grain + vignette overlay; Departure stage scrim made transparent over the shared Three scene. (2) Journey Map — dock Map button, desktop left orbital rail, chart overlay with 2 nodes (00 Earth, 01 Departure), scroll sync, Lenis jump, focus trap, Escape + focus return, mobile list. (3) Fixed pre-existing ThreeApp resize bug (canvas buffer was sized to the full document height). Verified reverse scroll, reduced motion, map keyboard flow, solar regression, no console errors. Awaiting review before extending route/environments. |
| 2026-12-25 | Route extended to all eight chapters: 00 Earth, 01 Departure, 02 Cosmic Journey, 03 Solar System (live), 04 Planets, 05 Missions, 06 Deep Space, 07 Beyond (planned/locked). Paths generated from node coordinates with a Catmull-Rom spline; progress path spans only built sections. Verified node states, jumps to Cosmic Journey (2880) and Solar System (6120), planned nodes inert, mobile list, no console errors. |
| 2026-12-25 | Section 02 bottom icon dock removed on request; Journey Map is now the single navigation hub: floating Map button bottom-right, desktop left route rail, overlay with Explore Now CTA. Solar controls moved to bottom-left (desktop) / above the button (mobile); panel and section padding freed from dock clearance. `src/sections/navigation/` deleted. Verified nav absent, map open/CTA jump to Departure (900), solar controls do not overlap the Map button, mobile, no console errors. |
| 2026-12-25 | Solar polish: scene now activates only when the section fills the viewport (ratio ≥ 0.96 with 0.85 hysteresis) and eases in from a farther camera; mobile planet rail is a 4×2 grid showing all eight planets; desktop uses 4K Earth maps with linear alphaMap clouds (mobile keeps 2K); larger hit spheres and raycast click verified by synthetic click on Earth; drawer traps Tab, focuses Close on open, restores focus on Escape, makes the section inert while the mobile sheet is open; Saturn moon count updated to 274 with "as of 2025" disclaimer. No console errors; build passes. |
| 2026-12-25 | Cosmic Journey environment upgrade: 2D star canvas and CSS tints replaced by a shared-renderer Three.js scene (`cosmic-environment.js`) — palette-blended animated nebula backdrop (amber/violet → blue-white → near-black), stop-crossfaded particle systems (nebula puffs, clustered galaxy specks, deep-space dust), parallax star layers, ambient camera drift. Activates when the section pins, restores on exit; solar/cosmic handoff guarded by active-scene checks. CSS scrim added for copy. Verified three-stop progress, round-trip handoffs cosmic→solar→cosmic→departure, no console errors. |
| 2026-12-25 | Solar System asteroid belt added (`asteroid-belt.js`): instanced low-poly fragments between Mars (6.0) and Jupiter (7.6) in a 6.45–7.15 band with inner fragments orbiting faster, individual tumbling, plus a fine dust ring; follows the system's orbit speed scale (paused / 0.15× focused / 1× overview) and dims with the other bodies when a planet is focused. User tested and confirmed working. |
| 2026-12-25 | Hero scroll affordance added: "Scroll to explore" link bottom-left with an animated travelling light line, revealed with the copy, hidden and removed from tab order after 12% viewport scroll; click/Enter smooth-scrolls to Departure. Animation disabled under reduced motion. Verified visible at top, hidden + tabindex -1 after scrolling, no console errors. |
| 2026-12-25 | Inner Solar System view added: clicking the Sun (raycast hit sphere) or the new "00 Inner System" rail entry frames the inner planets and asteroid belt, dims the outer giants, and opens a panel with custom labels and a description of the four rocky worlds. Prev/next moves to Mercury / Neptune; closing restores overview. Mobile uses a farther camera and a 3×3 rail grid. Verified by synthetic click on the Sun, panel content, label reset on planet change, rail selection, no console errors. |
