// What stands where in the street. Trees, cars and the digger cannot be broken; everything in PLACEMENTS can. No three.js.
import { IN, Z, BRIDGES, SHELL, LOT, DRIVES, rng, landAt, solids } from './plan.js';
const { hypot, abs, PI, sin, cos, max, atan2 } = Math, E = PI / 2, N = {};
export const PLACEMENTS = [];
const put = (type, x, z, rot = 0, variant = 1) => { const bay = N[type] = (N[type] || 0) + 1; PLACEMENTS.push({ type, bay, x: +x.toFixed(3), z: +z.toFixed(3), rot: +rot.toFixed(3), variant, place: 'street' }); return type + bay; };
// ---- the closed end, where one comes in ----
put('roadsign', -23.6, -6.9, -E - 0.1, 1); put('roadsign', -23.4, -2.6, -E + 0.15, 3); put('roadsign', -29.2, -13.7, -E, 2); put('jersey', -21.9, -7.2, E); put('jersey', -21.9, -5.5, E); put('warnlight', -22.0, -4.3, 0.3); put('cone', -22.2, -8.6, 0); put('cone', -24.2, -9.6, 1); put('cone', -26.4, -10.0, 2);
put('wheeliebin', -28.6, -2.1, 0.08); put('wheeliebin', -27.8, -2.15, -0.05, 2); put('letterbox', -26.4, 0.55 + 0.05, PI); put('bush', -30.4, -2.2, 0.3, 2);
// ---- along the trench ----
for (const [x, r] of [[-19.4, 0.03], [-16.6, -0.04], [-9.4, 0.02], [-6.6, 0.05], [-3.6, -0.03], [3.6, 0.04], [6.6, -0.05]]) put('barrier', x, -8.45, r);
for (const [x, z] of [[-14.2, -8.6], [-8.0, -8.7], [-1.9, -8.6], [5.1, -8.75], [9.0, -8.9], [-15.4, -4.2], [3.2, -4.2]]) put('cone', x, z, x);
for (const b of BRIDGES) put('plankbridge', b, -5.9, 0); for (const [x, z] of [[BRIDGES[0] + 1.05, -7.7], [BRIDGES[0] - 1.05, -4.1], [BRIDGES[1] + 1.05, -7.7], [BRIDGES[1] - 1.1, -4.1]]) put('warnlight', x, z, x);
put('pipestack', -7.2, -3.9 - 0.25, 0.02); put('pipestack', 6.6, -2.4, -0.03, 2); put('gardentools', -4.2, -4.3, PI); put('roadsign', -17.8, -2.4, E - 0.2, 4); put('roadsign', 3.0, -13.4 + 1.2, E, 3); put('barrow', 8.6, -4.0, -0.7);
put('wheeliebin', -10.0, -1.9, PI); put('wheeliebin', -17.4, -13.6, 0.1, 2); put('letterbox', -9.6, 0.6, PI); put('letterbox', -4.6, -16.55, 0); put('letterbox', 12.2, -16.55, 0); put('bush', -9.0, -13.9, 0, 1); put('bush', 12.6, -13.9, 1, 2);
// ---- the pit and the far end ----
for (const x of [11.4, 14.2, 17.0]) put('barrier', x, -1.12, 0.03); put('drum', 11.2, -3.0, 0); put('drum', 11.35, -3.75, 1); put('warnlight', 20.6, -8.3, 0.2); put('warnlight', 9.4, -3.0, 1); put('cone', 24.6, -8.0, 0); put('cone', 24.7, -3.9, 0);
put('jersey', 30.2, -9.3, E); put('jersey', 30.2, -7.6, E); put('jersey', 30.2, -5.9, E); put('roadsign', 28.7, -4.6, E, 1); put('cablereel', 27.6, -2.3, 0.4); put('wheeliebin', 20.4, -13.7, 0); put('bush', 28.9, -14.1, 0, 3); put('cone', 28.8, -10.4, 1);
// ---- the yard of the works ----
put('portaloo', 5.0, 10.0, E); put('mixer', 10.4, 15.6, 0.5); put('brickstack', 16.9, 5.4, 0.03); put('brickstack', 16.95, 6.8, -0.04, 2); put('brickstack', 16.7, 10.4, 0.2, 3); put('cementbags', 12.2, 17.2, 0.1); put('generator', 7.5, 2.7, 0.1); put('trestle', 5.6, 12.4, E); put('drum', 7.3, 7.4, 0); put('barrow', 9.0, 14.2, 1.9); put('warnlight', 13.9, 2.0, 0); put('cone', 8.6, 1.9, 0); put('roadsign', 14.9, 1.9, PI, 5); put('cablereel', 16.8, 13.2, 0.9); put('siglamp', 12.0, 15.0, PI + 0.12); put('greypuddle', 12.6, 12.2, 0.4);

// ---- trees ---- r = trunk radius, s = size
export const TREES = [];
const tree = (kind, x, z, s = 1, more = {}) => { const R = rng(Math.round(abs(x * 31 + z * 17)) + 3); TREES.push({ kind, x, z, s, r: { fig: 0.62, jac: 0.22, plane: 0.27, palm: 0.27 }[kind] * s, yaw: R() * 6.28, tint: (R() - 0.5) * 0.5, y: landAt(x, z) - 0.06, in: true, ...more }); };
tree('plane', -19.4, -13.9, 0.72); tree('plane', -4.9, -13.8, 0.78); tree('jac', 9.4, -14.0, 0.8); tree('plane', 23.4 + 1.4, -13.9, 0.7); tree('jac', -15.0, -2.2, 0.76); tree('plane', -2.4, -2.2, 0.68);
for (const [k, x, z, s] of [['jac', -33.5, -20.6, 0.9], ['plane', -10.8, -19.6, 0.6], ['palm', 4.6, -20.2, 0.85], ['jac', 26.8, -20.2, 0.75], ['jac', -29.5, 4.2, 0.8], ['palm', -14.4, 4.0, 0.8], ['plane', -40, -13.9, 0.8], ['plane', -52, -2.2, 0.8], ['jac', -44, -2.2, 0.8], ['plane', 38, -13.9, 0.8], ['jac', 46, -2.2, 0.85], ['plane', 55, -13.9, 0.8]]) tree(k, x, z, s, { in: false });
{ const R = rng(41); for (let i = 0, n = 0; i < 4000 && n < 34; i++) { const x = -62 + R() * 124, z = R() < 0.6 ? -46 + R() * 12 : 22 + R() * 16; if (z > 0 && z < 36 && x > 3 && x < 36) continue; if (TREES.some(t => hypot(t.x - x, t.z - z) < 5.5)) continue; tree(R() < 0.14 ? 'jac' : 'plane', x, z, 0.75 + 0.45 * R(), { in: false, tint: (R() - 0.5) * 0.9 }); n++; } }
export const SOLIDS = solids(TREES.filter(t => t.in));

// The street after a big fight: from the closed end along the trench and into the yard.
export const AFTERMATH = (() => {
  const S = { roadsign: [3, 1, 0, 2, 0, 1, 2], jersey: [3, 2, 0, 1, 2], warnlight: [3, 0, 2, 0, 3, 1, 2, 1], cone: [3, 2, 3, 2, 3, 2, 3, 0, 2, 3, 2, 0, 3, 2], wheeliebin: [3, 2, 1, 2, 0], letterbox: [1, 3, 2, 0], barrier: [2, 3, 3, 1, 2, 3, 2, 2, 0, 3], pipestack: [3, 1], plankbridge: [2, 1], bush: [2, 3, 1, 0], drum: [2, 3, 1], portaloo: [2], mixer: [2], brickstack: [2, 1, 3], cementbags: [3], generator: [1], trestle: [2], barrow: [2, 3], cablereel: [1, 2] }, l = [];
  for (const p of PLACEMENTS) { const s = S[p.type]?.[p.bay - 1] || 0, a = atan2(p.z + 7, p.x - 2); if (s) l.push([p.type + p.bay, s, +cos(a).toFixed(2), +sin(a).toFixed(2)]); } return l;
})();
void IN; void Z; void SHELL; void LOT; void DRIVES; void max; void sin;
