# Town park (loadPlace('park'), dev_park.html) — real world only
plan.js = land, pond, paths, beds, maze, regions, solids (no three). layout.js = what stands where, trees, aftermath. kinds.js = how things break (some borrowed from home).
shading.js = evening version of bush/shading.js (it wraps that patch and swaps the sky and ambient functions). light.js = sun map. art.js = painted textures. flora.js = trees, grass. ground.js = land, water, structures. street.js = beyond the railings. props.js = breakable things. life.js = ducks, ibises, petals, walker. people/gardener.js = the gardener.
Check: `node tools/places/check_park.mjs`. Pictures: `node tools/places/shots.mjs "dev_park.html?ui=0" <out> 844x390 9242 name '{x,z,yaw,pitch,view}'`.
## State
- [x] plan, layout, kinds, check script
- [x] shading, light, art, ground, flora, works, street, props: all on screen (dev_park.html). Tuning by screenshots.
- [x] gardener (js/people/gardener.js), life.js (ducks, ibises, walker, petals), dev buttons
- [x] aftermath, gardener's actions, portrait, third person, leaving, all-spawn budget (max 298k triangles / 95 calls on High), pictures
- [x] joined to the game: doors, folk.js, sounds, start pictures (tools/game/test_park.mjs)
- [x] magical twin and the Emperor joined
- [ ] not done: phone test

Gardener: `createGardener({ scene, camera, surface, world, player, twin, adopt, quality, labels, turn, prepare, warm })`; save `warm`; set `onLine(text, kind)` to show lines in the game's own speech box.
Life: `await createParkLife({ scene, world, lighting, paint, quality, turn })`, `update(dt, { x, z, loud }, camera)`.
