// The lie of the land (metres, +x east, +z south, centred on the origin): heights, track, creek, regions and the edge. No three.js.
import { turn } from '../../engine/turn.js';
const { sin, cos, abs, min, max, hypot, floor, sqrt, PI } = Math;
export const BOUNDS = { w: 76, d: 60, h: 5, wall: 0.2 };
export const SUN = { dir: [0.70, 0.60, -0.42], color: [10.5, 8.1, 5.3] };
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const h2 = (x, y) => { const s = sin(x * 127.1 + y * 311.7) * 43758.5453; return s - floor(s); };
export function noise(x, y = 0) { const i = floor(x), j = floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v) * 2 - 1; }
export function rng(seed) { let s = seed * 7919 + 17; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

export const CLEARING = { x: -14, z: -12, r: 8 }, CARPARK = { x: -28.4, z: 20.6, hw: 5.6, hd: 5.4 }, LOOKOUT = { x: 27.5, z: -20 }, DEN = { x: 30.2, z: -2.6, yaw: -PI / 2 }, OLDTREE = { x: 26.2, z: 15.6 };
// paths: main first. w = half width of bare ground
export const PATHS = [
  { id: 'track', w: 0.85, pts: [[-28, 21], [-21, 20], [-13.5, 21], [-6.5, 17.5], [-2, 12], [0, 7.5], [0.6, 1.2], [-2.5, -4], [-7, -8.5], [-13, -12], [-9, -17.5], [-2, -18.5], [5.5, -17], [12, -14], [19, -15.5], [24.5, -19], [27.5, -20.5]] },
  { id: 'loop', w: 0.55, pts: [[24.5, -18], [25.5, -12], [23, -6.5], [18.5, -2.5], [16.4, 2.0], [16.0, 5.6], [12, 9.5], [5, 12], [-1.6, 12.2]] },
  { id: 'den', w: 0.4, pts: [[22.8, -6], [26, -3.6], [29, -2.7]] },
  { id: 'nook', w: 0.45, pts: [[12.5, 9.3], [18, 11.5], [22.5, 14], [24.4, 15.2]] },
  { id: 'grove', w: 0.45, pts: [[-16.6, -14.4], [-20.5, -14.5], [-25.5, -18.5], [-26.5, -21.5]] },
  { id: 'pad', w: 0.28, pts: [[18.8, -2.7], [12.5, -5], [5.5, -4.8], [-2.4, -4.2]] },      // worn by an animal rather than by boots
  { id: 'creekside', w: 0.4, pts: [[-1.4, -2.6], [-10, -1.6], [-19, -1.2], [-25, -2.6]] },
];
const cr = (p, t) => { const n = p.length - 1, i = min(n - 1, floor(t)), f = t - i, a = p[max(0, i - 1)], b = p[i], c = p[i + 1], d = p[min(n, i + 2)]; return [0, 1].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f)); };
for (const p of PATHS) { p.line = []; for (let t = 0; t <= p.pts.length - 1 + 1e-6; t += 0.125) p.line.push(cr(p.pts, t)); p.len = p.line.reduce((s, q, i) => i ? s + hypot(q[0] - p.line[i - 1][0], q[1] - p.line[i - 1][1]) : 0, 0); }
// a point and heading `m` metres along a path
export function along(id, m) { const L = PATHS.find(p => p.id === id).line; for (let i = 1; i < L.length; i++) { const d = hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); if (m <= d || i === L.length - 1) { const t = clamp(m / d); return { x: lerp(L[i - 1][0], L[i][0], t), z: lerp(L[i - 1][1], L[i][1], t), yaw: Math.atan2(-(L[i][0] - L[i - 1][0]), -(L[i][1] - L[i - 1][1])) }; } m -= d; } }
// segments as [x, z, dx, dz, 1 / length squared, length]: asked for tens of thousands of times while the land is made
const segs = l => Float64Array.from(l.flatMap(([a, b]) => { const dx = b[0] - a[0], dz = b[1] - a[1], q = dx * dx + dz * dz; return [a[0], a[1], dx, dz, 1 / q, Math.sqrt(q)]; }));
const near2 = (S, i, x, z) => { const ex = x - S[i], ez = z - S[i + 1], dx = S[i + 2], dz = S[i + 3], t = (ex * dx + ez * dz) * S[i + 4], k = t < 0 ? 0 : t > 1 ? 1 : t, u = ex - dx * k, v = ez - dz * k; return u * u + v * v; };
for (const p of PATHS) p.segs = segs(p.line.slice(1).map((q, i) => [p.line[i], q]));
// distance from the bare edge of the nearest path (negative = on it)
export function pathDist(x, z, only) {
  let best = 99; for (const p of PATHS) { if (only && only !== p.id) continue; const S = p.segs; let r = best + p.w; if (r <= 0) continue;
    for (let i = 0; i < S.length; i += 6) { const far = r + S[i + 5]; if (abs(S[i] - x) > far || abs(S[i + 1] - z) > far) continue; const d = near2(S, i, x, z); if (d < r * r) r = Math.sqrt(d); } best = min(best, r - p.w); }
  return best;
}

// The way home: up the bank behind the car park to the garden gate. Kept out of PATHS and EDGE, which everything planted by chance depends on.
export const LANE = { w: 0.62, pts: [[-31.4, 21.1], [-33.6, 21.15], [-35.4, 21.45], [-36.95, 21.75], [-39, 22.0], [-42.5, 21.6]] }, GATE = { x: -36.95, z: 21.75, yaw: 0.12 }, HOUSE = { x: -49, z: 20.5, hw: 3.6, hd: 6.4 };
const LS = segs(LANE.pts.slice(1).map((q, i) => [LANE.pts[i], q]));
export function laneDist(x, z) { if (x > -28 || x < -46 || abs(z - 21.5) > 8) return 99; let d = 1e9; for (let i = 0; i < LS.length; i += 6) d = min(d, near2(LS, i, x, z)); return Math.sqrt(d) - LANE.w; }
const laneY = x => 2.15 + 1.45 * ss(-32.0, -37.2, x) + 0.9 * ss(-38.2, -43, x);

export const WATER = -0.74, creekZ = x => 3.4 + 1.5 * sin(x * 0.17 + 0.4) + 0.6 * sin(x * 0.41 + 1);
export const BRIDGE = (() => { const z = creekZ(0.3); return { x: 0.3, z, hw: 0.74, hd: 2.75, top: 0.42, yaw: 0.0 }; })();
export const FORD = (() => { const z = creekZ(16.1); return { x: 16.15, z, hd: 1.9, top: -0.5 }; })();
// Where one can go. Third number: what the land does beyond the line to the next point, 0 = bank or rock going up, 1 = falls away.
export const EDGE = [[-31, -24, 0], [-22, -25, 0], [-12, -23, 0], [-4, -23, 0], [6, -23, 0], [15, -21, 0], [21, -25, 1], [29, -25, 1], [31.5, -19, 1], [29.5, -11, 0.5], [32.5, -7, 0], [33, 0, 0], [32.5, 7, 0.3], [31, 12, 0], [31, 19, 0], [25, 21.5, 0], [14, 18.5, 0], [6, 19.5, 0], [-3, 24, 0], [-13, 26.5, 0], [-21, 27.4, 0], [-35, 27.4, 0], [-35, 13.5, 0], [-29, 11, 0], [-31, 4, 0], [-31, -5, 0], [-27, -10, 0], [-31.5, -16, 0]];
const QD = new Float64Array(EDGE.length), ES = segs(EDGE.map((b, i) => [EDGE.at(i - 1), b]));
function outside(x, z) {       // metres outside (negative inside); leaves the distance to every side in QD
  let ins = false, d = 1e9; const n = EDGE.length;
  for (let i = 0, j = n - 1; i < n; j = i++) { const a = EDGE[j], b = EDGE[i]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) ins = !ins; const q = QD[i] = near2(ES, i * 6, x, z); if (q < d) d = q; }
  d = min(99, Math.sqrt(d)); return ins ? -d : d;
}
function kindOf(o) { const d = abs(o); let sw = 0, sk = 0; for (let i = 0, n = EDGE.length, j = n - 1; i < n; j = i++) { const w = Math.exp((d - Math.sqrt(QD[i])) * 0.55); sw += w; sk += w * EDGE[j][2]; } return sk / sw; }
export function edge(x, z) { const d = outside(x, z); return { d, get kind() { outside(x, z); return kindOf(d); } }; }       // { d: metres outside (negative inside), kind }
function shape(x, z) {
  const s = z - creekZ(x), as = abs(s), ed = outside(x, z), pd = pathDist(x, z), onPath = 1 - ss(0.1, 1.5, pd);
  let y = lerp(-1.02, 0.12, ss(0.75, 2.25, as)) + (s > 0 ? 2.1 * ss(1.8, 14, s) : 1.25 * ss(1.8, 10, -s));
  y += 4.1 * ss(10, 25, x) * ss(-5, -14, z);
  const flat = max(1 - ss(6.5, 9, hypot(x - CLEARING.x, z - CLEARING.z)), 1 - ss(0, 2.5, max(abs(x - CARPARK.x) - CARPARK.hw, abs(z - CARPARK.z) - CARPARK.hd)), 1 - ss(2.2, 4.5, hypot(x - LOOKOUT.x, z - LOOKOUT.z)));
  y += (0.30 * noise(x * 0.16 + 7, z * 0.16) + 0.10 * noise(x * 0.5, z * 0.5 + 9)) * (1 - 0.75 * onPath) * (1 - 0.9 * flat) * ss(0.8, 2.6, as) - 0.05 * onPath;
  y = lerp(y, x < -20 ? 2.15 : x > 15 ? 5.35 : 1.32, flat);
  if (ed > -0.7) {
    const e = { d: ed, kind: kindOf(ed) }, up = max(0, 1 - e.kind * 2), down = max(0, e.kind * 2 - 1), open = lerp(0.15, 1, ss(1.6, 4.5, as)), o = e.d + 0.5 * noise(x * 0.33, z * 0.33);
    y += up * open * (3.0 * ss(-0.5, 3.0, o) + 0.30 * max(0, o) * (0.8 + 0.6 * noise(x * 0.08, z * 0.08))) - down * (8 * ss(0.0, 3.0, o) + 1.25 * max(0, o));
    if (x > 30 && as < 5) y -= 1.3 * ss(0.5, 5, e.d) * (1 - ss(2, 5, as)) * 2;
  }
  { const l = laneDist(x, z); if (l < 2) y = lerp(laneY(x), y, ss(0.25, 1.9, l)); }
  return max(-26, y);
}
// The mesh and everybody's feet read the same grid, with the same diagonals.
export const GRID = { x0: -57, z0: -51, c: 0.75, nx: 156, nz: 136 }; const { x0, z0, c: C, nx, nz } = GRID, W1 = nx + 1;
export const HEIGHT = new Float32Array(W1 * (nz + 1)); for (let j = 0; j <= nz; j++) { await turn(); for (let i = 0; i <= nx; i++) HEIGHT[j * W1 + i] = shape(x0 + i * C, z0 + j * C); }
export function landAt(x, z) {
  const u = clamp((x - x0) / C, 0, nx - 1e-4), v = clamp((z - z0) / C, 0, nz - 1e-4), i = floor(u), j = floor(v), f = u - i, g = v - j, k = j * W1 + i, a = HEIGHT[k], b = HEIGHT[k + 1], c = HEIGHT[k + W1], d = HEIGHT[k + W1 + 1];
  return f + g < 1 ? a + (b - a) * f + (c - a) * g : d + (c - d) * (1 - f) + (b - d) * (1 - g);
}
export const deckAt = z => { const t = (z - BRIDGE.z) / BRIDGE.hd; return BRIDGE.top + 0.10 * (1 - t * t); };
// height under someone's feet: land, bridge deck or stepping stones
export function groundAt(x, z) {
  const y = landAt(x, z), dz = abs(z - BRIDGE.z);
  if (abs(x - BRIDGE.x) < BRIDGE.hw + 0.2 && dz < BRIDGE.hd + 0.7) return lerp(max(y, deckAt(z)), y, ss(BRIDGE.hd, BRIDGE.hd + 0.7, dz));
  if (abs(x - FORD.x) < 0.75 && abs(z - FORD.z) < FORD.hd) return max(y, FORD.top);
  return y;
}
export const slopeAt = (x, z) => hypot(landAt(x + 0.4, z) - landAt(x - 0.4, z), landAt(x, z + 0.4) - landAt(x, z - 0.4)) / 0.8;

// Regions: every point belongs to the nearest of these. Things are merged and shown per region.
export const SEEDS = { carpark: [-28, 21], wood: [-12, 19], gully: [0, 7], bank: [-15, -1], clearing: [-14, -12], grove: [-27, -20], upper: [4, -17], hill: [16, -13], lookout: [27, -20], den: [27, -4], ford: [14, 6], nook: [25, 15] };
export const roomAt = (x, z) => { let b = 'wood', d = 1e9; for (const k in SEEDS) { const q = (x - SEEDS[k][0]) ** 2 + (z - SEEDS[k][1]) ** 2; if (q < d) { d = q; b = k; } } return b; };

// ---- what never moves and stops you ----
const rect = (x, z, w, d, rot = 0, tag = 'land') => ({ x, z, w, d, rot, tag });
export const ROCKS = [];     // { x, z, r, sy, seed, y }: boulders, seen in land.js; the big ones block
export function rock(x, z, r, sy = 0.8, sink = 0.35, block = true) { ROCKS.push({ x, z, r, sy, sink, block, seed: ROCKS.length }); }
{
  const R = rng(5);
  for (let i = 0; i < EDGE.length; i++) { const a = EDGE[i], b = EDGE[(i + 1) % EDGE.length], L = hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 1.9), nx1 = (b[1] - a[1]) / L, nz1 = -(b[0] - a[0]) / L; for (let k = 0; k < n; k++) { const t = (k + 0.2 + 0.6 * R()) / n, x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t), cr = abs(z - creekZ(x)) < 3.2; if (a[0] < -20 && a[1] > 10 && b[1] > 10 && R() < 0.65) continue; if (R() < 0.55 || cr || a[2] > 0.9) { const r = 0.45 + 0.75 * R() * R() + (cr ? 0.35 : 0), o = a[2] > 0.9 ? 0.25 : 0.45; rock(x + nx1 * (o + r * 0.5), z + nz1 * (o + r * 0.5), r, 0.6 + 0.4 * R(), 0.4, false); } } }
  for (let x = -29; x < 31; x += 1.5) { if (abs(x - BRIDGE.x) < 2 || abs(x - FORD.x) < 1.6) continue; const s = R() < 0.5 ? -1 : 1; if (R() < 0.8) rock(x + R(), creekZ(x) + s * (0.5 + 0.9 * R()), 0.18 + 0.34 * R(), 0.7, 0.35, false); }
  for (const [x, z, r, sy] of [[23.4, -22.6, 0.95, 0.75], [31.6, -23.6, 1.1, 0.7], [24.6, -15.4, 0.7, 0.7], [30.3, -16.6, 0.8, 0.8], [-7.4, -19.9, 0.6, 0.8], [8.2, -14.7, 0.75, 0.8], [20.6, -9.4, 1.0, 0.8], [19.2, 8.6, 0.7, 0.75], [-21.5, -8.6, 0.8, 0.7], [27.9, -7.2, 0.9, 0.9], [4.4, 14.6, 0.6, 0.8], [-9.8, 14.1, 0.75, 0.7]]) rock(x, z, r, sy);
}
{ const l = ROCKS.filter(r => laneDist(r.x, r.z) > r.r + 0.25); ROCKS.splice(0, 1e9, ...l); }
// fallen trunks: { x, z, rot, len, r }
export const LOGS = [{ x: -9.6, z: 22.9, rot: 0.35, len: 6.5, r: 0.36 }, { x: -20.2, z: -6.9, rot: 1.15, len: 7.5, r: 0.42 }, { x: 9.2, z: -19.6, rot: -0.2, len: 6, r: 0.33 }, { x: 8.4, z: 6.6, rot: 0.6, len: 4.6, r: 0.27 }, { x: 21.0, z: 17.2, rot: -0.25, len: 6.2, r: 0.4 }, { x: -24.5, z: 7.2, rot: 1.9, len: 5, r: 0.3 }];
// the den: a slab over a hollow, open to the west
export const DENROCK = [[29.8, -5.15, 1.05, 1.15], [31.5, -5.2, 1.4, 1.35], [33.6, -2.7, 1.5, 1.4], [31.6, -0.05, 1.4, 1.3], [29.8, -0.1, 1.0, 1.1]];
export function solids(trees = []) {
  const out = [];
  for (let i = 0; i < EDGE.length; i++) { const a = EDGE[i], b = EDGE[(i + 1) % EDGE.length], L = hypot(b[0] - a[0], b[1] - a[1]), nx1 = (b[1] - a[1]) / L, nz1 = -(b[0] - a[0]) / L; if (a[0] === -35 && b[0] === -35) { out.push(rect(-35.6, 17.0, 1.2, 7.3, 0, 'edge'), rect(-35.6, 25.1, 1.2, 5.1, 0, 'edge'), rect(-36.4, 20.05, 2.8, 1.2, 0, 'edge'), rect(-36.4, 23.15, 2.8, 1.2, 0, 'edge'), rect(GATE.x - 0.05, GATE.z, 0.2, 2.6, GATE.yaw, 'gate')); continue; } out.push(rect((a[0] + b[0]) / 2 + nx1 * 0.6, (a[1] + b[1]) / 2 + nz1 * 0.6, L + 0.7, 1.2, Math.atan2(-(b[1] - a[1]), b[0] - a[0]), 'edge')); }
  // creek: the cut banks, except at the bridge and the stepping stones
  for (let x = -32; x < 33; x += 1.6) { const m = x + 0.8, a = [x, creekZ(x)], b = [x + 1.6, creekZ(x + 1.6)]; if (m > BRIDGE.x - 1.75 && m < BRIDGE.x + 1.75 || m > FORD.x - 1.6 && m < FORD.x + 1.6) continue; out.push(rect(m, (a[1] + b[1]) / 2, 1.75, 3.1, Math.atan2(-(b[1] - a[1]), 1.6), 'creek')); }
  for (const [o, d] of [[BRIDGE, BRIDGE.hd + 0.1], [FORD, 1.7]]) for (const s of [-1, 1]) { const in1 = o === BRIDGE ? 0.86 : 0.6, w = 1.75 - in1 + 0.3; out.push(rect(o.x + s * (in1 + w / 2), o.z, w, d * 2, 0, 'creek')); }
  for (const r of ROCKS) if (r.block) out.push(rect(r.x, r.z, r.r * 1.5, r.r * 1.5, r.seed, 'rock'));
  for (const [x, z, r] of DENROCK) out.push(rect(x, z, r * 1.5, r * 1.5, 0.3 * x, 'den'));
  for (const l of LOGS) out.push(rect(l.x, l.z, l.len, l.r * 1.8, l.rot, 'log'));
  for (const t of trees) out.push(rect(t.x, t.z, t.r * 1.7, t.r * 1.7, 0.4, 'tree'));
  return out;
}
void sqrt; void cos;

// The bear's own way: den, lower path, its pad along the creek, the track, the clearing. DEN.yaw looks out: 0 = +z, so that sin(yaw), cos(yaw) is where it faces.
export function bearTrail() {
  const get = (id, a, b) => { const l = PATHS.find(p => p.id === id).line, n = q => l.reduce((m, p, i) => hypot(p[0] - q[0], p[1] - q[1]) < hypot(l[m][0] - q[0], l[m][1] - q[1]) ? i : m, 0), i = n(a), j = n(b); return i <= j ? l.slice(i, j + 1) : l.slice(j, i + 1).reverse(); };
  return [[DEN.x + 0.7, DEN.z], ...get('den', [29, -2.7], [22.8, -6]), ...get('loop', [22.6, -6], [18.8, -2.7]), ...get('pad', [18.8, -2.7], [-2.4, -4.2]), ...get('track', [-2.8, -4.6], [-12, -11])].filter((p, i, l) => !i || hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) > 0.05);
}
