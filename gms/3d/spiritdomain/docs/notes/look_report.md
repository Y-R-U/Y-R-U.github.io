# Lane 1 (look) report

## What exists
- Boots to a walkable Ashfall Row (144 x 108 m, ~1,820 breakables, 25 buildings) in about 0.5 s locally.
- Render pipeline: g-buffer -> one lighting pass -> fx -> bloom -> grade + dither -> sub-texel blit (`js/render/pipeline.js`,
  `shaders.js`). Tiers high / med / low.
- Spirit domain (`js/sim/domain.js`): 9 m start, six expansions, last one covers the district. `domain.expand()` plays charge,
  wave, recoil, camera out and back (4.2 s).
- Cloud border and world-edge wall (`clouds.js`), light grid (`lights.js`), fires, smoke, weather, slash arcs (`fx.js`).
- Hero with idle, run, slash, dash, hurt, cast, dead; gear slots through `setPart` (`chibi.js`, `hero.js`).
- Intact / cracked / broken / rubble / burnt looks for every breakable through `world.setStage()`.
- Docs: `docs/KITS.md`, `docs/EVENTS.md`.

## How to use it
- Keys: WASD/arrows move, J/Z or click attack, Shift/K or right-click dash, **Space/E expand (dev control)**.
- URL: `zone seed stage q=high|med|low auto=1 shot=<name>` (names in `js/shots.js`). `god` and `lvl` are not wired: nothing to
  apply them to yet.
- `node tools/test.mjs` logic test. `node tools/shot.mjs` pictures, `--perf 1` numbers. `node tools/anim.mjs out.png` pose sheet.

## Measured (M5 MacBook Air, Chrome, metal)
| view | fps | draws | triangles |
|---|---|---|---|
| 1080p high, bot playing, stage 3 / stage 6 | 60 (display cap) | 25 / 24 | 90k / 88k |
| zoomed out 1.7x (worst during an expansion) | 60 | 23 | 179k |
| phone layout, med, **same Mac GPU** | 60 | 22 | 81k |
| 90 hero-grade actors + 50 extra lights | 60 | 24 | **760k, over budget** |

- Frame cost with a GPU sync: 3.0 ms normal, 3.6 ms zoomed out, 4.5 ms with the 90 actors.
- Scroll shimmer: frames shifted by 1, 3, 6 and 15 px match the unshifted frame to within 0.004 of 255 on average.
- No frame longer than 16.8 ms during a live expansion.

## Tests
- `tools/test.mjs` passes. Sabotaged on purpose: no edge clamp, unseeded RNG and disabled collision each make it fail. The
  first version missed the collision one, because it asked the collider about itself; it now checks against the raw boxes.
- Driven with real key, mouse and touch events: 8 movement keys, attack, dash, expand, stick + attack together, side swap.
- Blocking a module shows the boot card naming the failed script and a Reload button.

## Needs attention from later lanes
- Enemies: about 1,000 triangles each, or 120 of them break the triangle budget (hero is ~3.7k, twice with shadows).
- Actor capacity is 1,400 parts, roughly 11 per actor at 120 actors.
- `setStage` is look only: lane 3 must drop the solid from the collider and set `restY` for pieces that fall.
- `sim.js` is the smallest thing that walks; lane 2 replaces it behind the same step / state / drainEvents shape.

## Weak
- Flat roofs and upper floors are still large plain areas in places (supermarket, flats).
- Burnt changes at hard 2 m cell edges.
- Broken wall tops repeat three silhouettes; a long broken wall (back of the cinema) looks like a picket fence.
- Hero's head hides most of the legs, so the run reads mainly from bob, cloak and arms. Back view is mostly hair.
- Low tier has no shadows and no contact blob, so characters float a little.
- At stage 0 the cloud bank in front of the lit cinema glows close to white.

## Not verified
- **Any real phone.** The 45 fps phone target is unproven. Safari and Firefox are untested too.
- Automatic quality step-down: `setQuality()` works, the slow-frame trigger was never made to fire.
- Fullscreen button click. Swapping gear live (`setPart`) beyond spawning. Moving pieces with `setPose`.
- 120 anomalies, 60 fires and 600 debris together.
- Zero per-frame allocation was a design aim, not profiled.
