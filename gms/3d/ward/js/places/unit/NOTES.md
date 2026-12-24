# The unit
A small modern mental health unit on a bright morning after rain, built like the station (see ../index.js). Tone: a good place. Warm timber, big windows, people who listen. Shut doors are ordinary doors that somebody opens.
- plan.js dimensions, layout.js what stands where, kinds.js, look.js light, art.js one printed sheet (1536 px), props_in.js / props_out.js things, shell.js building + sky, door.js front door, hens.js, folk.js people and small things to do, js/people/unit.js who they are and all lines.
- js/game/stay.js + after.js: the days there (never shown). Numbers: TUNE.after.unit. Hooks: `game.after.collect(folk)`, `game.after.visit({ day, folk })`, event `after` { what: 'day', phase, day }.
- No `skin`: the other world never opens here. When js/skins/magic/unit/index.js exists, add `skin:` in index.js like the station, and take CALM out of js/audio/sounds.js.
- Checks: `node tools/places/check_unit.mjs`, `node tools/game/test_after.mjs`, `node tools/game/test_unit.mjs` (needs Chrome), dev_unit.html.
- Quiet room and lawn things have huge hp on purpose.
