import { h2 } from '../../sim/rng.js';
import { mix, vnoise } from '../px.js';
import { paintTiles as ashTiles, PAT } from './ashfall_tiles.js';
import { paintStyles, boardSprite, centre } from './kit_walls.js';

// Damp streaks run down from every ledge; candle smoke stains the tops of the walls.
const weep = (t, k = 1, c = '3c2c3c') => {
  for (let x = 0; x < 32; x++) { if (h2(x, 1, 371) > 0.3 * k + 0.55) { const l = 6 + Math.floor(h2(x, 2, 371) * 20); for (let y = 0; y < l; y++) t.blend(x, 31 - y, c, 0.35 - y / l * 0.3); } }
  for (let x = 0; x < 32; x++) for (let y = 0; y < 5; y++) if (vnoise(x / 5, y, 372) > 0.45) t.shade(x, 31 - y, 0.8, '1c1020');
};
export const STYLES = {
  nave: { paint: (t, r) => { PAT.ashlar(t, r); weep(t); }, ramp: ['5c5060', '9c8c98', 'b8a8ac', 'd4c8c0', 'a49098'], trim: ['6c5c6c', 'a898a4', 'd8ccc8'], core: '6c5c68', pipe: '4c3c4c', doorC: '3c1c2c' },
  lancet: { paint: (t, r) => { PAT.ashlar(t, r); weep(t, 0.6); }, ramp: ['4c4050', '847484', 'a0909c', 'c0b0b0', '8c7888'], trim: ['5c4c5c', '9c8c98', 'd0c4c0'], core: '5c4c5c', pipe: '3c2c3c', doorC: '3c1c2c' },
  ward: { paint: (t, r) => { PAT.glazed(t, r); t.rect(0, 12, 32, 3, '4c6c5c'); t.rect(0, 12, 32, 1, '7c9c8c'); weep(t, 0.8, '5c6c4c'); }, ramp: ['8c8470', 'b8b098', 'd4ccb0', 'ece4c8', 'c4bca0'], trim: ['3c5c4c', '5c7c6c', '9cbcac'], core: '7c7464', pipe: '3c5c4c', board: 'b8b0a0' },
  infirm: { paint: (t, r) => { PAT.brick(t, r); t.rect(0, 20, 32, 2, 'c8b898'); t.rect(0, 22, 32, 1, '5c4c40'); weep(t); }, ramp: ['3c2028', '5c2c30', '74383a', '8c4c48', '6c3c44'], trim: ['8c8070', 'c8b898', 'e8dcc0'], core: '4c2830', pipe: '2c1c24' },
  block: { paint: (t, r) => { PAT.panel(t, r); t.rect(0, 0, 32, 2, '5c6c7c'); weep(t, 1.4, '4c4048'); }, ramp: ['5c5860', '847c84', '9c949c', 'b4acb0', '8c7c88'], trim: ['4c4450', '7c7480', 'aca4ac'], core: '5c5460', pipe: '3c3440' },
  alms: { paint: (t, [m, s, b, l, a]) => { t.rect(0, 0, 32, 32, m); for (let y = 0; y < 32; y += 4) for (let x = (y & 4) ? 2 : 0; x < 32; x += 4) { const v = h2(x, y, 373); t.rect(x, y, 3, 3, v < 0.3 ? a : v < 0.6 ? s : b); t.set(x, y, l); } for (const x of [0, 31]) t.rect(x, 0, 1, 32, '7c3c34'); t.rect(0, 0, 32, 2, '7c3c34'); weep(t); }, ramp: ['1c1824', '3c3848', '4c4858', '6c6878', '2c2c3c'], trim: ['7c3c34', 'a8604c', 'd09070'], core: '2c2834', pipe: '1c1824' },
};
const GLASS = ['c83c5c', '3c5cc8', '7c3cc8', '3cb87c', 'e8a830', 'c8c0e8'];
export function paintTiles(a) {
  ashTiles(a);
  paintStyles(a, STYLES);
  const pane = (t, lit) => { t.rect(0, 0, 32, 32, lit ? 'e8c890' : '1c1424', lit ? 140 : 255); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { if (x % 8 === 0 || y % 10 === 0) t.set(x, y, '2c2430'); else if (vnoise(x / 4, y / 4, 374) > 0.7) t.set(x, y, lit ? 'fff0c8' : '3c3448', lit ? 170 : 255); } };
  a.tile('glassV', (t) => pane(t, false)); a.tile('glassVLit', (t) => pane(t, true));
  a.tile('shopV0', (t) => { pane(t, false); t.rect(0, 20, 32, 12, '1c1424'); for (let x = 2; x < 30; x += 5) t.rect(x, 22 + (x % 3), 3, 6, ['e8c8d8', 'c83c5c', 'f0e8d0', '8c6cc8'][(x / 5) & 3]); });
  a.tile('shopV1', (t) => { pane(t, false); for (let x = 0; x < 32; x++) { const d = Math.abs(x - 15) < 10 ? Math.round(10 - Math.abs(x - 15)) : 0; for (let y = 4; y < 4 + d; y++) t.set(x, y + 3, '08040c'); } });
  // Stained glass: lead lines between coloured quarries that glow faintly (alpha < 255)
  const stained = (t, seed) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const cx = Math.floor((x + (y >> 3 & 1) * 3) / 6), cy = y >> 3, lead = (x + (y >> 3 & 1) * 3) % 6 === 0 || y % 8 === 0; t.set(x, y, lead ? '140c14' : GLASS[Math.floor(h2(cx, cy, seed) * GLASS.length)], lead ? 255 : 120 + Math.floor(h2(x, y, seed + 1) * 40)); } };
  a.tile('stainA', (t) => stained(t, 375)); a.tile('stainB', (t) => stained(t, 376));
  a.add('s.rose', 48, 40, (t) => { for (let y = 0; y < 40; y++) for (let x = 0; x < 48; x++) { const dx = (x - 23.5) / 23.5, dy = (y - 19.5) / 19.5, e = Math.hypot(dx, dy), an = Math.atan2(dy, dx); if (e > 1) continue; const ring = e > 0.9, petal = Math.floor((an + Math.PI) / (Math.PI / 6)), lead = ring || Math.abs(((an + Math.PI) % (Math.PI / 6)) - 0.26) < 0.05 || Math.abs(e - 0.4) < 0.05; t.set(x, y, lead ? (ring ? '6c5c68' : '140c14') : e < 0.4 ? (e < 0.15 ? 'e8a830' : 'c83c5c') : GLASS[petal % 4], lead ? 255 : 150); } });
  a.tile('p.wardP', (t) => { t.rect(0, 0, 32, 32, 'b8b098'); for (let x = 0; x < 32; x += 8) t.rect(x, 0, 1, 18, 'a8a088'); t.rect(0, 18, 32, 14, '5c7c6c'); t.rect(0, 18, 32, 1, '8cac9c'); for (let y = 0; y < 18; y++) for (let x = 0; x < 32; x++) if (vnoise(x / 4, y / 6, 377) > 0.78) t.set(x, y, '8c8470'); t.rect(0, 30, 32, 2, '3c4c44'); });
  a.tile('slateV', (t) => { for (let r = 0; r < 4; r++) for (let x = 0; x < 32; x++) { const xx = (x + (r & 1 ? 4 : 0)) & 31, k = xx & 7, v = h2(xx >> 3, r, 378), c = v < 0.3 ? '3c3448' : '2c283c'; for (let y = 0; y < 8; y++) t.set(x, r * 8 + y, k === 7 || y === 7 ? '140c1c' : y === 0 ? '4c4458' : c); } for (let n = 0; n < 6; n++) t.rect(Math.floor(h2(n, 1, 379) * 28), Math.floor(h2(n, 2, 379) * 30), 3, 2, '4c5c3c'); });
  a.tile('tarV', (t) => { t.rect(0, 0, 32, 32, '34303c'); for (const [x, y, w, h, c] of [[2, 3, 13, 9, '3c3844'], [17, 14, 13, 12, '302c38'], [5, 20, 9, 8, '38343f']]) { t.rect(x, y, w, h, c); t.rect(x, y, w, 1, '4c4854'); } });
  a.tile('sheetW', (t) => { t.rect(0, 0, 32, 32, 'd8d4cc'); for (let y = 0; y < 32; y += 5) t.rect(0, y, 32, 1, 'b8b4b0'); for (let x = 0; x < 32; x++) if (h2(x, 3, 380) > 0.85) t.rect(x, 10 + (x & 7), 1, 3, '8c3c3c'); });
  a.tile('curtain', (t) => { for (let x = 0; x < 32; x++) t.rect(x, 0, 1, 32, (x & 3) === 0 ? '5c7c8c' : (x & 3) === 3 ? '3c5c6c' : '6c8c9c'); for (let y = 0; y < 32; y += 8) for (let x = 0; x < 32; x++) if (vnoise(x / 3, y, 381) > 0.7) t.set(x, y + 3, '4c6c7c'); });
  a.tile('ambT', (t) => { t.rect(0, 0, 32, 32, 'e8e4d8'); for (let x = 0; x < 32; x += 8) { t.rect(x, 12, 4, 5, '2c7c3c'); t.rect(x + 4, 12, 4, 5, 'e8d030'); } t.rect(0, 0, 32, 1, 'f8f4ec'); t.rect(0, 26, 32, 6, 'c8c4b8'); });

  boardSprite(a, 's.ward', 92, 13, '2c2034', 'b8a8b8', (t) => centre(t, 'CATHEDRAL WARD', 4, 'e8dce0', 1, 255, '100818'));
  boardSprite(a, 's.pharmV', 92, 13, '1c3c2c', 'c8b898', (t) => centre(t, 'CHAPEL PHARMACY', 4, 'e8f0e0', 1, 255, '0c1c14'));
  boardSprite(a, 's.gifts', 92, 13, '6c3c5c', 'e8c8d8', (t) => centre(t, "ST VESPER'S GIFTS", 4, 'fff0f8', 1, 255, '2c1424'));
  boardSprite(a, 's.outp', 92, 13, '1c3c6c', 'e8e8f0', (t) => centre(t, 'OUTPATIENTS', 4, 'f0f4ff', 1, 255, '0c1430'));
  boardSprite(a, 's.rites', 92, 13, '2c1424', 'c8a060', (t) => centre(t, 'THE LAST RITES', 4, 'f0d090', 1, 255, '140810'));
  boardSprite(a, 's.ae', 92, 13, 'e8e4dc', 'c82c2c', (t) => { centre(t, 'A&E', 4, 'c82c2c', 1); t.rect(6, 4, 5, 5, 'c82c2c'); t.rect(81, 4, 5, 5, 'c82c2c'); });
  a.add('s.crossV', 14, 14, (t) => { t.rect(5, 1, 4, 12, '2cd890', 200); t.rect(1, 5, 12, 4, '2cd890', 200); t.frame(5, 1, 4, 12, '0c3c24'); });
  a.add('s.postA', 16, 20, (t) => { t.rect(0, 0, 16, 20, '1c3c6c'); t.frame(0, 0, 16, 20, 'e8e8f0'); t.text('A', 2, 3, 'f0f4ff'); t.text('&', 6, 3, 'f0f4ff'); t.text('E', 11, 3, 'f0f4ff'); t.text('+', 6, 11, 'ff5c5c'); });
  a.add('s.gift', 12, 16, (t) => { t.rect(0, 0, 12, 16, '3c2c3c'); for (let r = 0; r < 3; r++) for (let i = 0; i < 2; i++) { t.rect(1 + i * 6, 1 + r * 5, 4, 4, ['e8c8d8', 'c8d8f0', 'f0e8c0'][(r + i) % 3]); t.set(2 + i * 6, 2 + r * 5, '6c3c5c'); } });
}
