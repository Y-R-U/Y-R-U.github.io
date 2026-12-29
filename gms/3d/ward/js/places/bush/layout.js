// What stands where on the bush walk. Trees and undergrowth cannot be broken; everything in PLACEMENTS can. The same list every time. No three.js.
import { turn } from '../../engine/turn.js';
import { BOUNDS, CLEARING, CARPARK, LOOKOUT, DEN, OLDTREE, BRIDGE, FORD, EDGE, ROCKS, LOGS, DENROCK, PATHS, along, pathDist, creekZ, edge, landAt, slopeAt, laneDist, HOUSE, roomAt, rng, noise, ss, solids } from './plan.js';
import { KINDS_BUSH, SHRUB, BY_RANGER } from './kinds.js';
const { hypot, abs, PI, sin, cos, max, min, atan2 } = Math;
const N = {}; export const PLACEMENTS = [];
const put = (type, x, z, rot = 0, variant = 1) => { const bay = N[type] = (N[type] || 0) + 1; PLACEMENTS.push({ type, bay, x: +x.toFixed(3), z: +z.toFixed(3), rot: +rot.toFixed(3), variant, place: BY_RANGER.has(type) ? 'track' : 'bush' }); return type + bay; };

// ---- by hand ----
put('mapboard', -24.2, 23.6, PI * 0.92); put('trackgate', -21.1, 20.0, PI / 2); put('parkbin', -23.2, 16.9, 0.3); put('trailsign', -19.4, 18.4, -0.5, 1);
for (const [x, z] of [[-23.0, 18.4], [-23.0, 21.8], [-23.1, 24.9], [-26.2, 15.6], [-28.8, 15.4]]) put('bollard', x, z, 0.1 * x);
put('trailsign', -3.5, 11.4, 0.9, 2); put('trailsign', 6.7, -15.0, 0.5, 1); put('trailsign', 23.4, -16.8, 1.2, 3); put('logbench', -8.6, 12.8, 0.5); put('infoboard', -3.2, -2.5, 2.2);
for (const s of [-1, 1]) for (const o of [-0.95, 0.95]) put('railing', BRIDGE.x + s * 0.8, BRIDGE.z + o, PI / 2 * s, 2);
for (const x of [23.6, 25.45, 27.3]) put('railing', x, -24.55, 0, 1); { const a = [29.0, -25], b = [31.5, -19], t = atan2(-(b[1] - a[1]), b[0] - a[0]); for (const k of [0.22, 0.5, 0.78]) put('railing', a[0] + (b[0] - a[0]) * k - 0.38, a[1] + (b[1] - a[1]) * k + 0.16, t, 1); }
put('infoboard', 22.4, -20.6, 1.9, 2); put('cairn', 29.2, -17.8, 0.4); put('cairn', -27.9, -21.6, 1); put('logbench', 25.6, -21.9, 0.1);
put('picnic', -14.8, -12.6, 0.35); put('picnic', -17.0, -8.3, -0.5); put('parkbin', -9.0, -7.2, 0.2); put('logbench', -19.6, -15.6, 0.9); put('rotlog', -9.4, -17.2 + 1.3, 0.3);
for (const [x, z, v] of [[-24.4, -21.8, 2], [-28.6, -19.0, 1], [-23.2, -18.6, 3], [-29.2, -22.6, 1], [-19.9, -21.0, 3], [2.6, -21.0, 1], [13.8, -17.6, 3], [20.4, 6.6, 2], [-16.0, 17.2, 1], [25.0, -8.6, 3]]) put('termite', x, z, x, v);
for (const [x, z, v] of [[-18.0, 22.8, 1], [-15.4, 23.4, 2], [-10.6, 18.0, 1], [2.2, -15.0, 1], [9.2, -11.8, 2], [13.6, -11.6, 1], [21.4, -18.2, 1], [28.2, -13.6, 2], [20.3, -4.6, 1], [-21.9, -16.8, 2], [22.0, 11.6, 1]]) put('grasstree', x, z, x * 1.7, v);
for (const [x, z, v] of [[-3.4, 7.8, 1], [3.6, 8.2, 2], [2.6, 0.2, 1], [-5.6, 6.9, 2], [12.9, 7.9, 1], [19.3, 0.6, 2], [6.0, 6.9 + 2, 1], [-9.2, -0.1, 1], [-16.8, 0.6, 2], [9.8, 0.4, 2]]) put('treefern', x, z, x * 2.1, v);
for (const [x, z] of [[-26.6, 11.9], [-12.0, 15.9], [-22.8, -4.4], [10.8, -18.4], [17.0, -10.6], [17.4, 16.4], [29.0, 8.6], [-1.2, -21.2]]) put('deadwood', x, z, x * 1.3);
for (const [x, z] of [[1.6, 15.2], [24.8, 7.8], [-26.4, -7.8]]) put('rotlog', x, z, x * 0.7);

const far = (x, z, l, k) => l.every(q => hypot(q.x - x, q.z - z) > k(q)), clearOf = (x, z, r) => {
  if (hypot(x - CLEARING.x, z - CLEARING.z) < CLEARING.r + r || max(abs(x - CARPARK.x) - CARPARK.hw, abs(z - CARPARK.z) - CARPARK.hd) < r + 0.2 || hypot(x - LOOKOUT.x, z - LOOKOUT.z) < 4.2 + r || hypot(x - DEN.x, z - DEN.z) < 3.4 + r) return false;
  if (abs(z - creekZ(x)) < 1.75 + r && x > -34 && x < 36) return false; for (const l of LOGS) { const c = cos(l.rot), s = sin(l.rot), dx = x - l.x, dz = z - l.z; if (abs(dx * c - dz * s) < l.len / 2 + r + 0.15 && abs(dx * s + dz * c) < l.r + r + 0.15) return false; }
  return ROCKS.every(k => !k.block && k.r < 0.5 || hypot(k.x - x, k.z - z) > k.r * 1.05 + r) && DENROCK.every(k => hypot(k[0] - x, k[1] - z) > k[2] + r);
};
const size = p => { const k = KINDS_BUSH[p.type].rects(p.variant); return k.length ? max(...k.map(r => hypot(r.w, r.d) / 2 + hypot(r.x, r.z))) : 0.3; };

// ---- trees ---- v: 0 tall smooth gum, 1 forked smooth gum, 2 stringybark, 3 young gum, 4 Old Man Gum. r = trunk radius at the foot
export const TREES = [{ x: OLDTREE.x, z: OLDTREE.z, r: 0.95, s: 1, v: 4, yaw: 2.2, lean: 0, tint: 0, y: landAt(OLDTREE.x, OLDTREE.z) - 0.1, in: true }];
const TR = { 0: 0.27, 1: 0.34, 2: 0.31, 3: 0.12 };
{
  const R = rng(77), H = PLACEMENTS.map(p => ({ ...p, q: size(p) }));
  const plant = (x, z, inside) => {
    const stringy = noise(x * 0.07 + 3, z * 0.07) > 0.05, u = R(), v = inside ? u < 0.24 ? 3 : stringy ? (u < 0.8 ? 2 : 1) : (u < 0.66 ? 0 : 1) : u < 0.14 ? 3 : stringy ? 2 : u < 0.62 ? 0 : 1, s = v === 3 ? 0.75 + 0.5 * R() : 0.78 + 0.42 * R(), r = TR[v] * s;
    TREES.push({ x, z, r, s, v, yaw: R() * 6.283, lean: (R() - 0.5) * 0.10, tint: (R() - 0.5) * 0.7, y: landAt(x, z) - 0.12, in: inside });
  };
  for (let i = 0, n = 0; i < 6000 && n < 74; i++) { if (!(i & 31)) await turn(); const x = (R() - 0.5) * BOUNDS.w, z = (R() - 0.5) * BOUNDS.d, e = edge(x, z).d; if (e > -0.5 || pathDist(x, z) < 0.62 || !clearOf(x, z, 0.4) || !far(x, z, TREES, q => (q.v === 4 ? 5 : 2.7)) || !far(x, z, H, q => q.q + 0.5)) continue; if (roomAt(x, z) === 'gully' && R() < 0.4) continue; plant(x, z, true); n++; }
  for (let i = 0, n = 0; i < 14000 && n < 370; i++) { if (!(i & 31)) await turn(); const x = -56 + R() * 114, z = -50 + R() * 100, E = edge(x, z), e = E.d; if (e < 1.0 || e > 30 || R() > 1.15 - e / 34 || !clearOf(x, z, 0.3) || !far(x, z, TREES, () => 2.2 + e * 0.05)) continue; if (E.kind > 0.6 && (e < 5 || landAt(x, z) > -9)) continue; if (x > 27 && z < -14 && landAt(x, z) > -11.5) continue; plant(x, z, false); n++; }
}
// ---- shrubs, ferns and saplings along the way ----
{
  const R = rng(202), taken = [...PLACEMENTS.map(p => ({ x: p.x, z: p.z, q: size(p) })), ...TREES.filter(t => t.in).map(t => ({ x: t.x, z: t.z, q: t.r }))];
  const PALETTE = { carpark: ['wattle', 'bottlebrush', 'correa'], wood: ['teatree', 'hakea', 'heath', 'dogwood', 'correa'], gully: ['dogwood', 'correa', 'teatree'], bank: ['dogwood', 'teatree', 'bottlebrush'], clearing: ['wattle', 'bottlebrush', 'teatree', 'dogwood', 'heath'], grove: ['wattle', 'wattle', 'hakea', 'heath'], upper: ['hakea', 'heath', 'teatree', 'dogwood'], hill: ['heath', 'hakea', 'wattle'], lookout: ['heath', 'hakea', 'teatree'], den: ['dogwood', 'hakea', 'bottlebrush'], ford: ['bottlebrush', 'dogwood', 'correa'], nook: ['correa', 'wattle', 'dogwood', 'heath'] };
  const tryPut = (type, x, z, gap) => { const r = SHRUB[type] ? SHRUB[type][0] * 0.78 : 0.25; if (edge(x, z).d > -0.9 - r || pathDist(x, z) < r + (SHRUB[type] ? 0.14 : 0.1) || !far(x, z, taken, q => q.q + r + gap) || !clearOf(x, z, type === 'bracken' ? 0.1 : r)) return false; put(type, x, z, R() * 6.283, 1 + (R() * 3 | 0)); taken.push({ x, z, q: r }); return true; };
  // round the arena
  for (let i = 0; i < 30; i++) { await turn(); const a = i / 30 * 2 * PI + 0.1 * R(), d = CLEARING.r + 0.75 + 0.9 * R(), l = PALETTE.clearing; tryPut(l[R() * l.length | 0], CLEARING.x + cos(a) * d, CLEARING.z + sin(a) * d, 0.2); }
  for (const p of PATHS) for (let m = 2; m < p.len - 1; m += 1.55) { await turn(); const a = along(p.id, m), s = R() < 0.5 ? -1 : 1, d = p.w + 0.85 + 1.5 * R() * R(), x = a.x + cos(a.yaw) * d * s, z = a.z - sin(a.yaw) * d * s, l = PALETTE[roomAt(x, z)]; if (R() < 0.8) tryPut(l[R() * l.length | 0], x, z, 0.35); }
  for (let i = 0, n = 0; i < 900 && n < 26; i++) { if (!(i & 31)) await turn(); const x = (R() - 0.5) * 64, z = creekZ(x) + (R() - 0.5) * 13; if (pathDist(x, z) < 3 && tryPut('bracken', x, z, 0.3)) n++; }
  for (let i = 0, n = 0; i < 900 && n < 13; i++) { if (!(i & 31)) await turn(); const x = (R() - 0.5) * 66, z = (R() - 0.5) * 54, d = pathDist(x, z); if (d > 0.3 && d < 2.6 && tryPut('sapling', x, z, 0.4)) n++; }
}
// ---- undergrowth: x, z, size, heading, tint. Drawn near the camera only ----
export const UNDER = { grass: [], fern: [], herb: [], sticks: [], stone: [], shrub: [] };
{
  const R = rng(909), near = TREES.filter(t => t.in), add = (k, x, z, s, t = (R() - 0.5) * 0.8) => UNDER[k].push([x, landAt(x, z), z, s, R() * 6.283, t]);
  for (let i = 0; i < 34000; i++) { if (!(i & 63)) await turn(); const x = -40 + R() * 80, z = -34 + R() * 68, e = edge(x, z).d; if (e > 9) continue; const p = pathDist(x, z), w = abs(z - creekZ(x)); if (p < 0.02 || w < 1.3 || max(abs(x - CARPARK.x) - CARPARK.hw, abs(z - CARPARK.z) - CARPARK.hd) < 0) continue;
    const c = hypot(x - CLEARING.x, z - CLEARING.z), n = noise(x * 0.22, z * 0.22) * 0.5 + noise(x * 0.6 + 4, z * 0.6) * 0.3 + (c < CLEARING.r ? 0.35 : 0) + (p < 0.8 ? 0.22 : 0) - (e > 0 ? 0.1 : 0); if (R() < 0.06 + n * 1.5) add('grass', x, z, (0.22 + 0.36 * R() * R() + 0.1 * R()) * (c < CLEARING.r ? 0.62 : 1) * (p < 0.35 ? 0.7 : 1)); }
  for (let i = 0; i < 3000; i++) { if (!(i & 31)) await turn(); const x = -38 + R() * 76, w = (R() - 0.5) * 15, z = creekZ(x) + w; if (abs(w) < 1.15 || pathDist(x, z) < 0.42 || edge(x, z).d > 6 || R() > 1.05 - abs(w) / 8) continue; if (UNDER.fern.length < 620 && far(x, z, UNDER.fern.slice(-60).map(q => ({ x: q[0], z: q[2] })), () => 0.55)) add('fern', x, z, 0.4 + 0.5 * R()); }
  for (let i = 0; i < 1500; i++) { if (!(i & 31)) await turn(); const x = -38 + R() * 76, z = -32 + R() * 62; if (pathDist(x, z) < 0.2 || edge(x, z).d > 5 || abs(z - creekZ(x)) < 1.4 || !clearOf(x, z, 0)) continue; add('herb', x, z, 0.3 + 0.35 * R()); }
  for (const t of near) for (let i = 0; i < 9; i++) { const a = R() * 6.283, d = t.r + 0.1 + 1.5 * R() * R(); const x = t.x + cos(a) * d, z = t.z + sin(a) * d; if (pathDist(x, z) > 0) add('sticks', x, z, 0.5 + 0.7 * R()); }
  for (let i = 0; i < 900; i++) { const x = -36 + R() * 72, z = -30 + R() * 60; if (edge(x, z).d < 2 && R() < 0.6) add('sticks', x, z, 0.5 + 0.8 * R()); }
  for (let i = 0; i < 1300; i++) { if (!(i & 63)) await turn(); const x = -36 + R() * 72, k = R() < 0.6, z = k ? creekZ(x) + (R() - 0.5) * 3.6 : -28 + R() * 56; if (edge(x, z).d < 3 && (k || pathDist(x, z) < 0.5 && R() < 0.7)) add('stone', x, z, k ? 0.07 + 0.22 * R() * R() : 0.03 + 0.06 * R()); }
  // scrub on the banks beyond the edge: it hides where the walk ends
  for (let i = 0; i < 3600; i++) { if (!(i & 31)) await turn(); const x = -44 + R() * 88, z = -38 + R() * 74, E = edge(x, z); if (E.d < 0.7 || E.d > (E.kind > 0.7 ? 20 : 10) || R() > 1.1 - E.d / (E.kind > 0.7 ? 30 : 11) || E.kind > 0.7 && E.d < 1.6 || abs(z - creekZ(x)) < 2 && E.d < 6 || !far(x, z, UNDER.shrub.slice(-200).map(q => ({ x: q[0], z: q[2] })), () => 1.15)) continue; if (max(abs(x - DEN.x), abs(z - DEN.z)) < 3.2) continue; add('shrub', x, z, 0.8 + 0.9 * R()); }
}
// the way home stays open, and one can see up to the gate
{ const house = (x, z, m) => abs(x - HOUSE.x) < HOUSE.hw + m && abs(z - HOUSE.z) < HOUSE.hd + m, l = TREES.filter(t => laneDist(t.x, t.z) > 1.1 && !house(t.x, t.z, 1)); TREES.splice(0, 1e9, ...l); for (const k in UNDER) UNDER[k] = UNDER[k].filter(q => laneDist(q[0], q[2]) > (k === 'shrub' ? 1.5 : k === 'grass' ? 0.12 : 0.3) && !(k === 'shrub' && house(q[0], q[2], 0.4)) && !(k === 'shrub' && abs(q[0] + 36.9) < 0.7 && abs(q[2] - 21.75) < 4.2)); }
put('trailsign', -26.6, 14.7, 0.35, 4);
// three long ones between the track and the creek, and a mound. Last of all, so that nothing else has to move
put('hollowlog', 3.9, -8.4, 0.35, 1); put('hollowlog', 8.4, -9.1, -0.62, 2); put('hollowlog', 5.8, -12.3, -0.15, 3); put('termite', 7.5, -5.9, 1, 1);
{ const l = PLACEMENTS.filter(p => p.type === 'hollowlog'), on = (x, z, m) => l.some(p => { const c = cos(p.rot), s = sin(p.rot), a = x - p.x, b = z - p.z; return abs(a * c - b * s) < 1.6 + m && abs(a * s + b * c) < 0.42 + m; }); for (const k in UNDER) UNDER[k] = UNDER[k].filter(q => !on(q[0], q[2], k === 'shrub' ? 0.9 : k === 'fern' ? 0.3 : 0)); }
export const SOLIDS = solids(TREES.filter(t => t.in));
// The clearing after a big fight: tables over, a trail of beaten bushes towards the den side of the clearing.
export const AFTERMATH = (() => {
  const l = [], c = CLEARING, S = p => ({ ...p, id: p.type + p.bay, d: hypot(p.x - c.x, p.z - c.z), a: atan2(p.z - c.z, p.x - c.x) }), all = PLACEMENTS.map(S).filter(p => p.d < 13).sort((a, b) => a.d - b.d);
  for (const p of all) { const h = abs(sin(p.x * 12.9 + p.z * 7.7)), east = abs(atan2(sin(p.a + 0.1), cos(p.a + 0.1))) < 0.75, step = p.type === 'picnic' ? (p.bay === 1 ? 3 : 2) : p.type === 'parkbin' ? 2 : p.type === 'logbench' ? 2 : east ? (p.d < 11 ? 3 : 2) : h < 0.34 ? 3 : h < 0.62 ? 2 : h < 0.82 ? 1 : 0; if (step) l.push([p.id, step, +cos(p.a).toFixed(2), +sin(p.a).toFixed(2)]); }
  return l;
})();
void EDGE; void FORD; void slopeAt; void ss; void min;
