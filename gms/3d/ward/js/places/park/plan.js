// The lie of the park (metres, +x east, +z south, centred on the origin): heights, pond, paths, beds, regions, what blocks the way. No three.js.
import { turn } from '../../engine/turn.js';
const { sin, cos, abs, min, max, hypot, floor, atan2, PI } = Math;
export const BOUNDS = { w: 74, d: 58, h: 5, wall: 0.2 };
// towards the sun: low in the north-west, so shadows lie across the lawn to the south-east
export const SUN = { dir: [-0.80, 0.50, -0.42], color: [13.2, 8.6, 4.3] };
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const h2 = (x, y) => { const s = sin(x * 127.1 + y * 311.7) * 43758.5453; return s - floor(s); };
export function noise(x, y = 0) { const i = floor(x), j = floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v) * 2 - 1; }
export function rng(seed) { let s = seed * 7919 + 17; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

// where one can go: x0, z0, x1, z1
export const IN = [-35, -26, 35, 27], GATE = { x: 2, z: 27, w: 2.8 }, BACKGATE = { x: 35, z: 2.6, w: 2.0 };
export const LAWN = { x: 0, z: -1.5, rx: 14, rz: 9.4 }, RING = { rx: 16.1, rz: 11.5, w: 0.95 };
export const FOUNTAIN = { x: 1, z: 16, r: 1.75 }, BAND = { x: 0.5, z: -18.6, r: 3.0, y: 0 }, PLAY = { x: 25.2, z: 13.2, hw: 6.2, hd: 5.4 }, SHED = { x: 31.4, z: -5.6 };
export const POND = { x: -27, z: -4, rx: 7.2, rz: 9.2, y: -0.44 }, JETTY = { z: -4.6, x0: -18.7, x1: -25.2, hw: 0.95, y: 0.02 };
// signed metres to the water's edge, negative in the pond
export function pondD(x, z) { const dx = x - POND.x, dz = z - POND.z, a = atan2(dz, dx), r = 1 + 0.10 * sin(2 * a + 1.1) + 0.07 * sin(3 * a - 0.6); return (hypot(dx / POND.rx, dz / POND.rz) - r) * 7.8; }
export const shore = a => { const r = 1 + 0.10 * sin(2 * a + 1.1) + 0.07 * sin(3 * a - 0.6); return [POND.x + cos(a) * POND.rx * r, POND.z + sin(a) * POND.rz * r]; };

// ---- maze: 8 x 8 cells, hedges on a grid. One way in from the south, a surprise in the middle ----
export const MAZE = { x: 17.4, z: -24.4, n: 8, m: 8, c: 1.62, t: 0.5, h: 1.18 };
export const WALLS = (() => {
  const { n, m, x, z, c } = MAZE, R = rng(29), id = (i, j) => j * n + i, seen = new Set(), open = new Set(), key = (a, b) => a < b ? `${a}-${b}` : `${b}-${a}`, mid = [id(3, 3), id(4, 3), id(3, 4), id(4, 4)];
  for (const [a, b] of [[0, 1], [0, 2], [1, 3], [2, 3]]) open.add(key(mid[a], mid[b]));
  mid.forEach(q => seen.add(q)); const st = [[3, 7]]; seen.add(id(3, 7)); let joined = false;
  while (st.length) { const [i, j] = st.at(-1), o = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [i + a, j + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < m); if (!joined && seen.size > 48) { const t = o.find(([a, b]) => mid.includes(id(a, b))); if (t) { open.add(key(id(i, j), id(...t))); joined = true; } } const f = o.filter(([a, b]) => !seen.has(id(a, b))); if (!f.length) { st.pop(); continue; } const q = f[R() * f.length | 0]; open.add(key(id(i, j), id(...q))); seen.add(id(...q)); st.push(q); }
  for (const [a, b] of [[[0, 1], [0, 2]], [[6, 5], [7, 5]], [[1, 6], [1, 7]], [[5, 0], [6, 0]]]) open.add(key(id(...a), id(...b)));       // shortcuts, so nobody is stuck long
  const out = [], line = (get, k, len, at) => { let s = -1; for (let i = 0; i <= len; i++) { const w = i < len && get(i); if (w && s < 0) s = i; if (!w && s >= 0) { out.push(at(s, i)); s = -1; } } };
  for (let j = 0; j <= m; j++) line(i => j === 0 || j === m && i !== 3 || j > 0 && j < m && !open.has(key(id(i, j - 1), id(i, j))), 0, n, (a, b) => ({ x0: x + a * c, x1: x + b * c, z0: z + j * c, z1: z + j * c }));
  for (let i = 0; i <= n; i++) line(j => i === 0 || i === n || !open.has(key(id(i - 1, j), id(i, j))), 0, m, (a, b) => ({ x0: x + i * c, x1: x + i * c, z0: z + a * c, z1: z + b * c }));
  return out;
})();
export const MAZEDOOR = { x: MAZE.x + 3.5 * MAZE.c, z: MAZE.z + MAZE.m * MAZE.c }, MAZEMID = { x: MAZE.x + 4 * MAZE.c, z: MAZE.z + 4 * MAZE.c };
const mazeOut = (x, z) => max(abs(x - MAZEMID.x), abs(z - MAZEMID.z)) - MAZE.n * MAZE.c / 2;

// ---- paths ---- w = half width; kind: gravel or brick
const oval = Array.from({ length: 65 }, (_, i) => { const a = i / 64 * 2 * PI; return [LAWN.x + cos(a) * RING.rx, LAWN.z + sin(a) * RING.rz]; });
export const PATHS = [
  { id: 'ring', w: RING.w, line: oval },
  { id: 'spine', w: 1.05, brick: true, pts: [[2, 28.4], [2, 25], [1.3, 21.5], [1, 16], [0.8, 12.5], [0.2, 9.9]] },
  { id: 'cross', w: 0.85, brick: true, pts: [[-7.4, 16], [1, 16], [9.4, 16]] },
  { id: 'band', w: 1.2, pts: [[0.3, -12.6], [0.5, -14.6], [0.5, -16]] },
  { id: 'jetty', w: 0.8, pts: [[-15.6, -4.2], [-17.4, -4.6], [-19.2, -4.6]] },
  { id: 'west', w: 0.8, pts: [[-13.0, 5.3], [-18.5, 8.6], [-25, 11.4], [-28.6, 15.4], [-27, 21], [-20.5, 23.9], [-9, 23.7], [1.8, 23.6]] },
  { id: 'south', w: 0.8, pts: [[2.2, 23.6], [12, 23.9], [20, 22.6], [23.2, 18.4]] },
  { id: 'play', w: 0.8, pts: [[13.2, 5.2], [17.2, 8.4], [19.2, 10.8]] },
  { id: 'back', w: 0.8, pts: [[15.8, -3.8], [21.5, -6.6], [26.6, -3.4], [29.8, 1.6], [36.2, 2.6]] },
  { id: 'maze', w: 0.75, pts: [[22.8, -6.4], [23.1, -9], [23.07, -11.2]] },
  { id: 'swing', w: 0.7, pts: [[27.4, 8], [28.6, 4.6], [30.2, 1.8]] },
  { id: 'north', w: 0.75, pts: [[-9.6, -10.7], [-15.5, -14.6], [-21, -17.8], [-28, -19.6]] },
  { id: 'nook', w: 0.7, pts: [[9.8, -10.6], [11.6, -15.5], [10.4, -20.6], [6.6, -23.4]] },
];
const cr = (p, t) => { const n = p.length - 1, i = min(n - 1, floor(t)), f = t - i, a = p[max(0, i - 1)], b = p[i], c = p[i + 1], d = p[min(n, i + 2)]; return [0, 1].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f)); };
for (const p of PATHS) { if (!p.line) { p.line = []; for (let t = 0; t <= p.pts.length - 1 + 1e-6; t += 0.125) p.line.push(cr(p.pts, t)); } p.box = [0, 1].flatMap(k => [min(...p.line.map(q => q[k])), max(...p.line.map(q => q[k]))]); p.len = p.line.reduce((s, q, i) => i ? s + hypot(q[0] - p.line[i - 1][0], q[1] - p.line[i - 1][1]) : 0, 0); }
export function along(id, m) { const L = PATHS.find(p => p.id === id).line; for (let i = 1; i < L.length; i++) { const d = hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); if (m <= d || i === L.length - 1) { const t = clamp(m / d); return { x: lerp(L[i - 1][0], L[i][0], t), z: lerp(L[i - 1][1], L[i][1], t), yaw: atan2(-(L[i][0] - L[i - 1][0]), -(L[i][1] - L[i - 1][1])) }; } m -= d; } }
const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)); return hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
export function pathDist(x, z, only = null) { let best = 99; for (const p of PATHS) if ((!only || only(p)) && hypot(max(p.box[0] - x, 0, x - p.box[1]), max(p.box[2] - z, 0, z - p.box[3])) - p.w < best) for (let i = 1; i < p.line.length; i++) { if (abs(p.line[i][0] - x) > best + 3 || abs(p.line[i][1] - z) > best + 3) continue; best = min(best, seg(x, z, p.line[i - 1], p.line[i]) - p.w); } return best; }
const box = (x, z, r) => max(abs(x - r[0]) - r[2] / 2, abs(z - r[1]) - r[3] / 2);
export const gravelD = (x, z) => min(pathDist(x, z, p => !p.brick), hypot(x - BAND.x, z - BAND.z) - BAND.r - 1.5, box(x, z, [31.4, -3.1, 4.4, 2.6]));
export const brickD = (x, z) => min(pathDist(x, z, p => p.brick), hypot(x - FOUNTAIN.x, z - FOUNTAIN.z) - 3.35);
// flower beds: x, z, width, depth
export const ROSEBEDS = [[-4.95, 13.1, 5.6, 2.7], [6.95, 13.1, 5.6, 2.7], [-4.95, 18.9, 5.6, 2.7], [6.95, 18.9, 5.6, 2.7]];
export const BEDS = [...ROSEBEDS, [-3.1, 23.0 + 2.55, 6.6, 1.1], [7.2, 25.55, 6.6, 1.1], [31.4, -8.1, 5.6, 1.4]];
export const soilD = (x, z) => { let d = 99; for (const b of BEDS) d = min(d, box(x, z, b)); const r = hypot(x - BAND.x, z - BAND.z); if (z < BAND.z + 1.7) d = min(d, abs(r - 5.05) - 0.5); return d; };
export const playD = (x, z) => max(abs(x - PLAY.x) - PLAY.hw, abs(z - PLAY.z) - PLAY.hd);
export const mazeD = mazeOut, lawnD = (x, z) => (hypot((x - LAWN.x) / LAWN.rx, (z - LAWN.z) / LAWN.rz) - 1) * 11;

function shape(x, z) {
  let y = 0.9 * ss(-9, -25, z) + 0.35 * ss(18, 34, x) * ss(12, -6, z) + 0.14 * noise(x * 0.11 + 3, z * 0.11) + 0.05 * noise(x * 0.4, z * 0.4 + 9);
  const flat = max(1 - ss(-1, 3, playD(x, z)), 1 - ss(-1, 2, hypot(x - FOUNTAIN.x, z - FOUNTAIN.z) - 8.5));
  y = lerp(y, 0, flat); y = lerp(y, 0.9, 1 - ss(0.2, 3.5, mazeOut(x, z))); y = lerp(y, 0.30, 1 - ss(1.6, 3.6, hypot(x - SHED.x, z - SHED.z)));
  y = lerp(y, 0.06 * (1 - ss(0, 14, hypot(x - LAWN.x, z - LAWN.z))), 1 - ss(-3, 2.5, lawnD(x, z)));
  y = lerp(y, 0.62, 1 - ss(3.6, 7.5, hypot(x - BAND.x, z - BAND.z)));
  const pd = pathDist(x, z); y -= 0.03 * (1 - ss(-0.1, 0.35, pd));
  const p = pondD(x, z); y = lerp(-0.30, y, ss(0.1, 5.5, p)); if (p < 0.5) y = lerp(-1.5, y, ss(-3.4, 0.5, p));
  if (x < -34.5 || z < -26.5 || x > 35.5) y += 0.25 * ss(0, 6, max(-34.5 - x, -26.5 - z, x - 35.5));
  return lerp(y, -0.35, ss(27.3, 28.3, z));
}
export const GRID = { x0: -57, z0: -51, c: 0.75, nx: 152, nz: 112 }; const { x0, z0, c: C, nx, nz } = GRID, W1 = nx + 1;
export const HEIGHT = new Float32Array(W1 * (nz + 1)); for (let j = 0; j <= nz; j++) { await turn(); for (let i = 0; i <= nx; i++) HEIGHT[j * W1 + i] = shape(x0 + i * C, z0 + j * C); }
export function landAt(x, z) {
  const u = clamp((x - x0) / C, 0, nx - 1e-4), v = clamp((z - z0) / C, 0, nz - 1e-4), i = floor(u), j = floor(v), f = u - i, g = v - j, k = j * W1 + i, a = HEIGHT[k], b = HEIGHT[k + 1], c = HEIGHT[k + W1], d = HEIGHT[k + W1 + 1];
  return f + g < 1 ? a + (b - a) * f + (c - a) * g : d + (c - d) * (1 - f) + (b - d) * (1 - g);
}
BAND.y = landAt(BAND.x, BAND.z) + 0.62; export const STEPS = { x: BAND.x, z0: BAND.z + 2.75, z1: BAND.z + 4.15, hw: 0.95 };
// height under someone's feet: land, bandstand floor and its steps, jetty, street behind the gate
export function groundAt(x, z) {
  const y = landAt(x, z), d = hypot(x - BAND.x, z - BAND.z);
  if (abs(x - STEPS.x) < STEPS.hw + 0.2 && z > BAND.z && z < STEPS.z1) return max(y, lerp(BAND.y, landAt(STEPS.x, STEPS.z1), clamp((z - STEPS.z0) / (STEPS.z1 - STEPS.z0))));
  if (d < BAND.r + 0.12) return BAND.y;
  if (abs(z - JETTY.z) < JETTY.hw + 0.15 && x < JETTY.x0 + 0.5 && x > JETTY.x1 - 0.3) return max(y, lerp(JETTY.y, y, ss(JETTY.x0 - 0.3, JETTY.x0 + 0.5, x)));
  return z > 27.2 ? max(y, -0.02) : y;
}
export const slopeAt = (x, z) => hypot(landAt(x + 0.4, z) - landAt(x - 0.4, z), landAt(x, z + 0.4) - landAt(x, z - 0.4)) / 0.8;

// Regions: every point belongs to the nearest of these. Things are merged and shown per region.
export const SEEDS = { gate: [2, 25], roses: [1, 15], lawn: [0, -2], band: [1, -19], pond: [-24, -5], figwalk: [-21, 18], play: [25, 14], shed: [28, -1], maze: [24, -18] };
export const roomAt = (x, z) => { let b = 'lawn', d = 1e9; for (const k in SEEDS) { const q = (x - SEEDS[k][0]) ** 2 + (z - SEEDS[k][1]) ** 2; if (q < d) { d = q; b = k; } } return b; };

// ---- what never moves and stops you ----
const rect = (x, z, w, d, rot = 0, tag = 'land') => ({ x, z, w, d, rot, tag });
export function solids(trees = []) {
  const o = [], [a, b, c, d] = IN, g = GATE.w / 2, k = BACKGATE.w / 2;
  o.push(rect((a + c) / 2, b - 0.6, c - a + 2.4, 1.2, 0, 'hedge'), rect(a - 0.6, (b + d) / 2, 1.2, d - b + 2.4, 0, 'hedge'));
  o.push(rect((a + GATE.x - g) / 2, d + 0.3, GATE.x - g - a, 0.6, 0, 'railings'), rect((c + GATE.x + g) / 2, d + 0.3, c - GATE.x - g, 0.6, 0, 'railings'), rect(GATE.x, d + 1.0, GATE.w + 1, 0.5, 0, 'gate'));
  o.push(rect(c + 0.6, (b + BACKGATE.z - k) / 2, 1.2, BACKGATE.z - k - b, 0, 'hedge'), rect(c + 0.6, (d + BACKGATE.z + k) / 2, 1.2, d - BACKGATE.z - k, 0, 'hedge'), rect(c + 1.3, BACKGATE.z, 0.5, BACKGATE.w + 1, 0, 'gate'));
  const N = 44; for (let i = 0; i < N; i++) { const p = shore(i / N * 2 * PI), q = shore((i + 1) / N * 2 * PI), mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2; if (mx > POND.x && abs(mz - JETTY.z) < 1.5) continue; const L = hypot(q[0] - p[0], q[1] - p[1]), ux = -(q[1] - p[1]) / L, uz = (q[0] - p[0]) / L, s = (mx - POND.x) * ux + (mz - POND.z) * uz > 0 ? -1 : 1; o.push(rect(mx + ux * s * 0.45, mz + uz * s * 0.45, L + 0.25, 1.1, atan2(-(q[1] - p[1]), q[0] - p[0]), 'pond')); }
  const L = JETTY.x0 - JETTY.x1; for (const s of [-1, 1]) o.push(rect((JETTY.x0 + JETTY.x1) / 2 - 0.35, JETTY.z + s * (JETTY.hw + 0.5), L - 0.7, 1.0, 0, 'jetty')); o.push(rect(JETTY.x1 - 0.5, JETTY.z, 1, 3.4, 0, 'jetty'));
  o.push(rect(FOUNTAIN.x, FOUNTAIN.z, FOUNTAIN.r * 1.9, FOUNTAIN.r * 1.45, 0, 'fountain'), rect(FOUNTAIN.x, FOUNTAIN.z, FOUNTAIN.r * 1.45, FOUNTAIN.r * 1.9, 0, 'fountain'));
  // bandstand: the drop between floor and lawn, open at the steps
  for (let i = 0; i < 8; i++) { const t = i * PI / 4, x = BAND.x + sin(t) * (BAND.r - 0.13), z = BAND.z + cos(t) * (BAND.r - 0.13); if (i) o.push(rect(x, z, 2.42, 0.18, t, 'bandstand')); } for (const s of [-1, 1]) o.push(rect(STEPS.x + s * (STEPS.hw + 0.12), (STEPS.z0 + STEPS.z1) / 2, 0.2, STEPS.z1 - STEPS.z0, 0, 'steps'));
  for (const w of WALLS) o.push(rect((w.x0 + w.x1) / 2, (w.z0 + w.z1) / 2, w.x1 - w.x0 + MAZE.t, w.z1 - w.z0 + MAZE.t, 0, 'maze'));
  for (const t of trees) { const r = t.kind === 'fig' ? t.r * 2.5 : t.r * 1.8; o.push(rect(t.x, t.z, r, r, 0.4, 'tree')); }
  return o;
}
