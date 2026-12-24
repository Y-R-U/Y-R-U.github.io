# The magical park (rebuilt 2026-12-24)
Jubilee Park at night, long given up. Nothing of it is built twice: the REAL trees, lawn, paths, hedges, bandstand, street and things stay visible and are lit again by the moon through the real sun's shadow map. Brother of ../bush; the carnival version is in ~/cc/backups/ward/ (last: see the newest tgz before 2026-12-24 evening).

- `world.js` light and colour (GLSL inside `twMagic`). `zAmb` = brightness in the shade, `zKey` = moon. Paths are told from grass by their colour (redder than green) and stay the lightest thing on the ground. Bright paint turns to rust (`Z_THING`), everything past z 27.75 (the street) goes to an outline in mist.
- `dress.js` hides real sky, pond, fountain water and blades, tells each real material its part (`GROUND CROWN BARK HEDGE THING`), builds shaders ahead, follows the Emperor: candles burn while he is off his throne (`court(0|1)` overrides).
- `sky.js` dome, pond, mist, dry basin, night grass. `glow.js` lamp map. `moon.js` = the real sun map, also exported as `SHADE`.
- `scenery.js` `CAMPS` (nook -17.5,-20.5; pines -28.5,9.6; play 23.5,22.0; hedge 22.5,-4.4; also `skin.camps`), candles, bandstand lantern, one lit window. Nothing stops the feet.
- `things.js` own forms for four kinds only: parklamp (8 of 14 burn, `LIT`), litterbin, parksign, swings. A kind without a form shows its real one, in all damage steps.

Crazy bits, on purpose only these: the Emperor and his court; the swing that goes by itself and nearly stops when looked at (mode 5, `SWING`); the pale thing under the jetty, round once in 84 s, one eye open as it passes.
Emperor: js/mobs/ibis. Old and torn: `AGED` in model.js, holes in feathers and bags in material.js. `courtier(true)`, the ibis in reality, keeps its colours. Further than 9 m from the hero he does not ask for a sharp shadow (view.js), because js/places/park/light.js would take the hero's away.
Tests: tools/game/test_park.mjs, test_emperor.mjs, tools/places/check_park.mjs. Look: dev_park_magic.html (?world=real ?state=aftermath ?quality= ?boss=0 ?mobs=1).
High, 390x844, 1008 looks along all paths: at most 283k triangles, 78 calls without creatures. Never measured on a phone.
