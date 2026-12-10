# HEIRFRAME H2 — your body in the game (notes)

Resume file. Update every ~20 min. Commit only own paths, prefix "HEIRFRAME H2:", never push/rebase/stash/deploy.
Scratch: /private/tmp/claude-501/s/125481234388/scratchpad/h2
cdp: `~/.claude/bin/cdp start --port 9397 --max 3000 -- --use-angle=metal`; server http://localhost:8841/gms/3d/heirframe/

## Plan / checklist (commit order if short on time: 0a, 0b, 1, 4, 2, 3, 5)
- [ ] 0a start-area edge: railing/barrier w/ collision near Story + Sandbox spawns (+ districts after leaving room)
- [ ] 0b see-through: screen-anchored dither, smooth 150-250 ms fade, soft ellipse round the player; MSAA on/off; before/after frames
- [ ] 1 js/actors/human.js (load+cache, applyState, re-seat joints, hide masks, materials, clips incl. lying idle, dispose); creator uses it
- [ ] 4 body in room tiers 1-7 (lying idle+breathing), lazy, dispose on leave; wake beat; check both orientations
- [ ] 2 Linkday body creator step (card, not modal) after name/pronouns; default school leaver; Randomise; Skip; saved in sandbox save; old saves seeded default
- [ ] 3 Mirror in room terminal re-opens creator
- [ ] 5 body drift (pure fn + node test), terminal line "Body: rested / pale / wasting"
- [ ] perf: fps heaviest tier before/after (headless Metal); download size
- [ ] Story check (0 console errors), node tools/sim/test.mjs
- [ ] sheet docs/notes/H2_body.jpg; final report

## Progress log
- 2026-12-11 start; read SANDBOX.md, MANAGER_STATE tail, H1-H1d notes.
