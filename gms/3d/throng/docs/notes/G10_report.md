# G10: Reef polish (art only)

The sim is untouched: `sim_test` PASS, and the determinism hashes match G9 (stub `b8a3eae1`, real `cc249bd5`). Draw calls are unchanged in every case.

All screenshots are in `/private/tmp/claude-501/-Users-aaronair-cc/1267ff84-dfa8-49a0-ac94-34a4b789de19/scratchpad/g10/`:
- `before/` and `after/` hold the same shots: seed 7, medium quality unless noted, 384×692 (`*_p`) and 844×390 (`*_l`).
- `cmp_*.png` put them side by side. In the portrait sheets the left image is before and the right is after; in the landscape sheets the top is before and the bottom is after.

## 1. Coral beds no longer read as trays
`reef.js`, in `outline()`, `rockMass()` and `formation()`:
- **Rounded, eroded outline.** Every formation now follows an outline instead of a rectangle.
  - Corners on the outside of a city block are rounded hard (radius 0.5–0.8 × the half-width, up to 6 m).
  - Corners against a neighbour stay nearly square (this uses the existing `b.ext`), so a block reads as one mass with seams, not as four rounded boxes.
  - Coherent bays (closed-loop sines, so there is no seam) cut up to about 2.2 m into the outside walls.
- **Wall profile.** Five levels instead of three: an undercut foot, a bulge at mid height (a small overhang), then a crest whose height wanders ±0.8 m around the 4.42 m cut height. The top line is broken.
- **Coral on the crest.** Branching coral, tube sponges or sea fans sit on the rim, so the silhouette breaks against the sand from far out. The fans are now aligned along the rim.
- **Spill past the footprint stays under ankle height:**
  - a scree apron (0.32 m at the wall, down to 0 m at 0.7–2 m out);
  - sparse rubble knobs (under 0.35 m).
- **Inside the footprint:**
  - boulder piles fill the rounded-off corners (about 1 m tall);
  - all interior coral is pinned inside the outline and sits on the actual top surface (`ty()`), so it no longer floats or sticks out of a rounded corner.
- **Cut-away lid.** The lid now follows the shelf's 3.6 m outline (rim band plus rock flat) instead of a rectangle (this was G9 weak spot #6). The see-through still works: the lid tag (-6), the `aBld` tags and the 4.45 m squash are unchanged. It was checked in `cmp_t60_p` / `cmp_ink_reef` with lids down next to the crowd.
- **Ground** (`ground.js`):
  - On the reef, the painted layout is domain-warped by ±2.3 m (plus ±0.6 m detail), so block borders, the perimeter terrace and the plaza rings read as drifted sand, not kerbs.
  - Kerb and gutter lines are dropped on the reef.
  - Contact shadows and sun shadows use rounded rectangles at the real reef height (4.4 m rather than the city building height).
  - The reef "yard" paint is lightened, so no dark rectangle shows at the rounded corners.
- **Outer ring.** Also rounded, with heavier bays.
- **Bug fix (reef only).** `uOuter` was converted from sRGB twice, which made the ground beyond 150 m near-black ("void" bottom of `before/bigc_p`). The city keeps its old value.

## 2. Open sand has large-scale variety
- **Shader** (reef branch, cheap noise only):
  - darker algae flats and bleached sand patches at 15–40 m scale;
  - long dune bands that stay visible until about 3 m per pixel, so they hold when the camera is pulled out.
- **`reefPatches(map)`:** 34 deterministic patches (seagrass meadows, rubble fields, bleached shell flats), shared by the ground paint (soft blobs and rubble specks) and the props.
  - Meadows get seagrass tufts, rubble fields get stones, flats get shells and starfish.
  - All of this goes into the existing static merged geometry (detail half, so lite skips it).
- **Distant silhouettes:** not added. The outer ring already fills the fog band, and the camera rarely looks past it.

## 3. The wreck is a landmark
`wreck()`:
- The hull footprint is the same as before (it has to fit the r 7 m circle), but the ship now rolls 0.42 rad onto its side, so the deck faces the camera.
- **Masts and sails:**
  - a 17 m main mast leaning out over the plaza, with a crow's nest, two yards and a torn red sail (4 swaying strips) plus rigging;
  - a snapped foremast with a splintered top;
  - the fallen foremast top on the sand, now with its yard.
- **Glow:** a raised sterncastle with glowing windows, a stern lantern, portholes on both sides and a masthead lantern (halos), plus a brighter chest.
- **Ribs and debris:**
  - 6 exposed ribs and a keel beam;
  - a ring of 18 coral heads (they glow at night) and low debris (barrels, planks, a cannon, all under 0.6 m) in the plaza round the scour pit.
- Anything outside r 7 m at fish height is under 0.6 m. The masts and sail are 6 m or more up.
- See `cmp_wreck_p` and `cmp_wreckmid_p`. It reads as a ship now; at mid zoom it is bigger, but still not dominant (see below).

## 4. Night reef (Night Market)
- **Theme** (`themes.js`, `reef-night`):
  - moonlit deep blue: sun 0.3, a near-black blue sky and ground, fog `0x030c22`;
  - a desaturated moonlit sand palette;
  - stronger bloom on high.
- **Caustics:** scaled down by 88 % at night (the new `uNight` uniform in `CAUSTICS`).
- **God rays:** 0.012, down from 0.03.
- **Bioluminescence:**
  - `GeoWriter.ne` writes negative `aEmit`, which `CITY_VERT` turns into a saturated glow only when `uNight = 1`;
  - this applies to polyp carpets, staghorn and crest coral, the wreck's moss and coral ring, and barnacles;
  - pulsing cyan specks on the sand (ground shader);
  - plankton that glows and pulses (precip shader, and the particle path on lite), with 50 % more of it at night;
  - 14 extra jellyfish drifting high over the open sand (they also show by day).
- See `cmp_night_p`, `cmp_nightfar_p`, `cmp_night_l`, and `after/night_high.png` (the bloom path; no NaN or black frame).

## 5. Locker hats are readable on fish
In `fish.js`, a fish wearing a hat gets:
- a dorsal sail about 2× taller, a 1.25–1.3× tail and 1.35× pectorals;
- all fins in a per-hat colour: cap white, top hat black with white tips, beanie pink, crown gold, party animated rainbow, cowboy tan, hard hat yellow, headband red, chef white, wizard violet, halo pale gold;
- a light glow on the fins;
- a back stripe in the hat colour at 55 %.

This is shader-only. There is no new data, and the locker and `hatShare` behave as before. See `cmp_hats_p`: white fins on the blue school and pink on the yellow one now read at phone size.

## 6. The Ink cloud reads on bright themes
- The particle pool now uses premultiplied blending:
  - every existing particle writes alpha 0, so it adds exactly as before;
  - the new shape 9 writes alpha, so it can **darken**.
- An ink puff is ink-black (core alpha 0.7) with a thin rim in the crowd's colour.
- The burst grows from 26 to 40 puffs (24 on lite). The sustained rate goes from 14 + 1.5R to 20 + 2R (halved on lite as before). Puffs are pushed toward the edge of the disc so the centre of the school stays visible.
- See `cmp_ink_city` (sunny-day) and `cmp_ink_reef`: before, nothing was visible; now there is a dark cloud.
- The halo points keep plain additive blending (the `PALPHA` define).

## Performance
Method: G9's script with 80 frames instead of 40. Headless Chrome on Metal, M5 Air, 384×692 at dsf 2, adaptive off, seed 7, reef. Each case was run twice; both runs are shown.

| case | draws | tris before → after | frameMs before (2 runs) | frameMs after (2 runs) |
|---|---|---|---|---|
| late t=110 medium | 14 → 14 | 348k → 387k | 2.96 / 3.34 | 3.00 / 2.49 |
| 5:00 classic t=280 (4.4k figs) | 14 → 14 | 501k → 540k | 3.53 / 3.32 | 3.17 / 3.32 |
| 5:00 teams t=280 | 14 → 14 | 453k → 493k | 3.70 / 3.86 | 5.66 / 3.61 |
| late lite | 8 → 8 | 189k → 210k | 4.31 / 3.11 | 3.18 / 2.67 |
| late high | 28 → 28 | 349k → 388k | 4.79 / 5.44 | 4.12 / 5.87 |

- Reef geometry went from 511k to 629k vertices. That is +39k triangles in view on medium and +20k on lite. The reef is still well under the city (614k in the late medium case).
- frameMs moves within run-to-run noise (single outliers both ways), so frame cost is flat. Rubble and crest coral were thinned twice to get there.

## Files changed
- `js/render/reef.js`: `outline`, `rsd`, new `rockMass`, `formation` rewrite, `wreck` rewrite, `reefPatches`, patch props, drifting jellies.
- `js/render/ground.js`: reef warp, patches, dunes, night specks, rounded contact and sun shadows, no kerbs on the reef, `uOuter` fix (reef only).
- `js/render/geo.js`: `ne` (night-only emission).
- `js/render/city.js`: `uNight` glow in `CITY_VERT`.
- `js/render/shared.js`: `uNight` uniform; caustics dimmed at night.
- `js/render/themes.js`: `reef-night` look; reef yard and walk colours.
- `js/render/fish.js`: hat fins, sail and stripe.
- `js/render/fx.js`: premultiplied particle pool, ink shape 9, night plankton glow.
- `js/render/renderer.js`: ink emission, night plankton (count and lite colour), night rays.
- `docs/CONTRACT.md`: Reef section notes.

Not touched: `js/sim/**`, `js/world/**`, UI, `server/`.

## Tests
| test | result |
|---|---|
| `node tools/sim_test.mjs` | PASS (88.8 s); hashes identical to G9 |
| `node tools/render_map_test.mjs 100` | ALL PASS |
| `tools/quality_test.mjs` with base `index.html?world=reef&` | PASS (ups 4, downs 3, fails 0,0,1,0, holds at medium@2) |
| `__game.errors` across all shot runs, including high day and night | 0 |

Logs are in the scratch `g10/` folder.

I caught one bug in the screenshots and fixed it: my first night-plankton line broke an `if/else` chain in the precip shader, which tinted every reef bubble in confetti colours. It is fixed and re-shot. `quality_test` ran before this shader-only fix, and `sim_test` cannot see it.

## Still weak (honest)
1. **Pulled all the way out, the perimeter row is still a long band of rock.** It is better (rounded ends, bays, a broken crest), but it is a long footprint and still reads as a wall. Interior blocks read much more organic.
2. **The wreck is still mid-size at mid zoom.** The r 7 m footprint limits the hull. The leaning mast, the red sail and the lanterns carry it, but from straight above the mast is foreshortened.
3. **Night glow colour is a pastel version of each coral's colour.** It is pretty, but pinker than a "true" cyan bioluminescence. This is easy to tune (`CITY_VERT`, the `aEmit < 0` branch).
4. **Lid edge.** Where a rounded corner meets coral above 4.45 m, a sliver of squashed coral can show at the lid's edge while the formation is cut away.
5. **Ink cloud.** The overlapping round puffs read a little "bubbly" up close, and the cloud dims your own fish under it by design (count labels are unaffected).
6. Not checked: a real phone or Safari, anything in motion, and online.
