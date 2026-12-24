// node tools/game/test_rules.mjs: skills, save and the hidden record, without a page
import { createSkills, levelFor, TABLE, SKILLS } from '../../js/game/skills.js';
import { createSave, upgrade } from '../../js/game/save.js';
import { createHarm } from '../../js/game/harm.js';
import { createSim, itemsFrom } from '../../js/twin/sim.js';
import { PLACEMENTS, ROOM } from '../../js/layout.js';
let fails = 0; const ok = (n, c, i = '') => { if (!c) fails++; console.log(c ? 'ok  ' : 'FAIL', n, i); };
ok('nine skills', SKILLS.length === 9); ok('curve', TABLE[2] === 83 && TABLE[99] === 13034431 && levelFor(82) === 1 && levelFor(83) === 2 && levelFor(2e8) === 99, [TABLE[2], TABLE[99]]);
const ups = [], s = createSkills({ striking: 80, warding: 'x', will: -4 }, (k, l, f) => ups.push([k.id, f, l])); s.gain('striking', 400); ok('levels are told once', ups.length === 1 && ups[0][2] > 2, ups); ok('bad numbers in a save are ignored', s.xp('warding') === 0 && s.xp('will') === 0); s.set('shaping', 55); ok('tier follows shaping', s.tier([1, 12, 30, 55, 80]) === 3); ok('save and back', JSON.stringify(createSkills(JSON.parse(JSON.stringify(s)))) === JSON.stringify(s));
const mem = {}, storage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }, removeItem: k => { delete mem[k]; } };
const sim = createSim({ items: itemsFrom(PLACEMENTS), room: ROOM }), harm = createHarm(); sim.on(e => { if (e.type === 'hit' || e.type === 'repair') harm.note(e, 1); });
sim.hit('armchair4', 999, { x: 1, z: 0 }, 'player'); const a = harm.of('ward'); ok('harm is noted with who would mind', a.owed > 0 && a.minds.nurse > 0, a); sim.hit('plant', 999, { x: 0, z: 1 }, 'story'); ok('but not what the story broke', harm.of('ward').owed === a.owed);
sim.repair('armchair4', 'player'); const b = harm.of('ward'); ok('putting it right counts', b.owed === 0 && b.done > 0 && b.total === a.total && b.minds.nurse < a.minds.nurse && b.minds.nurse > 0, b);
sim.hit('bins', 999, { x: 0, z: 1 }, 'player'); const c = harm.of('ward').minds.nurse; for (let i = 0; i < 1500; i++) sim.tick(1); ok('others tidy up in time', sim.get('bins').step === 0); ok('and remember it', harm.of('ward').minds.nurse === c && harm.of('ward').owed > 0);
const save = createSave({ storage }); save.data.place = 'ward'; save.data.clock = 50; sim.hit('plant', 999, { x: 0, z: 1 }, 'player'); save.store('ward').write(sim); const again = createSave({ storage }); again.data.clock = 80; ok('save round trip', again.store('ward').read().entities && !again.isNew && again.away('ward') === 30);
const old = JSON.stringify(sim); ok('a save from before places is kept', upgrade(JSON.parse(old)).places.ward.sim.entities !== undefined); for (const bad of [null, 'x', {}, { version: 9 }, { version: 2 }]) ok('odd save starts anew ' + JSON.stringify(bad), upgrade(bad).place === null);
console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
