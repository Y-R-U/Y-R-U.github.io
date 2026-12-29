// Creatures far too strong for the hero: who they are, how one can tell from afar, and what the hero says about it. Nobody is ever stopped. No three.js: Node can test it.
import { fit, heroLevel } from './level.js';
import { TUNE } from './tuning.js';
// spoken by the hero, as subtitles only
export const AHEAD = ['Whatever lives round here is a lot tougher than me. Careful now.', 'They look like they\'ve had lunch. I\'d rather not be pudding.', 'I could go over there. I could also go anywhere else.', 'Those are bigger than the last ones. I was only just good at the last ones.'];
export const AFTER = ['That lot were far too strong for me. I need to be careful round there.', 'I had a plan. They hadn\'t read it.', 'Note to self. Not those ones. Not yet.', 'I remember thinking, that\'s a big one. Then it stood up.'];
// m: { kind, level, x, z }   list: everybody who is about   hero: overall level
export function tooStrong(m, list, hero, T = TUNE.dire) {
  if (m.def?.boss || T.boss[m.kind]) return hero < (T.boss[m.kind] || 0) || m.level - fit(hero) >= T.over[0];
  const n = list.filter(q => q !== m && q.up !== false && Math.hypot(q.x - m.x, q.z - m.z) < T.near).length; return m.level - fit(hero) >= T.over[Math.min(n, T.over.length - 1)];
}
const camp = (place, m) => m.strong ? 'strong' : (TUNE.camps[place] || []).map(c => [c.id, Math.hypot(c.x - m.x, c.z - m.z)]).filter(c => c[1] < TUNE.camps.near).sort((a, b) => a[1] - b[1])[0]?.[0] || 'about';

// say(text, group, index)   free(): nobody else is talking
export function createDire({ save, skills, player, fight, say, free }) {
  const D = save.data, R = D.dire ||= { camps: {}, n: 0 }; let t = 0, seen = 0, big = 0, said = {}, place = null; const hero = () => heroLevel(skills.level);
  const near = m => Math.hypot(m.x - player.pos.x, m.z - player.pos.z);
  return {
    visit(id) { place = id; said = {}; seen = big = 0; },
    // whoever has just struck the hero down
    get beaten() { const f = fight(), l = f.mobs?.list || [], k = f.keeper; return l.some(m => m.dire && m.aware && near(m) < 12) || !!k?.rival && k.awake && tooStrong(k.mob, l, hero()); },
    warned(id = place) { const f = fight(), m = f.mobs?.list.filter(q => q.dire).sort((a, b) => near(a) - near(b))[0]; if (m) R.camps[id + ':' + camp(id, m)] = D.clock; },
    update(dt, on) {
      const f = fight(); if (!f.active || !f.mobs || (t += dt) < 0.25) return; const d = t; t = 0; const l = f.mobs.list;
      for (const m of l) if (!m.guest) m.dire ??= tooStrong(m, l, hero());      // settled once, when everybody has come: it does not change in the middle of a fight
      // a big one who is still asleep, once a visit: the first remark fits him
      const k = f.keeper; if (on && k?.solo && k.asleep && !said.keeper && near(k.mob) < TUNE.dire.see && D.clock - (R.camps[place + ':keeper'] ?? -1e9) >= TUNE.dire.every && tooStrong(k.mob, l, hero()) && free()) { if ((big += d) > 0.9) { said.keeper = 1; R.camps[place + ':keeper'] = D.clock; say(AHEAD[0], 'ahead', 0); } return; }
      const m = on && l.find(q => q.dire && !q.def.boss && q.up && q.state !== 'arrive' && near(q) < TUNE.dire.see && f.mobs.brain.nav.sees(player.pos.x, player.pos.z, q.x, q.z, r => !!r.tag && r.tag !== 'room')); if (!m) { seen = 0; return; }
      const id = place + ':' + camp(place, m); if (said[id] || D.clock - (R.camps[id] ?? -1e9) < TUNE.dire.every || (seen += d) < 0.9 || !free()) return;
      said[id] = 1; R.camps[id] = D.clock; const i = R.n++ % AHEAD.length; say(AHEAD[i], 'ahead', i);
    },
  };
}
