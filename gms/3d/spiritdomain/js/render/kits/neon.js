import { Model, Voxels, heap, emis } from '../model.js';
import { models as ashModels, RUBBLE as ASH_RUBBLE } from './ashfall.js';
import { STYLES, paintTiles } from './neon_tiles.js';
import { props } from './neon_props.js';
import { paintGround } from './neon_ground.js';
import { defineStyles, rubblePal, signBoard, RUBBLE_BASE } from './drowned_walls.js';

// Dimension 3, the Neon Mortuary. Heavy blacks; the only colour outside the domain is what the dead signs still give off.
export const look = {
  inKey: 'ffe0f4', inKeyI: 1.24, inAmb: '7458b8', inAmbI: 0.58,
  outKey: 'a060f0', outKeyI: 0.26, outAmb: '280a40', outAmbI: 0.22, outSat: 0.5,
  fog: '1a0628', fogI: 0.55, rim: 'ff70e8', rimI: 0.55, edgeGlow: 'ff5ce0', wetSky: '5c1c60',
  clouds: ['08020f', '1a0630', '360c50', '641470', 'a8287f', 'ff6cbc', 'a8f8ff'],
  sat: 1.16, contrast: 1.2, tint: 'fff0ff', levels: 30,
  ash: '9cb8ff', mote: 'ff9cf0', ember: 'ff7ca8', ink: '0a0212',
};
for (const s of Object.values(STYLES)) { s.glass ??= ['glassN', 'glassB', 'glassNLit', 'glassNLit2']; s.shop ??= ['shopN0', 'shopN1']; s.doorC ??= '1c1028'; s.board ??= '8c7c8c'; }

const slope = (tile, back) => {
  const m = new Model({ core: '0c0a10', mat: 'sootbrick' });
  for (let i = 0; i < 4; i++) m.box(-16, 0, back ? -16 + i * 8 : 8 - i * 8, 32, i * 2 + 3, 8, { tile, top: tile, c: i % 2 ? '9c8cb0' : '8c7ca0', keepC: true });
  return m;
};
const flat = (v) => {
  const m = new Model({ core: '0c0a10', mat: 'chrome' });
  m.box(-16, -2, -16, 32, 4, 32, { c: '14101c', top: 'tarN' });
  if (v === 1) { m.box(-10, 2, -8, 12, 8, 10, { c: '3c4048', topC: '5c6070' }); for (let i = 0; i < 3; i++) m.box(-9 + i * 4, 4, 2, 2, 5, 0.6, '1c1c24'); }
  if (v === 2) { m.box(4, 2, -2, 8, 20, 2, { c: '2c2838', topC: '4c4858' }); m.box(-2, 16, 0, 20, 8, 1, { c: '06040a', topC: '2c2838' }); m.box(-1, 19, 1, 18, 1, 0.6, { c: 'ff4fd8', e: 0.9 }); }
  if (v === 3) { m.box(-12, 2, 0, 8, 6, 8, { c: '2c3038', topC: '4c5058' }); m.box(-11, 8, 3, 6, 1, 1, { c: '3cf0ff', e: 0.8 }); }
  return m;
};

export function models() {
  const M = ashModels();
  defineStyles(M, STYLES);
  M['roof.tilesNF'] = { mat: 'sootbrick', alts: 1, make: () => slope('shB', false) };
  M['roof.tilesNB'] = { mat: 'sootbrick', alts: 1, make: () => slope('shB', true) };
  M['roof.flatN'] = { mat: 'chrome', alts: 4, make: flat };
  for (const k of Object.keys(M)) if (k.startsWith('slab.')) { const f = k.slice(5); M[k] = { mat: 'wood', alts: 1, make: () => new Model({ core: '0c0810' }).box(-16, -3, -16, 32, 4, 32, { c: '1c1424', top: 'f.' + f, topC: '9c8cb0' }) }; }
  for (const f of ['dance', 'carpetR']) M['slab.' + f] = { mat: 'wood', alts: 1, make: () => new Model({ core: '0c0810' }).box(-16, -3, -16, 32, 4, 32, { c: '1c1424', top: 'f.' + f }) };
  for (const p of ['flock', 'mirror']) M['inner.' + p] = { mat: 'velvet', alts: 1, make: () => new Model({ core: '1c0828' }).box(-16, 0, -4, 32, 32, 4, { tile: 'p.' + p, topC: '3c1c4c' }) };
  const neon = (name, sp, w, h, y = 1) => { M[name] = { mat: 'metal', alts: 1, make: () => new Model({ core: '06040a' }).box(-w / 2, y, 0, w, h, 3, { fit: sp, c: 'ffffff', topC: '1c1828' }).box(-w / 2 + 2, y + h, 1, 2, 4, 1, '2c2838').box(w / 2 - 4, y + h, 1, 2, 4, 1, '2c2838') }; };
  neon('sign.void', 'n.void', 96, 26); neon('sign.karaoke', 'n.karaoke', 92, 14); neon('sign.kebab', 'n.kebab', 92, 14); neon('sign.arcade', 'n.arcade', 92, 14);
  neon('sign.noodle', 'n.noodle', 64, 14); neon('sign.bar', 'n.bar', 64, 14); neon('sign.open', 'n.open', 30, 12);
  signBoard(M, 'sign.hallow', 's.hallow', 128, 16, 'b89040', '0c0810'); signBoard(M, 'sign.chapel', 's.chapel', 92, 13, '9c7cb0', '0c0810');
  M['awning.black'] = { mat: 'cloth', alts: 1, make: () => { const m = new Model({ core: '0c0810', mat: 'cloth' }); for (let i = 0; i < 4; i++) m.box(-16, 10 - i * 2, i * 3, 32, 2, 3, { c: i & 1 ? '1c1424' : '2c2034', topC: i & 1 ? '241c2c' : '34283c' }); m.box(-16, 1, 11, 32, 4, 1, { c: '1c1424' }); m.box(-16, 4, 12, 32, 1, 0.6, { c: 'b89040' }); return m; } };
  M['shutter'] = { mat: 'metal', alts: 1, make: () => new Model({ core: '2c3038', mat: 'metal' }).box(-14, 0, 0, 28, 20, 1, { tile: 'shutter', topC: '6c7080' }) };
  M.djbooth = { mat: 'metal', alts: 1, make: () => { const m = new Model({ core: '0c0c10', mat: 'metal' }); m.box(-24, 0, -6, 48, 14, 12, { c: '14141c', topC: '2c2c38' }); m.box(-22, 14, -4, 12, 1, 8, { c: '3c3c48', topC: '6c6c7c' }); m.box(10, 14, -4, 12, 1, 8, { c: '3c3c48', topC: '6c6c7c' }); m.box(-24, 2, 6, 48, 1, 0.6, { c: '3cf0ff', e: 0.9 }); m.box(-24, 10, 6, 48, 1, 0.6, { c: 'ff4fd8', e: 0.9 }); return m; } };
  M.bier = { mat: 'wood', alts: 1, make: () => { const m = new Model({ core: '1c0c14', mat: 'wood' }); m.box(-24, 0, -8, 48, 8, 16, { c: '3c2028', topC: '5c0c1c' }); m.box(-20, 8, -6, 40, 7, 12, { tile: 'coffinB', top: 'coffinB' }); m.box(-20, 15, -6, 40, 1, 12, { c: 'b89040', topC: 'f0d070' }); m.box(-6, 16, -4, 12, 2, 8, { tile: 'lilies', top: 'lilies' }); return m; } };
  Object.assign(M, props({ Model, Voxels, heap, emis }));
  return M;
}

export const RUBBLE = { ...ASH_RUBBLE, ...RUBBLE_BASE, ...rubblePal(STYLES), wax: ['e8dcc8', 'c8b8a0', 'a89880'], glass: ['3c3c5c', 'a8b0c8', '6c2c6c'] };
export { paintTiles, paintGround };
