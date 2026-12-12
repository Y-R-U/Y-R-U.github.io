# Lane 5, bestiary: report

D1-D10 all playable on the Ashfall kit with their own anomalies, mini-boss, grade and palette; lieutenants are stand-ins. Not committed.
## What is in
- `js/data/anomalies.js`: 36 new anomalies (4 per dimension, 5 in D8 with its decoy), 9 mutated returns of Aaron's
  three, and the Shade helper. Same row shape as `js/data/foes.js`, with extra `zone, role, trick`. Brains live in
  `js/sim/brains.js`; bodies in `js/render/bestiary/z2_4.js`, `z5_7.js`, `z8_10.js` (voxel rigs, emissive eyes);
  recolours and grown mini-boss bodies in `variants.js`/`index.js`; trick and death effects in `view.js`.
- `js/data/elites.js`: 11 modifiers on top of Glitched/Burning/Splitting (14 total). New: Vampiric, Shielded, Volatile,
  Phasing, Commanding, Frenzied, Rewinding, Echoing (plus Mirrored, Heavy, Haunted). Each has its own outline colour
  (`ELITE_C` in shaders.js) and an effect in `view.js`; strength scales with `dk(W)` = 0 in D1 to 1 in D10.
- `js/data/minibosses.js`: a mini-boss per D2-D10, 4-5 telegraphed moves over 2 phases. **PLACEHOLDER** lieutenants
  `lt2`..`lt10` (`standIns()`): the Landlord under the lieutenant's name, 0.6 life, in his dimension's coloured light.
- `js/data/zones.js`: `CURVE` (per dimension: hp, dmg, speed, density, elite chance, xp, coin), `ROSTER` (who comes in at
  which stage, previous dimension's echo, mini-boss), relic per dimension. Zones 2-10 are built from Zone 1's tables.
- `js/render/bestiary/looks.js`: per-dimension grade/fog/cloud tint, laid over the kit look **only while the kit is
  Ashfall** (a real zone kit keeps its own look). The Murk keeps Ashfall's luminance whatever its colour.
- Tools: `tools/bestiary.html` (gallery: `?shot=gallery&dims=2,3,4[&mini=1|&only=mini][&elite=heavy][&t=]`),
  `bestiary_test.mjs` (in test.mjs), `curve.mjs`, `bands.mjs`, `campaign.mjs`, `bot.mjs --zone N --band B`.
  Shots: `?shot=solo&kind=..&x=&z=&zoom=`, `?shot=horde&dims=..&n=120&elite=1`, `?shot=boss&id=lt7`.
## Roster
| D | name | role | movement trick |
|---|---|---|---|
| 2 | Drowner | melee | limbs lag; swims under the street, surfaces beside you |
| 2 | Wash Day | trickster | walks backwards; turns only to smother |
| 2 | Bell Buoy | area denial | teleport-stutter: sinks and bobs up somewhere else |
| 2 | Canal Eel | swarmer | frame-skips: is here, then a metre on |
| 3 | Flickerman | melee | only exists while the lights flicker |
| 3 | The Bouncer | tank | scale-pops between doorway size and twice that |
| 3 | Jukebox | ranged | teleport-stutter: two steps on, one step back |
| 3 | The Claw | trickster | z-fighting duplicates while it hangs; drops on you |
| 4 | Spore Puppet | swarmer | limbs lag on strings; yanked, not walked |
| 4 | Puffcap | area denial | moves only while you look away |
| 4 | Hollow Stag | melee | charges, then rewinds back along its own path |
| 4 | The Sower | summoner | scale-pops as it buds; plants puppets |
| 5 | Frozen Commuter | melee | moves only on the departure board's tick, all together |
| 5 | Departures | ranged | frame-skips like a split-flap board; fires on the tick |
| 5 | Lost Luggage | swarmer | hops in frame-skips, snapping open |
| 5 | Rimewalker | area denial | frame-skips and leaves ice where it stood |
| 6 | Ladle Walker | ranged | limbs lag: the ladle arm swings a beat late |
| 6 | Belt Crawler | swarmer | grid movement along conveyor lines, never diagonal |
| 6 | Hook Crane | trickster | walks backwards, reels you in on a hook |
| 6 | Slag Golem | tank | scale-pops: swells white-hot before it bursts |
| 7 | Empty Wheelchair | melee | rolls only while you look away |
| 7 | Candle Acolyte | support | frame-skips like candlelight; mends its congregation |
| 7 | Stitched Choir | swarmer | z-fighting duplicates: two children sewn into one place |
| 7 | Stained Saint | area denial | moves on a diagonal grid of lead lines |
| 8 | Balloon Thing | swarmer | scale-pops bigger every second until it bursts |
| 8 | Mirror Man (+ Reflection decoy) | trickster | z-fighting duplicates; reflections fake every blow |
| 8 | Carousel Horse | melee | circles you on its pole, bobbing; cuts in |
| 8 | Popcorn Cart | area denial | teleport-stutter; scatters burning kernels |
| 9 | Audit Clerk | ranged | rewinds along its own path after every throw |
| 9 | Falling Slab | area denial | moves like a rook: long straight lines, then stops |
| 9 | Paper Storm | swarmer | frame-skips like a flipbook |
| 9 | Hanging Man | melee | walks upside down on a ceiling that is not there; falls on you |
| 10 | Mimic | trickster | a chest; moves only while you look away |
| 10 | Folded Man | melee | folds flat (scale-pop, z-fighting); cannot be cut face-on |
| 10 | Throne Herald | summoner | rewinds when hurt; calls anomalies from the other nine |
| 10 | Gilded Wretch | swarmer | frame-skips; drinks what it cuts |

Mutated returns (recoloured, one twist each): Waterlogged Anomaly D2 (reach, undertow death), Neon Swift D3 (dash
comes back), Overgrown Brute D4 (spore beds), Frostbitten Anomaly D5 (moves on the tick, freezes), Slag Swift D6 (fire
dash), Stitched Brute D7 (stomp then charge), Grinning Anomaly D8 (behind you when hit), Inverted Swift D9 (blades from
above), Gilded Brute D10 (ring stomps).
Mini-bosses: Lock-Keeper (D2), Doorman (D3), Topiary (D4), Stationmaster (D5), Pourer (D6), Night Matron (D7),
Strongman (D8), Notary (D9), Usher (D10, borrows moves from all nine).

## Curve and bot numbers
**Key finding: run boons decide the curve.** Clearing a dimension carries the run's boons into the next (meta
`entryBoons`), so a winning streak holds all 59 boons, maxed, by about D5. Once the soft-lock below was fixed, the
first curve (tuned on boon-less characters) let every bot career sweep D1-D10 on its first run. The curve is now tuned
on whole careers (`tools/campaign.mjs`), and D5-D10 are far steeper than a boon-less character can handle.
`CURVE` hp / dmg multipliers against D1: D2 3/2.1, D3 5/3, D4 9.5/5.5, D5 24/13, D6 72/41, D7 116/62, D8 190/95,
D9 279/127, D10 454/200. Speed 1.03-1.27, density 1.08-1.6, extra elite chance 0.03-0.2 per stage.
Careers (`node tools/campaign.mjs --n 3 --v 1`; the bot buys an Anchor and upgrades between runs, equips its best drops;
`x` = a lost run, `^` = ascension):
- no ascension, 30 runs: first losses at D5-D7, a wall of 2-14 lost runs at D8 that levelling breaks, then D9 holds
  all three careers (best D8, D8, D8; level ~60 by run 30).
- up to 2 ascensions (taken after 3 straight losses), 45 runs: best D8, D9, D9; one career reached D10 and lost there.
So the ascension-free wall sits at D8-D9, **two dimensions later than the brief's 5-6**, and D10 is only just reachable
with two ascensions. The harness ascends too early (after three losses at D7-D8), so it under-uses the Echo tree.
Pushing D5-D7 harder moves the wall earlier; I stopped there because every step costs a 5-minute campaign.
Boon-less characters (`tools/bands.mjs`, `bot.mjs --zone N --band B --n 12 --from 101`), wins out of 12. This is
someone starting a dimension with no boons (Deep Roots or a restart without an Anchor):

| D | 2 | 3 | 4 | 5 | 6-10 |
|---|---|---|---|---|---|
| normal (level, gear of the last dimension) | 10 | 7 | 7 | 0 | 0 |
| ascended (+ ~2 ascensions of Echoes) | 12 | 12 | 11 | 1 | 0 |
| fresh (level 1), n=20 | 2/20 | 0/20 | | | |

`node tools/curve.mjs`, kills per life (TTD/TTK, stage 3), boon-less normal: 5.2, 4.3, 2.5, 1.1, 0.5, 0.1, ~0 from D7.
It falls every dimension but does not model boons; the campaign is the real measure.
D1 is unchanged: `node tools/bot.mjs --n 30 --from 101` wins 29/30, median 5:45 (lane 2 had 26-29/30).
## Fixed on the way
- **Soft-lock**: with every boon maxed (late careers carry ~59 boons in), a level-up opened an empty picker and the
  sim waited for ever. `js/sim/sim.js` now heals 20% instead; gate in bestiary_test, seen to fail without the fix.
- Claw read as nothing in the dark: neon cable and prong tips. Audit Clerk was black-on-black: lighter suit.
  Commuter got ice glints; Clerk, Choir, Belt Crawler, Commuter and Paper Storm were scaled up (render only).
- Per-dimension looks lit the Murk brighter than Ashfall's; now luminance-matched, D3 toned down.
## Weak or unverified
- Bus fuse flash (lane 3, `breakview.js`) turns the whole bus solid white for ~1.5 s; high-dimension anomaly hits arm
  it far more often, so it shows a lot from D6 up. Not my file; worth a lower flash on big vehicles.
- Stand-in lieutenants differ only by name, 0.6 life and a coloured light (big-actor material has no hue tint).
- Triangles: Slag Golem ~1.3k, Sower ~1.1k, Bell Buoy ~1.05k, the rest under 1k. 120 mixed + elites: 349.6k tris
  (budget 350k, tight), 33 calls, 60 fps, 2.1 ms CPU desktop high; phone portrait med 340k/30 calls, 60 fps (another
  agent's Chrome started during this one, so unclean). Apple desktop GPU, no real phone.
- In the dark most read by the violet murk outline and eyes only; small ones (Paper Storm, Eel, Luggage, Choir) and
  dark ones (Ladle Walker, Bouncer) read poorly at play zoom.
- The bot plays god-like; no human has played D2-D10. Touch/phone never driven.
- Design question for the manager: should a streak carry every boon (the meta does now)? If carried boons were capped,
  the curve could be much gentler and the band and curve tables would mean something for real play.
## Shots (`docs/notes/shots/`)
`bestiary_gallery_a/b/c.png` (D2-4, D5-7, D8-10 turntables), `bestiary_minis.png`, `bestiary_seq_a/b.png` (8 frames
each of 18 weird movers, in the dark, hero idle), `bestiary_dark_a/b/c.png` (hordes at stage 0), `bestiary_elites.png`,
`bestiary_standin.png` (Sister Suture stand-in), `bestiary_play_d7.png` (`?zone=7&auto=1`), `bestiary_perf120(p).png`.
