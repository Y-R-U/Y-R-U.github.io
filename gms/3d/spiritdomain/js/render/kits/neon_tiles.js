import { h2 } from '../../sim/rng.js';
import { mix, vnoise, textW } from '../px.js';
import { paintTiles as ashTiles, PAT } from './ashfall_tiles.js';
import { paintStyles, boardSprite, centre, neonText } from './drowned_walls.js';

// Neon tubes are boxes with e > 0: they glow through bloom wherever the wall survives. Shapes per wall part.
const tube = (c) => ({ c, topC: c, e: 0.7 });
const neonDecor = (c1, c2) => (m, part, v) => {
  if (part === 'shop') { m.box(-15, 25, 1, 30, 1, 1, tube(c1)); if (v) m.box(-15, 7, 1, 1, 18, 1, tube(c2)); }
  if (part === 'plain' && v === 2) { m.box(-12, 6, 1, 1, 20, 1, tube(c2)); m.box(-12, 26, 1, 10, 1, 1, tube(c2)); }
  if (part === 'cornice') m.box(-16, 1, 3, 32, 1, 1, tube(c1));
  if (part === 'door') { m.box(-11, 27, 2, 22, 1, 1, tube(c2)); }
  if (part === 'plain' && v === 1) m.box(-12, 6, 0, 16, 22, 0.6, { fit: 's.poster' });
};
const posterDecor = (m, part, v) => { if (part === 'plain' && v !== 0) m.box(v === 1 ? -12 : -2, 5 + v * 2, 0, 16, 22, 0.6, { fit: 's.poster' }); };
export const posters = (t) => { for (const [x, y, c] of [[3, 4, 'c83c8c'], [19, 12, '3cc8d8'], [9, 19, 'e8d040']]) { t.rect(x, y, 8, 10, c); t.rect(x + 1, y + 1, 6, 3, '100818'); t.rect(x + 1, y + 6, 6, 1, 'f0e8f0'); t.rect(x + 1, y + 8, 4, 1, 'f0e8f0'); t.rect(x + 7, y + 9, 1, 1, '100818'); } };
export const STYLES = {
  onyx: { paint: (t, r) => { PAT.glazed(t, r); for (let x = 0; x < 32; x += 8) t.set(x + 1, 1, 'b8a0d0'); }, ramp: ['040208', '100a18', '18121f', '2c2438', '201828'], trim: ['6c5428', 'b89040', 'f0d070'], core: '0c0812', pipe: '1c1424', decor: neonDecor('ffd070', 'ff4fd8') },
  velvet: { paint: (t, [m, s, b, l]) => { t.rect(0, 0, 32, 32, b); for (const [x, y] of [[8, 5], [24, 5], [16, 16], [0, 16], [8, 26], [24, 26]]) t.art(x - 3, y - 4, ['...l...', '..lsl..', '.l.s.l.', 'ls.s.sl', '.lssssl.', '..l.l..', '...l...'], { l, s }); for (let x = 0; x < 32; x += 16) t.rect(x, 0, 1, 32, m); }, ramp: ['10041c', '2c0c3c', '3c1450', '5c2470', '4c1860'], trim: ['2c1838', '5c3c6c', '9c7cb0'], core: '200a2c', pipe: '1c0c28', decor: neonDecor('c070ff', 'ff5cc0') },
  chrome: { paint: (t, r) => { PAT.panel(t, r); for (let x = 2; x < 32; x += 6) t.rect(x, 2, 1, 28, r[1]); }, ramp: ['0c0e14', '1c2028', '2c3038', '4c5460', '242830'], trim: ['1c2028', '4c5460', '9cb0c0'], core: '14161c', pipe: '242830', decor: neonDecor('3cf0ff', 'ff3cc0') },
  stucco: { paint: (t, r) => PAT.plaster(t, r), ramp: ['2c0c24', '5c1c48', '7c2c60', '9c4c7c', '4c1440'], trim: ['200818', '4c1c3c', '8c4c74'], core: '3c1030', pipe: '2c0c28', decor: neonDecor('ff70d0', '6cf0ff') },
  sootbrick: { paint: (t, r) => PAT.brick(t, r), ramp: ['060408', '1c1018', '281820', '3c2830', '2c1420'], trim: ['1c1820', '3c3440', '6c6070'], core: '140c14', pipe: '1c1c24', decor: posterDecor },
  grease: { paint: (t, r) => { PAT.glazed(t, r); for (let x = 0; x < 32; x++) { const d = Math.floor(h2(x, 5, 9) * 9); for (let y = 0; y < d; y++) t.shade(x, y, 0.75, '1c1008'); } }, ramp: ['3c2410', '6c4c1c', '8c6c2c', 'b8904c', 'a0402c'], trim: ['5c1c1c', 'a02c2c', 'e05040'], core: '3c2414', pipe: '2c2018', decor: neonDecor('ffd040', 'ff4040') },
};
export const FLOORS_N = {
  dance: (t) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const c = ['3c0c4c', '0c2c4c', '4c0c2c', '1c0c2c'][(i + j * 3) % 4]; t.rect(i * 8, j * 8, 8, 8, c); t.rect(i * 8, j * 8, 7, 1, mix(c, 'ffffff', 0.3)); t.rect(i * 8, j * 8 + 7, 8, 1, '06040a'); t.rect(i * 8 + 7, j * 8, 1, 8, '06040a'); } },
  carpetR: (t) => { t.rect(0, 0, 32, 32, '5c0c1c'); for (let y = 0; y < 32; y += 4) t.rect(0, y, 32, 1, '4c0818'); t.rect(0, 0, 2, 32, 'b89040'); t.rect(30, 0, 2, 32, 'b89040'); },
};
export function paintTiles(a) {
  ashTiles(a);
  paintStyles(a, STYLES);
  // Shopfronts: black glass with the room's coloured light low down, rain streaks over it.
  const front = (t, c, broken) => { t.rect(0, 0, 32, 32, '08060e'); for (let y = 14; y < 32; y++) for (let x = 0; x < 32; x++) if (vnoise(x / 6, y / 4, 31) > 0.55 - (y - 14) / 50) t.set(x, y, mix('08060e', c, 0.35), 255); for (let x = 1; x < 32; x += 5) for (let y = (x * 7) % 9; y < 32; y += 11) t.rect(x, y, 1, 3, '3c3c58'); if (broken) t.art(8, 6, ['....kk......', '...kkkk..k..', '.kkkkkkkkk..', 'kkkkkkkkkkk.', '..kkkkkkkkkk', '.kkkkkkkkk..', 'kkkkkkkkkk..', '.kkkkkkkkkk.'], { k: '000000' }); };
  a.tile('shopN0', (t) => front(t, 'ff4fd8')); a.tile('shopN1', (t) => front(t, '3cf0ff', true));
  a.tile('glassN', (t) => { t.rect(0, 0, 32, 32, '0c0a18'); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if ((x + y) % 21 < 2) t.set(x, y, '2c2c4c'); for (let x = 3; x < 32; x += 7) t.rect(x, (x * 5) % 20, 1, 4, '3c3c64'); });
  a.tile('glassNLit', (t) => { t.rect(0, 0, 32, 32, 'c04cff', 110); t.rect(0, 0, 32, 9, 'ff7ce8', 140); t.rect(0, 24, 32, 8, '6c2ca0', 90); t.rect(12, 14, 6, 18, '1c0828', 255); t.rect(13, 10, 4, 4, '1c0828', 255); });
  a.tile('glassNLit2', (t) => { t.rect(0, 0, 32, 32, '3ce0ff', 100); t.rect(0, 0, 32, 10, '9cf8ff', 130); t.rect(4, 20, 24, 12, '0c3c5c', 255); t.rect(4, 20, 24, 1, '6cf0ff', 200); });
  a.tile('shutter', (t) => { t.rect(0, 0, 32, 32, '4c5060'); for (let y = 0; y < 32; y += 3) { t.rect(0, y, 32, 1, '6c7080'); t.rect(0, y + 2, 32, 1, '2c3038'); } for (const [x, y, c] of [[4, 6, 'ff4fd8'], [18, 14, '3cf0ff'], [8, 22, 'f0e040']]) { t.rect(x, y, 10, 3, c); t.rect(x + 2, y + 3, 6, 1, c); } });
  a.tile('p.flock', (t) => { STYLES.velvet.paint(t, ['1c0828', '3c1450', '5c1c64', '7c3c8c']); t.rect(0, 28, 32, 4, '1c0c1c'); t.rect(0, 28, 32, 1, 'b89040'); });
  a.tile('p.mirror', (t) => { t.rect(0, 0, 32, 32, '1c1c2c'); for (let y = 0; y < 32; y += 8) for (let x = 0; x < 32; x += 8) { t.rect(x + 1, y + 1, 6, 6, (x + y) % 16 ? '3c3c5c' : '4c4c70'); t.set(x + 2, y + 2, 'c8c8f0'); } });
  for (const [k, f] of Object.entries(FLOORS_N)) a.tile('f.' + k, f);
  a.tile('tarN', (t) => { t.rect(0, 0, 32, 32, '18141f'); for (const [x, y, w, h, c] of [[2, 3, 13, 9, '1f1a28'], [17, 14, 13, 12, '141019'], [5, 20, 9, 8, '1c1824']]) { t.rect(x, y, w, h, c); t.rect(x, y, w, 1, '2c2638'); } for (const [x, y] of [[20, 5], [25, 8], [9, 15], [28, 29], [3, 17]]) t.set(x, y, '3c3450'); t.rect(14, 0, 2, 32, '0c0a10'); });
  a.tile('coffin', (t) => { t.rect(0, 0, 32, 32, '3c1c1c'); for (let y = 0; y < 32; y += 4) { t.rect(0, y, 32, 1, '5c2c28'); t.rect(0, y + 3, 32, 1, '2c1014'); } for (let x = 0; x < 32; x++) if (h2(x, 1, 11) > 0.75) t.rect(x, 0, 1, 32, '4c2420'); });
  a.tile('coffinB', (t) => { t.rect(0, 0, 32, 32, '141018'); for (let y = 0; y < 32; y += 4) { t.rect(0, y, 32, 1, '2c2434'); t.rect(0, y + 3, 32, 1, '08060c'); } });
  a.tile('lilies', (t) => { for (let k = 0; k < 14; k++) { const x = Math.floor(h2(k, 1, 12) * 28), y = Math.floor(h2(k, 2, 12) * 28); t.art(x, y, ['.w.', 'wyw', '.w.'], { w: k % 4 ? 'f0ecf4' : 'e070a0', y: 'f0d040' }); } for (let k = 0; k < 30; k++) t.set(Math.floor(h2(k, 3, 12) * 32), Math.floor(h2(k, 4, 12) * 32), '2c5c34'); });

  const neonBoard = (name, w, h, text, c, k, dead, edge) => a.add(name, w, h, (t) => { t.rect(0, 0, w, h, '06040a'); if (edge) t.frame(1, 1, w - 2, h - 2, edge, 220); neonText(t, text, (w - textW(text, k)) >> 1, (h - 5 * k) >> 1, k, c, dead); });
  neonBoard('n.void', 96, 26, 'VOID', 'ff4fd8', 4, [1], '3cf0ff');
  neonBoard('n.karaoke', 92, 14, 'KARA-OK!', '6cf0ff', 2, [4], 'ff70d0');
  neonBoard('n.kebab', 92, 14, 'KEBAB KINGDOM', 'ffd040', 1, [6], 'ff4040');
  neonBoard('n.arcade', 92, 14, 'COIN-OP', '7cff70', 2, [], '3cf0ff');
  neonBoard('n.noodle', 64, 14, 'NOODLE', 'ff5c5c', 2, [3], 'ffd070');
  neonBoard('n.bar', 64, 14, 'LAST ORDERS', 'ff70d0', 1, [5], '6cf0ff');
  neonBoard('n.open', 30, 12, 'OPEN', '6cf0ff', 1, [], 'ff5cc0');
  neonBoard('n.rip', 40, 14, 'R.I.P', 'ff4fd8', 2, [], null);
  a.add('n.arrow', 24, 40, (t) => { t.rect(0, 0, 24, 40, '06040a'); for (let y = 0; y < 30; y++) t.rect(4, y + 2, 1, 1, 'ff4fd8', 220); t.art(2, 26, ['ccccccccccccccccccc', '.ccccccccccccccccc.', '..ccccccccccccccc..', '....ccccccccccc....', '.......ccccc.......', '.........c.........'], { c: '6cf0ff' }, 220); for (let k = 0; k < 6; k++) t.rect(8, 4 + k * 4, 10, 2, k === 3 ? '3c2c48' : 'ffd070', k === 3 ? 255 : 225); });
  boardSprite(a, 's.hallow', 128, 16, '0c0810', 'b89040', (t) => { centre(t, 'HALLOW & SONS', 2, 'f0d070', 1, 255); centre(t, 'FUNERAL DIRECTORS', 9, 'a08048', 1, 255); });
  boardSprite(a, 's.chapel', 92, 13, '1c0828', '9c7cb0', (t) => centre(t, 'CHAPEL OF REST', 4, 'e0d0f0', 1, 255));
  a.add('s.taxi', 16, 6, (t) => { t.rect(0, 0, 16, 6, 'f0d040', 220); t.text('TAXI', 1, 1, '1c1408'); });
  a.add('s.arcadeScr', 12, 10, (t) => { t.rect(0, 0, 12, 10, '0c1c3c', 200); t.art(2, 2, ['.g..r...', 'ggg.rr..', '.g..r.yy', '......yy', 'cccccccc'], { g: '7cff70', r: 'ff4f6c', y: 'ffd040', c: '6cf0ff' }, 230); });
  a.add('s.poster', 16, 22, (t) => { t.rect(0, 0, 16, 22, '1c0c24'); t.rect(1, 1, 14, 14, 'c83c8c'); t.art(3, 3, ['..kkkk..', '.kwwwwk.', 'kwkwwkwk', 'kwwwwwwk', '.kwkkwk.', '..kwwk..'], { k: '100818', w: 'f0e8f0' }); t.text('DJ', 4, 16, '6cf0ff'); });
}
