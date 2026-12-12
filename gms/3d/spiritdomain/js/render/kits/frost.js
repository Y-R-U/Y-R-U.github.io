import { h2 } from '../../sim/rng.js';
import { Model, Voxels, heap, emis } from '../model.js';
import { models as ashModels, RUBBLE as ASH_RUBBLE } from './ashfall.js';
import { STYLES, paintTiles } from './frost_tiles.js';
import { props } from './frost_props.js';
import { paintGround } from './frost_ground.js';
import { defineStyles, rubblePal, signBoard, RUBBLE_BASE } from './kit_walls.js';

// Dimension 5, Last Platform. Blue-white cold in the dark; inside the domain the sodium lamps turn it amber.
export const look = {
  inKey: 'fff0dc', inKeyI: 1.2, inAmb: '8494c8', inAmbI: 0.6,
  outKey: '9cc0f0', outKeyI: 0.3, outAmb: '1c2844', outAmbI: 0.27, outSat: 0.28,
  fog: '1c2a48', fogI: 0.6, rim: 'c8e4ff', rimI: 0.55, edgeGlow: 'ffc060', wetSky: '7ca4d8',
  clouds: ['060a16', '101a30', '1c2c4c', '34507c', '6c90bc', 'c0d8f0', 'fff4e0'],
  sat: 0.9, contrast: 1.12, tint: 'eef4ff', levels: 30,
  ash: 'e8f0ff', mote: 'd8ecff', ember: 'ffa040', ink: '080c1c',
};
const ICE = ['b8dcf8', 'e8f4ff'];
// Snow on every ledge, icicles off lintels and cornices.
const frosty = (m, part, v) => {
  const ic = (x0, x1, y, z, seed) => { for (let x = x0; x < x1; x += 3) { const h = h2(x, seed, 192) > 0.35 ? 2 + Math.floor(h2(x, seed, 193) * 5) : 0; if (h) m.box(x, y - h, z, 1.4, h, 1, { c: ICE[0], topC: ICE[1] }); } };
  if (part === 'cornice') { m.box(-16, 5, -4, 32, 2, 7, { c: 'c8d4e8', top: 'snowTop' }); ic(-15, 15, 0, 2, 1); }
  else if (part === 'window' && v !== 3) { m.box(-12, 9, -1, 24, 1, 3, { c: 'c8d4e8', top: 'snowTop' }); ic(-10, 10, 27, 0.5, v + 2); }
  else if (part === 'shop') { m.box(-16, 32, -4, 32, 1, 6, { c: 'c8d4e8', top: 'snowTop' }); ic(-14, 14, 25, 2, v + 5); }
  else if (part === 'door') ic(-10, 10, 25, 2, 9);
};
for (const s of Object.values(STYLES)) { s.glass ??= ['glassF', 'glassB', 'glassFLit', 'void']; s.shop ??= ['shopF0', 'shopF1']; s.doorC ??= '1c2c44'; s.decor = frosty; }

const slope = (back) => {
  const m = new Model({ core: '1c2030', mat: 'stucco' });
  for (let i = 0; i < 4; i++) m.box(-16, 0, back ? -16 + i * 8 : 8 - i * 8, 32, i * 2 + 3, 8, { tile: 'slateF', top: i === 3 ? 'snowTop' : 'slateF', c: i % 2 ? 'ffffff' : 'e8f0f8', keepC: true });
  if (!back) for (let x = -15; x < 16; x += 4) m.box(x, -2 - (x & 3), 8, 1.4, 3 + (x & 3), 1, { c: ICE[0], topC: ICE[1] });
  return m;
};
const flat = (v) => {
  const m = new Model({ core: '1c2030', mat: 'concrete' });
  m.box(-16, -2, -16, 32, 4, 32, { c: '2c3444', top: 'snowTop' });
  if (v === 1) { m.box(-10, 2, -8, 12, 9, 10, { c: '4c5464', topC: 'dce6f4' }); for (let i = 0; i < 3; i++) m.box(-9 + i * 4, 4, 2, 2, 5, 0.6, '2c3444'); }
  if (v === 2) { m.box(2, 2, -6, 6, 18, 6, { c: '3c3434', topC: 'dce6f4' }); m.box(1, 20, -7, 8, 2, 8, { c: '2c2c34', topC: 'f0f4fc' }); }
  if (v === 3) { const g = new Voxels(24, 5, 16); g.ball(12, 0, 8, 11, 4.5, 7, (x, y) => (y > 2 ? 'f0f6ff' : 'c8d4e8'), 1.5); m.voxels(g, [-12, 2, -8]); }
  return m;
};

export function models() {
  const M = ashModels();
  defineStyles(M, STYLES);
  M['roof.tilesFF'] = { mat: 'stucco', alts: 1, make: () => slope(false) };
  M['roof.tilesFB'] = { mat: 'stucco', alts: 1, make: () => slope(true) };
  M['roof.flatF'] = { mat: 'concrete', alts: 4, make: flat };
  for (const k of Object.keys(M)) if (k.startsWith('slab.')) { const f = k.slice(5); M[k] = { mat: 'wood', alts: 1, make: () => new Model({ core: '1c2030' }).box(-16, -3, -16, 32, 4, 32, { c: '2c3444', top: 'f.' + f, topC: 'b8c4d8' }) }; }
  signBoard(M, 'sign.terminus', 's.terminus', 128, 20, 'dce6f4', '0c1424');
  M['sign.clockF'] = { mat: 'metal', alts: 1, make: () => new Model({ core: '1c1c24' }).box(-10, 0, 0, 20, 20, 3, { c: '1f3c2c', topC: 'dce6f4' }).box(-8, 2, 3, 16, 16, 0.6, { fit: 's.clockF', c: 'ffffff' }) };
  for (const [n, sp, c] of [['papers', 's.papers', 'dce6f4'], ['buffet', 's.buffet', 'dce6f4'], ['luggage', 's.luggage', 'dce6f4'], ['hotel', 's.hotel', 'dce6f4'], ['lost', 's.lost', 'dce6f4'], ['pub', 's.pub', 'dce6f4']]) signBoard(M, 'sign.' + n, sp, 92, 13, c);
  Object.assign(M, props({ Model, Voxels, heap, emis }));
  return M;
}

export const RUBBLE = { ...ASH_RUBBLE, ...RUBBLE_BASE, ...rubblePal(STYLES), glass: ['8cb4d8', 'c8e0f4', '4c7494'], concrete: ['4c5464', '3c4454', 'c8d4e8', '2c3444'], leaf: ['d8e4f4', 'b4c4dc', 'f0f6ff'] };
export { paintTiles, paintGround };
