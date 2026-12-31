// The common map of the town: metres, +x east, +z south, origin = middle of the parents' house. Roads, junctions, lots and where every place lies. No three.js.
const { sin, cos, tan, abs, min, max, hypot, floor, atan2, sqrt, PI, acos } = Math;
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export function rng(seed) { let s = (seed * 7919 + 17) % 2147483647 || 1; for (let i = 0; i < 3; i++) s = s * 16807 % 2147483647; return () => (s = s * 16807 % 2147483647) / 2147483647; }

// Places with doors of their own today. x, z: the origin of the place on this map; w, d: its ground
export const PLACES = {
  home: { x: 0, z: 0, w: 15, d: 23, name: "The parents' house" }, road: { x: 230, z: -9, w: 66, d: 38, name: 'Street works' }, park: { x: -19, z: 55, w: 74, d: 58, name: 'Jubilee Park' }, bush: { x: 58, z: 43, w: 76, d: 60, name: 'Mulga Creek Walk' },
  ward: { x: 224, z: -636, w: 40, d: 70, name: 'Hospital' }, unit: { x: 222, z: -712, w: 34, d: 30, name: 'The unit' }, station: { x: 118, z: -330, w: 20, d: 24, name: 'Police station' },
};
export const LATER = { flats: { x: 256, z: 2, w: 22, d: 18, name: 'Six fine apartments (building)' }, docks: { x: 640, z: -330, w: 120, d: 200, name: 'Docks' } };

// ---- lines: straight pieces with round bends between them, measured in metres along ----
export function line(pts, R = 250, step = 1) {
  const P = [pts[0]]; for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]], u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]], lu = hypot(...u), lv = hypot(...v), th = acos(clamp((u[0] * v[0] + u[1] * v[1]) / lu / lv, -1, 1)), r = b[2] || R, T = min(r / tan(th / 2), lu * 0.49, lv * 0.49), q = T * tan(th / 2), m = [u[0] / lu + v[0] / lv, u[1] / lu + v[1] / lv], lm = hypot(...m), C = [b[0] + m[0] / lm * q / sin(th / 2), b[1] + m[1] / lm * q / sin(th / 2)];
    const A = [b[0] + u[0] / lu * T, b[1] + u[1] / lu * T], B = [b[0] + v[0] / lv * T, b[1] + v[1] / lv * T]; let a0 = atan2(A[1] - C[1], A[0] - C[0]), da = atan2(B[1] - C[1], B[0] - C[0]) - a0; da = atan2(sin(da), cos(da)); const n = max(2, Math.ceil(abs(da) * q / step)); for (let k = 0; k <= n; k++) P.push([C[0] + cos(a0 + da * k / n) * q, C[1] + sin(a0 + da * k / n) * q]);
  }
  P.push(pts.at(-1)); return measure(P);
}
export function measure(P) {
  const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const len = S.at(-1); let hint = 0;
  // off: metres to the left of the way the line runs
  return { P, S, len, at(s, off = 0) { const n = P.length - 1; if (s < S[hint] || hint > 60 && s > S[min(n, hint + 60)]) { let a = 0, b = n; while (b - a > 1) { const m = a + b >> 1; if (S[m] <= s) a = m; else b = m; } hint = a; } while (hint < n - 1 && S[hint + 1] < s) hint++; const a = P[hint], b = P[hint + 1], L = S[hint + 1] - S[hint] || 1e-6, f = (s - S[hint]) / L, tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L; return { x: a[0] + (b[0] - a[0]) * f + tz * off, z: a[1] + (b[1] - a[1]) * f - tx * off, tx, tz }; },
    near(x, z) { let best = 1e9, s = 0; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)), d = hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (d < best) { best = d; s = lerp(S[i - 1], S[i], t); } } return { s, d: best }; } };
}

// ---- roads ---- hw: half the width between the kerbs. Everybody keeps to the left.
export const ROADS = {
  jubilee: { name: 'Jubilee Road', hw: 5.6, lane: 1.95, line: line([[180, -760], [170, -540], [144, -440], [144, -330], [156, -235], [150, -17.1]]) },
  banksia: { name: 'Banksia Street', hw: 4.5, lane: 1.9, line: line([[262, -17.1], [108, -17.1], [44, -26], [-86, -26]], 160) },
  // where the two streets go on out of the town: seen, driven by others, not walked. Both end where the other begins or begin where it ends
  north: { name: 'Jubilee Road', hw: 5.6, lane: 1.95, line: line([[236, -884], [183.1, -828], [180, -760]], 90), beyond: true }, west: { name: 'Banksia Street', hw: 4.5, lane: 1.9, line: line([[-86, -26], [-146, -26], [-206, -76]], 80), beyond: true },
};
const main = ROADS.jubilee.line, leave = (z, side, to) => { let s = 0; while (main.at(s).z < z) s += 0.25; const p = main.at(s); return { s, side, pts: [[p.x, p.z], [p.x + p.tz * side * to, p.z - p.tx * side * to]] }; };
const J = { hospital: leave(-640, 1, 35), wattle: leave(-392, -1, 84), mulga: leave(-150, 1, 78) };
// Wattle bends south past the reserve, rejoining Banksia west of home.
const westTurn = -46;
J.wattle.pts = [J.wattle.pts[0], [westTurn, J.wattle.pts[0][1], 84], [westTurn, -26]];
Object.assign(ROADS, { hospital: { name: '', hw: 3.4, lane: 1.65, line: line(J.hospital.pts), short: true }, wattle: { name: 'Wattle Street', hw: 4.5, lane: 1.9, line: line(J.wattle.pts) }, mulga: { name: 'Mulga Lane', hw: 4.5, lane: 1.9, line: line(J.mulga.pts) } });
for (const k in ROADS) ROADS[k].id = k;
// where one road opens into another: on = the through road, s along it, side of it; off = the road that begins there
export const JUNCTIONS = [
  { id: 'hospital', on: 'jubilee', off: 'hospital', s: J.hospital.s, side: 1, r: 5 }, { id: 'wattle', on: 'jubilee', off: 'wattle', s: J.wattle.s, side: -1, r: 6, lights: true }, { id: 'mulga', on: 'jubilee', off: 'mulga', s: J.mulga.s, side: 1, r: 6 },
  { id: 'corner', on: 'banksia', off: 'jubilee', s: ROADS.banksia.line.near(150, -17.1).s, side: -1, r: 6, end: true },
  { id: 'westTurn', on: 'banksia', off: 'wattle', s: ROADS.banksia.line.near(westTurn, -26).s, side: -1, r: 6, end: true },
];
// across the edge of every road, metres outward from the face of the kerb
export const EDGE = { gutter: -0.45, kerb: 0.16, verge: 2.6, path: 4.2, front: 4.45, back: 31 };

// how high the ground lies: a low hill with the shops on top. It only changes from north to south
export const heightAt = (x, z) => { void x; return 5.2 * ss(-90, -290, z) - 4.4 * ss(-430, -590, z) + 1.2 * ss(-610, -720, z); };

// ---- corners ---- the arc that joins two kerbs, in the order from the through road into the other
function corners(j) {
  const M = ROADS[j.on], S = ROADS[j.off], q = M.line.at(j.s), n = [q.tz * j.side, -q.tx * j.side], out = [], back = j.end, e = S.line.at(back ? S.line.len - 12 : 12), d = back ? [-e.tx, -e.tz] : [e.tx, e.tz];
  for (const k of [-1, 1]) {
    const p0 = [q.x + n[0] * M.hw, q.z + n[1] * M.hw], a = [q.tx * k, q.tz * k], w = [-d[1], d[0]], g = w[0] * a[0] + w[1] * a[1] > 0 ? 1 : -1, o = back ? S.line.P.at(-1) : S.line.P[0], s0 = [o[0] + w[0] * g * S.hw, o[1] + w[1] * g * S.hw];
    const det = a[0] * -d[1] + a[1] * d[0], dx = s0[0] - p0[0], dz = s0[1] - p0[1], t = (dx * -d[1] + dz * d[0]) / det, I = [p0[0] + a[0] * t, p0[1] + a[1] * t], th = acos(clamp(a[0] * d[0] + a[1] * d[1], -1, 1)), T = j.r / tan(th / 2), m = [a[0] + d[0], a[1] + d[1]], lm = hypot(...m), C = [I[0] + m[0] / lm * j.r / sin(th / 2), I[1] + m[1] / lm * j.r / sin(th / 2)];
    const A = [I[0] + a[0] * T, I[1] + a[1] * T], B = [I[0] + d[0] * T, I[1] + d[1] * T], a0 = atan2(A[1] - C[1], A[0] - C[0]); let da = atan2(B[1] - C[1], B[0] - C[0]) - a0; da = atan2(sin(da), cos(da));
    const u = hypot(B[0] - o[0], B[1] - o[1]), along = sqrt(max(0, u * u - S.hw * S.hw)); out.push({ j: j.id, k, C, r: j.r, a0, da, on: { s: M.line.near(...A).s, side: j.side }, off: { s: back ? S.line.len - along : along, side: ((B[0] - o[0]) * e.tz - (B[1] - o[1]) * e.tx) > 0 ? 1 : -1 } });
  }
  return out;
}
for (const j of JUNCTIONS) { j.corners = corners(j); const s = j.corners.map(c => c.on.s); j.gap = [min(...s), max(...s)]; }
// pieces of kerb without a gap: { s0, s1, side }, and which end is a corner
export function kerbs(id) {
  const L = ROADS[id].line.len, out = []; for (const side of [1, -1]) {
    let a = 0, b = L; const cuts = []; for (const j of JUNCTIONS) { if (j.on === id && j.side === side) cuts.push(j.gap); if (j.off === id) { const c = j.corners.find(q => q.off.side === side); if (j.end) b = c.off.s; else a = c.off.s; } }
    cuts.sort((p, q) => p[0] - q[0]); let from = a, open = a > 0; for (const [p, q] of cuts) { out.push({ side, s0: from, s1: p, c0: open, c1: true }); from = q; open = true; } out.push({ side, s0: from, s1: b, c0: open, c1: b < L });
  }
  return out;
}

// ---- lots ---- each: road, side, s (middle), w, kind, seed, drive (-1, 0, 1: which end), fence. Everything on them follows from these few numbers
const KINDS = ['brick', 'brick', 'board', 'cottage', 'cream', 'two', 'villa', 'villa', 'fibro', 'raised', 'pair', 'modern', 'ell'], FENCES = { villa: ['picket', 'brick', 'hedge'], fibro: ['wire', 'low', 'wire'], raised: ['picket', 'hedge', 'wire'], pair: ['low', 'brick', 'iron'], modern: ['slat', 'slat', 'hedge'], ell: ['picket', 'low', 'hedge'], brick: ['brick', 'brick', 'low', 'hedge'], board: ['picket', 'picket', 'hedge', 'wire'], cottage: ['picket', 'wire', 'low'], cream: ['low', 'brick', 'hedge'], two: ['brick', 'iron', 'hedge'] };
export const LOTS = [], BLOCKS = [];
const block = (road, side, s0, s1, kind, o = {}) => BLOCKS.push({ road, side, s0, s1, kind, ...o });
const sz = z => main.near(170, z).s;
{ const [H, W, M] = JUNCTIONS.map(j => j.gap);
  block('jubilee', 1, 0, H[0], 'ground', { of: 'hospital' }); block('jubilee', 1, H[1], sz(-566), 'ground', { of: 'hospital' }); block('jubilee', 1, sz(-566) + 0.01, sz(-424), 'houses', { seed: 3 }); block('jubilee', 1, sz(-424) + 0.01, sz(-318), 'shops', { seed: 5 }); block('jubilee', 1, sz(-318) + 0.01, M[0], 'houses', { seed: 8 }); block('jubilee', 1, M[1], sz(-51.4), 'houses', { seed: 12 });
  block('jubilee', -1, 0, sz(-470), 'oval', { seed: 4 }); block('jubilee', -1, sz(-470) + 0.01, W[0], 'houses', { seed: 6 }); block('jubilee', -1, W[1], sz(-318), 'station', { seed: 5 }); block('jubilee', -1, sz(-318) + 0.01, sz(-51.4), 'houses', { seed: 21 }); }
{ const b = ROADS.banksia.line, x = v => b.near(v, -20).s, c = JUNCTIONS.find(j => j.id === 'corner').gap;
  block('banksia', 1, 0, x(171), 'works', { seed: 2 }); block('banksia', 1, x(171) + 0.01, x(59.7), 'houses', { seed: 31 }); block('banksia', 1, x(59.7) + 0.01, x(56.3), 'lane', { of: 'bush' }); block('banksia', 1, x(56.3) + 0.01, x(8.6), 'houses', { seed: 34 }); block('banksia', 1, x(8.6) + 0.01, x(-8.4), 'parents', {}); block('banksia', 1, x(-8.4) + 0.01, x(-25), 'houses', { seed: 33 }); block('banksia', 1, x(-25) + 0.01, x(-28.4), 'lane', { of: 'park' }); block('banksia', 1, x(-28.4) + 0.01, b.len, 'houses', { seed: 35 });
  block('banksia', -1, 0, c[0], 'houses', { seed: 41 }); const [east, west] = JUNCTIONS.find(j => j.id === 'westTurn').gap;
  block('banksia', -1, c[1], east, 'houses', { seed: 46 });
  block('banksia', -1, west, b.len, 'houses', { seed: 47 }); }
for (const [id, seed] of [['wattle', 51], ['mulga', 61]]) for (const side of [1, -1]) {
  const end = ROADS[id].line.len;
  if (id === 'mulga') block(id, side, 36.8, end, 'houses', { seed: seed + side });
  else {
    block(id, side, 36.8, 104, 'houses', { seed: seed + side });
    block(id, side, 104, end - 281, 'reserve', { seed: 81 + side });
    block(id, side, end - 281, end - 35.5, 'houses', { seed: 91 + side });
    block(id, side, end - 35.5, end - 10.5, 'grass');
  }
}
for (const id of ['north', 'west']) for (const side of [1, -1]) block(id, side, 0, ROADS[id].line.len, 'wild', { seed: 71 + side });
{ let last = ''; for (const b of BLOCKS) if (b.kind === 'houses') {
  const R = rng(b.seed), L = b.s1 - b.s0, n = max(1, Math.round(L / 16.4)), w = L / n; for (let i = 0; i < n; i++) { let kind = KINDS[floor(R() * KINDS.length)]; if (kind === last && R() < 0.75) kind = KINDS[floor(R() * KINDS.length)]; last = kind; const f = FENCES[kind]; LOTS.push({ road: b.road, side: b.side, s: b.s0 + w * (i + 0.5), w, kind, seed: b.seed * 100 + i, drive: R() < 0.5 ? -1 : 1, fence: f[floor(R() * f.length)], tone: R(), end0: i === 0, end1: i === n - 1 }); } } }
for (const l of LOTS) { if ((l.kind === 'two' || l.kind === 'pair') && l.w < 15) l.kind = 'brick'; l.no = 0; }
// two hedges never stand side by side
LOTS.forEach((l, i) => { const p = LOTS[i - 1]; if (p?.fence === 'hedge' && l.fence === 'hedge' && p.road === l.road && p.side === l.side) l.fence = FENCES[l.kind].find(f => f !== 'hedge') || 'low'; });
{ const n = {}; for (const id in ROADS) for (const side of [1, -1]) for (const l of LOTS.filter(l => l.road === id && l.side === side).sort((a, b) => a.s - b.s)) { const k = id + side; n[k] ??= side > 0 ? 1 : 2; l.no = n[k]; n[k] += 2; } }
// a house across the end of a street that goes no further. at: 0 or 1, which end of the line
export const ENDS = [{ road: 'mulga', at: 1, seed: 923, kind: 'ell', fence: 'picket' }, { road: 'banksia', at: 0, seed: 931, kind: 'brick', fence: 'low' }].map(e => ({ ...e, w: 2 * ROADS[e.road].hw + 2 * EDGE.front, tone: 0.5, drive: 0, dw: 0, dx: 0, no: 40, end0: true, end1: true, id: 0 }));
export const endFrame = e => { const L = ROADS[e.road].line, p = L.at(e.at ? L.len - 1e-3 : 0), k = e.at ? -1 : 1; return { x: p.x, z: p.z, yaw: atan2(p.tx * k, p.tz * k), y: heightAt(p.x, p.z) }; };
// the parents' drive; the house itself is described in houses.js
export const PARENTS = { x: 4.4, w: 3.0, front: 6.45 };
// a lot's own space: origin on the front line, +z to the road, +x along it
export function frameOf(road, side, s, d = EDGE.front) { const R = ROADS[road], p = R.line.at(s, side * (R.hw + d)), ox = p.tz * side, oz = -p.tx * side; return { x: p.x, z: p.z, yaw: atan2(-ox, -oz), y: heightAt(p.x, p.z) }; }

// ---- what stands along the kerb ----
export const drives = [];       // { road, side, s, w }
for (const l of LOTS) { l.id = LOTS.indexOf(l); const w = l.kind === 'two' ? 3.2 : 2.8; if (!l.drive) continue; l.dx = l.drive * (l.w / 2 - w / 2 - 0.55); const f = frameOf(l.road, l.side, l.s), q = ROADS[l.road].line; l.ds = q.near(f.x + cos(f.yaw) * l.dx, f.z - sin(f.yaw) * l.dx).s; l.dw = w; drives.push({ road: l.road, side: l.side, s: l.ds, w }); }
{ const b = ROADS.banksia.line; drives.push({ road: 'banksia', side: 1, s: b.near(PARENTS.x, -20).s, w: PARENTS.w }); }
drives.push({ road: 'jubilee', side: -1, s: sz(-346), w: 4 });
export const nearDrive = (road, side, s, m = 0) => drives.some(d => d.road === road && d.side === side && abs(d.s - s) < d.w / 2 + m);
export const atCorner = (road, side, s, m = 0) => !kerbs(road).some(k => k.side === side && s > k.s0 + (k.c0 ? m : -1) && s < k.s1 - (k.c1 ? m : -1));

export const POLES = [], TREES = [], LAMPS = [], PARKED = [];
const zones = id => BLOCKS.filter(b => b.road === id);
for (const [id, side, step, from] of [['jubilee', -1, 36, 10], ['banksia', -1, 34, 12], ['wattle', 1, 34, 24], ['mulga', -1, 34, 24]]) { const L = ROADS[id].line.len; for (let s = from; s < L; s += step) { let q = s; for (const d of [0, 2.5, -2.5, 5, -5, 7.5, -7.5]) if (!nearDrive(id, side, s + d, 0.9) && !atCorner(id, side, s + d, 0.5)) { q = s + d; break; } const p = ROADS[id].line.at(q, side * (ROADS[id].hw + 0.55)); if (atCorner(id, side, q, 0.2)) continue; POLES.push({ road: id, side, s: q, x: p.x, z: p.z, yaw: atan2(p.tx, p.tz) }); } }
// height of the trunk's foot comes from heightAt. s: size
const SORT = { reserve: ['gum', 'brush', 'gum'], grass: ['gum'], houses: ['jac', 'brush', 'brush', 'jac', 'bottle'], shops: ['plane'], oval: ['gum', 'gum', 'gum', 'brush'], ground: ['gum', 'brush'], station: ['brush'], works: ['jac'], parents: ['jac'], lane: ['jac'], wild: ['gum', 'gum', 'brush'] };
const nearPole = (x, z, m) => POLES.some(p => hypot(p.x - x, p.z - z) < m);
for (const id in ROADS) { if (id === 'hospital') continue; const R = ROADS[id], r = rng(id.length * 13 + 5); for (const side of [1, -1]) { let kind = 'jac'; for (let s = 6; s < R.line.len - 3; s += 11.5 + 5 * r()) { const b = zones(id).find(q => q.side === side && s >= q.s0 && s < q.s1); if (nearDrive(id, side, s, 1.5) || atCorner(id, side, s, 3)) continue; const l = SORT[b?.kind || 'houses']; if (r() < 0.45) kind = l[floor(r() * l.length)]; if (!l.includes(kind)) kind = l[0]; const p = R.line.at(s, side * (R.hw + 1.45)); if (nearPole(p.x, p.z, 4.2)) continue; TREES.push({ kind: b?.kind === 'shops' ? 'plane' : kind, x: p.x, z: p.z, s: (b?.kind === 'shops' ? 0.72 : 0.78) + 0.3 * r(), yaw: r() * 6.283, tint: r() * 2 - 1, road: id, at: s, side, verge: true }); } } }
// gardens, the oval, the hospital's grounds
for (const l of LOTS) { const R = rng(l.seed + 9), f = frameOf(l.road, l.side, l.s), put = (lx, lz, kind, s) => TREES.push({ kind, x: f.x + cos(f.yaw) * lx + sin(f.yaw) * lz, z: f.z - sin(f.yaw) * lx + cos(f.yaw) * lz, s, yaw: R() * 6.283, tint: R() * 2 - 1, road: l.road, at: l.s, side: l.side }); if (R() < 0.45) put(-l.drive * l.w * (0.24 + 0.14 * R()), -2.6 - R() * 0.8, ['bottle', 'palm', 'cypress', 'frangi'][floor(R() * 4)], 0.55 + 0.3 * R()); put(l.w * (R() - 0.5) * 0.9, -24 - 4 * R(), R() < 0.35 ? 'jac' : R() < 0.5 ? 'gum' : 'brush', 0.85 + 0.45 * R()); if (R() < 0.6) put(l.w * (R() - 0.5), -34 - 7 * R(), 'gum', 1 + 0.4 * R()); }
for (const b of BLOCKS) { const R = rng((b.seed || 7) + 70), n = floor((b.s1 - b.s0) / 7); if (b.kind === 'oval') for (let i = 0; i < n * 1.4; i++) { const s = b.s0 + (b.s1 - b.s0) * R(), far = R() < 0.55, p = ROADS[b.road].line.at(s, b.side * (ROADS[b.road].hw + (far ? 96 + 26 * R() : 8 + 9 * R()))); TREES.push({ kind: R() < 0.75 ? 'gum' : 'brush', x: p.x, z: p.z, s: 0.9 + 0.5 * R(), yaw: R() * 6.28, tint: R() * 2 - 1, road: b.road, at: s, side: b.side }); } if (b.kind === 'wild' || b.kind === 'reserve') for (let i = 0; i < n * 2.4; i++) { const s = b.s0 + (b.s1 - b.s0) * R(), p = ROADS[b.road].line.at(s, b.side * (ROADS[b.road].hw + 7 + 26 * R() ** 1.5)); TREES.push({ kind: R() < 0.7 ? 'gum' : 'brush', x: p.x, z: p.z, s: 0.8 + 0.5 * R(), yaw: R() * 6.28, tint: R() * 2 - 1, road: b.road, at: s, side: b.side }); } }
export const HOSPITAL = { x: 215.5, z: -636.6, w: 62, d: 15 };      // the middle of its front, which looks west; the car park lies between it and the road
{ for (const [x, z, k, s] of [[186, -664, 'brush', 0.9], [186, -650, 'jac', 0.85], [185, -628, 'jac', 0.9], [184, -612, 'brush', 0.9], [183, -596, 'gum', 1], [183, -578, 'jac', 0.9], [206, -664, 'jac', 0.8], [206, -619, 'brush', 0.75], [206, -607, 'jac', 0.8], [196, -690, 'gum', 1.2], [206, -590, 'gum', 1.3], [222, -590, 'gum', 1.2], [238, -650, 'gum', 1.3], [238, -620, 'gum', 1.2]]) TREES.push({ kind: k, x, z, s, yaw: x * z, tint: sin(x + z), road: 'jubilee', at: main.near(x, z).s, side: 1 }); }
for (const e of ENDS) { const f = endFrame(e), R = rng(e.seed); for (const [lx, lz, k] of [[-7, -30, 'gum'], [6, -33, 'gum'], [0, -36, 'brush'], [13, -29, 'jac']]) TREES.push({ kind: k, x: f.x + cos(f.yaw) * lx + sin(f.yaw) * lz, z: f.z - sin(f.yaw) * lx + cos(f.yaw) * lz, s: 0.9 + 0.4 * R(), yaw: R() * 6, tint: R() * 2 - 1, road: e.road, at: e.at ? ROADS[e.road].line.len - 1 : 1, side: 1 }); }
TREES.push({ kind: 'jac', x: -5.6, z: -15.2, s: 0.7, yaw: 1, tint: 0, road: 'banksia', at: ROADS.banksia.line.near(-5, -20).s, side: 1 });

// parked cars: along the kerb of the main road and in some drives. c: paint
export const PAINTS = ['#c9cdce', '#dedcd3', '#3c4348', '#7f1f1c', '#2c4a6b', '#6e7a70', '#a8a18e', '#24282b', '#8f9aa3', '#b6562b', '#4f6b58', '#d6c79a'];
{ const R = rng(77), K = ['hatch', 'sedan', 'wagon', 'ute', 'hatch', 'sedan', 'van']; const add = o => PARKED.push({ kind: K[floor(R() * K.length)], c: PAINTS[floor(R() * PAINTS.length)], ...o });
  for (const [id, side] of [['jubilee', 1], ['jubilee', -1], ['banksia', -1], ['mulga', -1]]) { const Q = ROADS[id]; for (let s = 20; s < Q.line.len - 8; s += 7.2) { const b = zones(id).find(q => q.side === side && s >= q.s0 && s < q.s1), shop = b?.kind === 'shops'; if (!b || R() > (shop ? 0.72 : b.kind === 'houses' ? 0.24 : 0.1) || nearDrive(id, side, s, 2.7) || atCorner(id, side, s, 4.5) || abs(s - JUNCTIONS[1].s) < 26 && id === 'jubilee' || id === 'wattle' && s < 62) continue; const p = Q.line.at(s, side * (Q.hw - 1.12)); add({ x: p.x, z: p.z, yaw: side > 0 ? atan2(p.tx, p.tz) : atan2(-p.tx, -p.tz), road: id, at: s, side }); } }
  for (const l of LOTS) if (l.drive && R() < 0.42) { const f = frameOf(l.road, l.side, l.s), z = -4.2 - R() * 0.8, x = l.dx; add({ x: f.x + cos(f.yaw) * x + sin(f.yaw) * z, z: f.z - sin(f.yaw) * x + cos(f.yaw) * z, yaw: f.yaw + (R() < 0.5 ? PI : 0), road: l.road, at: l.s, side: l.side, inDrive: true }); }
  for (let i = 0; i < 7; i++) for (const row of [0, 1]) if (R() < 0.62) add({ x: row ? 199.5 : 189.5, z: -626 + i * 2.9, yaw: row ? -PI / 2 : PI / 2, road: 'jubilee', at: main.near(189, -626 + i * 2.9).s, side: 1, lot: true }); }

for (let i = PARKED.length - 1; i >= 0; i--) if (TREES.some(t => hypot(t.x - PARKED[i].x, t.z - PARKED[i].z) < 2.6 && !t.verge)) PARKED.splice(i, 1);

// ---- tiles ---- pieces of 40 m along each road with everything on both sides of it
export const TILE = 40;
export const TILES = Object.keys(ROADS).filter(k => k !== 'hospital').flatMap(id => { const L = ROADS[id].line, n = max(1, Math.round(L.len / TILE)); return Array.from({ length: n }, (_, i) => { const s0 = L.len * i / n, s1 = L.len * (i + 1) / n, p = L.at((s0 + s1) / 2); return { id: id + i, road: id, s0, s1, x: p.x, z: p.z }; }); });

// ---- the way from the hospital to the house ----
export const RIDE = (() => {
  const h = ROADS.hospital, jl = ROADS.jubilee, b = ROADS.banksia, pts = [], j = JUNCTIONS[0], T = JUNCTIONS.find(j => j.id === 'corner'), hl = h.line.len, on = (R, s, off = R.lane) => { const p = R.line.at(s, off); return [p.x, p.z]; };
  const leg = (R, s0, s1, off) => { const n = Math.ceil(abs(s1 - s0) / 1.5), l = Array.from({ length: n + 1 }, (_, i) => on(R, s0 + (s1 - s0) * i / n, off)); pts.push(...l); }, round = (A, B, c, d, r) => { const I = cross(A, B, c, d), q = line([A, [...I, r], d], r, 0.4); for (let s = 0.4; s < q.len - 0.4; s += 0.8) { const p = q.at(s); pts.push([p.x, p.z]); } };
  leg(h, hl - 3, 15, -h.lane); round(on(h, 15, -h.lane), on(h, 14, -h.lane), on(jl, j.s + 14), on(jl, j.s + 15), 6.6); leg(jl, j.s + 15, jl.line.len - 17); round(on(jl, jl.line.len - 17), on(jl, jl.line.len - 16), on(b, T.s + 15), on(b, T.s + 16), 9.5);
  const e = b.line.near(PARENTS.x, -26).s; leg(b, T.s + 16, e - 10); round(on(b, e - 10), on(b, e - 9), [PARENTS.x, -14], [PARENTS.x, -13], 5.6); for (let z = -13; z <= -8.6; z += 1.1) pts.push([PARENTS.x, z]); return soften(line(pts, 250, 0.4), 0.25, 6);
})();
function cross(a, b, c, d) { const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / (r[0] * s[1] - r[1] * s[0]); return [a[0] + r[0] * t, a[1] + r[1] * t]; }
// even steps, and no bend begins all at once
export function soften(L, step = 0.25, w = 9) { const n = floor(L.len / step); let P = Array.from({ length: n + 1 }, (_, i) => { const p = L.at(i * step); return [p.x, p.z]; }); for (let k = 0; k < 2; k++) { const o = P; P = o.map((_, i) => { const r = min(w, i, o.length - 1 - i); let x = 0, z = 0; for (let j = -r; j <= r; j++) { x += o[i + j][0]; z += o[i + j][1]; } return [x / (2 * r + 1), z / (2 * r + 1)]; }); } return measure(P); }
void lerp; void PI;

// ---- on foot ----
// where a road can no longer be walked: metres along it, and which way is out
export const LIMITS = [{ road: 'jubilee', s: 5, out: -1 }, { road: 'banksia', s: ROADS.banksia.line.len - 0.5, out: 1 }, { road: 'banksia', s: ROADS.banksia.line.near(195.2, -17.1).s, out: -1, works: true }];
const laneDoor = of => { const b = BLOCKS.find(q => q.of === of && q.kind === 'lane'), f = frameOf(b.road, b.side, (b.s0 + b.s1) / 2); return f; }, off = (f, lx, lz) => ({ x: f.x + cos(f.yaw) * lx + sin(f.yaw) * lz, z: f.z - sin(f.yaw) * lx + cos(f.yaw) * lz });
// The two foot lanes meet a shared southern lane. Gates are on the far side.
export const SOUTH = { back: 14, path: 20, gate: 32, west: -39, split: 14, east: 66 };
// Remove distant garden scenery where the public path now runs.
for (let i = TREES.length - 1; i >= 0; --i) {
  const t = TREES[i];
  if (t.road === 'banksia' && t.x > SOUTH.west && t.x < SOUTH.east && t.z >= SOUTH.back) TREES.splice(i, 1);
}
for (const place of ['park', 'bush']) {
  const f = laneDoor(place), park = place === 'park';
  const a = park ? SOUTH.west : SOUTH.split, b = park ? SOUTH.split : SOUTH.east;
  const length = (SOUTH.path - f.z) / Math.cos(f.yaw + PI);
  const gate = off(f, 0, -length).x, id = place + 'Approach';
  const tile = { place, id, road: id, s0: a, s1: b, x: (a + b) / 2, z: 30, gate, length, entrance: off(f, 0, -(SOUTH.back - f.z) / Math.cos(f.yaw + PI)).x };
  TILES.push(tile);
  const r = rng(park ? 818 : 839);
  for (let i = 0; i < 36; i++) {
    const x = a + 1 + (b - a - 2) * r(), z = i < 7 ? 16.4 : i < 15 ? 24 : 34 + 29 * r();
    if (abs(x - gate) < 3.5 || abs(x - tile.entrance) < 2 || park && hypot(x - gate, z - 45) < 6) continue;
    TREES.push({ road: id, at: x, x, z, kind: park ? i % 3 ? 'jac' : 'plane' : i % 3 ? 'gum' : 'brush', yaw: r() * 6.28, s: .72 + .43 * r(), tint: r() * 2 - 1 });
  }
}
export const UNITGATE = { s: main.near(170, -704).s };
// to, at: the place behind it and where one stands there. x, z: the spot in front of it; sx, sz, yaw: where one stands on coming out, looking away from it
export const DOORS = (() => {
  const st = frameOf('jubilee', -1, BLOCKS.find(b => b.kind === 'station').s0 + 32), P = off(st, 0, -4.4), Q = off(st, 0, -3.0), lane = (to, at, text, way) => { const x = TILES.find(t => t.place === to).gate; return { id: to, to, at, text, way, x, z: SOUTH.gate - .8, sx: x, sz: SOUTH.gate - 2.4, yaw: 0 }; };
  const u = frameOf('jubilee', 1, UNITGATE.s), ua = off(u, 0, 0.5), ub = off(u, 0, 2.0);
  return [{ id: 'home', to: 'home', at: 'frontDoor', text: 'Go in', way: 'Home', x: -0.8, z: -13.0, sx: -0.8, sz: -14.4, yaw: 0 }, { id: 'hospital', to: 'ward', at: 'door', text: 'Into the hospital', way: 'The hospital', x: 212.6, z: -636.6, sx: 210.6, sz: -636.6, yaw: PI / 2 }, { id: 'station', to: 'station', at: 'front', text: 'Into the police station', way: 'The police station', x: P.x, z: P.z, sx: Q.x, sz: Q.z, yaw: st.yaw + PI }, { id: 'unit', to: 'unit', at: 'front', text: 'To the garden unit', way: 'The garden unit', x: ua.x, z: ua.z, sx: ub.x, sz: ub.z, yaw: u.yaw + PI },
    { id: 'road', to: 'road', at: 'start', text: 'Into the street works', way: 'The street works', x: 194.3, z: -9.2, sx: 192.6, sz: -9.2, yaw: PI / 2 }, lane('park', 'gate', 'Into the park', 'Jubilee Park'), lane('bush', 'start', 'To the bush walk', 'Mulga Creek Walk')];
})();
