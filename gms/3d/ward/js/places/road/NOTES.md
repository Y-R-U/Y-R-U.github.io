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
- [x] step 3: the way in. Front door at home (`works`, last in `doors`), barred by `bars` in js/game/after.js until the save knows the park (`places.park`). A parent speaks of it on coming home from the park: event `street`, conditions `works:new` / `works:seen` in js/story/walks. Start picture, loading words. Test: tools/game/test_street.mjs door|loop|trips|old
- Memory: the second visit holds 2 textures more than the first (two pictures kept for good, the park does the same), then nothing is added. What stands in `U` before the light is made is the one `white` of bush/shading.js, never a new one
- [ ] not done: phone test, sounds of its own ('road' is not in PLACES of js/audio/sounds.js), 'road' in tools/start_files.mjs and FILES in index.html (only a faster start when the page is opened in the street)

## The candle and the lamp
- `lair` in index.js is all a place has to say for somebody who is away for a while after a fight: js/game/lair.js keeps the time (save: `lairs[id]`), veils the thing that stands there while he is away, shows the words at the candle. The keeper needs `stay(here, level)`, `levelOf(won)` and `candle { on, left, here }`. `__ward.game.lair.timer.set(seconds)` for tests.
- siglamp1: lamp or candle holder. blink.js: 3.2 s between flashes when there is long to wait, 0.55 s when not. greypuddle1 is invisible until it is hit.
