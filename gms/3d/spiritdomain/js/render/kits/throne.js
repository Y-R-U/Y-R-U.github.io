import { h2 } from '../../sim/rng.js';
import { Model, Voxels, heap, emis } from '../model.js';
import { models as ashModels, RUBBLE as ASH_RUBBLE } from './ashfall.js';
import * as drowned from './drowned.js';
import * as neon from './neon.js';
import * as overgrowth from './overgrowth.js';
import * as frost from './frost.js';
import * as slag from './slag.js';
import * as vesper from './vesper.js';
import * as carnival from './carnival.js';
import * as heights from './heights.js';
import { STYLES, paintTiles } from './throne_tiles.js';
import { props } from './throne_props.js';
import { paintGround } from './throne_ground.js';
import { defineStyles, rubblePal, signBoard, RUBBLE_BASE } from './kit_walls.js';

// Dimension 10, The Folded Throne. Black and gold, a deep red at the edge of the light.
export const look = {
  inKey: 'ffe8c4', inKeyI: 1.14, inAmb: '9c7c6c', inAmbI: 0.52,
  outKey: '9c6c4c', outKeyI: 0.25, outAmb: '1a0e08', outAmbI: 0.24, outSat: 0.3,
  fog: '160a06', fogI: 0.62, rim: 'ffd890', rimI: 0.5, edgeGlow: 'ff4a30', wetSky: '5c2c18',
  clouds: ['060302', '140806', '2c0c08', '541410', '8c2c18', 'd89848', 'fff0b0'],
  sat: 0.94, contrast: 1.14, tint: 'fff4e0', levels: 30,
  ash: 'e8c870', weather: { in: 'e8c060', out: '5c2c1c' }, mote: 'ffd890', ember: 'ff6030', ink: '0a0604',
};
const GOLD = ['6c4c18', 'b88c30', 'f0d070'];
// Gold beading on every ledge and a red lamp in every doorway.
const regal = (m, part, v) => {
  if (part === 'cornice') { m.box(-16, 5, -4, 32, 2, 6, { c: GOLD[1], topC: GOLD[2] }); for (let x = -14; x < 16; x += 6) m.box(x, 7, -1, 2, 3, 2, { c: GOLD[2] }); }
  else if (part === 'window' && v !== 3) { m.box(-12, 29, 0, 24, 2, 2, { c: GOLD[1], topC: GOLD[2] }); m.box(-2, 31, 0, 4, 1, 2, { c: GOLD[2] }); }
  else if (part === 'door') { m.box(-12, 28, 0, 24, 3, 3, { c: GOLD[1], topC: GOLD[2] }); m.box(-2, 26, 1, 4, 2, 2, { c: 'ff4030', e: 0.7 }); }
};
for (const s of Object.values(STYLES)) { s.glass ??= ['glassT', 'glassB', 'glassTLit', 'void']; s.shop ??= ['shopT0', 'shopT1']; s.decor = regal; }

const slope = (back) => {
  const m = new Model({ core: '0c080c', mat: 'obsidian' });
  for (let i = 0; i < 4; i++) m.box(-16, 0, back ? -16 + i * 8 : 8 - i * 8, 32, i * 2 + 3, 8, { tile: 'marbleT', top: 'marbleT', c: i % 2 ? 'ffffff' : 'd8d0d8', keepC: true });
  m.box(-16, back ? 9 : 9, back ? 0 : -8, 32, 1, 8, { c: GOLD[1], topC: GOLD[2] });
  return m;
};
const flat = (v) => {
  const m = new Model({ core: '0c080c', mat: 'obsidian' });
  m.box(-16, -2, -16, 32, 4, 32, { c: '1c161c', top: 'marbleT' });
  if (v === 1) for (let x = -14; x < 16; x += 7) m.box(x, 2, -2, 3, 12 + (x & 7), 3, { c: '241c24', topC: GOLD[1] });
  if (v === 2) { m.box(-6, 2, -6, 12, 4, 12, { c: GOLD[0], topC: GOLD[1] }); m.box(-2, 6, -2, 4, 10, 4, { c: GOLD[1], topC: GOLD[2] }); }
  if (v === 3) m.box(-16, 2, -1, 32, 2, 2, { c: GOLD[1], topC: GOLD[2], e: 0.2 });
  return m;
};

export function models() {
  const M = ashModels();
  defineStyles(M, STYLES);
  M['roof.tilesTF'] = { mat: 'obsidian', alts: 1, make: () => slope(false) };
  M['roof.tilesTB'] = { mat: 'obsidian', alts: 1, make: () => slope(true) };
  M['roof.flatT'] = { mat: 'obsidian', alts: 4, make: flat };
  for (const k of Object.keys(M)) if (k.startsWith('slab.')) { const f = k.slice(5); M[k] = { mat: 'stone', alts: 1, make: () => new Model({ core: '0c080c' }).box(-16, -3, -16, 32, 4, 32, { c: '1c161c', top: 'f.' + f, topC: '8c7c6c' }) }; }
  M['sign.throne'] = { mat: 'metal', alts: 1, make: () => new Model({ core: '0c080c' }).box(-80, 1, 0, 160, 22, 3, { fit: 's.throne', c: 'ffffff', topC: GOLD[1] }) };
  M['sign.sigil'] = { mat: 'metal', alts: 1, make: () => new Model({ core: '0c0404' }).box(-16, 0, 2, 32, 32, 3, { fit: 's.sigil', topC: GOLD[1] }) };
  Object.assign(M, props({ Model, Voxels, heap, emis }));
  // Fold in the nine cities: anything they define that the palace does not, the palace now has.
  for (const K of [drowned, neon, overgrowth, frost, slag, vesper, carnival, heights]) { const km = K.models(); for (const k in km) if (!(k in M)) M[k] = km[k]; }
  return M;
}

const FOLD = [drowned, neon, overgrowth, frost, slag, vesper, carnival, heights].reduce((o, K) => ({ ...K.RUBBLE, ...o }), {});
export const RUBBLE = { ...ASH_RUBBLE, ...RUBBLE_BASE, ...FOLD, ...rubblePal(STYLES), stone: ['1c161c', '2c242c', 'b88c30', '0c080c'], metal: ['6c4c18', 'b88c30', '2c242c'], cloth: ['6c1418', '3c0808', 'b88c30'] };
export { paintTiles, paintGround };
