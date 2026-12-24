# The tool and the spells of the magical world (dark look, 24 Dec 2026)
Rule from the owner: a standard RPG with a few crazy bits, never bright or cartoonish. The style is still called `'toon'` in code, because js/game asks for it by that name. The drawn, outlined version: ~/cc/backups/ward/ward-20261224-0547.tgz.
- `toolforms.js` shapes. Every part is one stiff piece: material, tier it appears at, how far it turns on its way out. `toolforms_real.js` is the old set of shapes and belongs to `toolreal.js` (end game), untouched.
- `tool.js` surface and mechanism: parts leave the grip in order of distance, slide up, spread, lock, hot for a moment (`uHot`). Lit by the same light as the creatures (`mbLight` of js/mobs/material.js) and by the two strongest spell lights. `SLIM` = how a form stands in an upright phone; the sword keeps to the right edge, above the buttons.
- `look.js` `dress(fx)` gives the pools of js/fx other surfaces and colours without touching js/fx, and returns the kit art.js draws with. Palette: last two numbers = how much it is light (added) or matter (covers), how much inner drawing shows. Nothing may stack up to white: puffs use `goo`, a grey mist.
- `art.js` recipes and movement. `defs.js` numbers, unchanged.
- Tests: tools/spells/test.mjs, contact sheets tools/spells/sheet.mjs, page dev_spells.html.
Weak: the shield is an even dome; spells of high level (thorn wall, blink, mend) were only checked on sheets, not in a fight.
