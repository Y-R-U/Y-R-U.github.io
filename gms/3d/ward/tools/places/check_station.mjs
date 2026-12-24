// node tools/places/check_station.mjs : nothing overlaps, a 0.24 m player reaches every room, both cells and the yard, with the cell door open, before and after the episode.
import { BOUNDS, ROOMS, solids, roomAt } from '../../js/places/station/plan.js';
import { PLACEMENTS, AFTERMATH } from '../../js/places/station/layout.js';
import { KINDS_STATION } from '../../js/places/station/kinds.js';
import { KINDS } from '../../js/twin/kinds.js';
import { createSim, itemsFrom, overlap, placeRect } from '../../js/twin/sim.js';
import { createWorld, toWorldRect } from '../../js/engine/collide.js';
import { applyState } from '../../js/places/state.js';
Object.assign(KINDS, KINDS_STATION);
let bad = 0; const fail = (...a) => { bad++; console.log('FAIL', ...a); };
const fixed = solids().map(c => toWorldRect(c, undefined, c.tag)), items = itemsFrom(PLACEMENTS);
const R = 0.24, STEP = 0.1, perched = new Set(Object.keys(KINDS_STATION).filter(k => KINDS_STATION[k].perched));
for (const p of PLACEMENTS) if (!KINDS_STATION[p.type]) fail('no kind for', p.type);

export function reach(rects, from) {
  const w = createWorld([...rects], BOUNDS.w / 2, BOUNDS.d / 2, R), nx = Math.round(BOUNDS.w / STEP), nz = Math.round(BOUNDS.d / STEP);
  const at = (i, j) => [-BOUNDS.w / 2 + (i + 0.5) * STEP, -BOUNDS.d / 2 + (j + 0.5) * STEP], free = new Uint8Array(nx * nz), seen = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) free[j * nx + i] = w.free(...at(i, j)) ? 1 : 0;
  const s = [Math.floor((from.x + BOUNDS.w / 2) / STEP), Math.floor((from.z + BOUNDS.d / 2) / STEP)], q = [s]; seen[s[1] * nx + s[0]] = 1;
  while (q.length) { const [i, j] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b, k = y * nx + x; if (x < 0 || y < 0 || x >= nx || y >= nz || seen[k] || !free[k]) continue; seen[k] = 1; q.push([x, y]); } }
  const out = {}; for (const k in ROOMS) out[k] = { free: 0, seen: 0, lost: [] };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, r = free[k] && roomAt(...at(i, j)); if (!r) continue; out[r].free++; if (seen[k]) out[r].seen++; else out[r].lost.push(at(i, j).map(v => +v.toFixed(2))); }
  return out;
}
const start = { x: 1.63, z: 4.6 };
for (const state of ['tidy', 'aftermath']) {
  const sim = createSim({ items, bounds: BOUNDS, fixed, seed: 7 });
  if (state === 'aftermath') { applyState(sim, AFTERMATH); for (const [id, step] of AFTERMATH) if (sim.get(id)?.step !== step) fail(id, 'should be at step', step, 'is', sim.get(id)?.step); }
  const all = sim.list().flatMap(e => sim.rectsOf(e, state === 'tidy').map(r => ({ ...r, tag: e.id })));
  if (state === 'tidy') {
    for (let i = 0; i < all.length; i++) { for (let j = i + 1; j < all.length; j++) if (all[i].tag !== all[j].tag && overlap(all[i], all[j]) > 0.012) fail('overlap', all[i].tag, all[j].tag, overlap(all[i], all[j]).toFixed(3));
      for (const f of fixed) if (overlap(all[i], f) > 0.03) fail('in a wall', all[i].tag, f.tag, overlap(all[i], f).toFixed(3));
      const a = all[i], ex = Math.abs(a.x) + Math.abs(a.hw * a.c) + Math.abs(a.hd * a.s) - BOUNDS.w / 2, ez = Math.abs(a.z) + Math.abs(a.hw * a.s) + Math.abs(a.hd * a.c) - BOUNDS.d / 2; if (Math.max(ex, ez) > 0.02) fail('outside', a.tag, Math.max(ex, ez).toFixed(2)); }
    for (const p of PLACEMENTS) if (perched.has(p.type) && Math.abs(p.z - 5.45) > 0.08 && !all.some(r => Math.abs(r.x - p.x) < Math.max(r.hw, r.hd) && Math.abs(r.z - p.z) < Math.max(r.hw, r.hd))) fail('stands on nothing', p.type, p.bay);
  }
  const res = reach([...fixed, ...all], start);
  console.log(state, Object.entries(res).map(([k, v]) => `${k} ${v.seen}/${v.free}`).join('  '));
  for (const [k, v] of Object.entries(res)) { if (v.seen < v.free * (state === 'tidy' ? 0.98 : 0.93)) fail(state, k, 'only', (v.seen / v.free * 100).toFixed(1) + '% reachable, e.g.', JSON.stringify(v.lost.slice(0, 5))); if (v.free < 200) fail('no room in', k); }
  if (state === 'aftermath') { const n = sim.repairAll('test'); if (sim.list().some(e => e.step || e.x !== e.home.x || e.z !== e.home.z)) fail('tidying up leaves something'); console.log('tidied', n, 'things'); }
}
// the check itself must be able to fail: wall up the yard door
const blocked = reach([...fixed, toWorldRect({ x: 1.63, z: -2.72, w: 1.3, d: 0.3 })], start); if (blocked.yard.seen) fail('a blocked door went unnoticed');
// the cells hold little, and what they hold is sturdy
for (const c of ['cell1', 'cell2']) { const l = PLACEMENTS.filter(p => roomAt(p.x, p.z) === c); if (l.length > 4 || !l.some(p => KINDS_STATION[p.type].hp > 900)) fail(c, 'holds', l.map(p => p.type)); }
console.log(`${PLACEMENTS.length} things of ${new Set(PLACEMENTS.map(p => p.type)).size} kinds,`, bad ? `${bad} problems` : 'all good'); process.exit(bad ? 1 : 0);
