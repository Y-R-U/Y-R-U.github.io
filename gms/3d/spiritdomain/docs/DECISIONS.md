# Decisions for Aaron to review
- D1 Only the original's project manifest (.yyp) was supplied: names, no code or sprites. Built from the written brief, keeping every named element. Aaron confirmed: just build from the brief.
- D2 Title is the original's: Spirit Domain. The scrap of light you carry is called the wardlight in the story.
- D3 Scenery AND characters are real 3D rendered through a low-res pixel pipeline, rather than flat sprites in a 3D world: it
  lets light, shadow, fire and breakage affect everything, and worn gear show on the hero.
- D4 Death without a Soul Anchor sends you to Dimension 1 but keeps level, gear, coins and secrets. One Anchor is free.
- D5 You may walk outside the domain into the Murk: better loot, but Dread drains you.
- D6 Ascension opens after Dimension 3 and is expected to be needed around Dimension 5–6.

## D7 — Should run boons carry over between dimensions? (ON HOLD, 2026-12-14: a human reached D7 with 1 prestige; Aaron says hold off rebalancing)
Today, clearing a dimension carries every boon into the next. That makes late careers so strong that the curve has to be extremely steep (D10 is 454× D1's HP), and the no-ascension wall sits at D8–9. Recommendation: reset boons per dimension (keep levels, gear, relics) or carry only a few, then soften the curve in the balance lane.

## D8 — The master boss is Qettarak (2026-12-16)
Renamed from Cho'roch by Aaron's son: **Qettarak** (KET-uh-rak), title **The Foldish**. The intro plate reads "Qettarak (Ket-uh-rak)" / "The Foldish" via `plate` on the boss def (boss.js uses `def.plate || def.name`); dialogue and the boss bar say plain "Qettarak". Code ids (`lt10`, `choroch.js`, `CHOROCH`, save keys) keep the old name on purpose so saves stay valid. Old notes under docs/notes/ keep the old name as history.
Balance (D7) is settled for now: the son beat him with about 2 ascensions. He was never the real boss (the Mimic was), and more game is planned after him.
