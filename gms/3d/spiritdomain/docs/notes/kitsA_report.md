# Lane 6a — zone kits A (D2 Drowned Quarter, D3 Neon Mortuary, D4 The Overgrowth)

All three kits load, render, break and burn through the normal building.js / world.js path. They are not yet
reachable in the game because generate.js still maps only `{1: ashfall}`. See "Registration" below.
Viewer: `tools/kitview.html?kit=<kit>&stage=N&x=&z=` (runs the real sim with `S.calm`, god mode; add `wreck=1` to smash things).
Shots: `node tools/kitshot.mjs --kit <kit> --set domain,wide,broken` → `docs/notes/shots/kitsA_<kit>_<set>.png`.
Triangle cost per kind: `node tools/kittris.mjs --kit <kit>`.

## Files
- Layouts: `js/world/kits/{drowned,neon,overgrowth}.js`. Each uses the same meta size, edge and radii as Ashfall and the same street grid (5 m high street, 3.75–5 m side streets), so reachability and combat room match.
- Render kits: `js/render/kits/<kit>.js` (look, models, RUBBLE), `<kit>_tiles.js`, `<kit>_props.js`, `<kit>_ground.js`.
- `js/render/kits/kit_walls.js` (was drowned_walls.js) is the **shared** wall-style factory for all three kits. It takes a style table and produces w/cap tiles, plain/window/boarded/shop/door/side/cornice, and rubble.<style>0-2. The name is odd only because it had to fit the allowed globs; it could become `kit_walls.js`.
- Each kit builds on Ashfall's `models()` and tiles (inner papers, floors, furniture, generic props), then adds or overrides its own.
- `js/render/kits/index.js` now registers `{ ashfall, drowned, neon, overgrowth }`. The main game still boots (`?shot=anchor` ok, 60 fps).

## What each kit contains
**Drowned Quarter (id 2):** cold teal grade, standing water (ground alpha 128) on roads, harbour basin and interiors.
- Wall styles: algae brick, slate, baths tile, launderette, rust, pier.
- Buildings: Public Baths (hollow; pool, diving board, lockers) closing the square; Suds & Tides launderette; Hake & Daughter fishmonger (neon fish); Lucky Anchor bookies; Brine Chandlery; The Drowned Man pub; Harbour Savings; Seamens Mission; Net Loft; Boathouse; Harbour Office, Ice House, Boat Shed, Fish Market and others on the quay. 26 buildings in all.
- Props: sunk car (4 variants), sunk van, bus shelter, mooring post, buoy, rowboat, life ring, lobster pots, fish crates, road sign, weed heap, pontoon, lamp (lit or dead), nets, tide post, neon pole, crane.
- Ground: wet slate, flooded road with dry shallows, quays, a mosaic rose with a fish, algae, ripples, tidemarks and flotsam.

**Neon Mortuary (id 3):** magenta and cyan grade, heavy blacks. Neon signs are emissive texels plus flickering light splats.
- Wall styles: onyx, velvet, chrome, stucco, soot brick, grease. Neon tubes are decor on shop fronts, cornices and doors.
- Buildings: VOID nightclub (hollow; dance floor, DJ booth, speakers, coffin bar, disco ball, rope line, red carpet) closing the square; Hallow & Sons funeral parlour (bier, coffins, wreaths, candles); Kebab Kingdom (spit); Kara-OK!; Chapel of Rest; Coin-Op arcade; Lucky Noodle; Last Orders; Tattoo shop; Embalmers; Crematorium; Florists; Masons; Pawn; Taxi Office. 26+ buildings.
- Props: coffin (3 variants), coffin bar, bar stool, wreath, hearse, taxi, speakers, rope, neon arrow, neon RIP, kebab spit, arcade cabinet, candles, cash machine, umbrella, parking meter, disco ball, lily vase.
- Ground: violet chequer square, glitter, flyers, cigarette butts, chalk body outlines, a hearse car park with bays, skids.

**The Overgrowth (id 4):** sick green outside the domain, amber inside it. Fungus and spore pods are emissive and carry light splats.
- Wall styles: glasshouse (cut-out panes), pebbledash, red brick, timber, chemist tile, sage. Every style has vine overlays.
- Buildings: Palm House greenhouse (hollow, burst roof, soil beds, a tree inside) closing the square; Greenfingers garden centre (plant tables, seed racks, pots, compost, mower); Petal & Thorn florist; Bloom Chemist (green cross sign); The Potting Shed tea room; Post Office; pebbledash semis; glasshouses; potting sheds; Scout Hut; Tool Hire; Depot; a roofless St Fiacre chapel with a tree growing through it. 26 buildings.
- Props: root arch through the tarmac (2 variants), glowing fungus (2), spore pod, vine-strangled bus stop, pot stack, wheelbarrow, gnome, hedge (2), mutant tree (2), compost sacks, trellis, mower, seed rack, plant trolley, vine lamp (lit or dead), plant table, raised bed.
- Ground: mossy paving, root ridges painted under the big root props, lawn gone to seed, gravel, fallen leaves, spore specks, a fairy ring of glowing caps.

## Registration (manager / lane 5 must apply; I did not touch these files)
`js/world/generate.js`:
```js
import * as drowned from './kits/drowned.js';
import * as neon from './kits/neon.js';
import * as overgrowth from './kits/overgrowth.js';
export const LAYOUTS = { 1: ashfall, 2: drowned, 3: neon, 4: overgrowth };
```
`js/data/zones.js`: nothing needed as far as I can see. Dims 2–4 already come from CURVE. The boss arena box (x ±21, z −3.5..14) lies on the square and high street in all three layouts.

**Required:** `renderer.js` lines 21 and 85 call `lookFor(kit.look, dimId)`, whose `DIM_LOOK[2..4]` overrides fog, ambient, rim, tint, sat, ink and clouds. That would wipe these kits' grades. Patch it in renderer.js (both lines):
```js
const lk = (n) => zone.kit === 'ashfall' ? lookFor(kit.look, n.W.zd.id) : kit.look;   // then use lk(sim) / lk(n)
```
or make `lookFor` return `base` unchanged when the base is not Ashfall's look.

**Optional shader patch (shaders.js, wet branch):** the wet reflection hard-codes a warm sky, `vec3(0.30,0.20,0.20)`. That turns Drowned's floodwater and Neon's puddles lavender. Suggested fix: a `uWetSky` uniform, fed from `look.wetSky` (Drowned `'2c6c70'`, Neon `'5c1c60'`) and defaulting to the current value.

**Breakage note:** breakage.js `VEHICLE` only lists car.red, car.blue, van.ice and bus. car.sunk, van.sunk, hearse and taxi therefore break but never explode like vehicles. Add them there if that is wanted.

## Budgets (renderer.info via kitview, 1920x1080, tier high; CONTRACT is <150 calls, <350k tris)
| kit | domain calls/tris | wide (stage 6) | broken (wreck) | breakables | lights |
|---|---|---|---|---|---|
| ashfall (ref) | 25 / 131k | 24 / 223k | – | 1830 | 22 |
| drowned | 22 / 110k | 21 / 195k | 25 / 139k | 1748 | 25 |
| neon | 22 / 120k | 21 / 199k | 25 / 143k | 1806 | 37 |
| overgrowth | 22 / 148k | 21 / 262k | 25 / 171k | 1647 | 32 |

- fps was 60 on all three wide views with `live=1`, and on the main game boot. `cdp list` showed only my Chrome running at the time (ANGLE Metal, M5).
- Overgrowth is the heaviest: trees are about 24k of its 132k intact triangles. The first pass hit 513k at the wide view; it came down after the crowns and the flat-roof greenery were cut back.

## Review rounds (compared against Ashfall anchor, street and breakage shots)
- Drowned:
  1. The dithered tar roof and mould were noisy; replaced with block patterns and vnoise blotches.
  2. Square ripple-ring boxes looked fake; replaced with ground ripple decals.
  3. Water too lavender; added a teal tint, mostly dry silt and dry shallows on the road.
  4. Sunk cars repeated; now 4 hashed variants.
- Neon:
  1. The coffin top read as a tan slab; it now has a lid panel and rims.
  2. Glitter and zebra crossings were too loud.
  3. Tubes were blown out (e 0.7 now).
  4. Flyers were neon confetti; now fewer and dull.
  5. Puddles turned into lavender blots, so there are fewer and smaller ones.
  6. The dropped umbrellas read as flat mattresses; they now have ribs and a fold. The candle base is darker.
- Overgrowth:
  1. First build.
  2. Triangle blow-out at the wide view, fixed.
  3. Checked the broken view: bricks and glass rubble look right, the vines go with the walls.

## Weak / not done / not verified
- Water still reads lavender until the shader patch above is applied. This is the weakest thing in Drowned.
- The DIM_LOOK patch is unapplied, so in the real game these grades would currently be overridden. Nothing has been checked through `generate.js` with dims 2–4; it has only been checked through kitview's runtime LAYOUTS injection.
- Overgrowth had only one tuning pass after its first build, against Drowned's and Neon's several. Its lawns and tree crowns are its blandest parts.
- Heavy reuse of Ashfall furniture and props (benches, bins, phone box, post box, cars, statue). This is visible in Neon's square.
- Every kit reuses Ashfall's street grid, so the three dims have the same footprint with different dressing.
- Not checked:
  - Enemies and crowds fighting in these streets (spawns were off).
  - Phone portrait and landscape framing.
  - Low and mid tiers.
  - Fire spreading across the new flammable props (hedges, compost) over time.
  - The anomaly and boss overlays.
- `s.cross` in overgrowth_tiles overrides Ashfall's `s.cross` sprite once loaded. This is harmless because Ashfall loads its own atlas per zone, but it is worth renaming.
