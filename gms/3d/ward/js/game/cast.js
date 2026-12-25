// Who comes this time. Things near the hero that are whole enough to house somebody, mixed, never the same company twice running, at a level that suits. No three.js: Node can test it.
import { KINDS } from '../mobs/data.js';
import { TUNE } from './tuning.js';
const F = TUNE.foes;
// how good the hero is at the whole business: mostly blows, a little of the rest. level: id -> level
export const heroLevel = level => level('striking') * 0.5 + level('warding') * 0.15 + Math.max(level('embercraft'), level('frostcraft')) * 0.2 + level('shaping') * 0.1 + level('mending') * 0.05;
export const learnRate = l => TUNE.learn.from + (TUNE.learn.to - TUNE.learn.from) * Math.min(1, (l - 1) / (TUNE.learn.by - 1));
export const fit = hero => 1 + (Math.min(hero, F.later[0]) - 1) * F.rise + Math.max(0, hero - F.later[0]) * F.later[1];
// what a blow on somebody of this level teaches, against somebody who suits the hero
export const worth = (hero, level) => hero < TUNE.camps.grow || !(level > 0) ? 1 : Math.min(TUNE.learn.best, Math.max(TUNE.learn.least, 1 + TUNE.learn.brave * (level - fit(hero))));
export const count = (M, beaten) => Math.min(M.most ?? 99, M.start + Math.floor(beaten / M.each));
export const levelFor = (hero, floor, r) => Math.max(1, hero < 3 ? 1 : floor, Math.round(fit(hero) + r * 2 - 1));

// things: [{ id, kind, x, z, step }]   mobs: the place's own list [{ kind, twin, level }]   at: { x, z }   same(e): could the hero get to it   here(e): on this side of the walls, taken first
// beaten: how many in this place so far   last: ids of the previous company   fixed: { id: 1 } put right lately, they come first
export function company(o) {
  const kinds = l => l.map(m => m.kind).sort().join(), of = new Map(o.things.map(e => [e.id, e.kind])), kindOf = id => o.mobs.find(m => m.twin === id)?.kind || Object.keys(KINDS).find(k => KINDS[k].twins?.includes(of.get(id))), before = (o.last || []).map(id => kindOf(id)).sort().join(); let l = [];
  for (let i = 0; i < 6; i++) { l = draw(o); if (!l.length || kinds(l) !== before) break; } return l;
}
// whoever comes from further off waits 2.6 m from the fire, on the side away from the hero
function beside(c, e, at, i, gather) { if (Math.hypot(e.x - c.x, e.z - c.z) <= gather) return null; const a = Math.atan2(c.x - at.x, c.z - at.z) + [0.5, -0.6, 1.6][i % 3]; return { x: c.x + Math.sin(a) * 2.6, z: c.z + Math.cos(a) * 2.6 }; }
function draw({ things, mobs, at, place, beaten = 0, last = [], fixed = {}, hero = 1, same = () => true, here = () => true, random = Math.random }) {
  const small = mobs.filter(m => !KINDS[m.kind].boss), M = TUNE.meet[place]; if (!M || !small.length) return small; const by = new Map(things.map(e => [e.id, e])), n = count(M, beaten), far = e => Math.hypot(e.x - at.x, e.z - at.z);
  const floor = Math.max(1, Math.min(...small.map(m => m.level)) - 1), kinds = [...new Set(small.map(m => m.kind))], homes = new Map(); for (const m of small) if (by.has(m.twin)) homes.set(by.get(m.twin).kind, m.kind); for (const k of kinds) for (const t of KINDS[k].twins) if (!homes.has(t)) homes.set(t, k);
  if (!beaten && M.order.length) { const l = M.order.map(id => small.find(m => m.twin === id)).filter(m => m && by.has(m.twin) && far(by.get(m.twin)) < F.near).slice(0, n); if (l.length === n) return l.map(m => ({ ...m, level: Math.min(m.level, levelFor(hero, floor, 0.5) + 1) })); }
  const C = TUNE.camps, camp = (C[place] || []).map(c => ({ c, d: far(c) })).filter(q => q.d < (q.c.reach || C.near) && (q.c.n || hero >= C.grow)).sort((a, b) => a.d - b.d)[0]?.c;
  if (camp) {
    const late = hero >= C.grow && camp.late, N = late || camp.n, by0 = things.filter(e => e.step < 3 && homes.has(e.kind) && far(e) > 2.4 && Math.hypot(e.x - camp.x, e.z - camp.z) < (camp.round || C.round) && same(e)).map(e => ({ e, w: random() + (fixed[e.id] ? 1 : 0) - (last.includes(e.id) ? 0.5 : 0) })).sort((a, b) => b.w - a.w), seen = {}, by1 = camp.mix ? by0.map(q => ({ ...q, w: q.w - (seen[homes.get(q.e.kind)] = (seen[homes.get(q.e.kind)] || 0) + 1) })).sort((a, b) => b.w - a.w) : by0, l = by1.slice(0, Math.min(N[1], hero < 3 ? N[0] : N[0] + Math.floor(random() * (N[1] - N[0] + 1)))), ready = levelFor(hero, 1, 0.5) + 1;
    if (l.length >= Math.min(N[0], (camp.n || N)[0])) return l.map(({ e }, i) => ({ kind: homes.get(e.kind), twin: e.id, ...(camp.round ? beside(camp, e, at, i, C.gather) : null), level: late ? Math.max(camp.level[0], Math.round(fit(hero) + camp.lean * Math.min(1, (hero - C.grow + 2) / 6) + random() * 1.4 - 0.7)) : Math.max(1, Math.min(ready, camp.level[0] + Math.floor(random() * (camp.level[1] - camp.level[0] + 1)))) }));
  }
  const taken = {}, out = [], pool = things.filter(e => e.step < 3 && homes.has(e.kind)).map(e => ({ e, kind: homes.get(e.kind), d: far(e) })).filter(q => q.d > 2.4 && q.d < 40);
  const most = Math.max(1, Math.ceil(n * F.kinds)), pick = (l, cap) => { l = l.filter(q => !out.includes(q) && (taken[q.kind] || 0) < cap && same(q.e)); if (!l.length) return null; const w = q => (fixed[q.e.id] ? 3 : 1) * (taken[q.kind] ? 0.45 : 1) / l.filter(o => o.kind === q.kind).length, sum = l.reduce((s, q) => s + w(q), 0); let r = random() * sum; return l.find(q => (r -= w(q)) <= 0) || l.at(-1); };
  const rounds = [[q => here(q.e) && q.d < F.far && !last.includes(q.e.id), most], [q => here(q.e) && q.d < F.far, 99], [q => q.d < F.near && !last.includes(q.e.id), most], [q => q.d < F.far && !last.includes(q.e.id), most], [q => q.d < F.far, 99], [() => true, 99]];
  for (const [f, cap] of rounds) while (out.length < n) { const q = pick(pool.filter(f), cap); if (!q) break; out.push(q); taken[q.kind] = (taken[q.kind] || 0) + 1; }
  const big = out.length > 1 && hero >= 4 && random() < F.big ? Math.floor(random() * out.length) : -1; return out.map((q, i) => ({ kind: q.kind, twin: q.e.id, level: Math.max(1, levelFor(hero, floor, random()) + (i === big ? 2 : big >= 0 && hero >= C.grow ? -1 : 0)) }));
}
