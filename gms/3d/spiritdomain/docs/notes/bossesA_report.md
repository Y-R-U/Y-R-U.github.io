# Bosses A: lieutenants of D2–D4 (lane 6b)

The tinted-Landlord stand-ins lt2/lt3/lt4 are replaced by three real lieutenants of Cho'roch.
- Sim: `js/data/lieutenants.js`
- Bodies: `js/render/lieutenants/{undertow,flatline,gardener}.js`
- FX: `js/render/lieutenants/view.js`
- Test: `tools/lt_test.mjs`

All three share these stats: 14000 hp × hpK 0.8, armour 10, 3 phases, intro 3.8 s, stagger, enrage at 150 s. Each has:
- a name card and a one-line intro that hints at Cho'roch (`def.line`);
- a HUD objective (`def.obj`) and a toast at each phase change (`def.phaseLines`);
- a death in which parts break off at each phase and are flung on death;
- a boss drop table (`LT_LOOT`) of 5 named uniques plus a set.

Each boss is about 4k triangles, roughly 10.5–11 m tall against the Landlord's ~8 m, and has its own glowing tell and light that brighten on wind-up. Their clear relics were already in `relics.js` and still change the rest of the run: divingBell (D2), brokenRecord (D3) and seedPacket (D4).

## Mother Undertow (D2): diving-bell matriarch, 7 red hoses, porthole face
| move | telegraph | effect |
|---|---|---|
| lash / lash2 | hose lines | damage and a pull toward her |
| hands / hands2 | circles with rising hands | chill, leaves a drag pool |
| bell | she leaps; landing circle | slam plus a splash ring |
| tide / tide2 (P2+) | gold safe islands, then the arena floods | 24 dmg + chill, then a dot and a drag toward her while off an island |
| current (P2+) | cone plus streaks | gulp, `W.pull` toward her |
| spray (P3) | 8 radial lines × 3 | ranged |

Phases: P1 lash/hands/bell. P2 adds tide and current, with drowners and eels. P3 uses lash2/hands2/bell/tide2/current/spray.
Drop table: tidebreaker, **drownedHands** (new: the end of a dash leaves a chill pool), rimefang, frostWalkers, gravebell, and the undertow set.

## DJ Flatline (D3): speaker stack with a skull, heart-monitor screen and two vinyls
He runs on a tempo the player can learn: a beat of 0.5 / 0.46 / 0.4 s by phase (`def.beat`). Moves start on the beat, cue times are in beats, and the `beat` event pulses the body.

| move | telegraph | effect |
|---|---|---|
| kicks / kicks2 | 4 or 6 circles on the player, 2 beats each | kick-drum hits on the beat |
| sub | circles on him | rings on beats 2, 4 and 6 |
| scratch | 3 lines | scratch bolts |
| strobe (P2+) | blackout: telegraphs are faint (28%) except on the flash | he hops to a new spot while hidden |
| drop (P2+) | 8-beat riser over an r 9.5 circle | bass-drop flash plus a ring that grows to 13 |
| crowd (P2+) | none | ravers (flicker/swift) join |
| lasers (P3) | 8 alternating lines across the arena | |

Drop table: **bassDrop** maul (new: every 6th swing is an r 5.5 shock blast), listeningMask, stormspire, stormKnuckles, glassHeart, and the nightShift set. The music's boss layer stays quiet during his fight because the beats are the music.

## The Gardener (D4): bark-robed giant, bone mask, glowing antlers, pruning shears
| move | telegraph | effect |
|---|---|---|
| shears | 2 cones and a lunge | bleed |
| spores | 5 lobbed seeds | spore pools that wither |
| sow | 8 root circles marching toward the player | |
| hedge | three thorn walls (her side and both flanks) that last 6 s | boxes the player in, dps |
| graft (P2+) | 3 rooted anomalies beside her, stunned for 5.2 s | the ones still alive at 5.6 s are absorbed: +1.2% hp, +4% dmg, shown as a blob on her (max 4) |
| thicket (P3) | cross of lasting roots, then shears | |

Drop table: **pruningShears** (new: +35% damage against foes under half life), antlerCrown, harvestMoon, shepherd, leechRing, and the lamplighter set.

## Engine changes
- `boss.js`:
  - `def.beat` scales cues and duration, and moves start on the beat;
  - `def.tick`; `b.force` forces the next move; `bossIntro.line`;
  - bossDown clears `S.safe` and `S.strobe`.
  - Documented in HOOKS.md.
- Bot: when `S.safe` is set, it heads for the nearest island.
- Rendering:
  - combatview takes generic per-body `breaks`/`death`/`gone` (the Landlord was moved onto it);
  - big-actor batch capacity is now 300 instances / 200k verts.
- HUD: intro plate line, phase-line toasts, per-boss objective.
  - The "Fill the orb" title now has a subtle dark backing, so it reads in front of D3's VOID sign.
- Look: `look.wetSky` uniform (Drowned `2c6c70`, Neon `5c1c60`). The default equals the old constant.
  - The D1 shot (`bossesA_d1_look.png`) matches the older `anchor.png`.
- Audio: 11 new recipes (beat, strobe, riser, bassDrop, tide, flood, splash, current, graftCall, graft, roots) plus their events in EVENTS.md.
  - `land` now carries `fx`.

## Tests (all pass)
- `node tools/test.mjs` (its boss loop now also runs lt2–4), `rpg_test.mjs` (43 uniques), `audio_node.mjs` (62 recipes, 0 problems): all pass.
- `lt_test.mjs` checks, per boss:
  - spawn and every move fires (union over seeds 4–8);
  - 3 phases, finite and deterministic;
  - killed;
  - beat / strobe / bassDrop, tide / flood / islands, and grafts.
- Gate check: removing `spray` from lt2's P3 makes lt_test fail ("missing spray").

## Bot, `--n 6 --level 25` (final, hpK 0.8)
| zone | before (stand-ins) | after | boss fight per seed (s) |
|---|---|---|---|
| D2 | 6/6, boss 65 s | 5/6 (1 lt2 death) | 89 68 74 97 51 |
| D3 | 5/6, 64 s | 5/6 (1 jukebox death, stage 5) | 92 97 52 93 53 |
| D4 | 5/6, 61 s | 5/6 (1 lt4 death) | 101 82 76 88 84 |

- The median fights are 80–90 s, inside the 60–120 s target.
- At hpK 0.68 it was D2 6/6 and the fights were 40–90 s (too short), so I raised it.
- Batches take 9–20 s.

## Shots (`docs/notes/shots/`)
- `bossesA_d{2,3,4}_intro`, `_dark` (stage-1 darkness), `bossesA_phases` (3×3 grid: rows are bosses, columns are phases).
- Signature sequences:
  - `bossesA_tide`: islands, flood, drain;
  - `bossesA_drop`: riser, then the drop;
  - `bossesA_strobe`: blackout and flash;
  - `bossesA_hedge`: thorn box.
- `bossesA_deaths` (6 frames each), `bossesA_d3_hud`, `bossesA_d1_look`.

Improvement rounds:
1. Models: Undertow's canvas, hoses and porthole; the Gardener's robe, face and blades; Flatline's screen.
2. FX: a teal flood with bright islands, a softer bass-drop flash, strobe telegraphs faint instead of invisible, a longer strobe flash, a dimmer Gardener glow, thicker Flatline cable arms, and death bursts tinted per boss.

## Weak or unverified
- Nobody has played these fights by hand or on a phone. Fight times come from the bot, which dodges perfectly once it is on an island.
- The Gardener's face only reads up close. From the game camera she reads as a robe with glowing antlers.
- In P3, Undertow's flood plane is dithered and busy, and the hoses can hide the islands.
- Flatline's cable arms still look a bit like lightning bolts. Strobe fairness (the 28% telegraphs) needs a human check.
- Graft stacking can make the D4 fight long (101 s on one seed). The one lt4 bot death came from wall + spores + adds.
- Audio recipes pass the node gate but no one has listened to them. The music ducking for lt3 has not been heard in a browser.
- The loot and set tables have not been checked for balance beyond rpg_test's "changes the fight" check.
