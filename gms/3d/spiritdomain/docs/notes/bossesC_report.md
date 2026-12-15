# Lane 8c: bosses C (D8 Ringmaster Nobody, D9 The Auditor, D10 throne)

These two replace the stand-ins lt8 and lt9. They follow the D5–7 pattern: the sim lives in `js/data/lieutenantsC.js` (merged in `js/data/bosses.js`), the render in `js/render/lieutenants/{ringmaster,auditor,viewD}.js`, and the clown body in `js/render/bestiary/z8_extra.js`.

## D8 Ringmaster Nobody (`lt8`)
He is an empty ringmaster's coat with a lit bulb-band top hat as the tell. Gold pinpricks sit where the eyes should be. He has `def.shell`, so the costume is always immune (`b.immune`) and only answers through his shadows.
- **Shadows.** He lays three violet-rimmed floor shadows (`nshadow`) on a turning ring of radius 5.2 m. The real one is `link`ed to the boss, so damage dealt to it is his hp. A spotlight from the hat lights the real shadow gold before each shuffle and every 6.5−phase seconds.
- **Fake shadows.** Hitting a fake honks (a confetti ring). It still passes 12% of the damage through, so wrong guesses are slow but never zero.

Moves (all telegraphed):
1. **whip / whip2**: two or three cracks along lines. The last crack fans ±0.38 rad.
2. **hoops**: dashed fire tracks first, then flaming hoops roll down them (a 20-damage contact hit plus burn).
3. **canopy**: the big top drops onto a ring from 1.8 to 8.2 m. A gold pole circle marks the safe middle. From phase 2, two clowns tumble out at the edge.
4. **clowns**: a clown car dumps three clowns (adds).
5. **mirrors**: mirror panels rise and fire four glint lines. Then three fake shadows join for 14 s.
6. **shuffle / shuffle2**: the shell game, with 3 or 5 swaps at 0.65 s or 0.5 s each.

- **Phases** at 67% and 34%: "The big top is coming down", "Every mirror has a shadow in it". Each phase adds clowns and a balloon and reverses the ring's spin.
- **Intro**: he descends with a whip crack. "Roll up! Cho'roch bought the whole show and sold you a seat. Find me, if you can tell which of me is real."
- **Death**: the coat collapses and empties. **Drops**: the new unique Ringmaster's Cane (every 5th hit repeats at 0.9× and throws a decoy), plus the new set Big Top (2-piece: +8% damage, +5% crit; 4-piece: dash leaves a 2.5 s decoy). The relic is the existing Ticket (rerolls and luck).

## D9 The Auditor (`lt9`)
He is a pinstriped clerk with an adding machine for a head (its green visor is the tell). Sheets of paper orbit him and an upside-down office tower hangs off him. He rises out of the floor upside down and flips upright.
- **Reads your real inventory.** The sim gets `W.inv {gear, bag}` from `loadout.carry` (the bag count).

Moves:
1. **columns / columns2**: ledger columns fall as stacked-book slabs. The count is min(7, 2 + floor(n/3) + extra), where n = min(12, gear + ceil(bag/3)). One column always lands on the player. A toast reads "Audited: N items carried. N columns".
2. **fine**: a stamp telegraph, then he takes 6% of your coins (capped at 150). They are spat out as 3–6 frozen coin pickups that thaw away after 9 s unless you grab them; a timer bar shows on each, and they are only pulled to you within 1.3 m. Under 5 coins, he stamps instead.
3. **paper / paper2**: a telegraphed paper volley (bleed).
4. **stamp / stamp2**: a big stamp falls on a circle and leaves a red ink mark.
5. **shredder / shredder2**: blade walls sweep the arena with one 3.2 m gap, marked by a gold strip and a ring.
6. **adjust / adjust2**: a 3-2-1 countdown over the player (number, shrinking pink ring, toast). Then the controls invert for 3 / 3.5 s: a pink ring with arrows and the seconds left sits around the player. Inversion is cleared on phase change and on boss death.
7. **clerks**: adds, only when no clerk is alive.

- **Phases**: "He opens the second ledger", "Final reconciliation". The orbiting sheets break off at phase 2 and the tower at phase 3.
- **Intro line**: "Item by item. Cho'roch keeps the books on every soul in his city, and yours do not balance."
- **Drops**: the new unique Red Ink (+3% per mark, up to +24%), plus the new set Audit (2-piece: +15% coin, +10 armour; 4-piece: every 25 coins heals 5 and gives the next hit +40%). The relic is the existing Ledger (coins and shop discount).

## D10 throne
`js/render/kits/throne_props.js` `throne` is rebuilt as a black-gold throne:
- five stepped tiers, gold-lipped;
- a velvet seat whose top is still at y≈30 px, so Cho'roch sits on it the same way;
- arm blocks with red jewels;
- two wings of folded city towers with lit windows;
- a gold-veined back with a lit red eye;
- a gold sunburst of blades;
- a crown of nine spires;
- two gold braziers.

I did one look round (`bossesC_throne.png`). Under the warm hall light the black reads dark red-brown.

## Engine and other changes
- `boss.js`: immune = `!!def.shell`; bossDown clears `S.invert`.
- `sim.js`: `W.inv`, and `S.invert` flips input.
- `director.js`: icy pickups, `fineLost`, raw coins.
- `meta.js`: `loadout.carry`.
- `bot.js`: `def.aim`; it also un-flips its own input while inverted after 0.4 s, so it acts like a player who adapts.
- `anomalies.js`: `clown` and `nshadow`. Neither is in any zone's `kinds`, so they only spawn from bosses.
- `shots.js`: a `phase=` forced shot now also works on a shell boss.
- `combatview.js`: registers the bodies and viewD; a shell boss's hit flash is toned down.
- `hud.js`: toasts for audit, fine, adjust, invert and shadows.
- Audio: 17 new recipes in `js/audio/sfx.js` and their cases in `index.js`. invert and adjust are must-play. Whip crack and stamp play on `land`.
- Docs: `docs/EVENTS.md` and `docs/HOOKS.md` are updated.

## Fight times
These come from `tune.mjs` (scratch): a mortal refill bot, normal band, level 25, coins 500, seeds 4–11.

| boss | mean time | lives/min | per-seed times (s) |
|---|---|---|---|
| lt5 (ref) | 70 s | 0.56 | |
| lt6 (ref) | 97 s | 0.87 | |
| lt7 (ref) | 134 s | 0.51 | |
| **lt8** (hpK .036, dmgK .36) | **106 s** | **1.34** | 83–144 |
| **lt9** (hpK .042, dmgK .23) | **99 s** | **1.28** | 80–123 |
| Cho'roch (reported) | | 1.7–2.6 | |

Both are harder than D5–7 (about 2.5× the lives lost per minute) and easier than Cho'roch. `lt_test` god-bot kill times: lt8 115 s, lt9 112 s. Both are finite and deterministic, every move fires, and the phases change (lt9 at 15.9 s and 54.6 s).

## Bot (`node tools/bot.mjs --zone N --n 6 --level 30`)
- **Zone 8**: 0/6 wins. All six died in the street before the boss (median 0:23; anomaly8 ×4, balloon ×2).
- **Zone 9**: 0/6 wins. All six died before the boss (median 0:46; paper ×5, clerk ×1).

Both batches ran in under 2 s. This is the zone curve, which is on hold and which I did not touch; the bot never reached either lieutenant, so the fight numbers above come from lt_test and tune.

## Tests
`node tools/test.mjs`, `rpg_test.mjs`, `audio_node.mjs` (109 recipes, 0 problems) and `lt_test.mjs` all pass. lt_test now has lt8 and lt9 gates, including "the costume takes 0, a shadow hit moves it" and the check that more carried means more columns, capped (2 < 3 < 4 < 6 = 6).

## Shots (`docs/notes/shots/bossesC_*.png`)
- **lt8**: city, phase 2 canopy, phase 3, mirrors, hoops, death, plus a 6-frame shuffle sequence.
- **lt9**: city, phase 2 columns, phase 3, shredder, death, plus a 6-frame adjust/invert sequence.
- **throne**.

Improvement rounds made:
1. Shell bosses now advance phases in staged shots.
2. The costume's white hit flash is toned down (it read as "you hurt him").
3. The Auditor's break order is swapped, so the tower stays until phase 3.
4. The invert marker is bigger (ring plus three arrows plus seconds).
5. The shredder gap marker is bold gold with a pulsing ring.

## Weak or unverified
- The sequence sheets were captured before the flash tone-down (shuffle) and the bigger invert marker (adjust). Those two fixes are not re-shot.
- The fine shot had 0 coins, so it shows the stamp fallback. The frozen-coin visuals (ice block plus timer bar) were never seen on screen.
- The hoop reads as a gold ring from the top-down camera rather than a rolling wheel.
- The Ringmaster's whip arm sits stiffly out to the side at rest.
- The clown body was never seen close up.
- Not played by a human. No touch or mobile check. The Auditor's intro (rising and flipping) and both deaths were seen in single frames only.
- The bot never reaches these bosses at level 30 because of the street curve.
