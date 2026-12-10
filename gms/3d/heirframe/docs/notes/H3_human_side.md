# HEIRFRAME H3 — the human side (notes)

Resume file. Update every ~20 min. Commit only own paths, prefix "HEIRFRAME H3:", never push/rebase/stash/deploy.
Scratch: /private/tmp/claude-501/s/125481234388/scratchpad/h3 (h2 scripts in ../h2)
cdp: `~/.claude/bin/cdp start --port 9399 --max 3000 -- --use-angle=metal`; server http://localhost:8841/gms/3d/heirframe/

## Plan / checklist (finish order if short: 0, 1, 2, 3, 4, 5)
- [x] 0a white tee brown blotches in H2 drift row: texture bleed vs hide-mask; fix if bug
- [x] 0b lying arms closer to sides, resting on mattress
- [ ] 0c (cheap) long hair lies better when lying
- [x] 1 docs/HUMANS.md bible: society, Lock-ins, Livers, telemetry tie-in, 6-8 named humans (preset JSON, voice, lines)
- [ ] 2 Get up as human: room action, unlink, stand in H2 body, walk/run w/ joystick, human camera, lie down to relink, drift slows walk
- [ ] 3 Hidden Liver meet-up (rooftop garden above Lullaby Rest): fade interior, 4-6 Liver NPCs (idle/talk/sit/dance, visemes), dialogue + relationship ticks, hint + unlock trigger
- [ ] 4 Activities reversing drift (meal, dance, stretch/garden): pure fn + node test, short animated beat, costs game time
- [ ] 5 Lock-in neighbour glimpse in Lullaby corridor/pod: gaunt, gown, breathing, 1-2 lines
- [ ] perf: uncapped fps headless Metal meet-up; bytes added
- [ ] Story: 0 console errors; node tools/sim/test.mjs green + new tests
- [ ] sheet docs/notes/H3_human_side.jpg (both orientations); final report

## Progress log
- 2026-12-11 start; read SANDBOX.md, MANAGER_STATE tail, H2 notes.
- 0a DONE (4e52c100): the H2 tee blotches were the midi SKIRT's waist poking through the tee when lying (hide-mask gap:
  separates/jackets have hide=0). Fix in human.js: runtime cover masks (bind-pose nearest-vertex, hem-aware, eroded one
  ring) hide body + lower-layer triangles under top/lower/outer, and tops/jackets puff 4/7 mm along the normal.
- 0b DONE: h.armAdd {z,x} layer on upperarms; body.js LIE_ARMS {z:0.12, x:0.2} = arms along the sides on the mattress.
- 0c: long01 hair lies acceptably in the rig at the new arm pose; no change.
- 1 DONE: docs/HUMANS.md, js/data/humans.js (8 presets + tiered lines, GARDEN_CAST), js/sim/humans.js + game_state
  humanState/Note/Read/Found/Talk/Act; test 'H3 human side' (45 pass).
- NEXT 2: js/game/humanside.js (get up / walk / lie down), districts hall + garden.
