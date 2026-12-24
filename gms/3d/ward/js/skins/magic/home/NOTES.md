# Magical home and yard: the dark look (24 Dec 2026)
Rule from the owner: a standard RPG region with a few crazy bits, never bright or cartoonish all over. Danger and beauty first, jokes second.
The old bright look: ~/cc/backups/ward/ward-20261224-0425.tgz.

## Where things are decided
- `world.js`: light, haze, sky, walls, floors, ground. `hOld` greys every colour of a form, `hMossy` the moss, `hLight` holds the exposure (yard and rooms apart), `hHaze` the mist. One moon, `MOONDIR`, the same direction as the sun in reality.
- `light.js`: lamps. `grass.js`: short in the middle so that small creatures stay visible, tall along the edges.
- `kit.js`: shared shapes. `eye()` and `maw()` draw nothing without `live: true`. `button()` is a plate when large and a stud when small, `mouse()` a rat's head, `paw()` four claw marks; `cage()` iron lantern, `cranium()` skull.
- `dress.js` `haunt`: cloth with mode 10 hangs still in the middle of the view and writhes at its edges (the banners).
- `building.js`: `garland()` draws webs, `paperFlower()` dead ivy, `wax()` a heap of tarnished things at the foot of the wall for odd seeds.
- `js/mobs/material.js` `mbNight` (only the light called `keeper`, which `dress.js` puts on while this skin is drawn; station and unit still use `home`): moonlight and a silver edge past z = -1, candle light indoors, duller fur.
- Colours near blue in an eye (b > 1.9 r) keep the old open eye: Grout.

## Kept crazy, on purpose
Grout; the frost giant (fridge) and the furnace toad (cooker); the Grill King; what lives in the wardrobe; the black glass (television) in which somebody in a hood turns up; the log bench and one river stone that have an eye; eyes in a few wall holes and thickets; the watchman in the hut's window.

## Weak
Thickets are leaves on a dark core and look plain from straight above. Several indoor things still have the old shapes under new colours (pincushion stool, cutlery, desk, shoe rack, coats, laundry). Creatures still wear hats and aprons (js/mobs/data.js).
