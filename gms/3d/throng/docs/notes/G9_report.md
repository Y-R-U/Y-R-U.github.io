# G9: D23, the Reef world

The Reef is a renderer skin over the same map, the same obstacles and the same counts. The sim is untouched: `sim_test` PASS, hashes unchanged.

## What was built

**Figures** (`js/render/fish.js`)
- Each fish is about 80 triangles: a 6-sided body (4-sided on lite), a forked tail, eyes, pectoral fins and a dorsal fin.
- Fish draw from the people's instance buffer, so there is no new data. The fish draw replaces the people draw.
- Motion is all in the vertex shader:
  - a wave travels down the body, and the tail beats faster when the fish moves faster (it reuses the walk phase);
  - the pectoral fins flap;
  - each fish banks slightly, bobs, and swims at its own depth between 0.75 and 1.45 m.
- The heading lag is the followers' existing yaw lerp.
- Colours:
  - The back is in the team colour with a glow term, so the school reads as one mass. The belly is paler.
  - Loose fish are silver/grey, with a specular sheen and a darker back.
  - Neutrals use a new silver palette (`T.neutrals`).
- Locker hats map to a fin accent: top hat → black, crown/halo → gold, anything else → pale team colour. The hat mesh is not drawn on the reef.
- Leader variants and flags (the hero mesh) are not drawn. The leader is a bigger fish (1.35×, or 2× with a leader variant).
- The crown still floats over the rank-1 crowd.
- `crowd.setFishMode` stops the leader being skipped from the instance list.
- Fish are 15 % larger than the people footprint, so they read at 384×692.

**World** (`js/render/reef.js`, same return shape as `buildCity`)
- **Building footprints → rock shelves.** These are jagged, flat-shaded rings that rise to the 4.45 m cut-away height, with boulders along the foot and the rim. Each shelf gets one of six coral styles: brain domes, staghorn (forking limbs), tube sponges with dark mouths, rock pinnacles, table coral, or a soft-coral garden. Every shelf also has a polyp carpet (cheap 20-triangle smooth knobs) and sometimes a sea fan.
- **Cut-away.** Anything above 4.45 m sinks under the existing lid, which is now a rock flat, so the see-through works unchanged. The ghost ring still shows a crowd behind a formation.
- **Outer ring** beyond the perimeter: low rock mounds with muted coral, lost in fog.
- **Ground** (`js/render/ground.js`, `uReef` branch):
  - roads → sand channels; sidewalks → rock flats; plazas → lighter sand; parks → seagrass;
  - sand grain and wind ripples, both fading below pixel size;
  - animated caustics: a tileable Voronoi caustic texture (256², R8, made once in `shared.js`), sampled twice per fragment and also on the up-facing coral surfaces;
  - no puddles, lane markings, crossings or shop-window light.
- **Props:**
  - lamps → jellyfish that bob and glow, with halos and cyan light pools on the sand;
  - grand lamps → lantern coral;
  - trees → kelp (swaying ribbons) or sea fans on the street lines;
  - small fountains → anemone gardens;
  - obelisk → coral spire;
  - bandstand → giant clam with a glowing pearl;
  - planters → big anemones;
  - starfish, shells and pebbles scattered on open sand; seagrass tufts in parks.
- **Central feature.** The grand fountain and gold statue become a shipwreck lying across the r = 7 m footprint, with a deck, cabin, broken mast with a yard, a fallen mast, exposed ribs and coral growth. A treasure chest of glowing coins sits at the statue's spot and sends up a bubble stream.
- **Lighting** (`themes.js`, `REEF` / `REEF_NIGHT`):
  - blue-green sun from overhead and a teal hemisphere light;
  - depth fog starts nearer (0.62·d) than in the city, so the whole frame has a slight water haze while crowds stay clear;
  - soft god rays: 12 slanted additive planes in one draw, medium/high only;
  - drifting plankton and rising bubbles: a new `PRECIP.plankton` mode in the existing precipitation draw, and the shared particle pool on lite.

**Power-ups, zones and abilities**
- Rings, pickups, KOTH/LCS zones, the LCS outside-tint, the crown and labels are unchanged, and they read well on the sand (screenshots below).
- The Wild Dash streak becomes rising bubbles on the reef (a new bubble sprite in the particle atlas). Ink and Lure are unchanged.

## World choice
- **Settings → World: Mix / City / Reef.** Default is Mix (`save.settings.world`). The row has the same style as the Mouse row.
- **Mix** alternates on `save.worldN`, a counter of matches started on this device (rated, practice, or hosting online).
  - It is deterministic, not random.
  - A new player gets the City first, then the Reef.
  - Existing saves start at 0, so they get the City next, then the Reef.
  - Everyone sees the reef within two matches.
- **The menu backdrop** already shows the next match's world, so a match start costs no rebuild. The menu tagline also changes: "Gather the biggest school on the reef".
  - Changing the setting in the menu swaps the backdrop at once (one rebuild, about 0.2 s on the M5).
- **Online:**
  - The host's `pickWorld()` (it peeks the next world and bumps the counter) goes into `buildMeta({ world })` as `meta.world`.
  - Guests, late joiners and promoted hosts all read it from the same `begin`/`promote`/`meta` message.
  - **The Go server needs no change.** It validates meta into a struct (unknown fields are ignored) and relays the raw JSON. An old host with no `world` field gives the City. Meta for 1 player is 1,541 bytes against the 5,000-byte limit.
- **Events on the reef** (my call):
  - Night Market (night-neon) → `reef-night`, a dark blue reef where the jellies and lantern coral do the lighting.
  - Double Crowd (festival), Rush Hour (sunny), Giant Slayer (rain) and winter snow → the normal reef. Weather is ignored on the reef.
  - The city themes, and the showcase theme cycle, apply to the City only.
- **Test hook:** `?world=city|reef` wins over everything, like `?theme=`. `?theme=reef` and `?theme=reef-night` also force the reef.

## Performance
Headless Chrome on Metal, M5 Air, 384×692 at dsf 2, adaptive off. These are not phone numbers.
- `frameMs` is the mean of 40 `frame()` calls, each followed by a 1-pixel `readPixels`.
- Every case is the same deterministic match (seed 7) in each world.

| case | world | draws | tris | figures | frameMs |
|---|---|---|---|---|---|
| late t=110 medium | city | 19 | 614k | 2,347 | 3.96 |
| | **reef** | **14** | **343k** | 2,351 | **3.42** |
| 5:00 classic t=280 (3,000 crowd) medium | city | 19 | 986k | 4,398 | 4.56 |
| | **reef** | **14** | **494k** | 4,398 | **3.94** |
| 5:00 teams t=280 medium | city | 19 | 937k | 3,718 | 4.45 |
| | **reef** | **14** | **444k** | 3,716 | **3.88** |
| late lite | city | 12 | 333k | 1,437 | 2.81 |
| | **reef** | **8** | **184k** | 1,434 | **2.23** |
| late high | city | 34 | 1,031k | 2,347 | 6.91 |
| | **reef** | **28** | **344k** | 2,350 | **5.50** |

The reef is cheaper in every case. A fish is less than half the triangles of a person, and the reef turns off the reflection passes.
- Reef geometry is about 164k triangles (492k vertices), against 212k for the city.
- The added draws (fish, rays) replace draws the reef switches off (people, hats, heroes, pigeons, the reflections).
- The adaptive ladder still behaves: `quality_test` on the reef passed all four stages (down to lite, back up to medium@2, a failed climb doubled the wait, steady hold).

## Files changed
- New:
  - `js/render/reef.js`
  - `js/render/fish.js`
- Render lane:
  - `js/render/renderer.js` (world switching, fish/rays meshes, reef weather/particles, `setTheme(id, world)`, `setWorld`, `world()`, `stats().world`);
  - `themes.js` (reef themes, `WORLD_IDS`, `reefFor`);
  - `shared.js` (`uReef`, caustic texture and GLSL);
  - `ground.js` (sand, caustics, no shop light);
  - `city.js` (reef sway/bob tags, caustics on coral tops, reef lid, exported `fountainWater`);
  - `crowd.js` (`setFishMode`);
  - `fx.js` (`PRECIP.plankton`, bubble sprite, `createGodRays`).
- Game lane, needed for the setting:
  - `js/main.js` (`peekWorld`/`bumpWorld`, `setLook(look, world)`, the tagline);
  - `js/ui/panels.js` (the World row);
  - `css/` (World row style);
  - `js/meta/save.js` (`settings.world`, `worldN`);
  - `js/net/online.js` (`pickWorld`);
  - `js/net/netmatch.js` (`meta.world`).
- Docs:
  - `docs/CONTRACT.md` (the Reef section);
  - this report.
- Not touched: `js/sim/**`, `js/world/map.js`, `server/`.

## Tests run
| test | result |
|---|---|
| `node tools/sim_test.mjs` | PASS (150 s); sim untouched, hashes unchanged |
| `node tools/render_map_test.mjs 100` | ALL PASS |
| `node tools/net_test.mjs` (once, default) | PASS (0 failed) |
| `quality_test` with base `index.html?world=reef&` | PASS (ups 4, downs 3, fails 0,0,1,0, holds at medium@2) |
| `hud_nearby_test` (default sizes/modes; with Mix in one Chrome profile the matches alternate City/Reef) | first full run: 15/18 ok, 3 FAIL. Each failure was one sampled frame with an indicator under the leaderboard or minimap (844×390 classic, 1440×900 classic, 1440×900 teams). That run overlapped my screenshot/perf runs on a second Chrome. Re-running exactly those four cases with `?world=city` and with `?world=reef`: **PASS both**. I read it as a timing flake, not a reef effect, since the indicators do not depend on the world. Please confirm in the full suite. |
| `layout_test` (default) | PASS |
| scratch `mix.mjs` (menu/match/menu ×3, setting changes, `buildMeta`) | alternation City→Reef→City→Reef; backdrop and tagline follow; Reef/City pins work; `meta.world` set; 0 errors |

I fixed one NaN on the way: a `pow(1 - y, 0.8)` in the god-ray shader blacked the high (bloom) frame when y went slightly over 1. It now uses `max()`.

## Screenshots
All in `/private/tmp/claude-501/-Users-aaronair-cc/1267ff84-dfa8-49a0-ac94-34a4b789de19/scratchpad/g9/`. Medium quality unless noted.

**Side by side, City vs Reef**
- `city_t60_p_final.png` / `reef_t60_p_final.png` (mid match, 384×692)
- `city_t60_l_final.png` / `reef_t60_l_final.png` (844×390)
- `city_t110_p.png` / `reef_t110_p.png` (late, pulled out, crowd about 1,000)
- `city_bigc_p.png` / `reef_bigc_p.png` (3,000 crowd, fully pulled out)

**Reef only**
- Early, near camera: `reef_t10_p.png`
- High quality (bloom path): `reef_t60_high.png`
- Lite: `reef_t110_lite.png`
- Modes: `reef_koth_p.png`, `reef_lcs_p.png`, `reef_wild_p.png` (cut-away lids next to the crowd)
- Wreck, day and night: `reef_show.png`, `reefnight_show.png`
- Menu backdrop and the Settings World row: `reef_menu.png`, `menu_settings.png`
- Hat → fin accent close-up: `reef_hatfins.png`

## Still weak (honest)
1. **Formations are still rectangles.** Rock shelves on rectangular footprints read as "trays of coral" when pulled out, especially the long perimeter row. Boulders and polyp carpets break this up close but not far away. The obstacle footprints force the rectangle; a softer silhouette (rounded corner insets, overhangs) is the next step.
2. **Open sand is bland when pulled out.** Once the caustics mip down, the city's road markings and crossings gave structure that the sand channels don't have. The leftover concentric plaza ring paint reads as a "zen garden" pattern; that is fine but not intended.
3. **The wreck is small at mid/far zoom.** It is limited by the r = 7 m footprint. The fallen mast is a plain stick.
4. **The fin accent for hats is hard to see** at phone zoom. Locker hats are effectively invisible on the reef. Flags and leader variants (king, robot…) are not shown at all, only the size.
5. **Reef-night caustics** still look like daylight patterns, only dimmer.
6. **Cut-away lids** are flat slate slabs, consistent with the city's terraces but plain.

## Not verified
- Any real phone, Safari/iOS (the new GLSL is plain: no loops, one `pow` with `max()`), and anything in motion. All checks were stills, plus the ladder test.
- A real two-browser online match on the Reef. `meta.world` reaching guests rests on the code path (raw JSON relay, the same meta object for begin/promote/meta updates) and net_test passing, not on a reef assertion.
- High quality in a busy 5:00 reef match on a phone. NaN readback was checked only by eye (no black frame at high after the fix).

## Questions for Aaron
1. Should Mix start the reef first for existing players, rather than the City first? Today it is the City, then the Reef.
2. Online quick match: should rooms rotate worlds on a clock (like D16 modes) instead of following the host's own Mix counter?
3. Should Night Market really make the reef dark, or should events leave the reef alone?
4. Do you want reef-specific locker items (fin colours, a shark leader…) instead of hats mapping to fin accents?
