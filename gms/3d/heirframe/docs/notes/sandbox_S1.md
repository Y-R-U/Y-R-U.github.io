# Sandbox S1 — checkpoint

## DONE
- Title: Story/Sandbox segmented toggle (`.ti-mode`), Continue/New per mode, last mode remembered in `heirframe.mode` (`?mode=sandbox` preselects; `?auto` forces story). Sandbox actions resolve as `sandbox:new|continue`.
- Sim (`js/sim/game_state.js`): `newState(seed, {mode:'sandbox', name, pronouns, storyClear})` → `S.mode`, `S.sandbox {pronouns, nightsPrepaid:7, storyClear, linkday}`, 500 cr purse, base frame = rental R-1 with `base:true` (no shift fee, no surcharge). `save()` defaults to slot `sandbox` in sandbox. No story card, no renewal tick, no echo clues. Districts unlock by DESIGN §8 levels (`districtLock`, `syncSandboxDistricts`, `setStoryClear`); hullside/meridian/helm/landfall restricted by Concord unless the Story save has the `finale` flag.
- Runtime (`js/game/game.js`): title flow per slot, `linkdayStart()` (screens `linkday` card: name + he/she/they), bark filter (`audio.setBarkFilter`) mutes HIRA + story PA lines, codex hidden (`body.hf-mode-sandbox`), T10 echo twist out of scope, Rook sandbox rumours, export/import by slot.
- `js/game/districts.js`: relay note (next level unlock + Concord), passage/travel lock text, Stacks hostel door to Pod 4471 blocked in sandbox (S2 builds the capsule home).
- Labels: HUD chip "Owned", Warehouse "Base" / "Base frame · no tiers".
- Node test added to tools/sim/test.mjs (Sandbox: ...). 32/32 green.

- Verified headless (CDP, metal): title both modes, Linkday card, free play, board (0 story cards), warehouse, at 915x412 and 412x915; Story New Game still runs the intro cards + HIRA beats; Sandbox Continue remembered; Story save key untouched; relay note text; 0 JS errors. Full test.mjs 32/32, cloudsync.mjs 19/19.

## NEXT (for S2+ / manager)
- Stacks hostel door to Pod 4471 shows "Your capsule opens in a later update" in Sandbox: S2 replaces it with the capsule home.
- Base frame still uses the rental robot model (HIRE decal on the warehouse figure / 3D model). A cosmetic pass (salon/paint) could drop the decal.
- Twist-choice dialogues still speak as Mara Quill (the fixer at the board). No story text, but the manager may want a neutral fixer in Sandbox.
- Legacy/Succession ("Pass the Frame" to an heir) is still reachable at Legacy 20+ in Sandbox; decide later.
- Story-finished unlock keeps the DESIGN §8 level gates (Hullside 34, Meridian 36, Helm 45, Landfall 50).
