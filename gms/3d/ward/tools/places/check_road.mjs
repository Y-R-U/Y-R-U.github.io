// node tools/places/check_road.mjs : nothing overlaps, everything can be reached, no way out, slopes are gentle, room to fight at every camp, damage and repair lead back to tidy.
import * as P from '../../js/places/road/plan.js';
import { PLACEMENTS, AFTERMATH, SOLIDS, TREES } from '../../js/places/road/layout.js';
import { KINDS_ALL } from '../../js/places/road/kinds.js';
import { KINDS } from '../../js/twin/kinds.js';
import { createSim, itemsFrom, overlap } from '../../js/twin/sim.js';
import { toWorldRect } from '../../js/engine/collide.js';
import { applyState } from '../../js/places/state.js';
import { CAMPS } from '../../js/places/road/camps.js';
Object.assign(KINDS, KINDS_ALL);
let bad = 0; const fail = (...a) => { bad++; if (bad < 60) console.log('FAIL', ...a); }, B = P.BOUNDS, R = 0.24, C = 0.1, NX = Math.round(B.w / C), NZ = Math.round(B.d / C);
const fixed = SOLIDS.map(c => toWorldRect(c, undefined, c.tag)), items = itemsFrom(PLACEMENTS, 'street'); for (const p of PLACEMENTS) if (!KINDS_ALL[p.type]) fail('no kind for', p.type);
const X = i => -B.w / 2 + (i + 0.5) * C, Z = j => -B.d / 2 + (j + 0.5) * C, cell = (x, z) => Math.floor((x + B.w / 2) / C) + NX * Math.floor((z + B.d / 2) / C);
function flood(rects, from) {
  const free = new Uint8Array(NX * NZ).fill(1), seen = new Uint8Array(NX * NZ);
  for (const r of rects) { const q = Math.hypot(r.hw, r.hd) + R; for (let j = Math.max(0, Math.floor((r.z - q + B.d / 2) / C)); j < Math.min(NZ, (r.z + q + B.d / 2) / C); j++) for (let i = Math.max(0, Math.floor((r.x - q + B.w / 2) / C)); i < Math.min(NX, (r.x + q + B.w / 2) / C); i++) { const dx = X(i) - r.x, dz = Z(j) - r.z, a = Math.max(0, Math.abs(dx * r.c - dz * r.s) - r.hw), b = Math.max(0, Math.abs(dx * r.s + dz * r.c) - r.hd); if (Math.hypot(a, b) < R) free[j * NX + i] = 0; } }
  const q = [cell(from.x, from.z)]; seen[q[0]] = 1; while (q.length) { const k = q.pop(), i = k % NX, j = (k - i) / NX; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b, m = y * NX + x; if (x < 0 || y < 0 || x >= NX || y >= NZ || seen[m] || !free[m]) continue; seen[m] = 1; q.push(m); } } return { free, seen };
}
const start = { x: -30.6, z: -0.2 }, near = (seen, x, z, r) => { for (let a = -r; a <= r; a += C) for (let b = -r; b <= r; b += C) if (seen[cell(x + a, z + b)]) return true; return false; };
for (const state of ['tidy', 'aftermath']) {
  const sim = createSim({ items, bounds: B, fixed, seed: 17 }); if (state === 'aftermath') { applyState(sim, AFTERMATH); for (const [id, s] of AFTERMATH) if (sim.get(id).step !== s) fail(id, 'should be at', s, 'is', sim.get(id).step); }
  const all = sim.list().flatMap(e => sim.rectsOf(e, state === 'tidy').map(r => ({ ...r, tag: e.id })));
  if (state === 'tidy') for (let i = 0; i < all.length; i++) { for (let j = i + 1; j < all.length; j++) if (all[i].tag !== all[j].tag && overlap(all[i], all[j]) > 0.02) fail('overlap', all[i].tag, all[j].tag, overlap(all[i], all[j]).toFixed(2)); for (const f of fixed) if (overlap(all[i], f) > 0.05) fail('in the', f.tag, all[i].tag, overlap(all[i], f).toFixed(2)); }
  const { free, seen } = flood([...fixed, ...all], start); let f = 0, s = 0, out = 0; const lost = [], [a, b, c, d] = P.IN;
  for (let k = 0; k < free.length; k++) { if (!free[k]) continue; const x = X(k % NX), z = Z(Math.floor(k / NX)); if (seen[k] && (x < a - 1.4 || x > c || z < b || z > d || x < P.LOT[0] && z > P.Z.fenceS || P.deep(x, z) === 2 && P.groundAt(x, z) < -1)) { out++; if (out % 500 === 1) console.log('  out at', x.toFixed(1), z.toFixed(1)); } if (x < a + 0.3 || x > c - 0.3 || z < b + 0.3 || z > (x < P.LOT[0] || x > P.LOT[2] ? P.Z.fenceS : d) - 0.3 || P.deep(x, z) === 2) continue; f++; if (seen[k]) s++; else lost.push([x.toFixed(1), z.toFixed(1)]); }
  console.log(state, `${(s / f * 100).toFixed(1)}% of the open ground reachable (${Math.round(s * C * C)} m2), ${out} cells outside`); if (out) fail('one can walk out'); if (s < f * 0.975) fail('unreachable, e.g.', JSON.stringify(lost.filter((_, i) => i % Math.ceil(lost.length / 8) === 0)));
  for (const [n, x, z] of [['pit', 15, -5], ['bridge 1', P.BRIDGES[0], -5.9], ['bridge 2', P.BRIDGES[1], -5.9], ['lot', 11, 9], ['east end', 30, -13], ['exit', -32.4, -0.2], ...P.THIN.map((t, i) => ['thin ' + i, ...t])]) if (!near(seen, x, z, 0.2)) fail(state, 'cannot reach the', n);
  if (state === 'tidy') for (const c of CAMPS) { let n = 0, o = 0; for (let x = -3.4; x <= 3.4; x += 0.2) for (let z = -3.4; z <= 3.4; z += 0.2) if (Math.hypot(x, z) < 3.2) { n++; if (seen[cell(c.x + x, c.z + z)]) o++; } console.log('camp', c.id, `${Math.round(o / n * 100)}% open within 3.2 m, things within 9 m:`, sim.list().filter(e => Math.hypot(e.x - c.x, e.z - c.z) < 9).length); if (o < n * 0.8) fail('no room at', c.id); }
  for (const e of sim.list()) if (!near(seen, e.x, e.z, 1.9)) fail(state, 'nobody can get at', e.id);
  if (state === 'aftermath') { const n = sim.repairAll('test'); if (sim.list().some(e => e.step || e.x !== e.home.x)) fail('putting right leaves something'); console.log('put right', n); }
}
if (near(flood([...fixed, toWorldRect({ x: 22.5, z: -5.8, w: 0.5, d: 5 })], start).seen, 15, -5, 0.2)) fail('a blocked ramp went unnoticed');
{ const { seen } = flood(fixed, start); let worst = 0, at = null; for (let j = 0; j < NZ; j += 2) for (let i = 0; i < NX; i += 2) if (seen[j * NX + i]) { const x = X(i), z = Z(j), g = Math.max(Math.abs(P.groundAt(x + 0.2, z) - P.groundAt(x - 0.2, z)), Math.abs(P.groundAt(x, z + 0.2) - P.groundAt(x, z - 0.2))); if (g > worst) { worst = g; at = [x, z]; } } console.log('highest step', worst.toFixed(2), at.map(v => v.toFixed(1)).join()); if (worst > 0.3) fail('too high a step'); }
console.log(`${PLACEMENTS.length} things of ${new Set(PLACEMENTS.map(p => p.type)).size} kinds, ${TREES.length} trees,`, bad ? `${bad} problems` : 'all good'); process.exit(bad ? 1 : 0);
