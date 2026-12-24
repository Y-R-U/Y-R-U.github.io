# Police station and consequences: working notes
Owner: station agent. Newest at the bottom.
- Plan: plan.js (rooms, walls, openings), layout.js (what stands where), kinds.js, props_*.js, shell.js, look.js, art.js, index.js, folk.js (officers + cell door). Page: dev_station.html. Test: tools/places/check_station.mjs.
- Then js/people/officers.js, js/game/after.js (+ TUNE.after), tests in tools/game/test_after*.mjs.
- 20:40 Station stands and looks right in dev_station.html (105k triangles, 76 calls). Cell door = door.js, not a breakable thing. Next: officers.js + folk.js, game/after.js, main.js wiring, tests.
- after.js rules: harm of one episode is weighed after a pause (tidying in it counts); judge() is pure; numbers in TUNE.after; release from the cell = ease from calm + talk + help. Save: data.after.
- 21:20 Done: officers, folk, consequences, sounds, start pictures and files, tests. Consequences begin after `story.walks.done.morning`; `?after=1` forces them on without the story, `?after=0` off.
- Way out: tune.after.out. Peace alone also opens, after about eight to ten minutes (nobody can get stuck).
- Tests: check_station.mjs, test_after.mjs (Node), test_station.mjs small|yard|large|cell|reload|old|story|cost.
- Open: no `skin` (no other world, so no training in the cell yet), no voices, park still loads all its voices at once.
