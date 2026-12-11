# Breakage, fire and juice (lane 3)

## What exists

**Sim, `js/sim/breakage.js`.** Pure, seeded, runs in node.
- Every attack shape goes through `W.impact`: player swings and skills, foe strikes (×0.4), boss moves (×2.6, shapes 1.5× wider), blasts.
- Pieces step through intact → cracked → broken → rubble at 67% and 34% hp. Rubble is non-solid and the nav flow field is rebuilt over the dirty rect, so a smashed wall becomes a path.
- Building segments lose support when the piece below them breaks. They rumble, then fall after 0.32 s plus 0.14 s per storey, with jitter, and land as rubble.
- A fall hurts anomalies under it hard (16 + 4 per metre of drop, scaled to the stage). It hurts the player lightly (3 + up to 6, as "falling masonry"). It also damages ground pieces.
- Fire:
  - Fiery hits can ignite flammable pieces: burn element, fire boons, Stoker embers, meteors, burning status and explosions. Fire hazard pools also ignite what they sit on.
  - A burning piece chars, loses hp and goes out after 6–11 s.
  - It hurts anomalies (a dot plus a 30% burn affliction) and the player (a 2 dot).
  - Fire spreads by chance: highest inside the same wooden building, low between buildings.
  - Hard cap of 60 fires (`FIRE_CAP`).
- Cars, vans and the bus never go to rubble. A fire or broken shell arms a fuse of about 2 s, then they explode. What is left is a burnt shell that still blocks.
- Two new prop kinds are added at the end of the ashfall kit, so earlier generation is unchanged:
  - 8 gas-canister pairs (`explosive: 2.8`);
  - 2 fuel-can spills by the bus (`explosive: 4.4`).
- The Landlord crushes whatever he walks through, shopfronts included, and his shockwaves wreck the square.
- `zone.reset()` restores all of it between runs.

**Renderer.**
- `js/render/debris.js`:
  - one InstancedMesh of up to 640 voxel chunks (tier cap: 600 high, 420 medium, 240 low), with gravity, bounce, tumble and settle;
  - settled chunks persist as rubble, and the oldest settled one is recycled first;
  - chunks are coloured from the broken piece's kit RUBBLE palette;
  - kinds: stone, wood (long splinters), glass (emissive shards), metal (sparks), cloth;
  - a dust-puff pool lit by the light grid (dim blue in the Murk), plus hot fireball puffs;
  - glitch-shatter cubes for deaths.
- `js/render/breakview.js` turns sim events into effects:
  - hit flashes and chips;
  - per-stage debris scaled by volume;
  - fall poses: shaking during the rumble, then a tipping drop;
  - fires as pixel flames with a warm flickering light (dimmer than torch fires so 60 do not white out);
  - a blinking fuse;
  - explosions with a light flash, fireball puffs, a dust ring, flung metal and smoke;
  - shake attenuated by distance and multiplied by the Shake setting.
- Juice, in `combatview.js` and `fx.js`:
  - slash arcs shaped per weapon class: daggers get a double arc, the scythe adds violet wisps, the greatsword adds sparks, a spear thrust gets a white core bolt, a slam adds rings and ground debris;
  - an impact ring on every hit; crits add a white and gold ring, a light flash and a star burst;
  - deaths dissolve as glitch cubes;
  - the Landlord's death and phase-break pieces plus 150 chunks in his palette stay on the ground.
- Hero:
  - the hero's actor is rendered a second time into a depth target (`pipe.heroScene`). Where something covers him, LIT_FRAG draws a pale-blue pixel rim and a checker ghost;
  - the hood peak is now a liripipe tail hanging down the back (no topknot);
  - cloak glints are 2 voxels, brighter (`c8d4ff`), and there are more of them.
- Auto step-down: `main.js` counts slow frames (over 1/48 s) in 180-frame windows and steps high → medium → low. Each step goes to `__game.tierLog`. `?slow=ms` busy-waits each frame to prove it.

## How it is tested

- `node tools/test.mjs` passes in full. New checks:
  - a smashed wall becomes walkable rubble;
  - a 12-piece stack falls, with 12 rumbles and 12 crashes;
  - a brute under it dies (263 → 0);
  - reset restores everything;
  - heavy destruction (about 1150 rubble, 499 collapses, 10 explosions) leaves the Anchor and boss arena reachable (reachable cells 9478 → 10881), with 0 pieces left hanging;
  - the result is deterministic;
  - the cafe fire spreads and chars (104 ignitions, 39 charred);
  - the 60 cap holds and fires burn out;
  - a car fuse of 2.08 s explodes into a shell and hurts anomalies;
  - a gas bottle hurts the player;
  - the Landlord wrecks 25 or more pieces.
- Falsified: with `loseSupport` disabled, 5 checks fail; reverted, all pass.
- Bot, `--from 101 --n 30`: **28/30 wins, median 5:50** (4:35–7:04), boss 71 s. The earlier baseline was 26/30 with a median of 6:35.
  - The win rate is in the same range, slightly higher.
  - Destruction shortens runs by about 45 s, because falling masonry, explosions and fire kill anomalies. The bot does not avoid fires or fuses and still does not die to them (deaths: bailiff 1, landlord 1).
- Staged shots in `js/shots.js`, all driven by real sim input through `R.advance`:
  - `wreck` (`swing`/`after` give before, during and after);
  - `blaze` (cafe fire);
  - `boom` (fuel by the bus, in the Murk);
  - `chaos` (120 anomalies, 60 fires, 600 debris, live).
- Perf through `--use-angle=metal`:
  - `chaos`: 32 calls, 266k triangles, 60 fps, about 2.0 ms CPU, with 600 debris, 60 fires and 113 alive;
  - budgets are under 150 calls and under 350k triangles.
- Step-down: with `?slow=30` the log reads `[{at 9.8, high→med}, {at 15.4, med→low}]`. A normal run logs `[]`.

## Screenshot rounds (three weakest things each round)

1. Dust used a smooth fade through the bayer matrix and read as a halftone dot grid. The explosion fireball whited out the Murk. Fire spread too fast and torch-strength lights blew out the cafe.
   - Fix: two-density dither (a solid core and a checker rim), hot puffs as a dimmer emissive, piece fires at 0.55 light, spread chances roughly halved.
2. Glass shards (white emissive) were too many and too bright on shopfronts, and glitch cubes were all emissive.
   - Fix: fewer, darker-edged shards; only 1 in 4 glitch cubes glows.
3. The fireball was still a flat white disc in the crowd shot. Crowd: a lane-2 cross-skill bolt (w 8) blooms into a white bar. That is not my code, so I left it and flag it here.
   - Fix: smaller hot puffs and halved explosion light flashes.
4. Final pass on wreck, blaze, boom, boss and the hidden hero. All read in the lit domain and in the Murk. The `boom` shot sits at the Murk edge, and the fuel spill and blast read on the dark tarmac.

## Weak or unverified

- Flames are one repeated pixel sprite, and a big blaze looks stamped.
- Burnt pieces get darker but not visibly rebuilt (no holes or charred beams).
- No sound hooks were added. Events exist, but nothing plays a crunch or a boom.
- Not human-played. The ghost silhouette was checked in one shot inside the pharmacy, where an existing facade cut-away also helps. Not yet checked behind a tall solid wall.
- Cloak glints were only seen at the default zoom from the front. The hood fix was seen from behind at zoom 1.6.
- The lane-2 cross-skill white bloom bar (above) needs its own fix.
- Medium and low tiers were only checked for the step-down itself, not for how they look.
- Fire damage to the player is a flat 2 dot. If the bot starts dying in fires, consider making it avoid them.
