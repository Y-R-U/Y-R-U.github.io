// The other cars' ways through the town, by the same clock as ours. No three.js; tools/world/plan_test.mjs drives them all and looks for touching.
import { ROADS, JUNCTIONS, line, soften } from './map.js';
import { plan, TIMES } from './ride.js';
const [, W, M, C] = JUNCTIONS, { abs, sign, max, min, round, atan2, sin, cos } = Math, end = id => ROADS[id].line.len;
// along a road from a to b in its left lane, whichever way
export const leg = (id, a, b) => { const R = ROADS[id], d = sign(b - a), n = max(1, round(abs(b - a) / 2)); return Array.from({ length: n + 1 }, (_, i) => { const s = min(R.line.len - 0.01, max(0, a + (b - a) * i / n)), p = R.line.at(s, d * R.lane); return [p.x, p.z]; }); };
// a round corner between the end of one leg and the beginning of the next
export const bendTo = (A, B) => { const p = A.at(-1), a = A.at(-2), q = B[0], b = B[1], dx = p[0] - a[0], dz = p[1] - a[1], ex = q[0] - b[0], ez = q[1] - b[1], D = dx * ez - dz * ex, t = ((q[0] - p[0]) * ez - (q[1] - p[1]) * ex) / D, k = [p[0] + dx * t, p[1] + dz * t]; return Array.from({ length: 9 }, (_, i) => { const u = (i + 1) / 10, v = 1 - u; return [0, 1].map(j => v * v * p[j] + 2 * u * v * k[j] + u * u * q[j]); }); };
export const way = (A, B) => soften(line(B ? [...A, ...bendTo(A, B), ...B] : A), 0.25, 5);
const RED = [TIMES.red - 5, TIMES.green + 0.2], len = end('jubilee'), NORTH = () => way(leg('banksia', 8, C.s - 9), leg('jubilee', len - 9, 1));
export const ROUTES = [];
// stop: metres before the end of the way of the light's line. Whoever comes to the red light waits
function add(kind, c, from, L, top, { light = null, stops = [] } = {}) { let P = plan(L, () => top, stops, { v0: top * 0.9 }); if (light !== null) { const t = from + P.tAt(light), brake = plan(L, () => top, [...stops, { s: light, wait: 0.2 }], { v0: top * 0.9 }), arrive = from + brake.tAt(light); if (t > RED[0] && arrive < RED[1]) P = plan(L, () => top, [...stops, { s: light, wait: max(0.2, RED[1] - arrive) }], { v0: top * 0.9 }); } ROUTES.push({ kind, c, from, P, L }); }
const stopAt = (L, id, s, off) => { const p = ROADS[id].line.at(s, off); return L.near(p.x, p.z).s; }, J = ROADS.jubilee;
for (const [kind, c, from, top] of [['sedan', '#dedcd3', -46, 13.4], ['van', '#c9cdce', -37, 12.8], ['hatch', '#7f1f1c', -21, 13.2], ['ute', '#4f6b58', 4, 13], ['wagon', '#3c4348', 15, 13.5], ['hatch', '#d6c79a', 25, 13.2], ['sedan', '#2c4a6b', 43, 13.4]]) { const L = NORTH(); add(kind, c, from, L, top, { light: stopAt(L, 'jubilee', W.gap[1] + 4.6, -J.lane), stops: [{ s: stopAt(L, 'banksia', C.s - 11, ROADS.banksia.lane), wait: 0.1 }] }); }
// ahead of us, and turns off at Mulga Lane; one behind us, which leaves at the lights
{ const L = way(leg('jubilee', 1, M.s - 8), leg('mulga', 8, end('mulga') - 1)); add('sedan', '#6e7a70', -5.5, L, 14, {}); }
{ const L = way(leg('jubilee', 1, W.s - 8), leg('wattle', 8, end('wattle') - 1)); add('wagon', '#a8a18e', 10.5, L, 13, { stops: [{ s: stopAt(L, 'jubilee', W.gap[0] - 2.0 - 2.8 - 6.4, J.lane), wait: 5.2 }] }); }
// out of Wattle Street while our light is red: one each way
{ const L = way(leg('wattle', end('wattle') - 1, 8), leg('jubilee', W.s + 8, M.s - 9)); void L; const A = way(leg('wattle', end('wattle') - 1, 8), leg('jubilee', W.s - 8, 1)); add('hatch', '#8f9aa3', TIMES.red - 7.5, A, 11, {}); }
{ const L = way(leg('mulga', end('mulga') - 1, 8), leg('jubilee', M.s - 8, 1)); add('van', '#b6562b', TIMES.green + 8, L, 12, { stops: [{ s: stopAt(L, 'mulga', 11, -ROADS.mulga.lane), wait: 5.5 }] }); }
export function routeAt(r, t) { const u = t - r.from; if (u < 0 || u > r.P.time) return null; const s = r.P.sAt(u), n = r.L.len, a = r.L.at(max(0, s - 1.3)), b = r.L.at(min(n - 1e-3, s + 1.3)), q = r.P.at(min(s, n - 0.3)); void sin; void cos; return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, yaw: atan2(b.x - a.x, b.z - a.z), v: q.v, s }; }
