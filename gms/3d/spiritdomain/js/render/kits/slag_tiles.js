import { h2 } from '../../sim/rng.js';
import { mix, vnoise } from '../px.js';
import { paintTiles as ashTiles, PAT } from './ashfall_tiles.js';
import { paintStyles, boardSprite, centre } from './kit_walls.js';

// Soot rises up every wall from the bottom; a few joints still hold an ember.
const soot = (t, k = 1, embers = 0) => {
  for (let x = 0; x < 32; x++) { const d = 6 + Math.floor(vnoise(x / 5, 2, 271) * 14 * k); for (let y = 0; y < d; y++) t.shade(x, y, 0.55 + y / d * 0.4, '0c0806'); }
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (vnoise(x / 4, y / 9, 272) > 0.8) t.shade(x, y, 0.7, '100a08');
  for (let n = 0; n < embers; n++) { const x = Math.floor(h2(n, 1, 273) * 32), y = Math.floor(h2(n, 2, 273) * 10); t.set(x, y, 'ff7a2c', 120); t.set(x + 1, y, 'c8401c'); }
};
export const STYLES = {
  soot: { paint: (t, r) => { PAT.brick(t, r); soot(t, 1.2, 3); }, ramp: ['0c0a0c', '1c1818', '2a2422', '3c3430', '3c2018'], trim: ['2c2828', '4c4440', '7c6c60'], core: '1c1818', pipe: '2c2420' },
  corr: {
    paint: (t, [m, s, b, l, a]) => { for (let x = 0; x < 32; x++) { const k = x & 3; t.rect(x, 0, 1, 32, k === 0 ? l : k === 3 ? m : b); } for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (vnoise(x / 3, y / 6, 274) > 0.62) t.set(x, y, (x & 3) === 0 ? 'b86030' : a); t.rect(0, 15, 32, 1, m); for (let x = 1; x < 32; x += 8) t.set(x, 14, '9c8c7c'); soot(t, 0.6); },
    ramp: ['1c1414', '3c2c28', '4c3830', '6c5448', '7c3c1c'], trim: ['2c2020', '4c3830', '6c5448'], core: '2c2020', pipe: '3c2c28',
  },
  plate: {
    paint: (t, [m, s, b, l, a]) => { t.rect(0, 0, 32, 32, b); for (const y of [0, 16]) { t.rect(0, y, 32, 1, m); t.rect(0, y + 1, 32, 1, l); for (let x = 2; x < 32; x += 5) { t.set(x, y + 3, l); t.set(x, y + 4, m); } } for (const x of [0, 16]) { t.rect(x, 0, 1, 32, m); t.rect(x + 1, 0, 1, 32, l); } for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (vnoise(x / 5, y / 5, 275) > 0.74) t.set(x, y, a); soot(t, 0.8, 2); },
    ramp: ['141418', '24262c', '30343c', '4c5058', '5c3424'], trim: ['24262c', '4c5058', '7c808c'], core: '24262c', pipe: '141418',
  },
  works: { paint: (t, r) => { PAT.panel(t, r); t.rect(0, 26, 32, 3, 'c8a030'); for (let x = 0; x < 32; x += 6) t.rect(x, 26, 3, 3, '1c1810'); soot(t, 0.9); }, ramp: ['2c2828', '4c4644', '5c5652', '74706a', '5c4c40'], trim: ['3c3434', '6c6460', '9c948c'], core: '3c3434', pipe: '2c2828' },
  canteen: { paint: (t, r) => { PAT.glazed(t, r); t.rect(0, 14, 32, 3, '2c4c2c'); t.rect(0, 14, 32, 1, '5c8c5c'); soot(t, 0.7); }, ramp: ['6c6450', '9c9478', 'bcb494', 'd8d0b0', 'a8a080'], trim: ['1c3c1c', '2c5c2c', '5c8c5c'], core: '5c5444', pipe: '1c3c1c', board: '8c8470' },
  union: { paint: (t, r) => { PAT.brick(t, r); t.rect(0, 0, 32, 3, '8c8070'); t.rect(0, 3, 32, 1, '4c4438'); soot(t, 0.8); }, ramp: ['2c1010', '4c1c18', '642820', '7c3828', '5c1c14'], trim: ['6c6050', '9c9078', 'c8bca0'], core: '3c1814', pipe: '2c1c18', doorC: '1c1c28' },
};
export function paintTiles(a) {
  ashTiles(a);
  paintStyles(a, STYLES);
  const pane = (t, lit) => { t.rect(0, 0, 32, 32, lit ? 'ff8a3c' : '141014', lit ? 140 : 255); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { if ((x + y) % 17 < 2) t.set(x, y, lit ? 'ffc070' : '3c3434', lit ? 170 : 255); if (vnoise(x / 4, y / 4, 276) > 0.75) t.set(x, y, '0c0808'); } };
  a.tile('glassS', (t) => pane(t, false)); a.tile('glassSLit', (t) => pane(t, true));
  a.tile('shopS0', (t) => { pane(t, false); t.rect(0, 20, 32, 12, '1c1414'); for (let x = 2; x < 30; x += 7) t.rect(x, 22, 5, 8, ['5c4c3c', '8c7c6c', '3c3c44'][(x / 7) % 3 | 0]); });
  a.tile('shopS1', (t) => { pane(t, true); for (let x = 0; x < 32; x++) { const d = Math.abs(x - 16) < 11 ? Math.round(11 - Math.abs(x - 16)) : 0; for (let y = 3; y < 3 + d; y++) t.set(x, y + 4, '060404'); } });
  // Molten slag: a cooling crust over orange that glows through the cracks (alpha < 255 = emissive).
  const slagT = (t, seed) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const n = vnoise(x / 6, y / 4, seed) + vnoise(x / 2, y / 2, seed + 1) * 0.25; if (n > 0.95) t.set(x, y, '1c100c'); else if (n > 0.8) t.set(x, y, '3c1c10'); else if (n > 0.66) t.set(x, y, 'c84010', 170); else if (n > 0.4) t.set(x, y, 'ff7a1c', 210); else t.set(x, y, 'ffc050', 235); } };
  a.tile('slagT', (t) => slagT(t, 277)); a.tile('slagT2', (t) => slagT(t, 279));
  a.tile('beltT', (t) => { t.rect(0, 0, 32, 32, '1c1a1c'); for (let x = 0; x < 32; x += 4) { t.rect(x, 0, 1, 32, '2c2a2c'); t.rect(x + 3, 0, 1, 32, '0c0a0c'); } for (let n = 0; n < 9; n++) t.rect(Math.floor(h2(n, 1, 280) * 28), Math.floor(h2(n, 2, 280) * 28), 3 + (n % 3), 2 + (n & 1), ['3c3430', '5c4c40', '2c2420'][n % 3]); });
  a.tile('rustT', (t) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const n = vnoise(x / 5, y / 5, 281); t.set(x, y, n > 0.7 ? '8c4c24' : n > 0.45 ? '6c3c20' : n > 0.25 ? '4c3024' : '3c2c28'); } for (let x = 0; x < 32; x += 8) t.rect(x, 0, 1, 32, '2c1c18'); });
  a.tile('slateS', (t) => { for (let r = 0; r < 4; r++) for (let x = 0; x < 32; x++) { const xx = (x + (r & 1 ? 4 : 0)) & 31, k = xx & 7, v = h2(xx >> 3, r, 282), c = v < 0.3 ? '2a2424' : '1c1a1c'; for (let y = 0; y < 8; y++) t.set(x, r * 8 + y, k === 7 || y === 7 ? '0a080a' : y === 0 ? '3c3434' : c); } });
  a.tile('tarS', (t) => { t.rect(0, 0, 32, 32, '1c1818'); for (const [x, y, w, h, c] of [[2, 3, 13, 9, '242020'], [17, 14, 13, 12, '181414'], [5, 20, 9, 8, '201c1c']]) { t.rect(x, y, w, h, c); t.rect(x, y, w, 1, '2c2828'); } for (let n = 0; n < 12; n++) t.set(Math.floor(h2(n, 1, 283) * 32), Math.floor(h2(n, 2, 283) * 32), '4c3c34'); });
  a.tile('p.sootI', (t) => { PAT.brick(t, ['1c1414', '2c2220', '3c302c', '4c403a', '3c2418']); for (let x = 0; x < 32; x++) for (let y = 0; y < 32; y++) if (vnoise(x / 5, y / 7, 284) > 0.6) t.shade(x, y, 0.6, '0c0606'); });
  a.tile('banner', (t) => { t.rect(0, 0, 32, 32, '8c1c1c'); t.frame(1, 1, 30, 30, 'd8b048'); t.art(10, 6, ['..cccc..', '.cc..cc.', 'cc....cc', 'cc.cc.cc', 'cc....cc', '.cc..cc.', '..cccc..'], { c: 'e8c860' }); t.rect(4, 22, 24, 2, 'e8c860'); t.rect(8, 26, 16, 1, 'e8c860'); });

  boardSprite(a, 's.smelter', 128, 20, '1c1414', 'c86030', (t) => { centre(t, 'NO. 3 SMELTER', 3, 'f0c070', 2, 255, '0c0606'); t.text('CASTING SINCE 1871', 28, 14, '9c6c48'); });
  a.add('s.danger', 24, 16, (t) => { t.rect(0, 0, 24, 16, 'e8c838'); t.frame(0, 0, 24, 16, '1c1810'); for (let x = 0; x < 24; x++) for (let y = 12; y < 16; y++) if (((x + y) >> 1) & 1) t.set(x, y, '1c1810'); t.text('HOT', 4, 3, '1c1810'); });
  boardSprite(a, 's.time', 92, 13, '2c2828', '9c948c', (t) => centre(t, 'TIME OFFICE', 4, 'e8e0d0', 1, 255, '0c0a0a'));
  boardSprite(a, 's.canteen', 92, 13, '1c3c1c', 'd8d0b0', (t) => centre(t, 'WORKS CANTEEN', 4, 'f0e8c8', 1, 255, '0c1c0c'));
  boardSprite(a, 's.pattern', 92, 13, '3c2c20', 'c8a070', (t) => centre(t, 'PATTERN SHOP', 4, 'f0d8a8', 1, 255, '1c1410'));
  boardSprite(a, 's.union', 92, 13, '6c1414', 'e8c860', (t) => centre(t, 'UNION OF FOUNDERS', 4, 'f8e8b0', 1, 255, '2c0808'));
  boardSprite(a, 's.assay', 92, 13, '24262c', 'b8b0a0', (t) => centre(t, 'ASSAY OFFICE', 4, 'e8e4dc', 1, 255, '0c0c10'));
  boardSprite(a, 's.arms', 92, 13, '2c1410', 'e89040', (t) => centre(t, 'THE FURNACE ARMS', 4, 'f8c070', 1, 255, '140806'));
  boardSprite(a, 's.scrap', 92, 13, 'c8a030', '1c1810', (t) => centre(t, 'SCRAP - WE BUY', 4, '1c1810', 1));
  a.add('s.clockin', 16, 16, (t) => { t.rect(0, 0, 16, 16, '2c2828'); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 6.5); if (d < 5.5) t.set(x, y, d > 4.6 ? '9c948c' : 'e8e0d0'); } t.line(8, 7, 8, 3, '1c1810'); t.line(8, 7, 11, 7, '1c1810'); });
}
