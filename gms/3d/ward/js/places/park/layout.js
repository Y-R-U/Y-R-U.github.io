// What stands where in the park. Trees cannot be broken; everything in PLACEMENTS can. The same list every time. No three.js.
import { IN, GATE, LAWN, RING, FOUNTAIN, BAND, PLAY, SHED, JETTY, MAZEMID, MAZEDOOR, ROSEBEDS, rng, pathDist, pondD, playD, mazeD, brickD, landAt, shore, solids } from './plan.js';
const { hypot, abs, PI, sin, cos, max, atan2 } = Math, E = PI / 2, D = PI / 180, N = {};
export const PLACEMENTS = [];
const put = (type, x, z, rot = 0, variant = 1) => { const bay = N[type] = (N[type] || 0) + 1; PLACEMENTS.push({ type, bay, x: +x.toFixed(3), z: +z.toFixed(3), rot: +rot.toFixed(3), variant, place: 'park' }); return type + bay; };
// a spot beside the ring path, looking at the lawn; deg 0 = east, 90 = south
const ring = (type, deg, out, v = 1, turn = 0) => { const a = deg * D, x = LAWN.x + cos(a) * RING.rx, z = LAWN.z + sin(a) * RING.rz, nx = cos(a) / RING.rx, nz = sin(a) / RING.rz, l = hypot(nx, nz); return put(type, x + nx / l * out, z + nz / l * out, atan2(-nx, -nz) + turn, v); };

// ---- rose garden ----
ROSEBEDS.forEach(([x, z, w, d], b) => {
  for (let i = 0; i < 6; i++) put('rose', x - w / 2 + 0.85 + (i % 3) * 1.95 + (i > 2 ? 0 : 0.12), z + (i > 2 ? 0.52 : -0.52) + 0.06 * sin(i * 3 + b), i * 1.7 + b, 1 + (b + (i > 2 ? 1 : 0)) % 4);
  const far = z < 16 ? -1 : 1; for (let i = 0; i < 4; i++) put('boxhedge', x - w / 2 + 0.7 + i * 1.4, z + far * (d / 2 + 0.05), 0); const side = x < 0 ? -1 : 1; put('boxhedge', x + side * (w / 2 + 0.28), z - far * 0.45, E);
});
put('topiary', -9.0, 16.0, E, 1); put('topiary', 10.75, 16.0, 0, 3);
for (const [x, z] of [[-1.55, 13.45], [3.55, 13.45], [-1.55, 18.55], [3.55, 18.55]]) put('flowertub', x, z, x, 1 + (z > 16 ? 1 : 0));
for (const s of [-1, 1]) put('parkbench', FOUNTAIN.x + s * 6.0, 16 + s * 1.32, s < 0 ? PI : 0);         // turned below
PLACEMENTS.at(-2).rot = 0; PLACEMENTS.at(-2).z = 14.72; PLACEMENTS.at(-1).rot = +PI.toFixed(3); PLACEMENTS.at(-1).z = 17.28;
// ---- gate ----
put('parksign', 4.7, 24.95, PI, 1); put('litterbin', -0.45, 22.3, 0.4); put('topiary', 0.0, 24.7, 0, 2); put('topiary', 3.95, 21.9, 0, 2); put('parklamp', -1.3, 20.95, 0); put('parklamp', 3.45, 26.2, 0);
for (let i = 0; i < 4; i++) { put('annuals', -5.4 + i * 1.5, 25.55, i, 1 + i % 3); put('annuals', 4.9 + i * 1.5, 25.55, i * 2, 1 + (i + 1) % 3); }
// ---- round the lawn ----
for (const a of [118, 60, 163, 211, 252, 288, 333, 14]) ring('parkbench', a, 1.62);
for (const a of [105, 75, 154, 201, 243, 298, 326, 24]) ring('parklamp', a, 1.45);
for (const a of [127, 221, 343]) ring('litterbin', a, 1.5);
for (const [x, z, r] of [[-8.6, -7.4, 0.55], [8.7, -7.3, -0.55], [-8.8, 4.5, -0.55], [8.7, 4.6, 0.55], [-10.2, -6.4, 0.72], [10.3, 3.6, 0.72]]) put('hooprail', x * 1.03, z * 1.03, r);
for (const [x, z] of [[0, -1.5], [3.4, 1.2], [-3.6, 0.6], [-1.2, -4.8], [4.2, -3.9], [-5.6, -3.4], [1.0, 3.8], [6.9, -0.6]]) put('turf', x, z, x + z);
put('parksign', -10.6, 8.3, -0.75, 7); put('parksign', -2.5, 14.72, 0, 3); put('drinkfountain', 12.9, 7.8, 0.4);
// ---- bandstand ----
for (let i = 1; i < 8; i++) { const t = i * PI / 4; put('bandrail', BAND.x + sin(t) * (BAND.r - 0.13), BAND.z + cos(t) * (BAND.r - 0.13), t); }
for (const s of [-1, 1]) put('flowertub', BAND.x + s * 1.72, BAND.z + 4.0, s, 2);
for (let i = 0; i < 9; i++) { const t = (62 + i * 29.5) * D; put(i % 3 === 1 ? 'lavender' : 'annuals', BAND.x + sin(t) * 5.05, BAND.z + cos(t) * 5.05, t, 1 + i % 3); }
put('parkbench', 8.9, -23.9, -2.5); put('litterbin', 12.1, -13.9, 0.2);
for (const [x, z, r] of [[-2.7, -12.35, 0.24], [-1.95, -12.5, 0.12], [2.85, -12.5, -0.14], [3.6, -12.3, -0.26]]) put('parkchair', x, z, PI + r, 1 + Math.round(abs(x)) % 3);
// ---- pond ----
put('swansign', -17.5, -10.9, 1.15); put('swanmess', -3.6, -13.6, 0.7);
for (let i = 0; i < 4; i++) put('deckboards', JETTY.x0 - 0.95 - i * 1.62, JETTY.z, 0, 1 + i % 2);
put('lifering', -18.0, -6.35, E); put('parksign', -17.7, -2.7, E, 4); put('litterbin', -18.6, -8.9, 0.3); put('parkbench', -20.1, 9.95, PI + 0.35); put('parkbench', -20.9, -15.9, 0.45 - E + 0.5);
for (const d of [-44, -31, 24, 37, 50, 64, 78, 95, 262, 283, 305]) { const [x, z] = shore(d * D), l = hypot(x + 27, z + 4); put('reeds', x + (x + 27) / l * 0.12, z + (z + 4) / l * 0.12, d, 1 + (abs(d) % 3)); }
// ---- fig, chess ----
put('chesstable', 19.4, 5.6, 0.3); put('chessstool', 18.75, 5.42, 0); put('chessstool', 20.05, 5.8, 0); PLACEMENTS.at(-2).x -= 0.12; PLACEMENTS.at(-1).x += 0.12;
put('parkbench', 24.9, 3.5, -E - 0.5); put('parkbench', -25.6, 18.7, E + 0.35 + PI); put('parklamp', -24.6, 13.2, 0); put('parklamp', -12.4, 21.9, 0);
// ---- playground ----
put('slide', 28.4, 11.2, 0.0); put('swings', 24.6, 16.2, 0); put('springhorse', 21.4, 10.4, 0.9, 1); put('springhorse', 23.4, 9.6, 0.2, 2); put('seesaw', 24.2, 12.6, 0.35);
put('parkbench', 18.25, 14.2, E); put('litterbin', 18.3, 16.2, 0); put('parklamp', 18.35, 12.1, 0); put('parksign', 20.6, 7.1, PI - 0.6, 6);
// ---- shed, back gate ----
put('shed', SHED.x, SHED.z, 0); put('barrow', 28.9, -4.0, 0.7); put('wateringcan', 30.0, -3.8, 0.5); put('gardentools', 32.86, -5.3, E); put('gnome', 33.6, -3.6, -0.5); put('seedtrays', 34.2, -5.6, -E);
for (const [x, z, r] of [[28.8, -5.6, 0.1], [28.75, -6.15, 0.15], [28.7, -6.75, -0.1]]) put('mulchbag', x, z, r);
for (let i = 0; i < 3; i++) put('lavender', 29.6 + i * 1.7, -8.1, i); put('parksign', 32.9, 0.6, -E + 0.5, 5); put('parklamp', 30.8, 3.4, 0);
// ---- maze ----
put('birdbath', MAZEMID.x, MAZEMID.z, 0); put('parksign', MAZEDOOR.x - 1.55, MAZEDOOR.z + 0.95, 0.1, 2); for (const s of [-1, 1]) put('flowertub', MAZEDOOR.x + s * 1.35, MAZEDOOR.z + (s < 0 ? 1.9 : 0.75), s, 1);

// ---- trees ---- r = trunk radius, s = size
export const TREES = [];
const tree = (kind, x, z, s = 1, more = {}) => { const R = rng(Math.round(abs(x * 31 + z * 17)) + 3); TREES.push({ kind, x, z, s, r: { fig: 0.62, jac: 0.22, plane: 0.27, palm: 0.27 }[kind] * s, yaw: R() * 6.28, tint: (R() - 0.5) * 0.5, y: landAt(x, z) - 0.06, in: true, ...more }); };
tree('fig', -11.4, -21.2, 1.0); tree('fig', -21.6, 18.6, 1.08); tree('fig', 21.6, 0.7, 0.94);
for (const [x, z, s] of [[-12.2, 11.9, 1.05], [12.7, 12.4, 1], [7.3, -15.0, 0.95], [-6.6, -14.9, 0.9], [14.7, -18.6, 1.1], [13.4, 26.0, 0.95], [-10.4, 26.0, 1], [-18.9, -13.1, 0.95]]) tree('jac', x, z, s);
for (const [x, z, s] of [[31.6, 22.4, 1.1], [33.3, 10.2, 0.9], [15.0, 19.0, 0.95], [32.9, -11.4, 0.95], [-32.6, 12.4, 1.1], [-31.2, -23.6, 1.05], [-22.6, -23.4, 0.95], [-2.6, -25.0, 0.85]]) tree('plane', x, z, s);
tree('palm', -5.75, 25.75, 1); tree('palm', 9.8, 25.75, 1.05);
{ const R = rng(77); for (let i = 0, n = 0; i < 4000 && n < 52; i++) { const x = -54 + R() * 108, z = -48 + R() * 74, o = max(IN[0] - x, x - IN[2], IN[1] - z); if (o < 2.4 || o > 20 || R() > 1.2 - o / 22 || z > 25 || TREES.some(t => hypot(t.x - x, t.z - z) < (t.in ? 4 : 3.6 + o * 0.08))) continue; TREES.push({ kind: R() < 0.12 ? 'jac' : 'plane', x, z, s: 0.8 + 0.5 * R(), r: 0.25, yaw: R() * 6.28, tint: (R() - 0.5) * 0.9, y: landAt(x, z) - 0.06, in: false }); n++; } }
export const SOLIDS = solids(TREES.filter(t => t.in));
// petals under the jacarandas: x, z, radius
export const PETALS = TREES.filter(t => t.kind === 'jac' && t.in).map(t => [t.x, t.z, 4.6 * t.s]);

// The park after a big fight: the lawn torn up, a trail through the rose garden, benches and tubs over.
export const AFTERMATH = (() => {
  const S = { turf: [3, 3, 2, 3, 2, 3, 1, 2], parkbench: { 3: 2, 4: 3, 10: 1 }, hooprail: [3, 2, 1, 3, 0, 2], parklamp: { 3: 1, 4: 2 }, litterbin: { 3: 3, 1: 2 }, flowertub: [3, 2, 2, 3, 2, 0], parksign: { 2: 3 }, topiary: { 1: 2, 4: 1 }, bandrail: { 1: 2, 7: 1 }, drinkfountain: [0], chesstable: [1] }, l = [];
  for (const p of PLACEMENTS) { const q = S[p.type], id = p.type + p.bay, a = atan2(p.z - 5, p.x), h = abs(sin(p.x * 12.9 + p.z * 7.7)); let s = q ? (Array.isArray(q) ? q[p.bay - 1] : q[p.bay]) || 0 : 0;
    if (p.type === 'rose') s = p.x < 0 ? (h < 0.75 ? 3 : 2) : p.z < 16 ? (h < 0.5 ? 2 : h < 0.8 ? 1 : 0) : h < 0.2 ? 1 : 0; if (p.type === 'boxhedge') s = p.x < 0 && p.z < 16 ? (h < 0.6 ? 3 : 2) : p.x < 0 ? (h < 0.5 ? 2 : 1) : p.z < 12 && h < 0.4 ? 1 : 0;
    if (s) l.push([id, s, +cos(a).toFixed(2), +sin(a).toFixed(2)]); }
  return l;
})();
void GATE; void PLAY; void pathDist; void pondD; void playD; void mazeD; void brickD;
