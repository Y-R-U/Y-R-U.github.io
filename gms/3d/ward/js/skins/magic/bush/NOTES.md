# The bush walk over there (rebuilt 2026-12-24)
Same wood, last of the night. Nothing of the vegetation is built twice: the REAL trees, ferns, ground, stones and timber stay visible and are lit again by the moon. That is why it is the same place, why a switch costs next to nothing, and why it needs little memory. The first, colourful version is in ~/cc/backups/ward/.

- `world.js` all light and colour (GLSL inside `twMagic`): moon through the real sun's shadow map (`moon.js`), mist deepest at the creek, wet ground, moss, lamps from a baked map. Overall brightness in the shade: `zAmb`. Paths must stay the lightest thing on the ground.
- `dress.js` hides only real air, water and sky, tells every real material its part (`GROUND STONE BRIDGE BARK CROWN THING`), builds shaders ahead, lets the bridge breathe once per visit. No grass within 0.85 m of a fire.
- `scenery.js` what is only there: sleeping face (grown out of the measured trunk of the old gum), four camps (`CAMPS`: gully, grove, ford, upper), shelf fungi, ring slabs, bones at the den, lit window at home, `LAMPS`. Nothing of it stops the feet.
- `sky.js` dome with the same moon as over the garden, valley, the hill that walks (one light), shafts, specks, eyes (gone when looked at or nearer than 5 m), creek.
- `things.js` own forms for six man-made things only: mapboard, infoboard, trailsign, parkbin, trackgate, bollard. A kind without a form here shows its real one, in all damage steps.
- `skin.js` ring and home of the bear, `mobLight`. `kit.js` and `thin.js` are also used by park, unit and station: keep their exports.

Crazy bits, on purpose only these: the face, the bridge's one breath, the hill that walks, the ring that rises for the bear.
Tests: tools/game/test_bush.mjs, test_keeper.mjs. Look: dev_bush_magic.html (?world=real ?state=aftermath ?quality= ?bear=0 ?mobs=1).
High, 390x844, 288 looks along the track: at most 273k triangles, 79 calls without creatures. Bear 11.8k triangles, 2 calls. Never measured on a phone.
