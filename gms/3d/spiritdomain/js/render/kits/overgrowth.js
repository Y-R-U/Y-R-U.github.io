import { h2 } from '../../sim/rng.js';
import { Model, Voxels, heap, emis } from '../model.js';
import { models as ashModels, RUBBLE as ASH_RUBBLE } from './ashfall.js';
import { STYLES, paintTiles } from './overgrowth_tiles.js';
import { props } from './overgrowth_props.js';
import { paintGround } from './overgrowth_ground.js';
import { defineStyles, rubblePal, signBoard, RUBBLE_BASE } from './drowned_walls.js';

// Dimension 4, The Overgrowth. Sick green in the dark, amber where the domain reaches; spores carry their own light.
export const look = {
  inKey: 'ffe2a0', inKeyI: 1.26, inAmb: '7c9458', inAmbI: 0.6,
  outKey: 'a0d060', outKeyI: 0.28, outAmb: '22341a', outAmbI: 0.25, outSat: 0.42,
  fog: '182a10', fogI: 0.6, rim: 'c8ff80', rimI: 0.5, edgeGlow: 'e8ff6c',
  clouds: ['060c04', '12200a', '203a12', '3a5a1c', '6a8a2c', 'c8d860', 'fff6b0'],
  sat: 1.08, contrast: 1.12, tint: 'f6ffe0', levels: 30,
  ash: 'd8e890', mote: 'e8ff80', ember: 'ffb040', ink: '0a1406',
};
for (const s of Object.values(STYLES)) { s.glass ??= ['glassG', 'glassB', 'glassGLit', 'void']; s.shop ??= ['shopG0', 'shopG1']; s.doorC ??= '2c3c24'; }

const slope = (tile, back, mat) => {
  const m = new Model({ core: '2c2018', mat });
  for (let i = 0; i < 4; i++) m.box(-16, 0, back ? -16 + i * 8 : 8 - i * 8, 32, i * 2 + 3, 8, { tile, top: tile, c: i % 2 ? 'ffffff' : 'e8f0d8', keepC: true });
  return m;
};
const flat = (v) => {
  const m = new Model({ core: '2c2c24', mat: 'pebble' });
  m.box(-16, -2, -16, 32, 4, 32, { c: '3c3c34', top: 'tarG' });
  if (v === 1) { m.box(-12, 2, -10, 14, 4, 12, { tile: 'hedge', top: 'hedge' }); m.box(-9, 6, -7, 8, 3, 7, { tile: 'hedge', top: 'hedge' }); }
  if (v === 2) { m.box(4, 2, -6, 4, 18, 4, { tile: 'bark', top: 'bark' }); m.box(-4, 18, -10, 18, 7, 14, { tile: 'hedge', top: 'hedge' }); m.box(0, 25, -6, 9, 3, 8, { tile: 'hedge', top: 'hedge' }); }
  if (v === 3) { for (let k = 0; k < 4; k++) m.box(-10 + k * 5, 2, -2 + (k & 1) * 4, 3, 2 + k, 3, { c: 'e8dcc0', topC: '70ffc8', eTop: 0.7 }); }
  return m;
};

export function models() {
  const M = ashModels();
  defineStyles(M, STYLES);
  M['roof.tilesGF'] = { mat: 'glass', alts: 1, make: () => slope('paneRoof', false, 'glass') };
  M['roof.tilesGB'] = { mat: 'glass', alts: 1, make: () => slope('paneRoof', true, 'glass') };
  M['roof.tilesMF'] = { mat: 'redbrick', alts: 1, make: () => slope('shM', false, 'redbrick') };
  M['roof.tilesMB'] = { mat: 'redbrick', alts: 1, make: () => slope('shM', true, 'redbrick') };
  M['roof.flatG'] = { mat: 'pebble', alts: 4, make: flat };
  for (const k of Object.keys(M)) if (k.startsWith('slab.')) { const f = k.slice(5); M[k] = { mat: 'wood', alts: 1, make: () => new Model({ core: '2c2418' }).box(-16, -3, -16, 32, 4, 32, { c: '3c3428', top: 'f.' + f, topC: 'b8c098' }).box(-16, 1, 8, 32, 0.4, 8, { tile: 'vineB', top: 'vineB' }) }; }
  M['slab.soil'] = { mat: 'wood', alts: 1, make: () => new Model({ core: '2c2418' }).box(-16, -3, -16, 32, 4, 32, { c: '3c3428', top: 'f.soil' }) };
  signBoard(M, 'sign.palm', 's.palm', 128, 20, 'c8d0b8'); signBoard(M, 'sign.greenf', 's.greenf', 160, 16, 'e0c050');
  signBoard(M, 'sign.petal', 's.petal', 92, 13, 'e8d0d0'); signBoard(M, 'sign.bloom', 's.bloom', 92, 13, '58bf92'); signBoard(M, 'sign.tea', 's.tea', 92, 13, 'c8a060'); signBoard(M, 'sign.post', 's.post', 92, 13, 'f0d040');
  M['sign.crossG'] = { mat: 'metal', alts: 1, make: () => new Model({ core: '10403c' }).box(-8, 0, 2, 16, 18, 4, { fit: 's.cross', topC: 'b8ff70' }).box(-1, 6, 0, 2, 2, 2, '585068') };
  M['awning.sage'] = { mat: 'cloth', alts: 1, make: () => { const m = new Model({ core: '2c3c28', mat: 'cloth' }); for (let i = 0; i < 4; i++) m.box(-16, 10 - i * 2, i * 3, 32, 2, 3, { c: i & 1 ? '6c8c5c' : 'e8e0c8', topC: i & 1 ? '7c9c6c' : 'f0e8d0' }); m.box(-16, 1, 11, 32, 4, 1, { c: '6c8c5c' }); m.box(-16, -6, 11.4, 32, 10, 0.6, { tile: 'vineB' }); return m; } };
  M.planttable = { mat: 'wood', alts: 1, make: () => { const m = new Model({ core: '3c3020', mat: 'wood' }); m.box(-24, 8, -8, 48, 2, 16, { c: '6c5434', topC: '8c7048' }); for (const x of [-22, 20]) for (const z of [-7, 5]) m.box(x, 0, z, 2, 8, 2, '4c3c28'); for (let i = 0; i < 6; i++) { m.box(-21 + i * 7, 10, -4 + (i & 1) * 4, 5, 4, 4, { tile: 'terracotta', topC: '3c2418' }); m.box(-21 + i * 7, 14, -4 + (i & 1) * 4, 5, 4 + (i % 3), 4, { c: ['3c6424', '5c8434', 'c84c6c'][i % 3], topC: ['5c8434', '84a844', 'e870a0'][i % 3] }); } return m; } };
  M.bed2 = { mat: 'leaf', alts: 1, make: () => { const m = new Model({ core: '2c2018', mat: 'leaf' }); m.box(-28, 0, -10, 56, 4, 20, { c: '4c3828', top: 'f.soil' }); for (let k = 0; k < 4; k++) { const g = new Voxels(14, 7, 14); g.ball(7, 0, 7, 6.5, 6.5, 6.5, (x, y) => ['2c4c1c', '3c6424', '5c8434', '84a844'][Math.min(3, y >> 1)], 1.6); m.voxels(g, [-26 + k * 13, 4, -7 + (k & 1) * 2]); } return m; } };
  Object.assign(M, props({ Model, Voxels, heap, emis }));
  return M;
}

export const RUBBLE = { ...ASH_RUBBLE, ...RUBBLE_BASE, ...rubblePal(STYLES), clay: ['b8643c', '8c4c2c', 'd8845c'], glass: ['9cc8b0', 'c8d0b8', '5c8c6c'], leaf: ['2c4c1c', '3c6424', '5c4430', '84a844'] };
export { paintTiles, paintGround };
