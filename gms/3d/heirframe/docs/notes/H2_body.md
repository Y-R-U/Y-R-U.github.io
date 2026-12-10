# HEIRFRAME H2 — your body in the game (notes)

Resume file. Update every ~20 min. Commit only own paths, prefix "HEIRFRAME H2:", never push/rebase/stash/deploy.
Scratch: /private/tmp/claude-501/s/125481234388/scratchpad/h2
cdp: `~/.claude/bin/cdp start --port 9397 --max 3000 -- --use-angle=metal`; server http://localhost:8841/gms/3d/heirframe/

## Plan / checklist (commit order if short on time: 0a, 0b, 1, 4, 2, 3, 5)
- [x] 0a start-area edge: railing/barrier w/ collision near Story + Sandbox spawns (+ districts after leaving room)
- [x] 0b see-through: screen-anchored dither, smooth 150-250 ms fade, soft ellipse round the player; MSAA on/off; before/after frames
- [x] 1 js/actors/human.js (load+cache, applyState, re-seat joints, hide masks, materials, clips incl. lying idle, dispose); creator uses it
- [ ] 4 body in room tiers 1-7 (lying idle+breathing), lazy, dispose on leave; wake beat; check both orientations
- [ ] 2 Linkday body creator step (card, not modal) after name/pronouns; default school leaver; Randomise; Skip; saved in sandbox save; old saves seeded default
- [ ] 3 Mirror in room terminal re-opens creator
- [ ] 5 body drift (pure fn + node test), terminal line "Body: rested / pale / wasting"
- [ ] perf: fps heaviest tier before/after (headless Metal); download size
- [ ] Story check (0 console errors), node tools/sim/test.mjs
- [ ] sheet docs/notes/H2_body.jpg; final report

## Progress log
- 2026-12-11 start; read SANDBOX.md, MANAGER_STATE tail, H1-H1d notes.
- 0a DONE (512c84fe): drop scan (groundAt jumps between unblocked cells) + raycast void scan round every district's
  spawn points: the only walk-off was the Aurum terrace's open WEST end (x=-50, z 52-80) into the void. Story spawn (0,24)
  and Sandbox relay spawn (27.5,34.5) both have the terrace stairs/wall behind them. Fix in plaza.js buildTerrace: stone
  fascia + gold band + glass railing + col.custom. Helm dais 1.2 m step left (intended, Story late).
- 0b DONE: FADE_GLSL now = soft screen-space ellipse round the player's projected body (uFadeVP/uFadeS), only fragments
  nearer than the player (uFadeD-0.8..1.6) and above feet+0.2..0.55 (stairs/floor never cut), x eased uFadeK (tau 70 ms
  ~= 200 ms), same Bayer gl_FragCoord dither / A2C path. Benches beside the player no longer vanish. Strips:
  h2/bt_strip.jpg (before), at_strip (after high MSAA), am_strip (med no MSAA), ap_strip (portrait). fps 60/60 (vsync).
  Scripts in h2/: start.mjs, views.mjs, dview.mjs, walk.mjs, fps.mjs, strip.py.
- 1 DONE: js/actors/human.js = createHuman({base,fx,keyView,props,shadows,a2c,breathe}) -> h.object (place it),
  h.apply(json) (serialised, normaliseState fills old/partial looks, underwear minimum), h.play(clip), h.update(dt),
  h.headY(), h.face.open (<1 = eyes shut), h.breathe (chest-rise layer), h.dispose({textures}). Exports blankState,
  randomState (creator randomiser), schoolLeaver (Linkday default), lookBytes, palettes, releaseHumanCache. Bytes cached
  per URL (fetch -> loader.parse), textures cached; atOrigin detaches the inner root so any parent transform is fine.
  Creator rewired onto it: before/after shots pixel-identical (h2/cc_before*/cc_after*). window.__human() added.
- 5 (sim part) DONE: js/sim/body.js driftStep/driftLabel/driftLook (pure); DRIFT_DAYS 25 fully linked -> 1, rest x3
  (steady at 18 h linked/day). game_state: sb.body {look, drift} default, tick (home = rest), unlink travel + sleep = rest,
  sim.bodyState()/setBodyLook(). Test 'H2 body drift' in tools/sim/test.mjs (44 pass).
- 4 IN PROGRESS: capsule.js now builds the sleeper stand-in (pillow/head/hair/blanket) as separate meshes in
  ctx.homeBed.sleeper + hidden ctx.homeBed.props (flat pillow, folded blanket); ctx.homeBed = {x,y(mattress top),z,head,len}.
  NEXT: js/game/body.js (lazy import human.js on 'home' district, lie_idle + breathe, eyes shut, wake beat, dispose
  on leave), wire in game.js next to createSandboxHome.
