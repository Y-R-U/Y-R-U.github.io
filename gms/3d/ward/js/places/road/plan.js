// The lie of the street (metres, +x east, +z south, centred on the origin): heights, trench, pit, regions, what blocks the way. No three.js.
const { sin, abs, min, max, hypot, floor, PI } = Math;
export const BOUNDS = { w: 66, d: 38, h: 5, wall: 0.2 };
// where the origin lies on the common map, whose own origin is the middle of the parents' house; same compass everywhere. Their front street, further east
export const MAP = { x: 230, z: -9, yaw: 0 };
// towards the sun: north-east, the middle of the morning
export const SUN = { dir: [0.60, 0.68, -0.42], color: [11.8, 10.2, 7.9] };
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const h2 = (x, y) => { const s = sin(x * 127.1 + y * 311.7) * 43758.5453; return s - floor(s); };
export function noise(x, y = 0) { const i = floor(x), j = floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v) * 2 - 1; }
export function rng(seed) { let s = seed * 7919 + 17; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

// where one can go: x0, z0, x1, z1
export const IN = [-32, -16.9, 31.3, 18.4];
// across the street, from north to south
export const Z = { fenceN: -17, pathN0: -16.8, pathN1: -15.2, kerbN: -12.6, kerbS: -3.6, pathS0: -1.0, pathS1: 0.6, fenceS: 0.95, mid: -8.1 };
export const EXIT = { x: -32, z: -0.2, w: 1.5 };
export const DUG = [-21, -8.0, 26, -3.6], TRENCH = { x0: -17, x1: 10, z0: -6.6, z1: -5.2, y: -1.75 }, PIT = { x0: 10, x1: 20, z0: -8.2, z1: -1.6, y: -1.15 }, RAMP = { x0: 20, x1: 24, z0: -7.4, z1: -4.2 };
export const BRIDGES = [-12, 0.5], BRIDGE = { hw: 0.62, z0: -7.15, z1: -4.65, y: -0.165 };
export const LOT = [4, 0.95, 18.4, 18.5], SHELL = [20.2, 3.4, 31.4, 17.5];
// site heaps: x, z, radius, height, what of
export const HEAPS = [[7.0, 16.4, 1.7, 1.15, 'sand'], [14.9, 16.6, 1.8, 1.3, 'gravel'], [4.6, -13.9, 1.45, 0.95, 'clay'], [22.6, -2.6, 1.0, 0.7, 'clay']];
// house drives: x, side
export const DRIVES = [[-21.6, -1], [-7.4, -1], [7.8, -1], [22.6, -1], [-18.2, 1], [-1.2, 1]];
export const HUT = { x: 5.45, z: 5.6, w: 2.3, d: 4.9 }, DIGGER = { x: 15.4, z: -10.4, yaw: 0 };

const inside = (x, z, r) => x > r[0] && x < r[2] && z > r[1] && z < r[3];
export const deep = (x, z) => x > TRENCH.x0 && x < TRENCH.x1 && z > TRENCH.z0 && z < TRENCH.z1 ? 2 : x > PIT.x0 && x < PIT.x1 && z > PIT.z0 && z < PIT.z1 ? 1 : 0;
export function landAt(x, z) {
  const d = deep(x, z); if (d === 2) return TRENCH.y + 0.04 * noise(x * 1.3, z * 2); if (d === 1) return PIT.y + 0.05 * noise(x * 0.8, z * 0.8);
  if (x >= RAMP.x0 && x < RAMP.x1 && z > RAMP.z0 && z < RAMP.z1) return lerp(PIT.y, -0.24, (x - RAMP.x0) / (RAMP.x1 - RAMP.x0)) + 0.02 * noise(x, z * 2);
  if (inside(x, z, DUG)) return -0.24 + 0.03 * noise(x * 0.9, z * 1.3);
  if (z > Z.kerbN && z < Z.kerbS) return -0.15 + 0.06 * (1 - ((z - Z.mid) / 4.5) ** 2);
  if (inside(x, z, LOT)) return 0.05 * noise(x * 0.5, z * 0.5) * ss(0.95, 2.5, z);
  const strip = z > Z.pathN1 && z < Z.kerbN ? min(z - Z.pathN1, Z.kerbN - z) : z > Z.kerbS && z < Z.pathS0 ? min(z - Z.kerbS, Z.pathS0 - z) : 0; return 0.05 * ss(0, 1.1, strip);
}
export function groundAt(x, z) { if (z > BRIDGE.z0 && z < BRIDGE.z1 && BRIDGES.some(b => abs(x - b) < BRIDGE.hw + 0.12)) return BRIDGE.y; return landAt(x, z); }
export const GRID = { x0: -72, z0: -48, c: 1, nx: 144, nz: 92 };
// Regions: every point belongs to the nearest of these. Things are merged and shown per region.
export const SEEDS = { west: [-26, -8], lane: [-11, -8], bridge: [2, -8], pit: [16, -7], east: [28, -8], lot: [11, 9] };
export const roomAt = (x, z) => { let b = 'west', d = 1e9; for (const k in SEEDS) { const q = (x - SEEDS[k][0]) ** 2 + (z - SEEDS[k][1]) ** 2; if (q < d) { d = q; b = k; } } return b; };
// proposals for js/game/tuning.js (see NOTES.md)
export const THIN = [[-26.4, -6.0], [-14.6, -11.4], [-3.6, -10.8], [13.4, -5.6], [11.0, 8.6], [27.0, -8.6], [-23.4, -0.6]];

const rect = (x, z, w, d, rot = 0, tag = 'land') => ({ x, z, w, d, rot, tag });
export function solids(trees = []) {
  const o = [], [a, b, c, d] = IN, span = (x0, z0, x1, z1, tag) => o.push(rect((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 0, tag));
  span(a - 1.5, b - 1.2, c + 1.5, b, 'fence'); span(a - 1.5, Z.fenceS, LOT[0], Z.fenceS + 1.2, 'fence');
  span(a - 0.6, b, a, EXIT.z - EXIT.w / 2, 'barrier'); span(a - 0.6, EXIT.z + EXIT.w / 2, a, Z.fenceS, 'barrier'); span(a - 1.9, EXIT.z - 1.2, a - 1.4, EXIT.z + 1.2, 'exit');
  span(c, b, c + 0.6, d + 0.8, 'mesh'); span(LOT[0] - 1.2, Z.fenceS, LOT[0], d + 0.6, 'mesh'); span(LOT[0] - 1.2, d, LOT[2] + 1, d + 0.8, 'mesh'); span(LOT[2] - 0.1, Z.fenceS + 0.1, LOT[2] + 0.5, d + 0.6, 'mesh');
  span(LOT[0], Z.fenceS - 0.05, 9.2, Z.fenceS + 0.05, 'mesh'); span(13.6, Z.fenceS - 0.05, c, Z.fenceS + 0.05, 'mesh');
  { const T = TRENCH, x = [T.x0, ...BRIDGES.flatMap(q => [q - BRIDGE.hw, q + BRIDGE.hw]), T.x1]; for (let i = 0; i < x.length; i += 2) span(x[i], T.z0, x[i + 1], T.z1, 'trench'); for (const q of BRIDGES) for (const s of [-1, 1]) span(q + s * (BRIDGE.hw + 0.05) - 0.04, T.z0, q + s * (BRIDGE.hw + 0.05) + 0.04, T.z1, 'trench'); }
  const P = PIT, R = RAMP, t = 0.14; span(P.x0 - t, P.z0 - t, P.x1 + t, P.z0 + t, 'pit'); span(P.x0 - t, P.z1 - t, P.x1 + t, P.z1 + t, 'pit'); span(P.x0 - t, P.z0, P.x0 + t, P.z1, 'pit'); span(P.x1 - t, P.z0, P.x1 + t, R.z0, 'pit'); span(P.x1 - t, R.z1, P.x1 + t, P.z1, 'pit'); span(P.x1, R.z0 - t, R.x1 - 0.6, R.z0 + t, 'pit'); span(P.x1, R.z1 - t, R.x1 - 0.6, R.z1 + t, 'pit');
  for (const [x, z, r] of HEAPS) { o.push(rect(x, z, r * 1.7, r * 1.15, 0, 'heap'), rect(x, z, r * 1.15, r * 1.7, 0, 'heap')); }
  o.push(rect(HUT.x, HUT.z, HUT.w, HUT.d, 0, 'hut'));
  o.push(rect(DIGGER.x, DIGGER.z, 1.6, 2.3, DIGGER.yaw, 'digger')); for (const q of CARS) if (q.in) o.push(rect(q.x, q.z, q.kind === 'ute' ? 5.1 : 4.4, 1.8, q.yaw, 'car')); for (const x of POLES) o.push(rect(x, -13.0, 0.34, 0.34, 0, 'pole'));
  for (const q of trees) o.push(rect(q.x, q.z, q.r * 1.8, q.r * 1.8, 0.4, 'tree')); return o;
}
export const FLATS = { x: 18.6, z: 8.6, w: 1.7 };       // the gate to the unfinished building, in the east fence of the lot: js/places/site
export const POLES = [-24.4, 1.4, 27.4];
export const CARS = [{ x: -27.4, z: -11.5, yaw: PI, c: '#aeb8bc', kind: 'sedan', in: true }, { x: -1.2, z: -11.6, yaw: PI, c: '#7c2f2a', kind: 'hatch', in: true }, { x: 25.6, z: -11.4, yaw: PI, c: '#e6e4da', kind: 'ute', in: true },
  { x: -40, z: -4.7, yaw: 0, c: '#2f4d6e', kind: 'sedan' }, { x: -47, z: -11.5, yaw: PI, c: '#d9d6cc', kind: 'van' }, { x: -56, z: -4.7, yaw: 0, c: '#5d6a4c', kind: 'hatch' }, { x: 40, z: -11.5, yaw: PI, c: '#33383c', kind: 'sedan' }, { x: 49, z: -4.7, yaw: 0, c: '#b7a27a', kind: 'hatch' },
  { x: -21.6, z: -20.2, yaw: PI / 2, c: '#c9cfd1', kind: 'hatch' }, { x: 22.6, z: -20.4, yaw: PI / 2, c: '#4a6a5c', kind: 'sedan' }, { x: -18.2, z: 4.0, yaw: PI / 2, c: '#94302a', kind: 'ute' }];
void hypot;
