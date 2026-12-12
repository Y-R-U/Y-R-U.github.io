# Lane 4: RPG layer (items, Sanctum, saves, ascension)

Not committed; shot at desktop and on phones, never played by a human.

## What exists
- **Items** (`js/data/items.js`, `items_unique.js`, `js/meta/items.js`)
  - 8 slots and 6 rarities. 63 bases across 7 weapon classes, with 18 weapon models plus the starter sword.
  - 22 rolled affixes.
  - 40 uniques, each with real sim behaviour: on-hit, kill, dash, hurt, tick and recast hooks. A test proves every one changes a fight.
  - 7 sets with 2- and 4-piece bonuses.
  - Item level comes from the dimension and stage.
  - Drop rates:
    - Normal mobs: 0.16%.
    - Elites: 6%.
    - The mini-boss: always drops.
    - The boss: two items. On a first kill it is guaranteed a legendary or set piece, usually from its own table.
  - Loot uses its own RNG, so combat replays are unchanged.
- **Boss drop:** on the ground the item spins over a rarity-coloured beam with a light and a name tag. On pickup it gets a slide-in card, and a large centre name card for epic and above (`js/render/gear.js`, `hud.js`).
- **Visible gear:** weapon, helm, chest, cloak (with a hood recolour) and an ascension halo, all built as voxels in `js/render/gearmodels.js`.
  - Parts are defined lazily in both actor batches, the hero and his depth twin.
  - Default look kept: black hood, short black hair, the cloak glint.
  - Added a `halo` slot to the chibi biped.
- **Character screen** (`js/ui/gear.js`):
  - The real 3D hero is framed in a hole beside the 8 slots, with a bag grid you can sort (rarity, slot or level).
  - Tooltips in rarity colours, with a compare block on hover or tap.
  - Equip, unequip, lock, bind (survives ascension) and salvage, plus "Salvage commons".
  - A stats tab showing base / gear / final.
  - Might, Vigor, Spirit and Swift points, with auto-assign. Respec is free, but only in the Sanctum.
  - Opens with I, Tab, the bag button in the HUD, or "Gear" on the pause screen. Arrow keys, Enter, L, B, X, S and C work inside it.
  - Gear changed mid-run is pushed into the live sim with `act({t:'gear'})`.
- **Sanctum:** the Anchor square at stage 6, held calm and lit.
  - Five survivors, including a smith hammering, plus a stall, forge, anvil, seer stone, crates and braziers.
  - Labels are pinned to the 3D props, and a button bar covers thumbs and keys.
  - **Shop:** supplies (Anchor capped at 3, potion, two tonics, dice, chalk), 6 pieces of gear that rotate daily (UTC, so two devices agree), and 7 permanent upgrades.
  - **Smith:** +1 to +10 upgrades with rising cost, affix reroll (chalk makes it free), and salvage for ash, ember and glass.
  - **Seer:** ascension, a 28-node Echo tree in 4 branches, the choice of starting dimension (Deep Roots), and respec.
- **Death and relics**
  - You start with one free Soul Anchor.
  - On death you can use an Anchor (same dimension, the boons you entered with) or go back to the Sanctum. You always keep level, coins and gear.
  - 10 relics are written as data, one per dimension; only Dimension 1's can be reached.
  - Clearing a dimension leads to a relic choice (first clear only), then rewards, then the Sanctum.
- **Ascension:** unlocks after Dimension 3 is cleared in the current cycle.
  - Resets level, coins, dimension and unbound gear. Keeps bound gear, relics and secrets.
  - Pays Echoes, and the hero gets a halo coloured by rank.
- **Save** (`js/meta/save.js`):
  - Keys `spiritdomain.save.v1` and `.settings.v1`, plus an unsynced `.bak`.
  - Schema migration from lane 2's v1 save.
  - Corrupt or invalid data falls back to the backup copy.
  - Autosaves on loot, potion use, run start and end, every Sanctum action, settings changes and when the tab is hidden.
  - Test URL modes never touch storage.
- **Cloud** (`js/cloud.js`): `syncLocalKeys` with gameId `spiritdomain`, the callout nudge, and `canPester` true only on the title or in the Sanctum.
  - `describe()` shows level and dimension.
  - It is a dynamic import with `.catch`, skipped under `?auto`, `?shot` and `?test`.
- **Title:** Continue, New game (confirmed by a popup, never a native dialog), The story (4 lines, skippable), Settings, and the "?" button.
- **Lane-3 fix:** the cross skill's bolt in `combatview.js` went from width 8 in `7cc0ff` to width 3 in `3c64a0`, so it no longer blooms into a white bar.

## Files other lanes own that I changed
- `js/sim/director.js`, `sim.js`, `effects.js`: item drops, the gear act, setGear and recast.
- `js/render/renderer.js` (loot, sanctum, wear, twin verts 160k, a guard on the glint index), `chibi.js` (halo slot), `combatview.js`.
- `js/ui/screens.js` and `hud.js`.
- `js/data/relics.js` and `js/meta/meta.js` were rewritten.
- `js/shots.js`: new presets gear, sanctum, shop, smith, seer, drop and hero, with `?uniq`, `?set`, `?rich=0` and `?card=1`.
- `css/rpg.css`, which is new and linked in `index.html`.

## How it is tested
- `node tools/test.mjs` passes. It now includes `tools/rpg_test.mjs` (73 checks):
  - rolling, slots and bases, drop rates, boss quality;
  - every unique changing a fight (`SABOTAGE=unique:<id>` makes that check fail);
  - set bonuses, stat math, Smith costs and the +10 cap;
  - the Anchor cap, and death with and without an Anchor;
  - ascension, Deep Roots (start 1–4, and death sends you back there);
  - save migration, corrupt load and backup promotion.
- **Deliberate break:** I deleted the backup-fallback line in `save.js`. Two save tests failed (corrupt load, and invalid-data fallback). Restoring the line made them pass again.
- **Browser (CDP)** flows checked:
  - new game → story → run, then I/Tab gear → Escape;
  - a loot pickup adds to the bag, shows the card and autosaves;
  - equipping mid-run;
  - death → Anchor (count goes 1 → 0, same dimension) → second death → Sanctum;
  - boot with `/lib/auth` and Firebase blocked works, with no errors;
  - `?auto=1` runs.

## Numbers
- Bot, `--from 101 --n 30`: **29/30 wins**, median 5:45, boss 64 s. The last lane-3 baseline was 28/30 with a median of 5:50.
- `tools/econ.mjs --c 8 --n 10` (Dimension 1 replays with Sanctum visits):

| | shop on | shop off |
|---|---|---|
| coins per run | 747 | 735 |
| spent per run | 676 | 0 |
| items per run | 6.2 | 5.9 |
| level after run 10 | 36 | 36 |
| power, run 1 → 10 | 63 → 228 | 63 → 210 |
| bank after run 10 | 1145 | 7000 |

- Prices against about 740 coins per run:
  - an Anchor (300) is about 0.4 of a run;
  - an upgrade rank is 200 → 350 → 615 …;
  - Smith +1..+10 on an epic of item level 10 costs 64, 188, 353, 551, 779, 1033, 1311, 1613, 1936, 2280 coins, plus materials.
- Ascension in the test pays 22 Echoes (tree total about 120).

## Weak
- About 6 items per run, mostly from the boss (2), the mini-boss (1) and elites. Normal mobs are rare as asked, but the bag fills quickly. Full bags auto-salvage.
- Dimension 1 is already won 8/8 by run 2, so gear changes speed, not survival. Shop power (+9% by run 10) is felt more as faster runs.
- The shop bank keeps growing once upgrades run out (1145 after 10 runs). It needs more sinks once more dimensions exist.
- Name tags over several drops overlap.
- Thin weapon icons in the bag (spears, staffs) read small at 1080p.
- On an 844×390 phone the gear-screen hero is larger than intended: the renderer cannot zoom out past about 1.0, because its target size is allocated per screen. Its "Sort" row also crowds the bag.
- The Sanctum sits on the Dimension 1 map, and the zone's own stalls and burning car are still around it.
- Shop "today's gear" ignores the player's class weighting.

## Unverified
- Real cloud sync between two devices: the avatar appeared and the layout clears it, but I did not sign in.
- Ascension → Deep Roots start in the browser: unit-tested only, because only 1 dimension exists.
- Relic offers for dimensions 2–10: data only.
- Touch gear compare on a real phone.
- Shots, in `docs/notes/shots/`:
  - `rpg_gear`, `rpg_gear_stats`, `rpg_gear_phone_landscape`, `rpg_gear_phone_portrait`;
  - `rpg_sanctum`, `rpg_shop`, `rpg_shop_upgrades`, `rpg_smith`, `rpg_seer`;
  - `rpg_boss_drop`, `rpg_hero_gear`, `rpg_hero_aura`, `rpg_relic`, `rpg_death`;
  - `rpg_layout_{title,sanctum}_{desktop,phone_landscape,phone_portrait}`, taken with the account avatar present.
