# The street over there
Banksia Street at night, given up. Nothing is built twice: the REAL houses, trees, road, trench, scaffold and things stay visible and are lit again by the moon through the real sun's shadow map. Brother of ../park; most files are its files over js/places/road.
- `world.js` light and colour (GLSL inside `twMagic`). `zAmb` = brightness in the shade, `zKey` = moon. Wet and moss on the road are in GROUND; past x 33, z -28 and z 20 everything goes to an outline in mist.
- `dress.js` hides real sky and blades, tells materials their part (`GROUND CROWN BARK THING`), and does the two crazy bits. `sky.js` dome, mist in trench and pit, night grass. `scenery.js` four camps (positions: js/places/road/camps.js), ribs behind the scaffold, roots in the pit, one lit window, `LAMPS`. `things.js` own form for one kind only: warnlight (5 of 8 burn, `LIT`).
Crazy bits, on purpose only these: the digger breathes, and lies with its head towards the hero whenever he has not been looking; the man on the works signs stands differently each time they have been out of sight.
Look: dev_road_magic.html (?world=real ?state=aftermath ?quality= ?mobs=1).
