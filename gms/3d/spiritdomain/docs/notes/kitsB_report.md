# Lane 7a: zone kits B (D5 Last Platform, D6 Slagworks, D7 Saint Vesper's)
Three city kits, registered in `js/world/generate.js` LAYOUTS (5 frost, 6 slag, 7 vesper) and
`js/render/kits/index.js`. Bosses are untouched, and the lieutenants are still stand-ins. Every kit uses
the shared meta (144x108, edge 66/50/4.5, radii [9..95]) and the shared road grid and street widths.
The boss box (x ±21, z −3.5..14) stays on open square and road.

## Shared changes
- `drowned_walls.js` is renamed to `kit_walls.js`, since every kit now uses it. All imports are updated.
- `building.js` PART has a new front letter `l` that maps to `${style}.lancet`. Only vesper defines it,
  and KITS.md documents it.
- `px.js` FONT has new `:` and `+` glyphs, for departure times and the A&E cross.
- `breakage.js` VEHICLE adds `forklift` and `ambulance`.
- `tools/kitshot.mjs` has a `--prefix` option (default kitsA).
- `lookFor` and pipeline.js needed no change: non-Ashfall looks pass through, and each kit sets wetSky.

## D5 Last Platform (`frost`)
A frozen terminus. The Ticket Hall (LAST PLATFORM 1888, a clock and a departures board reading 00:00
NOWHERE / 25:61 ASHFALL / DELAYED / 99:99 HOME) closes a red-and-cream tiled concourse with a brass
compass rose. Below the road are two platforms with iced trains: locos and coaches with icicles and
frozen lower bodies. They also have buffers, narrow iron canopies, signals and a second departures
board.
- Buildings (24): Ticket Hall, Platform Papers (newsagent), The Buffet (café), Left Luggage,
  Porters Lodge, Terminus Hotel, Lost Property, The Signalman (pub), Railway Terrace, Parcels
  Office, Signal Box, Engine Shed, Waiting Room, Stationmaster, Lamp Room, Coal Stage, Cold Store and
  others. The wall styles are stock, terra, enamel, stucco, signal and iron, all with rime, split and
  icicle decor.
- Props (18 new): loco, coach, buffer, iceblock, drift, lampS (sodium), deptboard, clockpost, signal,
  canopy, ltrolley, cases, mailbags, ticketmac, urn, racks, umbrellas, levers.
- Ground: a black-ice road with snow banks and gritted ruts, frost-split slabs, platform edge lines,
  ballast and track. Sodium lamps are `ff9a3c`, set against a cold blue `9cc0f0` outer grade.

## D6 Slagworks (`slag`)
A foundry district. No. 3 Smelter ("CASTING SINCE 1871") closes an iron-plate square with a ladle and
ingots. The south band is the works yard: an emissive molten channel lit with ember lights, steel
bridges over it, four conveyors, gantries, slag heaps and a scrapyard.
- Buildings (24): No. 3 Smelter (with a furnace inside), Time Office, Gatehouse, Works Canteen,
  Pattern Shop, Union Hall (lectern, pews, banner), Assay Office, Furnace Arms (pub), Foundry Row,
  Scrapyard Office, Rolling Mill, Tool Store, Compressor House, Weighbridge, Gas Shed, Mould Store and
  Slag Shed. The wall styles are soot, corr (corrugated), plate, works, canteen and union.
- Props (21 new): slagrun, bridge, conveyor, ladle, ingots, moulds, slagheap, gantry, hoist, scrap,
  girders, cylinders, slagpot, forklift (explodes), lampC, clinker, furnace, clockrack, hotplate,
  lectern, banner.
- Grade: black and ember. Oil was originally wet, but it read as purple blobs, so it is now dry.

## D7 Saint Vesper's (`vesper`)
A hospital fused to a cathedral. The Cathedral Ward closes a flagstone forecourt that has a pavement
labyrinth. The ward has a stained-glass rose window, lancet windows, ward beds alternating with pews,
an altar, and candles. Coloured light splats fall through the glass onto the forecourt. Across the road
is a cloister walk around the graveyard garth, with a haloed saint statue, candles and graves.
- Buildings (24): Cathedral Ward, Chapel Pharmacy (green cross), Porters, St Vesper's Gifts (gift
  racks, flowers), Outpatients, Nurses Home, Chaplaincy, The Last Rites (pub), A&E (gurneys),
  Records, Almshouses, Pathology, Ward Flats, Laundry, Lady Chapel, Morgue (drawers and slab),
  Boiler House, Mortuary Chapel and Ambulance Garage. The wall styles are nave, lancet, ward, infirm,
  block and alms, all with gothic hood moulds.
- Props (20 new): lampG, wheelchair, gurney, ambulance (explodes), candles, ivstand, saint, clinbin,
  medcart, cloister, bedW, screen, giftrack, flowers, morgue, slab, petals, pills, postA and others.
- Ground: a labyrinth, an ambulance bay hatch, a red A&E guide line on the road, wax drips, stains and
  a few wet puddles. The grade is cream inside the domain and violet out, with candle-gold edge glow.

## Budgets (kitshot, high tier; limit 150 calls / 350k tris)
| kit | domain | wide | broken |
|---|---|---|---|
| frost | 22 / 127k | 21 / 222k | 25 / 153k |
| slag | 25 / 126k | 24 / 256k | 28 / 173k |
| vesper | 22 / 111k | 21 / 191k | 25 / 137k |
In-game at stage 6 with enemies and debris: D5 29/168k, D6 32/182k, D7 29/148k, at 60 fps (metal).

## Reachability (scratch flood-fill from spawn on a 0.5 m grid)
| kit | reachable | arena box | breakables | lights |
|---|---|---|---|---|
| ashfall (ref) | 97.9% | 76.3% | | |
| frost | 98.8% | 81.6% | 1637 | 29 |
| slag | 99.2% | 82.4% | 1657 | 42 |
| vesper | 99.3% | 85.9% | 1727 | 40 |

## Bot (`--n 6`): Ashfall stand-in baseline vs new kit
`--level 30`:
| zone | baseline | new kit |
|---|---|---|
| D5 | 0/6, end 2:53, stationmaster/board deaths | 0/6, end 2:18, stationmaster 2, board 2, shade 1, luggage 1 |
| D6 | 0/6, end 1:12, belt 3, ladle 3 | 0/6, end 1:33, ladle 3, swift6 2, crane 1 |
| D7 | 0/6, end 1:06, chair/choir/acolyte | 0/6, end 0:58, chair 2, acolyte 2, choir 2 |
`--band ascended` (baseline forced onto Ashfall via a LAYOUTS-deleting wrapper):
| zone | baseline | new kit |
|---|---|---|
| D5 | 0/6, end 3:25, 360 kills | 0/6, end 3:32, 415 kills |
| D6 | 0/6, end 2:30, 223 kills | 0/6, end 2:55, 269 kills |
| D7 | 0/6, end 1:09, 65 kills | 0/6, end 1:26, 68 kills |
Every death on both sides is combat: no stuck or reachability deaths, and no timeouts. Nobody wins
either way, so the zero win rate comes from D5–D7 balance and is not caused by the kits. Survival times
on the new kits are equal or slightly longer.

## Hero fix (`js/render/hero.js`)
The tan read came from the cream tunic torso, the leather straps, the cream sleeves and a pale blue-grey
hood lip. The torso is now a closed black cloak front with a dark slit, a small silver clasp and three
faint emissive sparkle voxels. The cloak, hood, sleeves and legs are near-black with a cool blue cast
(`17171f` base, `2a2c3e` light, `08080c` deep). The hood lip is `262838` with sparse `3a3e5a` glints, and
the boots are dark. The built-in cool hero rim gives the silhouette, so the cloak reads black, not grey.
Close shots in all 7 kits are saved as `shots/kitsB_hero_<kit>.png`. Hair and face are unchanged.

## Tests
test.mjs (re-run after the last paint tweaks), rpg_test.mjs, lt_test.mjs: all passed. audio_node.mjs: 0 problems.

## Review rounds
- frost (4): snow camo toned down; all-wet blue road made dark dry ice; train roofs darkened; departure
  text fitted; doubled boards removed; drifts and concourse dimmed.
- slag (3): purple wet oil was removed; beige upper floors were darkened; slabs were tinted; works
  patches were darkened so the yard sits under the molten glow.
- vesper (3): the checkerboard ward floor was replaced; the glass splats were brightened; puddles were
  halved; the cloister got a roofed walk and turned columns.

## What is weak
- Frost is the brightest of the three. Snow on roofs and concourse still reads busier than in the other
  kits, and the trains are boxy. A blind critic pass would help.
- Slag smelter facade: the soot roof slabs read as camo from above. The molten channel only shows in
  the south band; a second hot feature near the square would sell the place better.
- Vesper's stained-glass splats are subtle at gameplay zoom. Rose and lancet windows read well, but the
  ambulance is plain, and the outer wards reuse ashfall-shaped roofs.
- No new enemy art (bestiary looks are still stand-ins). Shots were taken in headless Chrome (metal ANGLE), not on a phone.
