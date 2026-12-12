import { Model, Voxels, heap, emis } from '../model.js';
import { models as ashModels, RUBBLE as ASH_RUBBLE } from './ashfall.js';
import { STYLES, paintTiles } from './vesper_tiles.js';
import { props } from './vesper_props.js';
import { paintGround } from './vesper_ground.js';
import { defineStyles, rubblePal, signBoard, RUBBLE_BASE } from './kit_walls.js';

// Dimension 7, Saint Vesper's. Violet dark, sickly cream inside the domain, candle gold where the wax still burns.
export const look = {
  inKey: 'fff0d8', inKeyI: 1.16, inAmb: 'a088b0', inAmbI: 0.58,
  outKey: 'a078d0', outKeyI: 0.26, outAmb: '261a34', outAmbI: 0.25, outSat: 0.36,
  fog: '20142c', fogI: 0.58, rim: 'e0c8ff', rimI: 0.5, edgeGlow: 'ffd080', wetSky: '6c4c8c',
  clouds: ['08040e', '160c22', '2c1a40', '4c3060', '806090', 'd8b8c8', 'fff0c8'],
  sat: 0.92, contrast: 1.12, tint: 'fff6ee', levels: 30,
  ash: 'd8ccc0', mote: 'ffe0a0', ember: 'ffc060', ink: '0c0614',
};
// Gothic hood moulds over windows and doors, so even the hospital wings read as church.
const gothic = (m, part, v) => {
  const t = (c) => ({ c, topC: c });
  if (part === 'window' && v !== 3) { m.box(-12, 29, 0, 24, 2, 2, t('8c7c88')); m.box(-12, 25, 0, 2, 4, 2, t('8c7c88')); m.box(10, 25, 0, 2, 4, 2, t('8c7c88')); }
  else if (part === 'door') { m.box(-8, 29, 0, 16, 2, 2, t('8c7c88')); m.box(-2, 31, 0, 4, 1, 2, t('8c7c88')); }
  else if (part === 'cornice') for (let x = -14; x < 16; x += 8) m.box(x, 5, -2, 2, 4, 2, { c: '7c6c78', topC: '9c8c98' });
};
for (const s of Object.values(STYLES)) { s.glass ??= ['glassV', 'glassB', 'glassVLit', 'void']; s.shop ??= ['shopV0', 'shopV1']; s.doorC ??= '2c1c2c'; s.decor = gothic; }

// A lancet: a tall pointed window of stained glass in a stone surround.
const lancet = (k, s) => (v) => {
  const m = new Model({ core: s.core, mat: k }), W = (x, y, w, h) => m.box(x, y, -4, w, h, 4, { tile: 'w.' + k, top: 'cap.' + k }), t = s.trim;
  W(-16, 0, 32, 5); W(-16, 5, 9, 27); W(7, 5, 9, 27); W(-7, 27, 14, 5); W(-7, 24, 3, 3); W(4, 24, 3, 3); W(-7, 22, 1, 2); W(6, 22, 1, 2);
  m.box(-7, 5, -5, 14, 22, 1, { tile: v ? 'stainB' : 'stainA' });
  m.box(-1, 5, -4, 2, 20, 2, t[0]); m.box(-9, 4, -1, 18, 2, 3, { c: t[1], topC: t[2] });
  m.box(-9, 5, 0, 2, 20, 2, t[1]); m.box(7, 5, 0, 2, 20, 2, t[1]); m.box(-7, 25, 0, 3, 2, 2, t[1]); m.box(4, 25, 0, 3, 2, 2, t[1]); m.box(-4, 27, 0, 8, 2, 2, t[1]); m.box(-2, 29, 0, 4, 2, 2, t[2]);
  return m;
};
const slope = (back) => {
  const m = new Model({ core: '1c1424', mat: 'nave' });
  for (let i = 0; i < 4; i++) m.box(-16, 0, back ? -16 + i * 8 : 8 - i * 8, 32, i * 2 + 3, 8, { tile: 'slateV', top: 'slateV', c: i % 2 ? 'ffffff' : 'e8e0f0', keepC: true });
  if (!back) m.box(-1, 9, -14, 2, 6, 2, { c: '8c7c88', topC: 'a898a4' });
  return m;
};
const flat = (v) => {
  const m = new Model({ core: '1c1424', mat: 'block' });
  m.box(-16, -2, -16, 32, 4, 32, { c: '2c2834', top: 'tarV' });
  if (v === 1) { m.box(-10, 2, -8, 14, 8, 10, { c: '5c5868', topC: '7c7888' }); for (let i = 0; i < 4; i++) m.box(-9 + i * 3, 4, 2, 2, 5, 0.6, '2c2834'); }
  if (v === 2) { m.box(2, 2, -4, 2, 26, 2, { c: '6c6070' }); m.box(-4, 22, -3, 14, 2, 2, { c: '6c6070' }); }
  if (v === 3) { m.box(-12, 2, -6, 10, 6, 10, { c: '4c4458', topC: '6c6478' }); m.box(-11, 8, -5, 8, 1, 8, { c: 'c83c3c', topC: 'c83c3c' }); }
  return m;
};

export function models() {
  const M = ashModels();
  defineStyles(M, STYLES);
  for (const [k, s] of Object.entries(STYLES)) M[`${k}.lancet`] = { mat: k, alts: 2, make: lancet(k, s) };
  M['roof.tilesVF'] = { mat: 'nave', alts: 1, make: () => slope(false) };
  M['roof.tilesVB'] = { mat: 'nave', alts: 1, make: () => slope(true) };
  M['roof.flatV'] = { mat: 'block', alts: 4, make: flat };
  for (const k of Object.keys(M)) if (k.startsWith('slab.')) { const f = k.slice(5); M[k] = { mat: 'wood', alts: 1, make: () => new Model({ core: '1c1424' }).box(-16, -3, -16, 32, 4, 32, { c: '2c2834', top: 'f.' + f, topC: '9c90a0' }) }; }
  M['inner.wardP'] = { mat: 'ward', alts: 1, make: () => new Model({ core: '5c5848' }).box(-16, 0, -4, 32, 32, 4, { tile: 'p.wardP', topC: '8c8470' }) };
  M['sign.rose'] = { mat: 'glass', alts: 1, make: () => { const m = new Model({ core: '3c3040' }); m.box(-28, 0, -2, 56, 46, 4, { c: '6c5c6c', topC: '9c8c98' }); m.box(-24, 3, 2, 48, 40, 0.6, { fit: 's.rose', c: 'ffffff' }); return m; } };
  for (const [n, sp] of [['ward', 's.ward'], ['pharm', 's.pharmV'], ['gifts', 's.gifts'], ['outp', 's.outp'], ['rites', 's.rites'], ['ae', 's.ae']]) signBoard(M, 'sign.' + n, sp, 92, 13, 'b8a8b8', '140c18');
  M['sign.crossV'] = { mat: 'metal', alts: 1, make: () => new Model({ core: '0c3c24' }).box(-7, 0, 2, 14, 14, 3, { fit: 's.crossV', topC: '2cd890' }) };
  Object.assign(M, props({ Model, Voxels, heap, emis }));
  return M;
}

export const RUBBLE = { ...ASH_RUBBLE, ...RUBBLE_BASE, ...rubblePal(STYLES), wax: ['e8dcc8', 'c8b8a0', 'a89880'], glass: ['8c3c5c', '3c4c8c', 'c8c0e8', '5c3c8c'], cloth: ['d8d4cc', '5c7c8c', '8c3c3c'], stone: ['7c6c78', '5c5060', 'a898a4', '3c3444'] };
export { paintTiles, paintGround };
