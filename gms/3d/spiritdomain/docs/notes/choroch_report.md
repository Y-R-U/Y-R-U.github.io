# Lane 8b: Cho'roch, the Mimic and the true end

Sim: `js/data/choroch.js` (both bosses, the reveal, loot, title). Render: `js/render/lieutenants/choroch.js` (body),
`viewC.js` (fold, walls, mirror, reveal, sky). Test: `node tools/choroch_test.mjs [--v] [--tune] [--break phase|reveal]`,
now also run by `tools/test.mjs`. Shots: `?shot=choroch&zone=10&seed=4&...` (see js/shots.js), output `docs/notes/shots/choroch_*.png`.

## Cho'roch (lt10, "Who Folded the City")
Intro 7.6 s: he sits on the throne, a taunt that counts your kills in words ("...Your domain is a candle in my pocket."), then steps down off the dais. 4 phases (100/75/50/25 %), each a 2.6 s stagger plus his court of adds.

15 moves. Every move has an overlay telegraph; most also have a body wind-up and a glowing heart (the tell).
- scepter: a three-swing combo with a gold line.
- tide: his take on Undertow. The ink tide comes in; gold islands drift toward him.
- blackout / blackout2: his take on Flatline. A beat-synced strobe where hazards show only on the flash.
- roots: his take on the Gardener. A box of thorns, then a cross.
- express / express2: his take on the 00:00. A rail and a ghost express.
- pour: his take on Crucible. Spiral lobs that leave slag pools, then a pour line.
- stitch: his take on Suture. Pins, a tether, needle volleys.
- fold / fold2: the arena edge closes from 25 m to 7.5/9 m around the hall's centre; fold2 adds walls.
- walls / walls2: 2–3 facades from the nine cities hinge up out of the floor around you and push you out.
- mirror: he moves to your point mirrored through the hall's centre and strikes crosses, then a line.
- court: he calls in gilt, folded and brute adds.

## The reveal (not a normal death)
`def.onDown` runs at zero life. He goes immune and the arena clears. `S.reveal` and `S.cine.kind='reveal'` take over for 19.2 s:
- 0.8 s: freeze
- 0.8–4.4 s: glitches
- 4.6 s: peel (the robe and cuirass halves swing open on hinges onto a violet hollow; Cho'roch's loot drops)
- 7 s: the Mimic climbs out
- 9.6 s: it turns to face you

There are 6 subtitle lines (Cho'roch, narration, the Mimic). It ends with the Mimic's name card.

During the reveal:
- Letterbox bars and subtitles come from `line` events.
- Skip works after 1 s, by button or Esc/Space/Enter (`sim.act({t:'skip'})`).
- The HUD, the bossbar and the loot tags are hidden.
- Music ducks to 0.3.

The husk stays standing, open.

## The Mimic (mimic10)
The hero's own rig and parts, worn live through `view.heroPart`, at 2.3× scale with a violet tint and glitch flickers. It has 2 phases. Its moves:
- copy / copy2: your recorded swings with their shapes (a spear thrusts, a hammer slams), at 1.7× reach.
- echo: your trail becomes timed circles.
- dash: copies your last dash.
- skill: copies your skill 1.

Its death emits `unfold`: a big flash, then a shaft of grey-blue real sky opens over the throne. Then `complete`.

## Ending and save
`screens.outro` shows 5 lines, the last being "Somewhere past the seam, something very large is still folding. It knows your shape now." Then come "Title earned: Mimic-Breaker" and "Endless: coming soon", followed by the usual relic and rewards, then back to the Sanctum.

`meta.final = {cleared, clears, best, at}` and `meta.endless = true` are saved (fill() merges them). The first clear only:
- gives the title `mimicBreaker` (+6 % damage, +6 % max life)
- gives The Mimic's Grin at ilvl 100

The Sanctum shows the "Mimic-Breaker · cleared N×" and "Endless: coming soon" lines.

Drops:
- Cho'roch: Folded Sceptre and Empty Crown.
- The Mimic: Mimic's Grin and Second Skin.
- Both also drop pieces of the set "The Folded Regalia" (5 pieces).

## Fight times (`--tune`: D10 band, mortal bot, refilled on death)
| band | total | Cho'roch | reveal | Mimic | lives/min |
|---|---|---|---|---|---|
| normal s4–7 | 211–246 s | 153–180 s | 19.2 s | 33–47 s | 1.7–2.6 |
| ascended s4–7 | 99–170 s | 51–110 s | 19.2 s | 27–41 s | 0–1.4 |

On normal gear every fight lands in the 2.5–4 min target. Lives lost per minute run above lt5–7 (1.3–1.8), so it is the hardest boss.

Two fixes this needed:
- World/fire damage to this boss is cut to 2 %, and burn is capped at 3× player damage. Exploding city props were doing about 70 % of his life.
- The run-away regen is off for final bosses.

## Tests
`choroch_test.mjs` gates all of these:
- the intro and the taunt
- every phase, and all 15 moves over seeds 4–8, plus the signatures
- the fold and the walls
- no leftovers after a fight
- every reveal step, with no hurt during it
- the reveal running 15–25 s, and skip
- the Mimic's card, phases and moves
- the spear and hammer copies
- unfold and complete
- finite, deterministic and killable
- the save round-trip
- the title and Grin given only once

`--break phase` fails 2 gates and `--break reveal` fails 7, both with exit 1. test.mjs, rpg_test.mjs, lt_test.mjs and audio_node.mjs all pass.

## Weak or unverified
- No human has played it; the times come from the bot. The ascended band is easy (seed 5: 99 s with no deaths).
- The body reads as a tall robed tower in the same house style as lt5–7. The face, crown and antlers read best from the intro camera, and are hard to read mid-fight.
- The throne prop is unchanged (it is the existing one in throne_props.js); he is scaled to fit it.
- Subtitles don't show in staged shots, because `play()` advances the HUD 6 s at once. The DOM path is wired up but was not seen in a screenshot.
- During the reveal the player stands wherever they were and can overlap the Mimic as it rises.
- Audio covers 15 new recipes and a final boss music layer (organ fifths, a falling bell, a doubled kick). It passed audio_node only; nobody has listened to it.
