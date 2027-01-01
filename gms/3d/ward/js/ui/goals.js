// What the hero is working towards, for the book: a few goals in plain words, and the pages that say nothing yet.
import { SKILLS } from '../game/skills.js';
import { heroLevel } from '../game/level.js';
import { routeHint, SITE_LEVEL, DOCKS_LEVEL } from '../game/reach.js';
import { TUNE } from '../game/tuning.js';
import { DROPS, ITEMS } from '../game/bag.js';
import { NAMES } from '../mobs/names.js';
import { GUIDE, unlocks } from './guide.js';
import { MAGIC } from './magic.js';

const NEAR = 6;      // levels ahead from which a place becomes a goal
export const isOpen = (D, id) => !!D.pages?.[id];
export const sealedIn = D => SKILLS.filter(s => GUIDE[s.id].sealed && !isOpen(D, s.id));
// places that still wait for a character level
export function places(D, level) {
  return [
    ['station', 'Police station', TUNE.next.station], ['unit', 'Garden unit', TUNE.next.unit],
    ['site', 'Unfinished flats', SITE_LEVEL, 'foreman'], ['docks', 'Shipping docks', DOCKS_LEVEL, 'lord']
  ].filter(([to,, need, boss]) => !D.places?.[to] && !(boss && D.lairs?.[boss]?.won) && level < need)
    .map(([to, name, need]) => ({ to, name, need, hint: routeHint(D, to, level) }));
}
// -> [{ label, text, skill | level | nothing: where a tap leads }]
export function goals({ D, skills, will, record }) {
  const hero = Math.floor(heroLevel(skills.level) + 1e-6), out = [];
  const step = (name, now, need) => `${name} ${now} → ${need}`;
  const w = will.goal;
  if (w) out.push({ id: 'will', skill: 'will', label: step('Will', Math.min(skills.level('will'), w.level), w.level), text: w.text });
  const place = places(D, hero).find(p => p.need - hero <= NEAR);
  if (place) out.push({ id: 'place', level: true, label: step('Level', hero, place.need), text: place.name });
  // somebody he has faced and not beaten, and what is known to be worth having there
  const foe = Object.keys(DROPS).find(k => NAMES[k] && ITEMS[DROPS[k]].tier >= 2 && record.seen?.[k] && !record.kinds[k]);
  if (foe) out.push({ id: 'foe', label: NAMES[foe], text: `Win the ${ITEMS[DROPS[foe]].name}` });
  const next = SKILLS.filter(s => s.id !== 'will').map(s => ({ s, now: skills.level(s.id), u: unlocks(s.id).find(u => !u.stuck && u.level > skills.level(s.id)) }))
    .filter(o => o.u).sort((a, b) => (a.u.level - a.now) - (b.u.level - b.now)).slice(0, 3);
  for (const { s, now, u } of next) out.push({ id: s.id, skill: s.id, label: step(s.name, now, u.level), text: u.spell ? `${u.text}. ${MAGIC[u.spell][0]}` : u.text });
  const shut = sealedIn(D);
  if (shut.length) out.push({ id: 'sealed', label: 'Sealed pages', text: `${shut.map(s => s.name).join(', ')}. More levels will not open these` });
  return out;
}
