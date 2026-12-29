// Everybody of the game, made as the game makes them (without belongings that need a place).
import './node.mjs'; import fs from 'node:fs';
export const { makePerson, CAST, LOOKS } = await import('../../js/people/index.js');
const { FAMILY, belongings } = await import('../../js/people/family.js'), { OFFICERS } = await import('../../js/people/officers.js'), { AMBULANCE } = await import('../../js/people/crew.js'), { WALKERS } = await import('../../js/people/walkers.js'), { STRANGER } = await import('../../js/people/stranger.js'), { PEOPLE } = await import('../../js/people/unit.js'), { GARDENER, dress } = await import('../../js/people/gardener.js');
export const { pack } = await import('../../js/people/blend/pack.js');
// people who are written down inside a place or a chapter
const read = (file, name) => { const s = fs.readFileSync(new URL('../../js/' + file, import.meta.url), 'utf8'), i = s.indexOf(`const ${name} = `) + name.length + 9, open = s[i], shut = { '[': ']', '{': '}' }[open]; let n = 0, j = i, str = null; do { const c = s[j++]; if (str) { if (c === '\\') j++; else if (c === str) str = null; } else if (`'"\``.includes(c)) str = c; else if (c === open) n++; else if (c === shut) n--; } while (n); return new Function('wear', 'S', 'return ' + s.slice(i, j))(null, Math.PI / 2); };
const CREW = read('places/road/folk.js', 'CREW'), SITE = read('places/site/folk.js', 'CREW'), NIGHT = read('story/nights/index.js', 'NIGHT'), PASSERS = read('world/passers.js', 'PASSERS');
export const SOFT = [...FAMILY, ...Object.entries(NIGHT).map(([id, w]) => { const d = FAMILY.find(f => f.id === id); return { ...d, id: id + '_night', label: d.label + ', coat', who: { ...d.who, ...w } }; }), ...OFFICERS, ...AMBULANCE, ...WALKERS, STRANGER, ...PEOPLE, ...CREW, ...SITE];
const heroes = Object.entries(LOOKS).flatMap(([k, who]) => ['patient', 'casual', 'coat'].map(outfit => ({ id: (k === 'man' ? 'hero' : 'heroine') + (outfit === 'patient' ? '' : '_' + outfit), label: `Hero (${k}${outfit === 'patient' ? '' : ', ' + outfit})`, who: { ...who, outfit, quality: 'high' } })));
export const ALL = [...CAST, ...SOFT, ...PASSERS, GARDENER, ...heroes], ageOf = d => d.id === 'gardener' ? [-0.12] : SOFT.includes(d) ? d.who.age === 'old' ? [-d.young] : [-0.22 * d.young, 0.042] : null;
export async function make(id, more = {}) { const d = ALL.find(c => c.id === id), { person } = await makePerson('blend', { ...d.who, quality: 'high', ...more }, false, d.dress), a = ageOf(d); if (a) await (await person.faced()).age(...a); return person; }
// what somebody has on, put on as the game does it: after attach()
export const { belongingsOf, wornAsMade } = await import('../../js/people/lite.js');
export function clothe(d, p) { if (d.id === 'gardener') dress(p, []); else if (d.wear) d.wear(p); else if (SOFT.includes(d)) belongings(d.id, p); }
