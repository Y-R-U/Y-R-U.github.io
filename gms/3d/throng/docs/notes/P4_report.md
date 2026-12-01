# P4: critters and plains polish (D24)

This is the last Dino Plains step. It is cosmetic only: the sim is untouched, and `sim_test` passes with the hashes unchanged (stub `b8a3eae1`, real `cc249bd5`).

All screenshots are in `/private/tmp/claude-501/-Users-aaronair-cc/1267ff84-dfa8-49a0-ac94-34a4b789de19/scratchpad/p4/`. They use seed 7 at 384×692 (`_p`) and 844×390 (`_l`), dsf 2.

## Task A: critters (`js/render/critters.js`, new)
**What there is:**
- **Compsognathus-style dinos**, about 0.9 m long and roughly 40 % of a raptor's length. They are olive-green or rusty, with a ridged body, a long tail and two running legs.
- **Small furry mammals**, about 0.5 m, grey-brown and round, with ears and a thin tail.
- **Dragonflies**, teal or rust coloured with flickering wings. They dart along the swamp shores at 0.5–1.4 m.
- Each critter has a small dark contact shadow, which grounds it and separates it from the grass tufts.

**How many and where:**
- Groups of 5–9 compys or 3–6 mammals sit on open ground (`life.open`), at least 11 m apart and away from the crag.
- Placement is seeded from `map.seed`.
- Medium/high: about 320 ground critters plus up to 24 dragonflies (350 on seed 7).
- Lite: about 110, no dragonflies.

**Behaviour** (JS state machine, per critter):
- **Wander:** short pottering hops around home. Compys peck; mammals sit up now and then.
- **Flee:** triggered when any live crowd comes within 1.2 × its radius + 7 m, so the trigger scales with pack size.
  - The critter bolts directly away, each at its own slant, at 7–10 m/s, with a hop/run gait.
  - It keeps going until it is 12 m clear of the pack.
  - About a third of them kick a small tan dust puff from the shared particle pool.
- **Settle:** it slows and stands alert.
- **Return:** after a few seconds it trots home, but only if no pack is near home. Otherwise it pokes about where it is.
- **Blocked ground:** a critter heading into a swamp, pond or rock veers to the open side.

**Cost:**
- 1 draw call for all critters. Every instance carries all three shapes (70 triangles in total), and the shader collapses the two it does not use.
- 350 instances is about 24k triangles.
- JS update: 0.02–0.03 ms per frame, using flat arrays and a per-frame list of threat circles.
- GPU, critter mesh on vs off: +0.04 ms at a busy 5:00 on medium, 0.00 on lite.

**Sequence:** `crit/scatter_sheet.png` shows, left to right and top to bottom: a group settled; the pack arrives; 4 frames 0.12 s apart as they bolt; then 6 s and 14 s later as they drift back home. The full-size frames are `crit/s_*.png`.

## Task B
### 1. Raptor LOD
- **Far geometry:** `raptor.js` gains a detail `-1` geometry of **55 triangles**, against 156 on medium and 101 on lite.
  - It is the lite square-section body with 7 stations.
  - It has no eyes, jaw or teeth, single-sided crest, and one stripe.
  - The shin is a flat quad and the foot a triangle.
- **Interface:** `createRaptors` builds both geometries and exposes `setLod(far)` / `far`.
- **Colour match:** the far body's broad facets caught more sun and pushed team red toward orange. The far material therefore has `uDim` 0.88. Measured on the pack's mean colour, red went from (235,35,3) on the near model to (234,36,1) on the far one.
- **When it switches:** the renderer swaps to far when the camera distance passes d 100, or d 80 when more than 2,500 figures are drawn, with 10 m of hysteresis.
  - The start zoom is about d 54, so it stays on the near model.
  - Mid-match t=110 is about d 150 and a busy 5:00 about d 230; both use the far model.
- **Pop check:**
  - `lod/mv_far.png` (2,000 figures, near vs far) is indistinguishable.
  - `lod/g82.png` is a 1,000-crowd at d 82 forced near vs far, side by side. There a slight shading change shows, which is why the threshold went up to 100.
  - The swap happens while the camera is zooming, so in play the change happens while the view is already moving.

**Busy 5:00 classic (t=280, about 4,400 figures), medium, 384×692 @2.** Each figure is the minimum of 8 runs of 80 frames on a quiet machine. Draws and triangles are exact.

| world | draws | tris | frame ms |
|---|---|---|---|
| City | 20 | 994k | 2.33 – 2.39 |
| Reef | 14 | 541k | 2.15 – 2.18 |
| Plains, before (near raptors) | 14 | 850k | **2.62** |
| Plains, LOD only | 14 | 442k | **2.10** |
| Plains, final (LOD + critters + clouds + new water) | 15 | 467k | **2.27** |

- **Isolated raptor draw:** 0.97 ms near, 0.44 ms far, against 0.35 ms for fish.
- **Where the final 0.17 ms goes:**
  - critters, about 0.04 ms;
  - cloud shadows, about 0.05 ms (isolated);
  - the rest is the richer water and grass shader.
- **Result:** the plains moved from about 0.4 ms slower than the reef to within 0.1 ms of it.
- **Other cases:**
  - Lite at a busy 5:00: 11 draws, 229k triangles, 1.22 ms.
  - Mid-match t=110 on medium: 15 draws, 327k triangles, 1.81 ms.
- **Older numbers:** the noisy 80-frame figures in the P2 style are in `before/perf.txt` and `lod/perf_lod.txt`.

### 2. Swamps from far (`ground.js`)
- **Mask channel B:** it now holds the distance into open water (3–11 m insets, blurred, with dips around islands).
- **Depth:** the deep core is that distance plus low-frequency noise, so the dark centre is an irregular blob, not an inset rounded rectangle.
- **Shallows:** lighter and greener toward the shore.
- **Sky tint:** a small constant sky term that grows when pulled out, so water seen from straight above no longer goes black. Plains `skyRefl` is now a cool grey-green.
- **Lily clusters** are painted in the shader: green mats that hold as a tint when pulled out, and notched pads up close, with a random subset of cells filled.
- **Wet rim:** softer when pulled out.
- **Water colours:** shallow (0.13, 0.155, 0.07), deep (0.03, 0.05, 0.035).

### 3. Grass
- Stronger contrast between dry golden flats and lush green hollows.
- New darker clover patches at 8–20 m.
- The meadow flower tint is stronger when the flowers are too small to see.
- **Drifting cloud shadows** (`shared.uCloud`, plains day only):
  - They live in `sampleInfo`, so the ground, raptors, trees, the diplodocus and the critters all darken together as a shadow passes.
  - Strength 0.42; they drift at about 1.5 m/s.
- Green teams still read (`after/p_far.png`; the lime pack is clear).

### 4. Dusk
**`plains-dusk` theme:**
- The sun is higher (y 0.3) and a warmer orange at strength 2.05.
- The hemisphere ground colour is warm (0.22, 0.12, 0.09) and the grass base is lighter.
- Exposure is 1.22, the fog is a warmer mauve, and the sky reflection is pink.

**Fireflies on medium (no bloom):**
- The quad is 2.6× larger, with a hard core and a drawn halo (`uGlow`, set when the quality has no bloom).
- They now read as glowing points (`w1/dk_q2.png`).
- High (bloom) is unchanged.

### 5. Crag and menu
**Crag:**
- About 15 % taller: the main mass is 11 m and the spire 16.5 m, against 9.6 m and 13.5 m.
- Warmer, lighter banded rock that gets paler toward the top, with brighter moss.
- The info-texture shadow was lengthened to match.
- It reads as the landmark in `after/l_far.png` and `cmp_l_far.png`.

**Menu (plains only):**
- The showcase camera now opens on `life.parts[0].dips.list[0]` for 9 s, glides to the plaza action for about 25 s, and comes back every 50 s.
- While it visits, a feedback nudge steers the animal into the space the UI leaves free: below Practice in portrait, the left third in landscape. Measured: it converges to (183, 530) of 384×692 and (112, 231) of 844×390.
- The City and Reef menus are untouched (the code is gated on `T.plains` and a placed diplodocus).
- Shots: `after/menu_p_sheet.png` and `after/menu_l_sheet.png`, taken at 4 s, 12 s, 22 s and 52 s.

### 6. Legs through lily pads
- `swampGeo` now records every pad, rock and log in the water (`sw.props`, with its vertex range).
- `placeDiplos` marks any prop within reach of a foot anywhere along the wade, and `hideProps(city)` collapses those triangles.
- So the pads move out of the diplodocus' way, rather than the diplodocus being dropped. My first version rejected poses instead, and that lost the seed-7 showcase swamp.
- Over 30 seeds: every map still gets 2–4 diplodocuses, about 11 props are hidden per map, and placement takes at most 22 ms.
- See `w1/dd_close.png`.

## Files changed
- **New:** `js/render/critters.js`.
- `js/render/raptor.js`: far geometry, `setLod`, `uDim`.
- `js/render/renderer.js`:
  - critters wiring and the dust puff;
  - the LOD switch;
  - cloud drift;
  - `uGlow`;
  - the plains menu visit;
  - the `hideProps` call;
  - `_dbg.camD`.
- `js/render/ground.js`: the B channel in the swamp mask, the water rework, the clover and contrast changes, and the crag shadow height.
- `js/render/plains.js`: taller and lighter crag, `sw.props`, `hideProps`, `life.land` / `life.half`.
- `js/render/diplo.js`: marks props under the feet.
- `js/render/shared.js`: `uCloud`, `cloudAt` in `sampleInfo`.
- `js/render/fx.js`: the firefly halo (`uGlow`).
- `js/render/themes.js`: plains water and `skyRefl`; dusk retune.
- `tools/model_view.html`: `?lod=1`.
- `docs/CONTRACT.md`: Plains section notes.
- **Not touched:** sim, world, server, game lane.

## Tests
| test | result |
|---|---|
| `node tools/sim_test.mjs` | PASS (92 s); stub `b8a3eae1`, real `cc249bd5` |
| `node tools/render_map_test.mjs 100` | ALL PASS |
| `tools/quality_test.mjs`, base `index.html?world=plains&` | PASS (ups 4, downs 3, fails 0,0,1,0, holds medium@2) |
| page errors in every shot (high, medium, lite, dusk, menu, model_view) | 0 |
| `net_test` | not run (as briefed) |

Chrome 9285 and the server on 8765 are stopped.

## Screenshots (under `.../scratchpad/p4/`)
**Before / after:** `before/` and `after/`. Each has:
- `{p,l}_start`, `{p,l}_mid`, `{p,l}_far`: high quality, as the game picks on the M5;
- `dusk_{p,l}_*`: `before/dusk_*_mid` is high; `after/dusk_*_high` and `after/dusk_*_med`;
- `menu_*`.

**Also:**
- Side by side: `cmp_l_far.png`, `cmp_l_start.png`, `cmp_dusk_l_med.png` (before on top).
- Lite: `after/lite_p_*.png`.
- Medium-quality day views: `w1/p_start.png`, `w1/p_mid.png`, `w1/p_far.png`.
- LOD: `lod/mv_pack.png`, `lod/mv_far.png`, `lod/g82.png`.
- Critters: `crit/scatter_sheet.png`, `w1/crit_zoom2.png`.

## What still looks weak (honest)
1. **Swamps are still rounded squares when pulled out.** The water inside now reads as water (lighter shallows, a wandering dark core, green lily mats, a hint of sky), so they no longer read as dark holes. But the outline is the bank, the reeds and the building footprint, and that stays a rounded rectangle. Fixing it means changing the footprint outline itself (more bays, a skirt reaching further). That is a geometry and collision question I left alone.
2. **The critters are subtle, maybe too subtle.**
   - At the start zoom a compy is about 12–15 device px, a rust or olive speck with a shadow.
   - The scatter is clearly visible when you look for it, and you only really notice it when your own pack runs through a group. That fits "don't distract", but some players will never notice them.
   - Easy knobs: `KIND[].s` (size) and `target` (count) in `critters.js`.
3. **Dusk is warmer and more legible, but still brown-orange rather than "golden hour".** The water at dusk is a flat grey-violet sheet.
4. **The lighter water lowers the diplodocus' contrast.** It is olive-grey on grey-green when pulled out (P3's weak point 2 is slightly worse). Up close it is fine (`w1/dd_close.png`).
5. **Painted lily pads are perfect discs on a jittered grid.** From mid zoom the pattern looks a bit regular next to the geometry pads.
6. **The LOD swap can be seen if you watch for it.** It shows as a slight brightness or texture change in a big crowd at about d 100, but the swap only happens while the camera is zooming.
7. **Cloud shadows do not touch the swamp water's own lighting**, only the ground under it through `info.r`. Hardly visible.

## Questions for Aaron
1. Should the critters be more noticeable (bigger, or more of them near the start), or is "you spot them when your pack scatters them" the right level?
2. The plains menu now opens on a wading diplodocus and returns to it every 50 s. Keep it, or prefer the plaza battle first?
3. Cloud shadows drift over everything on the day plains. Keep them, or would you rather have steady light for readability?
