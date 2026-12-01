# P2: the Dino Plains world (D24)

The Plains are a renderer skin over the same map, the same obstacles and the same counts. The sim is untouched: `sim_test` PASS, and the determinism hashes match G9/G10 (stub `b8a3eae1`, real `cc249bd5`).

All screenshots are in `/private/tmp/claude-501/-Users-aaronair-cc/1267ff84-dfa8-49a0-ac94-34a4b789de19/scratchpad/p2/`. Seed 7, medium/high on the M5, 384×692 (`_p`) and 844×390 (`_l`), dsf 2.

## What was built

### Swamps (`js/render/plains.js`, new)
Every building footprint is a swamp. The footprints and collision are unchanged; the swamp only dresses them.

- **Water.** The ground shader draws the water, so a swamp costs no extra draw.
  - `paintSwampMask` paints a mask: R is depth, G is wildflower density.
  - The water is murky green-brown and darker in the middle, with drifting algae scum near the shore.
  - Three noisy wave trains drive the animated ripples, which fade below pixel size.
  - It has a little sky fresnel and small sun glints. The glints work at any sun azimuth because they are aimed at the camera.
  - A wet dark rim runs just outside the water line.
- **Outline.** The outline is organic: G10's `outline()` with rounded corners (0.22–0.44 × the half-size, capped at 6 m) and closed-loop bays up to 1.5 m.
  - The water fills the footprint to within about 1 m, so the visible swamp matches the collision.
  - The grass edge follows the footprint, softly rounded, wandering about ±0.4 m.
  - Between the grass edge and the water the ground is dark marsh mud.
- **"You can't run here" edge.** Three things mark it:
  - a low mud bank (0.16–0.26 m lip, wet inner slope, mud-to-grass outer slope);
  - an almost continuous hedge of reeds and cattails along the water line;
  - darker lush grass hugging the outside.
- **Inside the swamps:**
  - 1–2 mud islands in the big swamps;
  - lily pads, some with pink or white flowers;
  - mossy rocks and a half-sunk mossy log;
  - trees, which grow only on the islands or standing in the water: araucarias (a monkey-puzzle crown of thick upturned arms), layered conifers, tree ferns and dead snags;
  - cycads and ferns filling the corners the rounded water leaves dry.
- **Perimeter.** The perimeter strip is a reed-lined channel along the play edge, with forest behind it out past the map edge.
- **Open ground.** No tree or bush stands on open ground. The tallest things there are grass tufts (up to 0.5 m), flower clumps, pebbles and 5 low bone piles (rib cages, under 0.45 m).

### Plains ground (`ground.js`, plains branch)
- **Grass.** The base is a warm olive-golden grass (`#6a6c48`), with:
  - blade streaks;
  - 1–5 m tussock mottling that survives the mid zoom;
  - large sun-dried golden flats and lusher green hollows (20–50 m scale) for the pulled-out view.
  - P1's note was followed: the grass is desaturated and warm, so green teams stand out (see `cmp_*`).
- **Game trails.** Worn dirt trails run along the old road lines. They wander about ±4 m, are broken into pieces, and stop at the landmark.
- **Wildflowers.** Coloured specks are denser in 26 meadows and the old parks, and turn into a tint when pulled out.
- **Shadows.** The trees and the crag cast long sun shadows into the info texture.
- **Outer ring.** Dark forest floor.

### Props
| city prop | plains version |
|---|---|
| small fountain | pond with reeds, lily pads and a cycad or tree fern |
| planter | tiny pond with a tree fern (trees still in water) |
| obelisk | cluster of basalt columns (7.5 m) with ferns |
| bandstand | raptor nest: mud mound, stick rim, 6 cream eggs |
| street and park trees, lamps, banners | removed (nothing on the open plain) |
| outer city | dense cheap conifer forest, plus 3 volcano cones far out (seen only near the north/west edge) |

### Landmark
The grand fountain and gold statue become a stepped basalt crag with a taller second spire, about 9.6 m and 13.5 m high.
- The crag is offset away from the camera inside the r 7 m footprint. Its pool and a waterfall therefore face the player.
- The waterfall is three ribbons that turn white as they fall, with spray particles where it lands and drops along the fall.
- A ring of mossy stones and reeds circles the pool, with dusty trampled earth round the plaza.

### Lighting (`themes.js`)
- **`plains`:** a warm late-afternoon sun (`sun [-0.5, 0.5, 0.62]`, golden), long shadows, and a warm haze fog `0xc9b48c`.
- **`plains-dusk`:** a low orange sun, a violet sky and fog, and fireflies.
- **Pollen:** `PRECIP.pollen` (6) is drifting pollen and seed fluff by day and blinking fireflies at dusk, in one draw. On lite it uses the particle pool.

### Figures (`renderer.js`)
- `createRaptors` is wired exactly where the fish are:
  - `raptors.mesh.renderOrder = 1`;
  - `setCount(crowd.stats.drawn)`;
  - `crowd.setFishMode(true)`;
  - `crowd.setNeutralPalette(RAPTOR_NEUTRALS)`.
- Hats, heroes, flags, pigeons and the people reflection are off, as on the reef. The crown still floats over rank 1.
- **Dash** is a dust kick: low tan puff sprites thrown back and sideways. **Ink** and **Lure** are unchanged.
- Rings, pickups, KOTH/LCS zones, labels and the crown all read on the grass (`cmp_*`, `plains_wild_p.png`).

### Cut-away
My call: dissolve, not squash.
- Swamp vegetation is tagged with its building (`aBld`). When that building is cut, everything above about 2 m dissolves with a screen-door dither (fully gone by 3.6 m, a 10 % ghost remains). Bushes, reeds and the bank stay.
- The discard sits behind a `PLAINS_CUT` define, so City and Reef keep early depth.
- Tall trees are also kept at least 4 m inside the footprint edges.
- Checked in `cut_cutoff.png`: a crowd pinned behind a swamp, with the island araucaria and the conifer dissolved.
- The ghost rings still work, since `blds[].top` is the real tallest vertex per building.

## World choice
- **Settings → World:** Mix / City / Reef / Plains (`WORLDS` in `meta/save.js`). The row fits at 384 px (`mix_settings.png`).
- **Mix** rotates City → Reef → Plains on `save.worldN`. Checked in a scratch run: menu, match and menu ×4 gave city → reef → plains → city.
  - The backdrop and tagline follow the next world: "Gather the biggest pack on the plains".
  - Pinning Plains or City swaps the backdrop at once.
- **Tagline.** It now follows the world the renderer actually shows, so `?world=` no longer leaves a wrong tagline.
- **Test hooks.** `?world=plains`, `?theme=plains` and `?theme=plains-dusk` force the Plains.
- **Online.**
  - `buildMeta` now passes `world: 'plains'` through (checked: city/reef/plains/bogus gives city/reef/plains/city).
  - Guests apply any known world from `meta.world`.
  - The Go server needs no change: it relays meta untouched, as for the reef.
  - An old client that does not know `plains` shows the City.
- **Events** (my call):
  - Night Market (`night-neon`) → `plains-dusk`, with fireflies.
  - Rush Hour, Double Crowd, Giant Slayer (rain) and snow → the normal plains. Weather is ignored on the plains, as on the reef.
- **Hooks for P3/P4** (nothing built):
  - `renderer._dbg.life = { group, update(dt, crowds, info) }`. The group is in the scene and visible on the plains only; `update` is called every plains frame with `W.city.life`.
  - `W.city.life = { wading: [{ x, z, sw }], swamps, open(x, z) }`:
    - `wading` lists open deep water with no tree within 5 m: one spot in the centre of each qualifying swamp, for the diplodocus;
    - `open` is the map's walkable test, for critters.

## Performance
Method: headless Chrome on Metal, M5 Air, 384×692 @ dsf 2, adaptive off, seed 7, the same match per world.
- `ms` is the mean of 80 `frame()` calls, each followed by a 1-pixel `readPixels`.
- The machine was shared (load about 3), so ms swings a lot between runs. The ranges below are the best and worst over 2–4 runs. Draws and triangles are exact.

| case | world | draws | tris | figures | ms (range) |
|---|---|---|---|---|---|
| late t=110, medium | city | 20 | 611k | 2.3k | 4.8 – 6.4 |
| | reef | 14 | 384k | 2.3k | 3.3 – 4.8 |
| | **plains** | **12** | **507k** | 2.3k | **3.1 – 4.0** |
| 5:00 classic t=280, medium | city | 20 | 1,000k | 4.4k | 3.0 – 4.7 |
| | reef | 14 | 544k | 4.4k | 3.1 – 5.1 |
| | **plains** | **12** | **849k** | 4.4k | **4.5 – 6.3** |
| late, lite | city | 12 | 309k | 1.4k | 3.3 – 4.1 |
| | reef | 8 | 169k | 1.4k | 3.2 – 3.7 |
| | **plains** | **8** | **248k** | 1.4k | **3.4 – 3.8** |
| 5:00 t=280, lite | city | 12 | 375k | 1.7k | 3.6 |
| | reef | 8 | 186k | 1.7k | 3.3 |
| | **plains** | **8** | **283k** | 1.7k | **3.9** |
| late, high | city | 35 | 1,025k | 2.3k | 6.2 – 8.3 |
| | reef | 28 | 384k | 2.3k | 4.2 – 10.7 |
| | **plains** | **26** | **507k** | 2.3k | **4.2 – 7.7** |

- **World geometry** is the cheapest of the three: 423k vertices (141k triangles), against 629k for the reef and 636k for the city. It has the fewest draws in every case.
- **Triangles in view** are higher than the reef only because a raptor is 156 triangles against the fish's 72 (P1). That is the whole gap.
- **Busy 5:00 match on medium.** The plains came out consistently about 1 ms slower than the city or reef. Hiding the figure draw in a scratch isolation run removed most of the difference, so it is the raptor mesh (twice the triangles and a heavier vertex shader), not the world. If it matters on phones, the cheap fix is to switch raptors to `detail 0` when pulled far out (not done: it is P1's file).
- **Adaptive ladder.** `quality_test` on the plains passed: ups 4, downs 3, fails 0,0,1,0, holding at medium@2.

## Files changed
- **New:** `js/render/plains.js`.
- **Render:**
  - `renderer.js`: the plains world, raptors, the life hook, dust Dash, waterfall spray, pollen/fireflies, `world()` and `stats().world`.
  - `themes.js`: `plains`, `plains-dusk`, `PLAINS_THEMES`, `plainsFor`, `worldOfTheme`, `WORLD_IDS`.
  - `ground.js`: the plains paint, the swamp/flower mask, the tree and crag shadows, and the grass and water shader branch.
  - `city.js`: the dissolve cut-away (`vCut`, `PLAINS_CUT`), a little plains sway, and a `plains` argument to `cityMaterial`.
  - `shared.js`: `uPlains`, `uDusk`.
  - `fx.js`: `PRECIP.pollen`.
  - `reef.js`: only adds `export` to `face`, `limb`, `outline`, `rsd`, `rockMass` and `knob`.
- **Game lane:**
  - `main.js`: the 3-world Mix, guests accept `plains`, the tagline follows the shown world.
  - `meta/save.js`: `WORLDS`, the settings validation.
  - `ui/panels.js`: the Plains button.
  - `net/netmatch.js`: `meta.world` may be `plains`.
- **Docs:** `docs/CONTRACT.md` (a Plains section) and this report.
- **Not touched:** `js/sim/**`, `js/world/**`, `server/`, `raptor.js`.

## Tests
| test | result |
|---|---|
| `node tools/sim_test.mjs` | PASS (92.7 s); hashes unchanged (stub `b8a3eae1`, real `cc249bd5`) |
| `node tools/render_map_test.mjs 100` | ALL PASS |
| `tools/quality_test.mjs` with base `index.html?world=plains&` | PASS (ups 4, downs 3, fails 0,0,1,0, holds at medium@2) |
| `tools/layout_test.mjs --only menu,mouse` | PASS |
| `tools/net_test.mjs` | **not run**: the permission classifier blocked it (it builds and starts the local Go server). Please run it in the full suite. The net change is only that `buildMeta` lets `'plains'` through (checked in the page). |
| scratch Mix run, meta check | see "World choice"; 0 page errors |
| `__game.errors` and console across every shot (city/reef/plains, lite, high, dusk, wild, menu) | 0 |

## Screenshots
All paths are under `/private/tmp/claude-501/-Users-aaronair-cc/1267ff84-dfa8-49a0-ac94-34a4b789de19/scratchpad/p2/`.

**Side by side, City | Reef | Plains**
- Portrait sheets are columns and landscape sheets are rows:
  - `cmp/cmp_start_p.png` / `cmp_start_l.png`: match-start zoom, t=8.
  - `cmp/cmp_mid_p.png` / `cmp_mid_l.png`: mid match, t=60.
  - `cmp/cmp_big_p.png` / `cmp_big_l.png`: pulled out, 5:00 classic t=280, about 3,000 crowd.
- The single frames are in `cmp/{city,reef,plains}_{start,mid,big}_{p,l}.png`.

**Plains only**
- Close-ups: `v_swamp2.png` (a swamp), `v_land.png` (the crag and waterfall, an older pass), `g_a.png` (the grass colour pick).
- Cut-away: `cut_cutoff.png` (crowd pinned behind a swamp, its trees dissolved).
- Dusk and fireflies (Night Market): `dusk_p.png`.
- Lite: `lite_p.png`.
- Wild mode with the nest: `plains_wild_p.png`.
- Menu backdrop: `menu_p.png`.
- Settings World row: `mix_settings.png`.
- `final_{city,reef,plains}_mid_p.png`: final error check.

## Still weak (honest)
1. **The open grass is plainer than the city's streets or the reef's sand at mid zoom.** It is better after adding tussock mottling and big golden or green patches, but between the swamps it is a large khaki field. That is partly by design (easy to read and run across). The trails help a little; when pulled out they read as thin lines.
2. **Pulled out, swamps still read as dark rounded squares.** The footprints are square blocks, and the dark water dominates. The island trees and bank break it up close, not far away.
3. **Dusk is murky.** It is brown-violet and fairly dark. The fireflies carry it on high (bloom), but medium looks flat.
4. **The waterfall is static geometry.** Motion comes only from the spray and drops. The crag is fine, but it is not a dominant landmark when pulled out (the r 7 m footprint limits it, as with the reef wreck).
5. **Water glints near the camera** still show as a few soft white streaks. They are toned down twice; they could go entirely.
6. **The busy-match frame cost is about 1 ms over City and Reef**, from the raptor draw (see Performance).
7. **The araucaria is stylised.** It reads as a dark star from above and an agave-like crown from the side.

## Questions for Aaron
1. Mix order is City → Reef → Plains on the device's match counter. Should new players see the Plains first, or should Mix skip worlds they have pinned off?
2. Night Market → dusk plains with fireflies: keep it, or leave events off the plains entirely?
3. Is the grass the right colour? It is a muted olive-gold, chosen so green packs stand out. A brighter "storybook" green is a one-line change (`themes.js` `g.base`).
4. Weather is ignored on the plains. Do you want rain (Giant Slayer) to reach the plains, as puddles and a darker sky?
