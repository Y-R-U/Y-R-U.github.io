import { h2 } from '../../sim/rng.js';
import { Model, Voxels, heap, emis } from '../model.js';
import { models as ashModels, RUBBLE as ASH_RUBBLE } from './ashfall.js';
import { STYLES, paintTiles } from './heights_tiles.js';
import { props } from './heights_props.js';
import { paintGround } from './heights_ground.js';
import { defineStyles, rubblePal, signBoard, RUBBLE_BASE } from './kit_walls.js';

// Dimension 9, Inverted Heights. A cold grey-green ledger grade; a paper storm drifts through it sideways.
export const look = {
  inKey: 'eef6e4', inKeyI: 1.16, inAmb: '8ca49a', inAmbI: 0.56,
  outKey: '80b0a0', outKeyI: 0.27, outAmb: '14221e', outAmbI: 0.26, outSat: 0.26,
  fog: '12201c', fogI: 0.6, rim: 'c0f0e0', rimI: 0.5, edgeGlow: 'd8f0a0', wetSky: '3c5c54',
  clouds: ['040a08', '0c1814', '182c26', '2c4a40', '56786a', 'a8c8b0', 'f0fff0'],
  sat: 0.82, contrast: 1.12, tint: 'f0fff4', levels: 30,
  ash: 'e8ece0', weather: { vel: [-2.6, -0.3, 0.8], size: 2.3, flutter: 0.5, in: 'f0eee4', out: '5c6c66' }, mote: 'e8ffd0', ember: 'ffb060', ink: '06100c',
};
// Every street front is hung the wrong way up: sills above the windows, stall-risers over the shop glass.
const flipY = (m) => { for (const b of m.boxes) b.y = 32 - (b.y + b.h); return m; };
// The foundation where the roofline should be: broken slab, rebar reaching up.
const foundation = (s, k) => () => {
  const m = new Model({ core: s.core, mat: k });
  m.box(-16, 0, -4, 32, 5, 6, { c: '4c5450', top: 'paveH' }); m.box(-16, 5, -4, 32, 2, 3, { c: '3c4440', topC: '5c6460' });
  for (let x = -14; x < 16; x += 5) if (h2(x, k.length, 930) > 0.35) m.box(x, 5, -1, 1, 4 + ((x * 7) & 7), 1, { c: '7c5c48' });
  return m;
};
for (const s of Object.values(STYLES)) { s.glass ??= ['glassH', 'glassB', 'glassHLit', 'void']; s.shop ??= ['shopH0', 'shopH1']; s.doorC ??= '142020'; }

// The roof of each hung tower is the slab of street it was torn from: paving, a kerb, a lamp still standing on it.
const street = (v) => {
  const m = new Model({ core: '1c2420', mat: 'concrete' });
  m.box(-16, -2, -16, 32, 4, 32, { c: '2c3430', top: v === 2 ? 'tarH' : 'paveH' });
  if (v === 1) { m.box(-16, 2, 8, 32, 2, 3, { c: '8c9890', topC: 'a8b4ac' }); m.box(-4, 2, -6, 2, 30, 2, { c: '4c5450' }); m.box(-8, 30, -7, 10, 2, 4, { c: 'd8f0d0', e: 0.4 }); }
  if (v === 3) { m.box(-10, 2, -6, 20, 3, 6, { c: '5c4434', topC: '7c5c44' }); m.box(-10, 5, -7, 20, 5, 1, { c: '5c4434' }); }
  return m;
};

export function models() {
  const M = ashModels();
  defineStyles(M, STYLES);
  for (const k of Object.keys(STYLES)) {
    for (const p of ['plain', 'window', 'boarded', 'shop']) { const d = M[`${k}.${p}`], mk = d.make; d.make = (v) => flipY(mk(v)); }
    M[`cornice.${k}`] = { mat: k, alts: 1, make: foundation(STYLES[k], k) };
  }
  M['roof.flatH'] = { mat: 'concrete', alts: 4, make: street };
  for (const k of Object.keys(M)) if (k.startsWith('slab.')) { const f = k.slice(5); M[k] = { mat: 'concrete', alts: 1, make: () => new Model({ core: '1c2420' }).box(-16, -3, -16, 32, 4, 32, { c: '2c3834', top: 'f.' + f, topC: 'a8b8b0' }) }; }
  M['sign.bank'] = { mat: 'metal', alts: 1, make: () => new Model({ core: '0c1010' }).box(-80, 1, 0, 160, 22, 3, { fit: 's.bank', c: 'ffffff', topC: '8c7c48' }) };
  for (const n of ['trading', 'bean', 'shred', 'meridian', 'liquid', 'bonds', 'merger', 'audit', 'compl']) signBoard(M, 'sign.' + n, 's.' + n, 92, 13, '8c9c98', '0c1412');
  M['sign.clockH'] = { mat: 'metal', alts: 1, make: () => new Model({ core: '0c1010' }).box(-10, 0, 0, 20, 20, 3, { c: '141a1a', topC: '8c7c48' }).box(-8, 2, 3, 16, 16, 0.6, { fit: 's.clockH', c: 'ffffff' }) };
  Object.assign(M, props({ Model, Voxels, heap, emis }));
  return M;
}

export const RUBBLE = { ...ASH_RUBBLE, ...RUBBLE_BASE, ...rubblePal(STYLES), glass: ['2c4440', '5c7870', '8ca8a0', '142424'], paper: ['e8e4d8', 'c8c4b4', 'a8a498'], concrete: ['5c6460', '4c5450', '3c4440', '7c8480'] };
export { paintTiles, paintGround };
