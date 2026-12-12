# Bosses B — lieutenants of D5–D7 (lane 7b)

These replace the lt5/lt6/lt7 placeholders and follow lane 6b's pattern.
- Data: `js/data/lieutenantsB.js`, merged into `BOSSES` and `BOSS_LOOT`.
- Bodies: `js/render/lieutenants/{zerozero,crucible,suture}.js`.
- Effects: `js/render/lieutenants/viewB.js`.
- Tests: `tools/lt_test.mjs` now covers lt2–lt7 (`node tools/lt_test.mjs lt6` runs one).

## Shared changes
- `def.dmgK` scales a boss's damage; adds go through a local `add()` that applies `dmgK` and `def.addHp`. This is needed because at the zone curve, D6/D7 trash one-shots the band player. The zone curve itself is untouched.
- Boss death now also clears `S.tether` and `W.pull`. lt_test caught a tether that outlived a kill.
- `lieutenants.js` helpers are now exported. The overlay font gained `:`. `shots.js` gained `fz=` (camera offset).
- New SFX recipes: rail, express, countdown, uncouple, whistle, pour, belt, hook, melt, reform, tether, beam, unstitch, suture, gurney. They are wired in `js/audio/index.js`; `audio_node`: 77 recipes, 0 problems.
- New events are documented in `docs/EVENTS.md`; HOOKS.md is updated.

## The 00:00 (D5, Last Platform)
- **Model:** a locomotive with a 00:00 LED board for a face (the tell), two carriages, and six folding legs. ~2.5k tris.
- **Intro:** slides in sideways, then unfolds its legs. Line: "Mind the gap. Cho'roch sold every ticket in the city…"
- **Attacks:**
  - leg stabs (legs/legs2), with a chill.
  - **rails / rails2:** its own rail glows during a 1.3 s wind, then it charges at 30 m/s. Rails2 adds ghost express rails across the arena.
  - frost whistle: a cone, then ice pools.
  - **departure board / board2:** the lanes go red with a 00:05→00:00 countdown over the boss. One platform is lit gold and safe; the rest are hit by expresses.
  - **uncouple / uncouple2:** carriages are thrown, then commuters and luggage climb out.
- **Phases:** P1 legs/rails/frost; P2 adds board and uncouple (the rear carriage breaks off); P3 uses all the "2" variants.
- **Death:** it derails and the carriages fall away.

## Foreman Crucible (D6, Slagworks)
- **Model:** a walking crucible-furnace with a hard-hat lamp, a grate face (the tell), tongs arm and fist, and a molten rim. Mould body. ~0.9k tris; the lightest of the three.
- **Intro line:** "Shift's not over. Cho'roch wants the whole city melted down…"
- **Attacks:**
  - **pour / pour3:** a pour line that leaves slag pools for 7 s.
  - **belts:** two conveyors with chevrons push the player (`W.dragX`; dashing ignores them), with presses stamping at the belt ends.
  - crane hook: drops, then the chain drags the player in.
  - ember rain with pools.
  - stamp + ring.
  - **moulds:** he goes immune and pours into 3 moulds; molten channels and mould hp bars show. He reforms from the fullest surviving mould and heals per survivor. If all moulds are broken he comes out cracked and exposed.
- **Phases:** P1 pour/stamp/hook/belts; P2 adds moulds; P3 pour3/hook2/rain.
- **Death:** the pot spills.

## Sister Suture (D7, Saint Vesper's)
- **Model:** a tiered patchwork robe with red seams and a candle hem. Rose-window chest (the tell), porcelain face, halo of needles, borrowed arms. ~1.6k tris.
- **Intro:** rises up from below. Line: "Lie still. Cho'roch wants you kept…"
- **Attacks:**
  - needle volleys with bleed.
  - **stitch / stitch2:** pins around the player; then `S.tether` pulls the player back past 3 m for 4–5 s, shown with a thread and radius ring.
  - **beam / beam2:** a stained-glass cone telegraph, then a sweeping rainbow beam with a moving light.
  - **unstitch:** 3 of her parts walk off. She mends 0.15 %/s per live part, shown by threads, `suture` events, and her borrowed arms going missing.
  - **gurneys:** patients sit up as adds.
  - hem crosses.
- **Phases:** P1 needles/stitch/beam/gurneys; P2 adds unstitch; P3 adds the 2-variants and hem.
- **Death:** she unravels.

## Relics and drops
- The relics already existed and change the rules: stoppedClock (D5), crucible (D6), votive (D7). I kept them.
- Boss-only drops (`LT_LOOT_B`):
  - New uniques:
    - **Last Train** greaves: dash end lays a chilling line.
    - **Foreman's Ladle** maul: heavy swings leave a slag burn line.
    - **Suture Thread** signet: every 3rd hit on a foe stuns it 1 s and heals 2.
  - New sets: platform (D5), foundry (D6), congregation (D7), plus existing uniques from each pool.

## Fight lengths
Measured with lt_test-style fights: own zone, normal band for that dimension, 0.4 hp (lane 6b convention), refill-hp bot, seeds 4–8.

| boss | time (s) | lives lost/min |
|---|---|---|
| lt2 Undertow (ref) | 111–121 | 1.1–1.7 |
| lt3 (ref) | ~138 | 0.9–1.3 |
| lt4 (ref) | 145–167 | 0.76–1.09 |
| **lt5 The 00:00** | 39–90 (median 76) | 0.8–2.9 (mean 1.8) |
| **lt6 Foreman Crucible** | 74–105 (median 94) | 0.8–1.65 (mean 1.3) |
| **lt7 Sister Suture** | 69–120 (median 100) | 1.2–1.6 (mean 1.4) |

- lt6 in the ascended band: 67–81 s.
- God-bot kill times in lt_test: lt5 75 s, lt6 96 s, lt7 136 s.
- Final tuning: lt5 hpK 0.29/dmgK 0.95, lt6 0.068/0.42, lt7 0.095/0.24, all with addHp 0.6.

## Bot (`tools/bot.mjs --zone N --n 6 --level 30`)
| zone | result | stage | deaths |
|---|---|---|---|
| D5 | 0/6 | died in stage 3 (end median 2:18) | stationmaster, board, luggage |
| D6 | 0/6 | died in stages 1–2 (1:33) | |
| D7 | 0/6 | died in stage 1 (0:58) | |

None reached the boss. This is the zone curve (not to be retuned in this lane), not the lieutenants; the boss numbers above come from direct spawns.

## Tests
`tools/test.mjs`, `rpg_test.mjs`, `audio_node.mjs` and `lt_test.mjs` all pass. lt_test checks the following for each boss:
- it spawns, every move fires and the phases advance;
- the fight is finite, deterministic and killable;
- boss-specific signals: rails/countdown/uncouple/board with no stuck safe zone; melt===reform and not left hidden; tether/beam/unstitch/mend with no tether left over.

The tether check really failed before the death-cleanup fix, so it can fail.

## Shots (`docs/notes/shots/`)
- `bossesB_lt{5,6,7}_phases.png`: intro, P1, P2, P3 and death, in the dark.
- `bossesB_lt5_city.png`
- Sequences: `bossesB_lt5_rails_seq`, `bossesB_lt5_board_seq`, `bossesB_lt6_moulds_seq`, `bossesB_lt7_beam_seq`, `bossesB_lt7_tether_seq`.

Improvement rounds made:
- Crucible: the molten top was blown out, so I swapped in rimmed ember channels and a darker press; the moulds' channel colour was toned down.
- Suture: the stacked tiers read as a cake, so they became an 8-tier patchwork robe with stitched seams and a candle hem.
- 00:00: thicker legs with red knee bands; the safe board lane is now lit gold; expresses get triple streaks with a flash and snow.
- Beam: now drawn from the rose window height (it was at ankle height).

## Weak or unverified
- Crucible is only ~0.9k tris and reads blocky next to the other two. The brief wanted about 4k tris; all three are under that.
- At 0.95 zoom the 00:00 fills much of the arena; I did not try `def.scale`.
- The D5 lives/min spread is wide: seed 5 dies in 39 s.
- The "harder than D2–4" claim rests on the refill bot's lives/min (means 1.3–1.8 vs ~1.0–1.4). It is not a large margin for lt6 and lt7.
- Not tested: real-player feel, the mobile/portrait framing, the audio by ear, and whether the belt push is fair on touch controls.
- The naturally reached fight is unverified because the bot never gets there (zone curve).
