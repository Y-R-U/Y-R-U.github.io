# HEIRFRAME H3 — the human side (notes)

Resume file. Update every ~20 min. Commit only own paths, prefix "HEIRFRAME H3:", never push/rebase/stash/deploy.
Scratch: /private/tmp/claude-501/s/125481234388/scratchpad/h3 (h2 scripts in ../h2)
cdp: `~/.claude/bin/cdp start --port 9399 --max 3000 -- --use-angle=metal`; server http://localhost:8841/gms/3d/heirframe/

## Plan / checklist (finish order if short: 0, 1, 2, 3, 4, 5)
- [x] 0a white tee brown blotches in H2 drift row: texture bleed vs hide-mask; fix if bug
- [x] 0b lying arms closer to sides, resting on mattress
- [x] 0c (cheap) long hair lies better when lying
- [x] 1 docs/HUMANS.md bible: society, Lock-ins, Livers, telemetry tie-in, 6-8 named humans (preset JSON, voice, lines)
- [x] 2 Get up as human: room action, unlink, stand in H2 body, walk/run w/ joystick, human camera, lie down to relink, drift slows walk
- [x] 3 Hidden Liver meet-up (rooftop garden above Lullaby Rest): fade interior, 4-6 Liver NPCs (idle/talk/sit/dance, visemes), dialogue + relationship ticks, hint + unlock trigger
- [x] 4 Activities reversing drift (meal, dance, stretch/garden): pure fn + node test, short animated beat, costs game time
- [x] 5 Lock-in neighbour glimpse in Lullaby corridor/pod: gaunt, gown, breathing, 1-2 lines
- [x] perf: uncapped fps headless Metal meet-up; bytes added
- [x] Story: 0 console errors; node tools/sim/test.mjs green + new tests
- [x] sheet docs/notes/H3_human_side.jpg (both orientations); final report

## Progress log
- 2026-12-11 start; read SANDBOX.md, MANAGER_STATE tail, H2 notes.
- 0a DONE (4e52c100): the H2 tee blotches were the midi SKIRT's waist poking through the tee when lying (hide-mask gap:
  separates/jackets have hide=0). Fix in human.js: runtime cover masks (bind-pose nearest-vertex, hem-aware, eroded one
  ring) hide body + lower-layer triangles under top/lower/outer, and tops/jackets puff 4/7 mm along the normal.
- 0b DONE: h.armAdd {z,x} layer on upperarms; body.js LIE_ARMS {z:0.12, x:0.2} = arms along the sides on the mattress.
- 0c: long01 hair lies acceptably in the rig at the new arm pose; no change.
- 1 DONE: docs/HUMANS.md, js/data/humans.js (8 presets + tiered lines, GARDEN_CAST), js/sim/humans.js + game_state
  humanState/Note/Read/Found/Talk/Act; test 'H3 human side' (45 pass).
- 2–5 DONE (8c56adc7 + follow-up): js/game/humanside.js (G.human) + js/world/humanplaces.js (districts 'hall', 'garden').
  Bed 'getup' interactable → fade, body.js takeHuman() hands the H2 human to the player controller (actorFor: walk/run/
  idle from stick speed), frame parked on the cradle; speedMult (2.6/4.6)·(1−0.45·drift); combat/attack/skill/dodge/kit
  off + .hf-humanside hides the buttons. Bed or 'getup' again → lieDown → returnHuman() (lie_idle + LIE_ARMS).
  Door (as human) → corridor; Pell's 2209 half open (cell + rig bed, Pell laid with layHuman, yaw +π/2 — −π/2 put
  him into the wall); h_pell = fixed-cam lerp into the doorway + dialogue + optional knock lines. ROOF door locked until
  the note is read (note from day 4 or chip end, under your door). Glasshouse: 5 Livers (2 by day), talk = tierLine +
  visemes (anim.talk/text) + tie toast; activities meal/dance/garden/stretch (stretch also in your room) = clip beat,
  sim.humanAct, toast with drift before→after.
- Gotcha: CDP Runtime.evaluate `const V=...` twice in a page = SyntaxError redeclare, silently no-op; wrap in { }.
- perf garden evening (5 NPCs, 915x412 DPR1.75 high): capped 60 flat; uncapped Metal ~128 avg (NPCs hidden ~180);
  NPC hair sheen off, low tier caps the cast at 3. No new asset files (all H2 assets reused); code +56 kB.
- low tier (?q=low, 3 NPCs, DPR1): uncapped ~200 fps (NPCs hidden ~290). Story from title: 0 console errors, G.human null.
- Sheet docs/notes/H3_human_side.jpg (landscape row x2 + portrait row). Pell cam framing fixed per orientation.
