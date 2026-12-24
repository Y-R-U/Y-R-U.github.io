// node tools/places/check_bush.mjs : nothing overlaps, every path can be walked end to end by the player, no pocket traps anybody, animals have clear ways, slopes and steps are gentle.
import * as P from '../../js/places/bush/plan.js';
import { PLACEMENTS, AFTERMATH, SOLIDS, TREES } from '../../js/places/bush/layout.js';
import { KINDS_BUSH, RANGER } from '../../js/places/bush/kinds.js';
import { KINDS, PLACES } from '../../js/twin/kinds.js';
import { createSim, itemsFrom, overlap } from '../../js/twin/sim.js';
import { createWorld, toWorldRect } from '../../js/engine/collide.js';
import { applyState } from '../../js/places/state.js';
Object.assign(KINDS, KINDS_BUSH); PLACES.track = RANGER;
let bad = 0; const fail = (...a) => { bad++; if (bad < 40) console.log('FAIL', ...a); }, { BOUNDS: B, PATHS, along, groundAt, edge } = P, R = 0.24, C = 0.12, NX = Math.round(B.w / C), NZ = Math.round(B.d / C);
const fixed = SOLIDS.map(c => toWorldRect(c, undefined, c.tag)), items = itemsFrom(PLACEMENTS); for (const p of PLACEMENTS) if (!KINDS_BUSH[p.type]) fail('no kind for', p.type);
const X = i => -B.w / 2 + (i + 0.5) * C, Z = j => -B.d / 2 + (j + 0.5) * C, cell = (x, z) => Math.floor((x + B.w / 2) / C) + NX * Math.floor((z + B.d / 2) / C);
export function flood(rects, from) {
  const w = createWorld([...rects], B.w / 2, B.d / 2, R), free = new Uint8Array(NX * NZ).fill(1), seen = new Uint8Array(NX * NZ);
  for (const r of rects) { const q = Math.hypot(r.hw, r.hd) + R; for (let j = Math.max(0, Math.floor((r.z - q + B.d / 2) / C)); j < Math.min(NZ, (r.z + q + B.d / 2) / C); j++) for (let i = Math.max(0, Math.floor((r.x - q + B.w / 2) / C)); i < Math.min(NX, (r.x + q + B.w / 2) / C); i++) { const dx = X(i) - r.x, dz = Z(j) - r.z, a = Math.max(0, Math.abs(dx * r.c - dz * r.s) - r.hw), b = Math.max(0, Math.abs(dx * r.s + dz * r.c) - r.hd); if (Math.hypot(a, b) < R) free[j * NX + i] = 0; } }
  const q = [cell(from.x, from.z)]; seen[q[0]] = 1; while (q.length) { const k = q.pop(), i = k % NX, j = (k - i) / NX; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b, m = y * NX + x; if (x < 0 || y < 0 || x >= NX || y >= NZ || seen[m] || !free[m]) continue; seen[m] = 1; q.push(m); } } void w; return { free, seen };
}
const start = { x: -27.4, z: 21.2 };
for (const state of ['tidy', 'aftermath']) {
  const sim = createSim({ items, bounds: B, fixed, seed: 11 }); if (state === 'aftermath') { applyState(sim, AFTERMATH); for (const [id, s] of AFTERMATH) if (sim.get(id).step !== s) fail(id, 'should be at', s, 'is', sim.get(id).step); }
  const all = sim.list().flatMap(e => sim.rectsOf(e, state === 'tidy').map(r => ({ ...r, tag: e.id })));
  if (state === 'tidy') { for (let i = 0; i < all.length; i++) { for (let j = i + 1; j < all.length; j++) if (all[i].tag !== all[j].tag && overlap(all[i], all[j]) > 0.02) fail('overlap', all[i].tag, all[j].tag, overlap(all[i], all[j]).toFixed(2)); for (const f of fixed) if (overlap(all[i], f) > 0.05) fail('in the', f.tag, all[i].tag, overlap(all[i], f).toFixed(2), 'at', all[i].x.toFixed(1), all[i].z.toFixed(1)); } }
  const { free, seen } = flood([...fixed, ...all], start); let f = 0, s = 0, out = 0, lane = 0; const lost = []; for (let k = 0; k < free.length; k++) { if (!free[k]) continue; const x = X(k % NX), z = Z(Math.floor(k / NX)), e = edge(x, z).d; if (seen[k] && e > 0.35) { if (P.laneDist(x, z) < 0.35 && x > P.GATE.x - 0.35) lane++; else { out++; if (out < 4) console.log('  outside at', x.toFixed(1), z.toFixed(1)); } }      // the lane to the garden gate lies outside the line on purpose
     if (e > -0.3) continue; f++; if (seen[k]) s++; else lost.push([x.toFixed(1), z.toFixed(1)]); }
  console.log(state, `${(s / f * 100).toFixed(1)}% of the open ground reachable, ${out} cells outside the edge, ${lane} on the way to the gate`); if (out) fail('one can walk out of the area'); if (s < f * 0.97) fail('unreachable, e.g.', JSON.stringify(lost.filter((_, i) => i % Math.ceil(lost.length / 6) === 0)));
  for (const p of PATHS) { let miss = 0; for (let m = 0; m < p.len; m += 0.25) { const a = along(p.id, m); let ok = false; for (let d = -p.w - 0.2; d <= p.w + 0.2 && !ok; d += 0.1) ok = !!seen[cell(a.x + Math.cos(a.yaw) * d, a.z - Math.sin(a.yaw) * d)]; if (!ok && !(p.id === 'den' && m > p.len - 1)) { miss++; if (miss === 1 && state === 'tidy') fail(p.id, 'blocked at', m.toFixed(1), a.x.toFixed(1), a.z.toFixed(1)); } } if (miss && state !== 'tidy') console.log('  aftermath: litter across', p.id, miss); }
  if (state === 'aftermath') { const n = sim.repairAll('test'); if (sim.list().some(e => e.step || e.x !== e.home.x)) fail('putting right leaves something'); console.log('put right', n); }
}
// walk the real collision code along the main track, and measure how the ground moves under the feet
{ const sim = createSim({ items, bounds: B, fixed, seed: 11 }), w = createWorld([...fixed, ...sim.list().flatMap(e => sim.rectsOf(e))], B.w / 2, B.d / 2, R), p = { ...start }; let worst = 0, y = groundAt(p.x, p.z), at = 0, n = 0; const T = PATHS[0]; while (at < T.len - 0.5 && n++ < 20000) { const g = along('track', at), dx = g.x - p.x, dz = g.z - p.z, d = Math.hypot(dx, dz); if (d < 0.6) { at += 0.1; continue; } const x0 = p.x, z0 = p.z; w.move(p, dx / d * 0.05, dz / d * 0.05); const y1 = groundAt(p.x, p.z), run = Math.hypot(p.x - x0, p.z - z0); if (run > 0.02) worst = Math.max(worst, Math.abs(y1 - y) / run); y = y1; } if (at < T.len - 0.5) fail('the walker got stuck at', at.toFixed(1), p.x.toFixed(1), p.z.toFixed(1)); console.log(`walked the track: ${T.len.toFixed(0)} m, steepest ${(worst * 100).toFixed(0)}%`); if (worst > 0.75) fail('too steep'); }
const clear = (name, pts, r, skip = () => false) => { for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let m = 0; m <= L; m += 0.2) { const x = a[0] + (b[0] - a[0]) * m / L, z = a[1] + (b[1] - a[1]) * m / L; for (const t of TREES) if (Math.hypot(t.x - x, t.z - z) < t.r + r) return fail(name, 'runs into a tree at', x.toFixed(1), z.toFixed(1)); for (const f of fixed) if (!skip(f)) { const dx = x - f.x, dz = z - f.z, q = Math.hypot(Math.max(0, Math.abs(dx * f.c - dz * f.s) - f.hw), Math.max(0, Math.abs(dx * f.s + dz * f.c) - f.hd)); if (q < r - 0.05) return fail(name, 'runs into', f.tag, 'at', x.toFixed(1), z.toFixed(1)); } } } };
clear('bear', P.bearTrail(), 0.24); clear('wallaby', [[-20.6, -12.2], [-23.4, -16.6], [-25.8, -20.2]], 0.2);
// the check must be able to fail: a log across the bridge cuts the walk in two
if (flood([...fixed, toWorldRect({ x: P.BRIDGE.x, z: P.BRIDGE.z, w: 4, d: 0.5 }), toWorldRect({ x: P.FORD.x, z: P.FORD.z, w: 5, d: 0.5 })], start).seen[cell(-14, -10)]) fail('a blocked bridge went unnoticed');
console.log(`${PLACEMENTS.length} things of ${new Set(PLACEMENTS.map(p => p.type)).size} kinds, ${TREES.length} trees,`, bad ? `${bad} problems` : 'all good'); process.exit(bad ? 1 : 0);
