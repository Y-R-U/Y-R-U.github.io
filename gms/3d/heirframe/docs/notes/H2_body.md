# HEIRFRAME H2 — your body in the game (notes)

Resume file. Update every ~20 min. Commit only own paths, prefix "HEIRFRAME H2:", never push/rebase/stash/deploy.
Scratch: /private/tmp/claude-501/s/125481234388/scratchpad/h2
cdp: `~/.claude/bin/cdp start --port 9397 --max 3000 -- --use-angle=metal`; server http://localhost:8841/gms/3d/heirframe/

## Plan / checklist (commit order if short on time: 0a, 0b, 1, 4, 2, 3, 5)
- [x] 0a start-area edge: railing/barrier w/ collision near Story + Sandbox spawns (+ districts after leaving room)
- [x] 0b see-through: screen-anchored dither, smooth 150-250 ms fade, soft ellipse round the player; MSAA on/off; before/after frames
- [x] 1 js/actors/human.js (load+cache, applyState, re-seat joints, hide masks, materials, clips incl. lying idle, dispose); creator uses it
- [x] 4 body in room tiers 1-7 (lying idle+breathing), lazy, dispose on leave; wake beat; check both orientations
- [x] 2 Linkday body creator step (card, not modal) after name/pronouns; default school leaver; Randomise; Skip; saved in sandbox save; old saves seeded default
- [x] 3 Mirror in room terminal re-opens creator
- [x] 5 body drift (pure fn + node test), terminal line "Body: rested / pale / wasting"
- [x] perf: fps heaviest tier before/after (headless Metal); download size
- [x] Story check (0 console errors), node tools/sim/test.mjs
- [x] sheet docs/notes/H2_body.jpg; final report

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

## 2026-12-11 wrap-up
- 4 DONE: js/game/body.js createSandboxBody. Lazy import('../actors/human.js') on the first 'home' district load only
  (Story never loads it; Story imports only the tiny game/body.js + sim/body.js). One human reused across home rebuilds
  (tier previews / item buys), disposed on leaving home. lie_idle + breathe, eyes shut, shoes off in bed, laid by
  measuring head/feet bones -> head on ctx.homeBed.head. Stand-in sleeper shows until loaded (pop-in, never blocks).
  shadows:false (saves ~0.6 ms), skinGrade (0.78,0.93,1.06) because warm room lights + skin wrap-SSS went crimson.
  Wake beat: G.body.wake() on unlink / door / sleep: eyes open ~1.2-4.6 s + deeper breaths, then back under.
  On a first visit it plays once the body has loaded (~9 s headless cold).
- 2 DONE: ui.screen('body') card (screens.js, .hf-bodyc; portrait bottom sheet in portrait.css) with its own small
  WebGLRenderer preview (disposed + forceContextLoss on close). Tabs Body/Face/Skin/Hair/Clothes; underwear always
  on (normaliseState); no nude option. Randomise / Skip / Link up. Default = schoolLeaver seeded from name+save seed.
  Old saves: sb.body slot via sandboxDefaults; look seeded lazily on first room visit + a one-off toast pointing at Mirror.
- 3 DONE: room terminal head shows "Body: rested|pale|wasting" + Mirror button -> same card (Cancel/Done).
- Perf (headless Metal, vsync off, observatory, 915x412, high tier, dpr 1.75): no body 178 fps; body w/ shadows
  133 fps; body w/o shadows (shipped) 147 fps (~1.2 ms/frame; +11 calls, +27k tris). At 60 fps cap: 60 either way.
- Download on first room visit: 20 requests, 4.68 MB encoded (manifest, clips, body + worn item GLBs, textures).
- Story: from title, 0 console errors, no human assets fetched. node tools/sim/test.mjs: 44 passed.
- Known: long hair is posed for standing, so it fans out on the pillow; skirt reads stiff lying down; arms rest
  slightly off the mattress in lie_idle; wake beat is hard to see from the default room camera.
- Sheet: docs/notes/H2_body.jpg
