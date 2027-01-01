// node tools/game/test_goals.mjs: what the book says the hero is working towards. No browser
import { goals, sealedIn } from '../../js/ui/goals.js';
import { unlocks } from '../../js/ui/guide.js';
import { createSkills } from '../../js/game/skills.js';
import { TUNE } from '../../js/game/tuning.js';
let bad = 0; const ok = (t, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', t, v ? '' : x); if (!v) bad++; };
const L = TUNE.ladder, skills = createSkills(), all = l => ['striking', 'warding', 'embercraft', 'frostcraft', 'shaping', 'mending'].forEach(id => skills.set(id, l));
const D = {}, record = { kinds: {}, seen: {} }, will = { goal: null }, list = () => goals({ D, skills, will, record }), one = id => list().find(g => g.id === id);
ok('a new hero: three upgrades and the sealed line', list().length === 4 && !one('will') && !one('place'), JSON.stringify(list()));
ok('control over the switch comes in this order', L.read.level < L.stay.level && L.stay.level < L.call.level && L.call.level < L.hold.level);
ok('each is hinted at before it opens', L.glimpse.leave < L.stay.level && L.glimpse.call < L.call.level);
will.goal = { id: 'call', level: 6, text: 'x' }; skills.set('will', 4); ok('the next step of Will with the way there', one('will').label === 'Will 4 → 6', one('will').label);
all(13); ok('a place a few levels ahead', one('place')?.label === 'Level 13 → 18', JSON.stringify(one('place'))); all(11); ok('not one far ahead', one('place')?.text !== 'Unfinished flats');
record.seen.foreman = 1; ok('somebody met and not beaten', /Hard Hat/.test(one('foe')?.text), one('foe')?.text); record.kinds.foreman = 1; ok('gone once beaten', !one('foe'));
ok('ordinary creatures are no goal', (record.seen.mouse = 1) && !one('foe'), one('foe')?.text);
all(99); skills.set('will', 99); ok('no level opens a sealed page', sealedIn(D).length === 4 && !!one('sealed'));
ok('sealed pages say nothing and come last', ['will', 'mending', 'warding', 'embercraft'].every(id => { const l = unlocks(id); return l.at(-1).sealed && l.filter(u => u.sealed).every(u => u.text === 'These pages refuse to open'); }));
D.pages = { mending: 1 }; ok('the story does', !sealedIn(D).some(s => s.id === 'mending') && sealedIn(D).length === 3);
console.log(bad ? 'FAILED' : 'ALL PASSED'); process.exit(bad ? 1 : 0);
