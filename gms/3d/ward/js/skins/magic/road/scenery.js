// What exists in the street only over there: four camps with a fire, the ribs behind the scaffold, eyes of the digger, one lit window. Nothing here is in the way of the feet.
import { THREE, Form, join, tube, spline, noise, rng, shade, ball, rbox, rock, flame, sin, cos, PI, TAU, abs, max, landAt, BONE, INK } from './kit.js';
import { SHELL, PIT, TRENCH } from '../../../places/road/plan.js';
import { CAMPS } from '../../../places/road/camps.js';
import { hook } from '../../../twin/look.js';
export { CAMPS };
export const LAMPS = [];
const lamp = (x, y, z, c, s = 1) => LAMPS.push([x, y, z, ...c.map(v => v * s)]), FIRE = [1.0, 0.46, 0.15];
function ownMaterials() { const mine = (n, kind) => { const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.name = n; m.userData.bushDone = m.userData.roadDone = true; hook(m, kind); return m; }; return { flora: mine('road-flora', 'flora'), sap: mine('road-sap', 'sap') }; }

// a fire that is somebody's: stones, charred ends, embers, one low flame; bedding of rags, gnawed bones
function camp(k, { x, z }, i) {
  const y = landAt(x, z), R = rng(i * 7 + 5), G = (a, r) => landAt(x + cos(a) * r, z + sin(a) * r);
  for (let j = 0; j < 9; j++) { const a = j / 9 * TAU + 0.2 * R(), r = 0.42 + 0.05 * R(), s = 0.09 + 0.05 * R(); k.add(rock(s * 2.1, s * 1.5, s * 1.7, i * 9 + j, 0.03, 5), '#555652', { grain: 0.9, p: [x + cos(a) * r, G(a, r) + s * 0.4, z + sin(a) * r], r: [0, a, 0.2 * R()] }); }
  k.add(ball(0.36, 0.05, 0.36, 12), '#141210', { grain: 0.8, p: [x, y + 0.01, z] }); for (let j = 0; j < 14; j++) { const a = j * 2.4, r = 0.055 * Math.sqrt(j) * 1.35; k.add(ball(0.035 + 0.02 * R(), 0.022, 0.03, 5), j % 3 ? '#ff6a1c' : '#5a1c0c', { glow: j % 3 ? 0.8 : 0.3, grain: 0, p: [x + cos(a) * r, y + 0.055, z + sin(a) * r] }); }
  for (let j = 0; j < 4; j++) { const a = j * 1.6 + i, l = 0.40; k.add(shade(tube([[x + cos(a) * l, y + 0.07, z + sin(a) * l], [x + cos(a) * 0.04, y + 0.17, z + sin(a) * 0.04]], t => 0.038 - 0.012 * t, { radial: 6 }), (u, v) => 1.2 - 5 * max(0, v - y - 0.08)), '#2c241d', { grain: 0.9 }); }
  flame(k, x, y + 0.09, z, 0.26, 0.1 + i * 0.2); flame(k, x + 0.08, y + 0.07, z + 0.05, 0.17, 0.4 + i * 0.1); flame(k, x - 0.07, y + 0.07, z - 0.04, 0.14, 0.7); lamp(x, y + 0.5, z, FIRE, 1.5);
  for (let j = 0; j < 9; j++) { const a = R() * TAU, r = 0.7 + 0.8 * R(), b = R() * TAU, l = 0.10 + 0.09 * R(), px = x + cos(a) * r, pz = z + sin(a) * r, py = landAt(px, pz) + 0.02; k.add(tube([[px - cos(b) * l, py, pz - sin(b) * l], [px, py + 0.012, pz], [px + cos(b) * l, py, pz + sin(b) * l]], t => 0.011 + 0.010 * abs(2 * t - 1) ** 3, { radial: 5 }), BONE, { grain: 0.5 }); }
  // nests of rag and straw, pressed flat by whoever sleeps there
  for (let j = 0; j < 3; j++) { const a = i + j * 2.1, r = 1.25, px = x + cos(a) * r, pz = z + sin(a) * r, py = landAt(px, pz); for (let q = 0; q < 7; q++) { const b = q * 2.4, s = 0.085 * Math.sqrt(q) * 1.5, w = 0.17 + 0.07 * R(); k.add(rock(w * 2.3, 0.08 + 0.05 * R(), w * 1.5, q + i * 7 + j * 31, 0.035, 6), ['#3a332a', '#2f3230', '#40362c', '#4a4438'][(j + q) % 4], { grain: 0.95, p: [px + cos(b) * s, py + 0.015, pz + sin(b) * s], r: [0.15 * R(), R() * 3, 0.15 * R()] }); } for (let q = 0; q < 9; q++) { const b = R() * TAU, s = 0.30 + 0.12 * R(), qx = px + cos(b) * s * 0.9, qz = pz + sin(b) * s * 0.7; k.add(tube([[qx, py + 0.05, qz], [qx + 0.13 * cos(b + 1), py + 0.02, qz + 0.13 * sin(b + 1)]], 0.006, { radial: 3 }), '#6b5d44', { grain: 0.6 }); } }
}
// what the scaffold has been put up round: ribs as thick as a man, a spine along the top floor. It lay here before the street did
function ribs(k) {
  const [x0, z0, x1] = SHELL, n = 7, R = rng(6), rib = (P, r) => k.add(shade(tube(spline(P, 16), t => r * (0.62 + 0.55 * sin(PI * Math.min(1, 0.12 + t * 0.95))), { radial: 7 }), (x, y, z) => 0.62 + 0.42 * noise(y * 2.2 + x, z * 2.0) + 0.02 * y), BONE, { grain: 2.75 });
  for (let i = 0; i < n; i++) { const x = x0 + 1.9 + (x1 - x0 - 2.4) * i / (n - 1), b = 0.5 * sin(i * 2.3) * 0.4, broken = i === 4; rib(broken ? [[x, -0.1, z0 - 0.5], [x + b, 1.6, z0 - 0.95], [x + b, 3.3, z0 - 1.0], [x + 0.1, 4.3, z0 - 0.85]] : [[x, -0.1, z0 - 0.55], [x + b, 2.4, z0 - 1.15], [x + b, 5.4, z0 - 1.05], [x + b * 0.5, 8.0, z0 + 0.3], [x, 9.4, z0 + 2.8], [x, 9.8, z0 + 5.4]], 0.17); }
  for (let i = 0; i < 4; i++) { const z = z0 + 4.4 + i * 2.7, b = 0.3 * sin(i * 1.7); rib([[x0 - 0.45, -0.1, z], [x0 - 1.0, 2.4, z + b], [x0 - 0.9, 5.2, z + b], [x0 + 0.5, 7.8, z], [x0 + 3.0, 9.3, z0 + 5.6 + (z - z0 - 5.6) * 0.5]], 0.15); }
  for (let i = 0; i < 13; i++) { const x = x0 + 1.4 + i * 0.82, y = 9.85 + 0.25 * sin(i * 0.5); k.add(rock(0.62, 0.55, 0.7, i + 3, 0.05, 6), BONE, { grain: 2.75, p: [x, y, z0 + 5.6], r: [0.1 * R(), 0.2 * R(), 0] }); k.add(shade(tube([[x, y + 0.15, z0 + 5.6], [x - 0.12, y + 0.95 + 0.2 * R(), z0 + 5.65]], t => 0.12 * (1 - 0.75 * t), { radial: 5 }), () => 0.9), BONE, { grain: 2.75 }); }
}
export async function buildScenery({ turn = async () => {} } = {}) {
  LAMPS.length = 0; const zones = CAMPS.map(() => new Form({ body: new THREE.Group() })), far = new Form({ body: new THREE.Group() }); for (const [i, c] of CAMPS.entries()) { camp(zones[i], c, i); await turn(); } ribs(far); await turn();
  // somebody in number 24 is still up
  { const x = -4.75, y = 1.47, z = -21.84; for (const s of [-0.36, 0.36]) far.add(rbox(0.62, 1.08, 0.02, 0.004), '#ffb765', { glow: 0.55, grain: 0, p: [x + s, y, z] }); lamp(x, 0.9, z + 1.6, FIRE, 0.7); }
  // roots have come through the wall of the pit
  { const R = rng(31), k = far; for (let i = 0; i < 13; i++) { const x = PIT.x0 + 0.8 + i * 0.72, y = -0.42 - 0.25 * R(), l = 0.5 + 0.7 * R(); k.add(shade(tube(spline([[x, y, PIT.z0 - 0.05], [x + 0.10, y - 0.05, PIT.z0 + 0.12], [x + 0.25 * (R() - 0.5), y - l * 0.6, PIT.z0 + 0.10], [x + 0.6 * (R() - 0.5), Math.max(-1.13, y - l), PIT.z0 + 0.22]], 8), t => 0.036 * (1 - 0.75 * t), { radial: 5 }), () => 0.9), '#3a2f24', { grain: 6.8 }); } }
  for (const [x, z, q] of [[-13, -11, 0.4], [15, -5, 0.45], [11, 10, 0.5], [26, -8, 0.4]]) lamp(x, max(0, landAt(x, z)) + 1.6, z, [0.30, 0.38, 0.42], q);
  const group = new THREE.Group(), own = ownMaterials(), add = (k, name) => { const by = new Map(); for (const [n, l] of k.lists) { const m = n.split('|')[1]; by.set(m, [...(by.get(m) || []), ...l]); } for (const [m, l] of by) { const o = new THREE.Mesh(join(l), own[m]); o.name = name + '-' + m; o.geometry.computeBoundingSphere(); group.add(o); } }; group.name = 'magic-scenery'; zones.forEach((k, i) => add(k, 'camp' + i)); add(far, 'ribs');
  // embers behind the glass of the digger's two lamps
  const e = new Form({ body: new THREE.Group() }); for (const s of [-1, 1]) e.add(rbox(0.11, 0.034, 0.02, 0.008), '#d9701e', { glow: 0.50, grain: 0, p: [-0.13 + s * 0.36, 2.115, 0.637] }); const eyes = [...e.lists.values()].map(l => new THREE.Mesh(join(l), own.flora)); void TAU; void INK; void TRENCH; void abs; return { group, own, eyes };
}
