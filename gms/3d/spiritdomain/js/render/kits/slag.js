import { Model, Voxels, heap, emis } from '../model.js';
import { models as ashModels, RUBBLE as ASH_RUBBLE } from './ashfall.js';
import { STYLES, paintTiles } from './slag_tiles.js';
import { props } from './slag_props.js';
import { paintGround } from './slag_ground.js';
import { defineStyles, rubblePal, signBoard, RUBBLE_BASE } from './kit_walls.js';

// Dimension 6, the Slagworks. Black and ember: the dark is soot-black with a red cast, the domain is forge-orange.
export const look = {
  inKey: 'ffd8a8', inKeyI: 1.22, inAmb: 'a0706c', inAmbI: 0.56,
  outKey: 'c85c30', outKeyI: 0.26, outAmb: '2a1010', outAmbI: 0.24, outSat: 0.48,
  fog: '2c0c06', fogI: 0.55, rim: 'ff8a48', rimI: 0.5, edgeGlow: 'ff7a30', wetSky: '8c3410',
  clouds: ['0a0302', '1c0805', '3a1208', '6a200c', 'b04414', 'ff9040', 'ffe0a0'],
  sat: 1.08, contrast: 1.16, tint: 'fff0e4', levels: 30,
  ash: '8c7c74', mote: 'ffb060', ember: 'ff7020', ink: '0c0404',
};
// Chain hooks and a glowing vent here and there, so the walls belong to a works and not a high street.
const works = (m, part, v) => {
  if (part === 'cornice') { for (let x = -14; x < 16; x += 10) m.box(x, -4, 3, 2, 4, 1, '3c3434'); }
  else if (part === 'plain' && v === 2) { m.box(-8, 14, 0, 12, 8, 2, '1c1414'); for (let i = 0; i < 3; i++) m.box(-7, 15 + i * 2.5, 2, 10, 1, 0.6, { c: 'ff7a2c', e: 0.6 }); }
};
for (const s of Object.values(STYLES)) { s.glass ??= ['glassS', 'glassB', 'glassSLit', 'void']; s.shop ??= ['shopS0', 'shopS1']; s.doorC ??= '2c2420'; s.decor = works; }

const slope = (back) => {
  const m = new Model({ core: '0c0a0a', mat: 'soot' });
  for (let i = 0; i < 4; i++) m.box(-16, 0, back ? -16 + i * 8 : 8 - i * 8, 32, i * 2 + 3, 8, { tile: 'slateS', top: 'slateS', c: i % 2 ? 'ffffff' : 'e8e0e0', keepC: true });
  return m;
};
const flat = (v) => {
  const m = new Model({ core: '0c0a0a', mat: 'plate' });
  m.box(-16, -2, -16, 32, 4, 32, { c: '1c1818', top: 'tarS' });
  if (v === 1) { m.box(-6, 2, -6, 12, 60, 12, { tile: 'w.soot', top: 'cap.soot' }); m.box(-7, 62, -7, 14, 4, 14, { c: '2c2828', topC: '0c0808' }); m.box(-4, 65.6, -4, 8, 0.5, 8, { c: 'ff7a2c', e: 0.7 }); }
  if (v === 2) { m.box(-12, 2, -8, 20, 10, 14, { tile: 'rustT', topC: '3c2c28' }); for (let i = 0; i < 4; i++) m.box(-11 + i * 5, 4, 6, 3, 6, 0.6, '1c1414'); }
  if (v === 3) { m.box(-14, 2, -2, 28, 3, 3, { c: '3c3434', topC: '5c5050' }); m.box(8, 2, -10, 3, 14, 3, { c: '3c3434' }); m.box(8, 16, -10, 3, 3, 14, { c: '3c3434' }); }
  return m;
};

export function models() {
  const M = ashModels();
  defineStyles(M, STYLES);
  M['roof.tilesSF'] = { mat: 'soot', alts: 1, make: () => slope(false) };
  M['roof.tilesSB'] = { mat: 'soot', alts: 1, make: () => slope(true) };
  M['roof.flatS'] = { mat: 'plate', alts: 4, make: flat };
  for (const k of Object.keys(M)) if (k.startsWith('slab.')) { const f = k.slice(5); M[k] = { mat: 'wood', alts: 1, make: () => new Model({ core: '0c0808' }).box(-16, -3, -16, 32, 4, 32, { c: '1c1616', top: 'f.' + f, topC: '4c403c' }) }; }
  M['inner.sootI'] = { mat: 'soot', alts: 1, make: () => new Model({ core: '1c1414' }).box(-16, 0, -4, 32, 32, 4, { tile: 'p.sootI', topC: '2c2424' }) };
  signBoard(M, 'sign.smelter', 's.smelter', 128, 20, '3c3434', '0c0606');
  M['sign.danger'] = { mat: 'metal', alts: 1, make: () => new Model({ core: '1c1810' }).box(-12, 0, 0, 24, 16, 2, { fit: 's.danger', c: 'ffffff', topC: 'c8a030' }) };
  for (const [n, c] of [['time', '4c4644'], ['canteen', '5c8c5c'], ['pattern', '6c5440'], ['union', 'c8bca0'], ['assay', '6c6460'], ['arms', '6c3420'], ['scrap', 'c8a030']]) signBoard(M, 'sign.' + n, 's.' + n, 92, 13, c, '0c0808');
  Object.assign(M, props({ Model, Voxels, heap, emis }));
  return M;
}

export const RUBBLE = { ...ASH_RUBBLE, ...RUBBLE_BASE, ...rubblePal(STYLES), metal: ['3c3838', '5c5454', '6c3c20', '1c1818'], concrete: ['3c3634', '2a2624', '4c4644', '1c1818'], leaf: ['1c1614', '2c2420', '0c0808'], wood: ['4c3424', '3c2818', '2c1c14', '5c4030'] };
export { paintTiles, paintGround };
