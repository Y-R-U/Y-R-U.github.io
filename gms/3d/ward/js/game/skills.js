// The nine skills. Experience comes from use; all share one curve, levels 1 to 99. No three.js, no page: Node can test it.
import { power } from './figures.js';
export const SKILLS = [
  { id: 'shaping', name: 'Shaping' }, { id: 'striking', name: 'Striking' }, { id: 'warding', name: 'Warding' }, { id: 'embercraft', name: 'Embercraft' }, { id: 'frostcraft', name: 'Frostcraft' },
  { id: 'mending', name: 'Mending' }, { id: 'gathering', name: 'Gathering' }, { id: 'beastlore', name: 'Beastlore' }, { id: 'will', name: 'Will' },
];
export const MAX = 99;
// xp needed for a level: each one costs about a tenth more than the last
export const TABLE = [0, 0]; { let sum = 0; for (let l = 1; l < MAX; l++) { sum += Math.floor(l + 300 * 2 ** (l / 7)); TABLE.push(Math.floor(sum / 4)); } }
export const levelFor = xp => { let a = 1, b = MAX; while (a < b) { const m = a + b + 1 >> 1; if (xp >= TABLE[m]) a = m; else b = m - 1; } return a; };

export function createSkills(saved = null, onLevel = () => {}) {
  const xp = {}; for (const s of SKILLS) { const v = saved?.[s.id]; xp[s.id] = Number.isFinite(v) && v >= 0 ? Math.min(v, 2e8) : 0; }
  const known = id => { if (!(id in xp)) throw new Error('no skill called ' + id); return id; };
  const api = {
    xp: id => xp[known(id)], level: id => levelFor(xp[known(id)]),
    // share of the way to the next level
    progress(id) { const l = api.level(id); return l === MAX ? 1 : (xp[id] - TABLE[l]) / (TABLE[l + 1] - TABLE[l]); },
    gain(id, n) { if (!(n > 0)) return; const from = api.level(id); xp[id] = Math.min(2e8, xp[id] + n); const to = api.level(id); if (to > from) onLevel(SKILLS.find(s => s.id === id), to, from); },
    set(id, level) { xp[known(id)] = TABLE[Math.max(1, Math.min(MAX, Math.round(level)))]; },
    // 0..1: how strong something learnt at `from` has become
    power: (id, from = 1) => power(api.level(id), from),
    can: def => api.level(def.skill) >= def.level, tier: tiers => tiers.filter(l => api.level('shaping') >= l).length - 1,
    toJSON: () => ({ ...xp }),
  };
  return api;
}
