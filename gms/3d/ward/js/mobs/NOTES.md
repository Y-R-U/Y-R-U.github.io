# Creatures: the dark look (24 Dec 2026)
Rule from the owner: standard RPG, a few crazy bits, never cartoonish or bright. Names, numbers, timing and marks are as before; only looks and poses changed.
- Shapes: `tools/mobs/{mouse,rat,thorn,king}.mjs`, then `node tools/mobs/bake.mjs <kind>`. `c.zoom(k, o, t)` also moves (t): the heads hang low through it. Toes vanish if the edge length there is over about twice their radius.
- `c.gone`: names of things earlier versions wore, kept empty so that a page still open does not fail.
- Colours: `LOOKS` in data.js. Dark, but not under about #44: the shader adds dirt and wet clots on top.
- `material.js`: `mbNight` 0 indoors, 1 the home (moon only past z = -1), 2 moon everywhere, taken by itself when a place's key light is cold (blue > red), as in the bush. Creatures always have an edge of light, indoors a weaker one.
- Moves: idle names and lengths are read by the brain, keep them. `heavy` (actors.js) = how much shoulders and head work in the walk. Thornling: `LOW` is its crouch.
- The Grill King's jokes are in what he does (moves_king.js), not in what he wears.
- Bear: nest between broken antler and moss (model.js), for his line "Careful, somebody lives there".
- Contact sheets: `tools/mobs/view.html?kind=rat&do=wait,bite&n=6&cam=q,front&light=bush`.

## The Foreman (foreman/)
- data.js: every number and line; brain.js: Node can play it alone (`node js/mobs/foreman/brain.js`); model.js + material.js: his body and one mesh with the pieces of his yard (puddles, walls, lumps, cones, wax, flame), one bone each, placed in view.js; index.js: marks on the ground, dust, blows.
- The opening: his run goes blindly through wet concrete. The lane on the ground turns gold when it does; he is stuck for 5 s and blows count 1.45 times. Before he breaks out a ring shows how far the pieces fly.
- `boss.as` tells js/game/rival.js what differs from the emperor (button, camera, extra experience).
