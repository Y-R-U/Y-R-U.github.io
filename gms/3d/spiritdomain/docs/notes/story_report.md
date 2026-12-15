# Lane 9b: story, survivors, quests, endless, Sanctum, iPhone tap gate

Status: all five parts built and tested. Not committed, pushed or deployed.
Tests: `tools/test.mjs` 340 ok (50 of them new, from `tools/story_test.mjs`), `rpg_test` 74 ok, `lt_test` 58 ok, `audio_node` 0 problems.

## Story (`js/data/story.js`, `js/ui/story.js`)
- **Opening** (new save, 25 s, skippable with the Skip button, Esc, Space or Enter). The scene is in-engine with a letterbox. The hero lies dark on the Anchor while the street lamps are turned down to 8% (`R.dim`). Six subtitled lines play, then the light swells, the street comes up and the hero wakes. The cloud border and the HUD corner buttons are hidden during it.
- **Arrival lines** play after each dimension's title plate. There are **1-2 expansion lines** per dimension (`EXPAND[dim][stage]`, on `domainSettled`), and a **clear beat** per dimension where Cho'roch answers in D1-D9 and D10 closes with "The fold lets go."
- **Landlord intro line**: the landlord was the only lieutenant without one, so I added it.
- **Teller**: a queue of subtitles that waits for plates, pauses and cutscenes. A rescue line jumps the queue.

## Survivors (`js/data/survivors.js`, `js/world/survivors.js`, `js/sim/survivors.js`, `js/render/survivorview.js`)
- There are 12 survivors, at least one per dimension. Each appears when the domain reaches their stage, placed on reachable, walkable ground in the ring that expansion opened.
- Six of them are guarded: coming within 11 m calls a pack of 3-4, and the survivor cannot be reached until the pack is dead (the HUD toasts "Clear them first").
- On a rescue the survivor waves, bursts into light and fades. Their line plays and a toast says they will wait in the Sanctum. The HUD finger points at a waiting survivor when nothing else needs it.
- **Services are people now**: Okafor is the shop, Big Dev the smith, Old Wren the seer and Miss Thistle the archivist. A locked service shows as dimmed and names who to find.
- **Old saves keep their services**: any save with runs, best, the intro seen or level above 1 gets `LEGACY` (the four plus Pip and Hollis) on load. Brand-new saves start empty.

## Quests (`js/data/quests.js`, `js/meta/quests.js`, `js/ui/quests.js`)
- 30 quests, 3 per dimension, each given by a survivor. The types are kill, elite, secret, clean (no Anchor) and rush (stage N within T s).
- Rewards are small (coins, materials, a potion or an Anchor) and each quest pays once.
- Endless never counts toward quests. A secret found before the giver arrived pays when they arrive.
- The quest list opens from the Sanctum Quests pin or button and from the pause screen. It has a Quests tab (progress bars, locked "Find X" rows, the endless best and next reward) and a People tab.

## Endless (`js/data/endless.js`, `js/meta/endless.js`, `js/ui/endless.js`)
- Unlocked by the Mimic clear. It opens through the Folded Door in the Sanctum (a pin plus a button) and shows the best depth there.
- Depth d plays city ((d-1)%10)+1. Its roster mixes in kinds from 2 guest dimensions, the lieutenant is drawn from the pool, and every 5th depth is a Cho'roch echo (the Usher as mini, plus an echo line).
- All of it is deterministic per depth and kept in its own table (`ENDLESS`). The campaign `CURVE` is never read; a test checks that it and `ZONES` are unchanged after 50 depths.
- Scaling: hp ×1.12 and dmg ×1.07 per depth, density and elites rise to a cap, and the lieutenant's hp and damage are set from the depth (`zd.bossHp/bossDmg`).
- Milestones at 5/10/15/20/25/30/40/50 pay once each; 25 also gives the title Deep Walker (Good Company is the title for all 12 people).
- The run survives the reload between cities (`meta.endlessRun`) and boons carry over. A death ends the run and keeps the record. The HUD objective reads "Depth N · ...".
- **Balance note**: anomaly hp goes 24 → 6193 by depth 50 (×258). That is meant to be a wall somewhere past 30, but nobody has played it.

## Sanctum (`js/data/sanctum.js`, `js/render/sanctumkit.js`, `js/render/sanctum.js`)
- It is a walled, warm courtyard: a chapel with a lit rose window, ivy side walls, a low south wall with a lantern gate, a tree, beds, a bench, lamps, a stall, a forge and anvil, the seer stone, an archive lectern and shelf, a quest board, a companion cushion and the Folded Door.
- Rescued people stand at their own stations (Big Dev hammers).
- In the Sanctum the city breakables inside the court are hidden, the zone lights are dimmed and the cloud border is turned off.
- Cost: 24-25 draw calls and about 210k tris, within budget.
- On phones the Codex and Companions pins are hidden; the bottom bar still reaches them.

## iPhone audio after the `?go=1` reload (`js/ui/tapgate.js`, `js/audio/index.js`)
- On a `?go=` boot the game creates the audio context with `prime()`. If it is not running, the game pauses under a dim "Tap to continue" plate.
- The plate swallows the tap so it never swings or steers. The tap calls `unlock()`, which resumes and plays a silent buffer until the context runs, then removes the plate and resumes the game.
- The unlock listeners now also cover pointerup, touchend and click (iOS only treats the end of a tap as a gesture).
- **CDP test** (`Input.dispatchTouchEvent`, at 844×390, `?go=1&tapgate=1`, context forced to suspended): before the tap the plate was up, the context suspended and the game paused; after it the plate was gone, the context `running` and the game playing.
- This test **found a real bug**: `#ui` has `pointer-events:none`, so the first tap went straight to the canvas. The plate now sets `pointer-events:auto`.

## Tests (`tools/story_test.mjs`, run from `test.mjs` or alone)
- Story data is complete: every dimension, lieutenant and survivor has its lines, and the lines are short.
- Survivor placement: every survivor is placed, inside the domain at its stage and outside it one stage before, and placement is deterministic.
- Sim rescue: seen → rescued once. A pack is called, guarded survivors are blocked until it dies, people already home never return, and endless has nobody on the street.
- Meta: rescue opens services and persists through save and load. A legacy save keeps all four services; a new or untouched save gets nobody.
- Quests: kill, rush, secret and clean each pay exactly once; endless and other dimensions don't count; locked quests stay locked; progress persists.
- Endless data for depths 1-50: finite, rising every depth, deterministic, echo every 5th, mixed rosters.
- Endless sim for depths 1-50 (1.6 s): finite, the lieutenant spawns at endless hp, and depths 1/12/50 replay identically.
- Endless meta loop to 50: best 50, 8 milestones each paid once, Deep Walker, the save round-trips, death keeps the record, and the campaign curve and zones are untouched.
- Sanctum flood from the hero spawn: every station and every survivor can be walked to, and the gate opens to the street.
- **Gates proven to fail by breaking them**:
  - Disabling the pack guard in `js/sim/survivors.js` → 1 FAIL.
  - Removing the done-check in `questEvent` → 4 FAILs.
  - Both were restored; all pass.
- Note: removing `payQuest`'s own once-guard did *not* fail a test, because `questEvent` already skips done quests. That guard is belt and braces.

## Visual rounds
- Round 1 fixes:
  - The opening never started from the shot or reload path: the first frame after a heavy boot reports a negative dt, and that sent `t` below 0. Fixed by clamping dt.
  - Cloud puffs over the dark opening.
  - The street was fully lit during the "dark" opening.
  - HUD corner icons showed in cutscenes.
  - The tap plate let the tap through to the canvas.
- Round 2 fixes:
  - The rescue speech was queued behind scenery lines.
  - The plate tagline collided with the speaker name; reshot after the plate.
  - Phone pins overlapped.
  - Endless had no depth in the HUD.
- I clicked these for real through CDP:
  - Sanctum Endless pin → Folded Door panel → "Enter depth 1" lands in play with `zone.endless`, depth 1, and a run saved.
  - The Sanctum Quests button → quest list → People tab.

Shots, all in `docs/notes/shots/`:
- Opening: `story_opening_dark`, `_light`, `_voice`, `_after`
- Story moments: `story_arrival`, `story_rescue`, `story_rescue_pack`
- Quests: `story_quests`, `story_quests_click`, `story_people`
- Sanctum: `story_sanctum`, `story_sanctum_phone_landscape`, `story_sanctum_phone_portrait`
- Endless: `story_endless_door`, `story_endless_d1`, `story_endless_d12`
- Tap gate: `story_tapgate`

## Left open
- Endless difficulty past depth ~25 and the quest numbers have not been played by a human.
- An existing test was edited: `tools/secrets_test.mjs` line 81 now excludes the two new titles (deepWalker, goodCompany), because they unlock by other means.
- `docs/EVENTS.md` and `docs/HOOKS.md` are updated with the four survivor events, `zd` and `loadout.survivors`.
