import { h2 } from '../../sim/rng.js';
import { Model, Voxels, heap, emis } from '../model.js';
import { models as ashModels, RUBBLE as ASH_RUBBLE } from './ashfall.js';
import { STYLES, paintTiles } from './carnival_tiles.js';
import { props } from './carnival_props.js';
import { paintGround } from './carnival_ground.js';
import { defineStyles, rubblePal, signBoard, RUBBLE_BASE } from './kit_walls.js';

// Dimension 8, The Carnival That Stayed. Plum-black outside; under the bulbs a sickly sweet grade of faded red and mustard.
export const look = {
  inKey: 'ffe4c0', inKeyI: 1.18, inAmb: 'b08894', inAmbI: 0.56,
  outKey: 'b8789c', outKeyI: 0.26, outAmb: '2a1222', outAmbI: 0.25, outSat: 0.34,
  fog: '28101e', fogI: 0.6, rim: 'ffc8d8', rimI: 0.5, edgeGlow: 'ffd060', wetSky: '6c2c44',
  clouds: ['0c0408', '200a16', '3c1426', '642838', 'a05a58', 'e0b070', 'fff0c0'],
  sat: 0.95, contrast: 1.1, tint: 'fff0e2', levels: 30,
  ash: 'f0d8c8', weather: { in: 'f0c8b0', out: '6c4458' }, mote: 'ffe8a0', ember: 'ffa050', ink: '14060e',
};
const BULB = ['fff0a0', 'ffb060', 'ff6050'];
// Bulb strings along every cornice, scalloped valances over the shop fronts.
const fairground = (m, part, v) => {
  const bulbs = (x0, x1, y, z, seed) => { for (let x = x0; x < x1; x += 4) { const on = h2(x, seed, 840) < 0.5; m.box(x, y, z, 2, 2, 1.5, { c: on ? BULB[(h2(seed, x, 841) * 3) | 0] : '3c3028', e: on ? 0.85 : 0 }); } };
  if (part === 'cornice') bulbs(-15, 16, 1, 2, 7);
  else if (part === 'shop') { for (let x = -16; x < 16; x += 4) m.box(x, 22 - ((x >> 2) & 1), 1, 4, 3 + ((x >> 2) & 1), 2, { c: (x >> 2) & 1 ? 'c8b898' : '8c2c2c', topC: 'c8b898' }); bulbs(-14, 15, 28, 2, v + 3); }
  else if (part === 'door') bulbs(-10, 11, 28, 1, 11);
};
for (const s of Object.values(STYLES)) { s.glass ??= ['glassC', 'glassB', 'glassCLit', 'void']; s.shop ??= ['shopC0', 'shopC1']; s.doorC ??= '2c0c10'; s.decor = fairground; }

const slope = (back, tile) => {
  const m = new Model({ core: '3c1418', mat: 'canvas' });
  for (let i = 0; i < 4; i++) m.box(-16, 0, back ? -16 + i * 8 : 8 - i * 8, 32, i * 2 + 3, 8, { tile, top: tile, c: i % 2 ? 'ffffff' : 'e8e0e0', keepC: true });
  if (!back) for (let x = -16; x < 16; x += 4) m.box(x, 0, 8, 4, 2, 1, { c: (x >> 2) & 1 ? 'c8b898' : '8c2c2c' });
  return m;
};
const flat = (v) => {
  const m = new Model({ core: '2c1418', mat: 'hoard' });
  m.box(-16, -2, -16, 32, 4, 32, { c: '3c2c30', top: 'tarC' });
  if (v === 1) { m.box(-10, 2, -8, 12, 7, 10, { c: '5c4c48', topC: '7c6c68' }); m.box(-8, 9, -6, 4, 8, 4, { c: '3c3c40' }); }
  if (v === 2) { m.box(-2, 2, -2, 2, 30, 2, { c: '5c4030' }); m.box(-12, 28, -1, 24, 8, 2, { c: '8c2c2c', topC: 'b8903c' }); }
  if (v === 3) { const g = new Voxels(10, 10, 9); g.ball(5, 5, 4.5, 4.5, 4.5, 4, (x, y) => (y > 5 ? 'e8a0b8' : 'c87890'), 2); m.voxels(g, [-12, 2, -6]); m.box(4, 2, 2, 8, 6, 6, { c: '6c5c3c', topC: '8c7c5c' }); }
  return m;
};

export function models() {
  const M = ashModels();
  defineStyles(M, STYLES);
  for (const [n, t] of [['C', 'tentT'], ['Y', 'tentY']]) { M[`roof.tiles${n}F`] = { mat: 'canvas', alts: 1, make: () => slope(false, t) }; M[`roof.tiles${n}B`] = { mat: 'canvas', alts: 1, make: () => slope(true, t) }; }
  M['roof.flatC'] = { mat: 'hoard', alts: 4, make: flat };
  for (const k of Object.keys(M)) if (k.startsWith('slab.')) { const f = k.slice(5); M[k] = { mat: 'wood', alts: 1, make: () => new Model({ core: '2c1418' }).box(-16, -3, -16, 32, 4, 32, { c: '3c2c30', top: 'f.' + f, topC: 'b8a8a0' }) }; }
  M['sign.mirrors'] = { mat: 'metal', alts: 1, make: () => new Model({ core: '2c0c10' }).box(-80, 1, 0, 160, 22, 3, { fit: 's.mirrors', c: 'ffffff', topC: 'b8903c' }) };
  M['sign.ghost'] = { mat: 'metal', alts: 1, make: () => new Model({ core: '0c0c0c' }).box(-46, 1, 0, 92, 18, 3, { fit: 's.ghost', c: 'ffffff', topC: '2c8c3c' }) };
  for (const n of ['floss', 'arcade', 'zola', 'bingo', 'bigtop', 'shy', 'side', 'lost', 'toffee']) signBoard(M, 'sign.' + n, 's.' + n, 92, 13, 'b8903c', '1c0810');
  M['sign.eye'] = { mat: 'metal', alts: 1, make: () => new Model({ core: '1c0c1c' }).box(-8, 0, 2, 16, 16, 3, { fit: 's.zolaEye', topC: 'b8903c' }) };
  Object.assign(M, props({ Model, Voxels, heap, emis }));
  return M;
}

export const RUBBLE = { ...ASH_RUBBLE, ...RUBBLE_BASE, ...rubblePal(STYLES), cloth: ['8c2c2c', 'c8b898', 'b89038', '4c1418'], glass: ['8c94a0', 'c8d0d8', '3c4048'], wood: ['6c4c34', '8c2c2c', '4c3424', 'b89038'], metal: ['5c5c68', '8c8c98', '3c3c48', '8c2c2c'] };
export { paintTiles, paintGround };
