// node tools/places/check_park.mjs : nothing overlaps, everything can be reached (maze, bandstand, jetty), no way out, slopes are gentle, damage and repair lead back to tidy, the gardener's words are clean.
import fs from 'node:fs';
import * as P from '../../js/places/park/plan.js';
import { PLACEMENTS, AFTERMATH, SOLIDS, TREES } from '../../js/places/park/layout.js';
import { KINDS_ALL } from '../../js/places/park/kinds.js';
import { KINDS } from '../../js/twin/kinds.js';
import { createSim, itemsFrom, overlap } from '../../js/twin/sim.js';
import { createWorld, toWorldRect } from '../../js/engine/collide.js';
import { applyState } from '../../js/places/state.js';
Object.assign(KINDS, KINDS_ALL);
let bad = 0; const fail = (...a) => { bad++; if (bad < 60) console.log('FAIL', ...a); }, { BOUNDS: B, groundAt } = P, R = 0.24, C = 0.1, NX = Math.round(B.w / C), NZ = Math.round(B.d / C);
const fixed = SOLIDS.map(c => toWorldRect(c, undefined, c.tag)), items = itemsFrom(PLACEMENTS, 'park'); for (const p of PLACEMENTS) if (!KINDS_ALL[p.type]) fail('no kind for', p.type);
const X = i => -B.w / 2 + (i + 0.5) * C, Z = j => -B.d / 2 + (j + 0.5) * C, cell = (x, z) => Math.floor((x + B.w / 2) / C) + NX * Math.floor((z + B.d / 2) / C);
function flood(rects, from) {
  const free = new Uint8Array(NX * NZ).fill(1), seen = new Uint8Array(NX * NZ);
  for (const r of rects) { const q = Math.hypot(r.hw, r.hd) + R; for (let j = Math.max(0, Math.floor((r.z - q + B.d / 2) / C)); j < Math.min(NZ, (r.z + q + B.d / 2) / C); j++) for (let i = Math.max(0, Math.floor((r.x - q + B.w / 2) / C)); i < Math.min(NX, (r.x + q + B.w / 2) / C); i++) { const dx = X(i) - r.x, dz = Z(j) - r.z, a = Math.max(0, Math.abs(dx * r.c - dz * r.s) - r.hw), b = Math.max(0, Math.abs(dx * r.s + dz * r.c) - r.hd); if (Math.hypot(a, b) < R) free[j * NX + i] = 0; } }
  const q = [cell(from.x, from.z)]; seen[q[0]] = 1; while (q.length) { const k = q.pop(), i = k % NX, j = (k - i) / NX; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b, m = y * NX + x; if (x < 0 || y < 0 || x >= NX || y >= NZ || seen[m] || !free[m]) continue; seen[m] = 1; q.push(m); } }
  return { free, seen };
}
const start = { x: 2, z: 25.6 }, near = (seen, x, z, r) => { for (let a = -r; a <= r; a += C) for (let b = -r; b <= r; b += C) if (seen[cell(x + a, z + b)]) return true; return false; };
for (const state of ['tidy', 'aftermath']) {
  const sim = createSim({ items, bounds: B, fixed, seed: 13 }); if (state === 'aftermath') { applyState(sim, AFTERMATH); for (const [id, s] of AFTERMATH) if (sim.get(id).step !== s) fail(id, 'should be at', s, 'is', sim.get(id).step); }
  const all = sim.list().flatMap(e => sim.rectsOf(e, state === 'tidy').map(r => ({ ...r, tag: e.id })));
  if (state === 'tidy') for (let i = 0; i < all.length; i++) { for (let j = i + 1; j < all.length; j++) if (all[i].tag !== all[j].tag && overlap(all[i], all[j]) > 0.02) fail('overlap', all[i].tag, all[j].tag, overlap(all[i], all[j]).toFixed(2)); for (const f of fixed) if (overlap(all[i], f) > 0.05) fail('in the', f.tag, all[i].tag, overlap(all[i], f).toFixed(2), 'at', all[i].x.toFixed(1), all[i].z.toFixed(1)); for (const p of P.PATHS) if (!['jetty'].includes(p.id)) { let d = 9; for (const q of p.line) d = Math.min(d, Math.hypot(q[0] - all[i].x, q[1] - all[i].z)); if (d < p.w * 0.75) fail(all[i].tag, 'stands on path', p.id, d.toFixed(2)); } }
  const { free, seen } = flood([...fixed, ...all], start); let f = 0, s = 0, out = 0; const lost = [];
  for (let k = 0; k < free.length; k++) { if (!free[k]) continue; const x = X(k % NX), z = Z(Math.floor(k / NX)), [a, b, c, d] = P.IN; if (seen[k] && (x < a || x > c + 1 || z < b || z > d + 1.2 || P.pondD(x, z) < -0.4 && Math.abs(z - P.JETTY.z) > 1)) { out++; if (out % 3000 === 1) console.log('  out at', x.toFixed(1), z.toFixed(1)); } if (x < a + 0.3 || x > c - 0.3 || z < b + 0.3 || z > d - 0.3 || P.pondD(x, z) < 0.3 || Math.hypot(x - P.FOUNTAIN.x, z - P.FOUNTAIN.z) < 2) continue; f++; if (seen[k]) s++; else lost.push([x.toFixed(1), z.toFixed(1)]); }
  console.log(state, `${(s / f * 100).toFixed(1)}% of the open ground reachable, ${out} cells outside`); if (out) fail('one can walk out of the park'); if (s < f * 0.985) fail('unreachable, e.g.', JSON.stringify(lost.filter((_, i) => i % Math.ceil(lost.length / 8) === 0)));
  for (const [n, x, z] of [['middle of the maze', P.MAZEMID.x + 1, P.MAZEMID.z + 0.8], ['bandstand', P.BAND.x, P.BAND.z], ['end of the jetty', P.JETTY.x1 + 0.5, P.JETTY.z], ['back gate', 34.8, 2.6], ['shed', 31.4, -3.6], ['north walk', -28, -19.6]]) if (!near(seen, x, z, 0.25)) fail(state, 'cannot reach the', n);
  for (const e of sim.list()) if (!near(seen, e.x, e.z, 1.9)) fail(state, 'nobody can get at', e.id);
  if (state === 'aftermath') { const n = sim.repairAll('test'); if (sim.list().some(e => e.step || e.x !== e.home.x)) fail('putting right leaves something'); console.log('put right', n); }
}
// the check must be able to fail: a wall across the way into the maze
if (near(flood([...fixed, toWorldRect({ x: P.MAZEDOOR.x, z: P.MAZEDOOR.z, w: 3, d: 0.5 })], start).seen, P.MAZEMID.x + 1, P.MAZEMID.z + 0.8, 0.2)) fail('a blocked maze went unnoticed');
{ const { seen } = flood(fixed, start); let worst = 0, at = null; for (let j = 0; j < NZ; j += 3) for (let i = 0; i < NX; i += 3) if (seen[j * NX + i]) { const x = X(i), z = Z(j), g = P.slopeAt(x, z); if (g > worst) { worst = g; at = [x, z]; } } console.log('steepest walkable slope', worst.toFixed(2), at.map(v => v.toFixed(1)).join()); if (worst > 0.5) fail('too steep'); }
const G = new URL('../../js/people/gardener.js', import.meta.url); if (fs.existsSync(G)) { const src = fs.readFileSync(G, 'utf8'), m = src.match(/export const LINES = (\{[\s\S]*?\n\});/); if (!m) fail('no LINES in gardener.js'); else { const L = new Function('return ' + m[1])(), all = Object.values(L).flat(); console.log(all.length, 'lines for the gardener'); if (all.length < 36) fail('too few lines'); if (new Set(all).size !== all.length) fail('a line twice'); for (const t of all) { if (t.length > 90) fail('long line', t); if (/\b(safe|safely|safety|score|points?|level|quest|magic|spell|monster|episode|hospital|crazy|mad|xp|health)\b/i.test(t)) fail('line says too much:', t); } } }
void groundAt; void createWorld;
console.log(`${PLACEMENTS.length} things of ${new Set(PLACEMENTS.map(p => p.type)).size} kinds, ${TREES.length} trees,`, bad ? `${bad} problems` : 'all good'); process.exit(bad ? 1 : 0);
