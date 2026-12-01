# P3: the wading diplodocus (D24)

Pure scenery. The sim is untouched: `sim_test` PASS, hashes unchanged (stub `b8a3eae1`, real `cc249bd5`); `render_map_test 100` ALL PASS.

## Design (`js/render/diplo.js`, new)
- **Model.** Same flat-shaded low-poly loft style as the raptor. One spine loft runs tail tip → snout: 19 stations, octagonal on medium/high, hexagonal on lite. It includes:
  - a whip tail, a deep sagging barrel and a high hip;
  - a long rising neck (about 30°) and a small head with eyes and a nostril bump;
  - a row of small reddish keratin spines along the neck, back and tail;
  - four pillar legs (heavy thigh or upper arm, then a straight column).
- **Size.** About 15.5 m long at scale 1. Placed at scale 0.88–1.0 and sunk 0.5 m (`SINK`) into the water, which gives:
  - hip ≈ 2.2–2.4 m above the water, about 3.3× a raptor's hip;
  - back about 3.4 m, head about 4.6 m;
  - about 14 m snout to tail.

  The legs continue 0.8 m below the water. The opaque ground hides them.
- **Colour.**
  - Grey-green back (one in two leans grey-brown, per-instance hash) with a lighter sandy belly.
  - Per-face dapple, a mud-dark wet band from the waterline up to 1 m, and rim light like the raptor.
  - Soft dark chevron bands across the back and tail, drawn per fragment from rest-pose z, fading down the flanks. Per-face bands were blocky because the stations are 1.2 m apart.
- **Animation.** All in the vertex shader.
  - Per-vertex weights `aW = (neck, tail, head, torso)` drive it. The spines take their base point's weight, so they ride rigidly.
  - Per-instance pose comes from JS: `dA` (x, z, yaw, scale), `dB` (neck yaw, neck dip, head dip, cut), `dC` (gait phase, gait amount, tail phase, seed).
  - Motions:
    - neck sway: the bend increases along the neck, giving a natural arc;
    - head nod;
    - tail: a travelling-wave swish, wider while wading;
    - breathing on the torso;
    - roll and bob while walking;
    - lateral-sequence leg stepping, with the hip swing, knee lift and phase advanced by the distance actually covered (no foot slide in principle).
- **Behaviour (JS state machine, eased slowly so it moves majestically):**
  - `look`: slow sway;
  - `drink`: the dip is solved so the snout reaches the water, with sips and a ripple ring at the snout;
  - `browse`: the neck aims at a tree fern or cycad within reach, with chewing nods. Only when the placement found one, which is most maps.
  - `wade`: walks up to 3.5 m along its axis and later backs up slowly.
- **Water layer** (second draw, transparent):
  - an expanding ripple ring plus a foam collar at each leg's waterline;
  - a ring at the snout when it is near the water;
  - a soft sun-shadow ribbon: the posed spine projected along `uSunDir` onto the ground, mitred so the segments do not overlap.
- **Cut-away.** It takes part like the swamp trees:
  - Each diplodocus takes the max smoothed `cut` of every building box overlapping its swamp. That is usually 3–6 boxes, because a swamp spans several buildings.
  - The body dissolves with the same screen-door discard from the waterline up (`smoothstep(0, 1.2, y)`), so no leg stubs are left. The shadow fades out with it; the ripples stay.
  - Placement raises those boxes' `top` to the animal's height, so the occlusion test and ghost rings know it is there.

## Triangles and draws
- **Draws:** all diplodocuses are **2 draw calls** in total (body plus water layer, instanced). Measured with the group on/off at t=110: high 26 → 28, lite 8 → 10.

| detail | body tris / animal | water-layer tris / animal |
|---|---|---|
| 1 (medium/high) | 575 | 46 |
| 0 (lite) | 348 | 38 |

- **Cost per map:** at most 4 animals, about 2.5k triangles on medium/high.
- **Placement search:** about 15 ms once, at world build, on the M5.

## Placement rule (`placeDiplos(life, seed, lite)`)
1. **Seed.** Seeded from `map.seed`, so every player (online too) gets the same ones.
2. **Candidates.** Every non-perimeter swamp with water half-size ≥ 9.5 m.
   - The search is anchored on the swamp's `wading` spot (or the water centre if it has none).
   - It tries 25 offsets (±3.2 m) × 24 yaws.
3. **A pose fits only if, both at rest and at the far end of the wade:**
   - every torso and foot point is in water with a 0.5 m margin, not on an island;
   - every tail point (including the swish) is in water;
   - no trunk or low crown is near the body or tail;
   - no tall crown is at neck height. The neck and head may reach over the bank.
4. **Score:**
   - **for:** side-on to the game camera (majestic profile), a longer wade, a browsable tree fern;
   - **against:** tall-crown shade over the body, distance from the anchor.
5. **How many:** 2–4 per map (2 + 55 % + 30 %), capped by what fits. Seeds 1–30 all gave 2–4, and 26 of 30 have at least one browser.
   - The swamp nearest the plaza is taken first, because the menu orbits the middle; the rest are in seeded random order.
6. **Lite:** at most 2 animals, at detail 0. A lite player therefore sees a subset of what others see, which is cosmetic only.

`plains.js` now exports `swampWater` (the old `inWater`, unchanged), and `life` also carries `trees`, `blds` and `inWater`.

## Files changed
- **New:** `js/render/diplo.js`.
- `js/render/plains.js`:
  - `swampWater` moved to module level and exported;
  - `life` gains `trees`, `blds` and `inWater`.
- `js/render/renderer.js`:
  - imports diplo;
  - `life.parts[]` (each with `update` and `dispose`), and `life.update` loops over them;
  - `buildWorld` adds the diplodocuses on the plains;
  - `disposeWorld` disposes them.
- `tools/model_view.html`:
  - `?view=diplo` is a turntable in a pool with 7 raptors on the bank for scale;
  - `?diplo=1` adds one beside the pack/start views;
  - other parameters: `?act=look|drink|browse|wade`, `?dyaw=`;
  - diplodocus views default to the plains theme.
- **Not touched:** sim, world, server, `raptor.js`, `city.js`.

## Tests
- `node tools/sim_test.mjs`: PASS (89.5 s); stub `b8a3eae1`, real `cc249bd5`.
- `node tools/render_map_test.mjs 100`: ALL PASS.
- 0 page errors in every shot (game high and lite, dusk, menu, model_view).
- Chrome on 9284 and the server on 8764 are stopped.

## Screenshots
All in `/private/tmp/claude-501/-Users-aaronair-cc/1267ff84-dfa8-49a0-ac94-34a4b789de19/scratchpad/p3/`.

**Start zoom** (own crowd pinned beside the swamp):
- `f_p_start.png` (384×692)
- `f_l_start.png` (844×390)
- `lite_p_start.png`, `lite_l_start.png`

**Mid zoom:**
- `g2_b40.png`, `g2_a24.png`
- `final_mid.png` (844×390)
- `dusk_lite.png`: dusk on the left, lite on the right. Lite picked a different 2, so that swamp is empty there.

**Pulled out:**
- `far_d90.png` (reads clearly)
- `far_d150.png`, `f_p_far.png`, `f_l_far.png`

**Cut-away:**
- `c_cutfar.png`: crowd behind the swamp; the body is dissolved and only ripples remain.
- `c_near.png`: crowd in front; the diplodocus is fully visible.

**Menu backdrop:**
- `menu_p_a.png`, `menu_l_a.png`
- `menu_t_sheet.png`: 6 frames over 35 s.

**model_view:**
- `t4.png`, `t5.png`: side and three-quarter-top.
- `drink.png`: head in the water with a snout ripple.
- `wade_sheet.png`: stepping.
- `t2.png`: top-down with raptors.

## Three weakest things (honest)
1. **The menu backdrop almost never frames one.**
   - The showcase camera orbits the plaza. Every qualifying swamp is in the outer ring (x or z ≈ ±75), and no central block is a big enough swamp.
   - Taking the nearest swamp first did not change that. In 35 s of the menu none was in frame.
   - The fix belongs in the renderer's showcase: let it drift past `life.parts[0].dips.list[0]` now and then. I did not touch the showcase logic.
2. **From high above, the shape is right but its contrast is modest.**
   - The olive-grey body sits on dark olive water. At d90 it reads well, with the long neck and tail plainly visible.
   - At d150 it is a small grey shape whose legs' white ripple rings draw the eye more than the animal.
   - Making it much lighter would lose the "earthy" brief.
3. **The model is simple up close.**
   - The legs are plain columns, with a faint seam at the knee and no toes (they are under water anyway).
   - The drinking neck makes a slightly hooked "J" at the head.
   - The keratin spines are a touch orange.
   - Browse was not checked frame-by-frame in the game: the state machine aims at the fern, but I have no still of it. Look, drink and wade were checked in model_view.

Also:
- Lily pads, rocks and logs in the swamp are not in `L.trees`, so a leg can stand through a lily pad or beside a log.
- The fixed weakest thing this round was legibility: the first colours washed out to tan, and per-face stripes made blocks. It now uses a darker grey-green back, fragment stripes and fewer canopy overlaps (shade penalty).

## Notes for P4 (critters and plains polish)
- **Hook.** Add a `{ update(dt, crowds, info), dispose() }` to `life.parts` in `buildWorld` (see the diplo block). `life.update` loops over them, and `disposeWorld` cleans them up.
- **Avoid the diplodocuses.** `life.parts[0].dips.list` holds the placements (x, z, yaw, s, wade). Critters could flee from them, or birds could perch on them.
- **Cut-away for anything over swamps.** Read `city.blds[i].cut` and smooth it with `c*c*(3-2c)`, as diplo does.
- **Perf headroom.** About 1 ms of the plains' busy-match cost is the raptor mesh (P2); the diplodocuses add 2 draws and are negligible.
- **Menu showcase.** If the plains backdrop should show a diplodocus (weak point 1), that is a renderer showcase change.
