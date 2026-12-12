import { Model, Voxels, heap, emis } from '../model.js';
import { models as ashModels, RUBBLE as ASH_RUBBLE } from './ashfall.js';
import { STYLES, paintTiles } from './drowned_tiles.js';
import { props } from './drowned_props.js';
import { paintGround } from './drowned_ground.js';
import { defineStyles, rubblePal, signBoard, RUBBLE_BASE } from './drowned_walls.js';

// Dimension 2, the Drowned Quarter. Cold blue-green outside; inside the domain the light turns pale and sickly-warm.
export const look = {
  inKey: 'fff0c8', inKeyI: 1.22, inAmb: '5c9cb0', inAmbI: 0.6,
  outKey: '6cb4c0', outKeyI: 0.3, outAmb: '1c4c5c', outAmbI: 0.27, outSat: 0.34,
  fog: '0c3440', fogI: 0.58, rim: '8ce0d8', rimI: 0.5, edgeGlow: '9cffd8', wetSky: '2c6c70',
  clouds: ['04121a', '0a2630', '123e48', '1f5c64', '34868a', '7ccab8', 'd8fff0'],
  sat: 0.96, contrast: 1.12, tint: 'c8f0e4', levels: 30,
  ash: '9cc4c8', mote: '9cffe0', ember: 'ffb070', ink: '06161c',
};
for (const s of Object.values(STYLES)) { s.glass ??= ['glassD', 'glassB', 'glassDLit', 'void']; s.shop ??= ['shopD0', 'shopD1']; s.doorC ??= '1c3040'; }

const slope = (tile, back) => {
  const m = new Model({ core: '1c2430', mat: 'slate' });
  for (let i = 0; i < 4; i++) m.box(-16, 0, back ? -16 + i * 8 : 8 - i * 8, 32, i * 2 + 3, 8, { tile, top: tile, c: i % 2 ? 'ffffff' : 'e8f0f0', keepC: true });
  return m;
};
const flat = (v) => {
  const m = new Model({ core: '1c2430', mat: 'concrete' });
  m.box(-16, -2, -16, 32, 4, 32, { c: '242c3c', top: v === 1 ? 'tarW2' : 'tarW', topC: '' });
  if (v === 2) { m.box(-10, 2, -10, 14, 12, 12, { c: '3c4c58', topC: '5c6c78' }); m.box(-9, 14, -9, 12, 1, 10, { c: '2c5c5c', topC: '3c7c78' }); }
  if (v === 3) { m.box(2, 2, -4, 10, 3, 14, { c: '2c3c40', topC: '1c3c2c' }); m.box(-12, 2, 2, 6, 4, 6, { c: '6c6c78', topC: 'f0f0f0' }); }
  return m;
};

export function models() {
  const M = ashModels();
  defineStyles(M, STYLES);
  M['roof.tilesWF'] = { mat: 'slate', alts: 1, make: () => slope('slateW', false) };
  M['roof.tilesWB'] = { mat: 'slate', alts: 1, make: () => slope('slateW', true) };
  M['roof.flatW'] = { mat: 'slate', alts: 4, make: flat };
  for (const k of Object.keys(M)) if (k.startsWith('slab.')) { const f = k.slice(5); M[k] = { mat: 'wood', alts: 1, make: () => new Model({ core: '1c2428' }).box(-16, -3, -16, 32, 4, 32, { c: '2c3438', top: 'f.' + f, topC: '8ca8a4' }) }; }
  M['inner.mould'] = { mat: 'algae', alts: 1, make: () => new Model({ core: '3c4c44' }).box(-16, 0, -4, 32, 32, 4, { tile: 'p.mould', topC: '5c6c60' }).box(-16, 0, 0, 32, 2, 0.6, '9cac9c') };
  signBoard(M, 'sign.baths', 's.baths', 128, 20, '8cc8c4');
  signBoard(M, 'sign.suds', 's.suds', 92, 13, '8cd0c0'); signBoard(M, 'sign.fish', 's.fish', 92, 13, 'a8b8e8'); signBoard(M, 'sign.chand', 's.chand', 92, 13, 'b89c68');
  signBoard(M, 'sign.dman', 's.dman', 92, 13, 'b89848'); signBoard(M, 'sign.bet', 's.bet', 92, 13, 'e8c060');
  signBoard(M, 'sign.nfish', 'n.fish', 40, 18, '1c2428', '0c1014'); signBoard(M, 'sign.open', 'n.open', 30, 12, '1c2428', '0c1014');
  M.fishslab = { mat: 'metal', alts: 1, make: () => { const m = new Model({ core: '3c4048', mat: 'metal' }); m.box(-24, 0, -6, 48, 10, 12, { c: 'd8d8e0', topC: 'e8f0f8' }); m.box(-22, 10, -5, 44, 1, 10, { c: '9cc8d8', topC: 'c8e8f0' }); for (let i = 0; i < 6; i++) m.box(-20 + i * 7, 11, -3 + (i & 1) * 3, 5, 1, 2, { c: i % 3 ? 'a8b0b8' : 'e88870', topC: i % 3 ? 'c8d0d8' : 'f8a890' }); return m; } };
  M.lockers = { mat: 'metal', alts: 1, make: () => { const m = new Model({ core: '2c3c40', mat: 'metal' }); for (let i = 0; i < 4; i++) { m.box(-16 + i * 8, 0, -5, 7, 22, 6, { c: i === 2 ? '1c2c30' : '4c7c80', topC: '6c9ca0' }); m.box(-14 + i * 8, 16, 1, 3, 1, 0.6, '1c2c30'); } return m; } };
  M.diveboard = { mat: 'metal', alts: 1, make: () => { const m = new Model({ core: '2c3c40', mat: 'metal' }); m.box(-4, 0, -14, 8, 10, 6, { c: '6c7c80', topC: '9cacac' }); m.box(-3, 10, -14, 6, 1, 30, { c: 'd8d0b8', topC: 'f0e8d0' }); return m; } };
  Object.assign(M, props({ Model, Voxels, heap, emis }));
  return M;
}

export const RUBBLE = { ...ASH_RUBBLE, ...RUBBLE_BASE, ...rubblePal(STYLES), concrete: ['3c4450', '2c3440', '5c6470', '1c2430'] };
export { paintTiles, paintGround };
