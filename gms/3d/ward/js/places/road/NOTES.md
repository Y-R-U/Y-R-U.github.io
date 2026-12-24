# Street works (loadPlace('road'), dev_road.html), Banksia Street
plan.js = land, trench, pit, solids, `THIN` (no three). layout.js = what stands where, trees, aftermath. camps.js = fires and creatures. kinds.js + props.js = breakable things. street.js = houses, fences, poles, how it goes on. works.js = shell with scaffold, hut, heaps, pipes, digger (`built.works.digger.top` turns). ground.js = surfaces told apart by position. art.js = signs, bricks, tiles, wire. cars.js, flora.js, light.js = the park's, over this land; keep alike.
- shading.js: own sky and ambient over the bush's patch. Kit materials are shared between places, so enter()/leave() swap them back; the park and the bush do not do that for each other.
- `MAP`: true place on the common map (origin = middle of the parents' house, metres, same compass). Banksia Street is the parents' own street 230 m further east; west end leads home.
- Check: `node tools/places/check_road.mjs`. Pictures: tools/places/shots.mjs with "dev_road.html?ui=0", port 9244.
- folk.js: two builders on their break, no words. Third works sign picture = `man`/`repaint(pose)` in art.js (own 256 px texture).
## State (2026-12-24)
- [x] step 1: reality, registered in js/places/index.js, two workers
- [x] step 2: js/skins/magic/road (NOTES there); fights at all four fires, tidying, thin place both ways and the door home tested in the real game with the numbers below put in by the test
- High, 390x844, 2736 looks each: reality at most 213k triangles / 68 calls, magical 288k / 86, without creatures and workers
- [ ] not done: phone test, sounds, start picture, landscape not looked at
For js/game/tuning.js: `thin.at.road` = `THIN` (plan.js), `camps.road` = `CAMPS` (camps.js), `meet.road` = { start: 2, each: 7, most: 4, order: [] }, `after.from.never.road` as for the park. Until then nobody can switch by himself here.
Way in: a door at home (front door, next to the park) with to: 'road', at: 'start'.
