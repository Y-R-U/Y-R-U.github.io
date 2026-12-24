# Bush walk (loadPlace('bush'), dev_bush.html)
plan.js = land (heights, paths, creek, edge, regions, solids), no three. layout.js = what stands where. kinds.js + props.js = breakable things. shading.js + light.js = own outdoor light (one sun map, nothing baked).
flora.js = trees and undergrowth with own instancing (iA, iB), refilled as the camera moves. land.js = ground, water, stone, timber, sky. air.js = beams, dust, falling leaves, birds. art.js = painted textures. dev.js = page script.
Animals: js/wildlife (flesh.js grows a skinned body from volumes; bear.js; small.js).
- Heights: twin objects get a position.set() that adds groundAt (index.js buildProp). Player and camera are lifted in dev.js, marked HEIGHT; js/engine needs the same.
- Leaf edges write partial alpha: the canvas needs a black CSS background (set in build()).
- Check: `node tools/places/check_bush.mjs`. Pictures: tools/places/shots.mjs with "dev_bush.html?ui=0".
State 2026-12-23: all built and checked on the Mac. Not done: magical skin, mobs, sounds, joining the game, phone measurement.
