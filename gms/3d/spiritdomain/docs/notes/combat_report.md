# Lane 2, combat: report

Playable start to finish in the browser at desktop, 844x390 and 390x844. Pure sim tested in node. Not committed.

## What is in
- Sim (`js/sim`, pure, 60 Hz, deterministic): combo, dash with i-frames, mouse aim or auto-aim, hit-stop, crits,
  5 statuses, projectiles, pickups with magnet, 7 weapon patterns (sword only obtained), 6 anomalies + Scrap,
  3 elites, Bailiff (mini) and 3-phase Landlord, 47 boons + 12 fusions, 4 skills, spawn director, Dread,
  stat pipeline (`docs/HOOKS.md`), in-memory meta with death and Soul Anchor rules.
- Render: anomaly bodies (408-832 triangles), telegraphs, damage numbers, dissolves, boss camera and plates.
- UI (`js/ui`, `css/ui.css`, `assets/spirit.ttf`): pixel-art HUD, orb that is the EXPAND button, boon cards,
  pause, help, settings, skills, death, completion, title over the live street. Touch: joystick, big attack,
  dash, two skills, permanent EXPAND orb that shows its fill and glows when ready; side swap mirrors all of it.
- Aaron's controls: Space attack (hold), E expand, Shift dash, mouse aims and clicks.
- Aaron's hero look: short black hair under a black hood with a lit fabric lip, black cloak with three glint
  variants cycled every 0.9 s, cool rim on his edge texel and a cool outline in the Murk (`shaders.js`, `hero.js`).

## Measured
`node tools/test.mjs`: all pass. Sabotaging `keen`, `hearth` or `leech` makes the boon gate fail by name.

Bot, 60 seeds not used for tuning (`node tools/bot.mjs --from 101 --n 60 --mode X`):

| mode | result |
|---|---|
| player | 55/60 wins, median 6:30 (5:03-7:39); after the render-side sim fixes, 26/30, median 6:35 |
| still | 0/60, dead at 0:15 |
| swing in place | 0/60, dead at 0:39 (Dread) |
| kite, runner | 0/60, dead at 1:03 (Dread 49, Anomaly 11) |

Stage seconds about 27/45/55/59/57/55, boss about 60 s, level 15-16, 12 boons.

Browser, Apple GPU via ANGLE Metal, `?shot=crowd&n=120&live=1`, 116 alive and fighting:
desktop 1920x1080 q=high 60 fps (vsync), 2.1 ms CPU/frame, 29 draw calls, 255k triangles;
390x844x3 q=med 59 fps, 2.3 ms, 26 calls, 248k. **This is a desktop GPU; no real phone was measured.**

## Fixed in the browser pass
- main.js used `acc` before declaring it (no boot).
- Bosses never decayed their hit flash: a Bailiff under attack was a solid white block.
- Stacked damage numbers overlapped into mush; hits on one target now merge.
- Touch EXPAND orb was offscreen (`#orb` relative beat the touch rule).
- HUD class `.boons` matched `#scr.boons`, squashing the boon picker to 260 px.
- Dash afterimages froze on the hero whenever the game paused.
- Skill pulse / blast / level-up lights blew the floor out round the hero; toned down.
- Portrait: boss name plate collided with the buttons; objective line collided with boon icons.
- Stage 0 clouds by the cinema: capped near strong local light; they stay warm cream, no flat white.

## Weak or unverified
- 40+ on screen: fights read; at ~120 piled on the player, the hero is buried and only a small gold arrow
  above him marks where he is. Bodies south of him cover him. Needs an occluded-hero silhouette.
- Landlord death and the win screen in a real run are not screenshotted (sim test and bot cover them).
- Hood peak reads a little like a topknot from behind at play size; glints are subtle to invisible at 1x.
- No real phone, no touch input driven in the browser (layout checked by screenshots only).
- Soul Anchor cap of 3 is not enforced. Landlord triangle count not measured separately.
- Skill icons in their slots read dark while cooling down; fine, but low contrast.

## Shots
`docs/notes/shots/combat_*.png`: title, crowd, perf120 (+p phone), bail_desk/land/port, boss0-2, hmurk, hlit,
anim (pose sheet), cloud0, ui_* (boons in three layouts, pause, help, settings, dead, won, phone HUDs).
Staged by `?shot=crowd|bestiary|bailiff|boss|ui` in `js/shots.js` (see its header for `at`, `n`, `phase`, `ui`).
