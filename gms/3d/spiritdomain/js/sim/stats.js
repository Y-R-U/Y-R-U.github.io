import { WEAPONS } from '../data/weapons.js';

// THE stat pipeline. base + level attributes + every source (gear, boons, relics, titles...) -> one flat record.
//   mod = { s:'dmg', add?:n, inc?:0.12, more?:1.2 }      final = (base + sum add) * (1 + sum inc) * product more
// A source is { mods:[...], on:{hook(W, ctx, v, m)}, v, m }. See docs/HOOKS.md.
export const BASE = {
  maxHp: 100, armour: 0, dmg: 12, atkSpeed: 1, crit: 0.05, critMul: 1.7, reach: 1, speed: 6.2, taken: 1,
  regen: 0, domRegen: 1.6, domDmg: 0.15, spirit: 1, xp: 1, coin: 1, luck: 0, pickup: 2.6,
  skill: 1, cdr: 0, dashCd: 0.62, dashes: 1, knock: 1, aura: 5, dreadIn: 1, killHeal: 0, status: 1, shockAmp: 0.15,
  third: 0, thorns: 0,
};
export const ATTR = {
  might: [{ s: 'dmg', inc: 0.032 }], vigor: [{ s: 'maxHp', add: 4.5 }, { s: 'armour', add: 0.7 }],
  spirit: [{ s: 'skill', inc: 0.03 }, { s: 'spirit', inc: 0.004 }, { s: 'domRegen', add: 0.04 }],
  swift: [{ s: 'atkSpeed', inc: 0.01 }, { s: 'speed', inc: 0.004 }, { s: 'crit', add: 0.004 }],
};
export const POINTS = 3;
// Auto-assign: the default spread of `level` worth of points.
export function autoAttributes(level) {
  const n = Math.max(0, level - 1) * POINTS, o = { might: 0, vigor: 0, spirit: 0, swift: 0 }, order = ['might', 'vigor', 'swift', 'might', 'vigor', 'spirit'];
  for (let i = 0; i < n; i++) o[order[i % 6]]++;
  return o;
}
export const xpFor = (level) => Math.round(14 + level * 9 + level * level * 1.5);
export const mitigate = (dmg, armour) => dmg * (1 - Math.max(0, armour) / (Math.max(0, armour) + 60));

export function computeStats({ attributes, sources = [], weapon = 'sword' }) {
  const add = {}, inc = {}, more = {}, out = {};
  const take = (m, k = 1) => { if (m.add) add[m.s] = (add[m.s] || 0) + m.add * k; if (m.inc) inc[m.s] = (inc[m.s] || 0) + m.inc * k; if (m.more) more[m.s] = (more[m.s] || 1) * m.more; };
  for (const a in attributes) for (const m of ATTR[a]) take(m, attributes[a]);
  for (const s of sources) for (const m of s.mods || []) take(m);
  for (const k in BASE) out[k] = (BASE[k] + (add[k] || 0)) * (1 + (inc[k] || 0)) * (more[k] || 1);
  out.cdr = Math.min(0.6, out.cdr); out.crit = Math.min(0.85, out.crit); out.dashCd = Math.max(0.22, out.dashCd); out.dashes = Math.round(out.dashes);
  out.power = out.dmg * (WEAPONS[weapon]?.power ?? 1);
  return out;
}
