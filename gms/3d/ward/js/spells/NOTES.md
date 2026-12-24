# The tool and the spells of the magical world (dark look, 24 Dec 2026)
Rule from the owner: a standard RPG with a few crazy bits, never bright or cartoonish. The style is still called `'toon'` in code, because js/game asks for it by that name. The drawn, outlined version: ~/cc/backups/ward/ward-20261224-0547.tgz.
- `toolforms.js` shapes. Every part is one stiff piece: material, tier it appears at, how far it turns on its way out. `toolforms_real.js` is the old set of shapes and belongs to `toolreal.js` (end game), untouched.
- `tool.js` surface and course of a change. `jelly.js` the soft body, its shader (`jlC`, also used by tool.js where steel has just set), the outlines, and the table of times: `CHANGE` (calm, seconds per form), `NEED` (fight 0.95 s, blow 0.55 s).
  - `uFront` = distance from the grip, 0..1 of the reach: nearer is firm, farther is jelly. It runs inwards (thing goes soft), the 56 rings flow from the outline they have NOW to the next, it runs outwards (thing sets). Nothing is faded over. Because a change always starts from the present rings and front, it can be turned round at any moment.
  - `tool.become(form, { need: 'calm' | 'fight' | 'blow' })` any time; asking for the same form with a shorter need hurries it up. `tool.set(form)` at once, `tool.settle()` ends a change at once (fight.js does on leaving the magical world). `tool.tell(what, { form, seconds })`: 'soft', 'firm', for the sound.
  - The lump has no firm state in this style. Outlines are measured from the geometry of toolforms.js, so a new form needs only a line in `CHANGE`.
  - Lit by `mbLight` of js/mobs/material.js and the two strongest spell lights. `SLIM` = how a form stands in an upright phone.
  - The 'real' style knows no jelly; it gets `uGrow` from the same front.
- `look.js` `dress(fx)` gives the pools of js/fx other surfaces and colours without touching js/fx, and returns the kit art.js draws with. Palette: last two numbers = how much it is light (added) or matter (covers), how much inner drawing shows. Nothing may stack up to white: puffs use `goo`, a grey mist.
- `art.js` recipes and movement. `defs.js` numbers, unchanged.
- fight.js decides: a new hero (nothing beaten yet) arrives with the lump; it becomes a sword when a creature is nearer than 4.5 m or at the first blow. Before the `tool` unlock it then stays a sword; after it, 6 s without a target make it a lump again. No form but lump and sword is asked for anywhere in the game yet; the others work and wait in dev_spells.html.
- Sound: `tool_soft` in js/audio/sounds.js; the firming note is `shielded` slowed down, because places are within 1 KB of the 6 MB limit of test_sound.mjs.
- Tests: tools/spells/test_change.mjs (times, turning round, draws, shaders, the first blow, the switch), tools/spells/test.mjs, contact sheets tools/spells/sheet.mjs, page dev_spells.html.
Weak: the shield is an even dome; spells of high level (thorn wall, blink, mend) were only checked on sheets, not in a fight.
