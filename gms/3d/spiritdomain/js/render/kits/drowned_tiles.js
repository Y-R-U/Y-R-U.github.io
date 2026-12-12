import { h2 } from '../../sim/rng.js';
import { mix, vnoise } from '../px.js';
import { paintTiles as ashTiles, PAT } from './ashfall_tiles.js';
import { paintStyles, boardSprite, centre, neonText } from './drowned_walls.js';

// Wall bottoms carry a tide mark and green slime; every storey shares the tile, so it reads as damp, not as a waterline.
const slime = (t, k = 1) => {
  for (let x = 0; x < 32; x++) {
    const d = Math.floor(h2(x, 3, 71) * 7 * k) + (x % 7 === 2 ? 5 : 0);
    for (let y = 0; y < d; y++) t.shade(x, y, 0.72 - y * 0.02, '12302a');
    const g = 3 + Math.floor(h2(x, 4, 72) * 3);
    for (let y = 32 - g; y < 32; y++) t.blend(x, y, y > 29 ? '1c3a2c' : '2c5a3c', 0.55);
  }
  for (let x = 0; x < 32; x++) if (h2(x, 9, 73) > 0.5) t.blend(x, 21, 'a8c8b8', 0.35);
};
export const STYLES = {
  algae: { paint: (t, r) => { PAT.brick(t, r); slime(t, 1.2); }, ramp: ['101c1c', '1f3430', '2c4640', '3e5c50', '24403c'], trim: ['3c4c4c', '6c7c74', '98a8a0'], core: '1c2c2a', pipe: '2c3c40' },
  slate: { paint: (t, r) => { PAT.ashlar(t, r); slime(t); }, ramp: ['1c2434', '34405a', '465474', '62749a', '3c4a68'], trim: ['2c3448', '5c6c84', '8c9cb0'], core: '28304a', pipe: '1c2838' },
  baths: { paint: (t, r) => { PAT.glazed(t, r); t.rect(0, 12, 32, 3, '2c6c74'); t.rect(0, 12, 32, 1, '58a0a0'); slime(t, 0.8); }, ramp: ['5c7470', '8ca4a0', 'b4c8c0', 'd4e4dc', '9cbcb4'], trim: ['2c5c64', '4c8c90', '8cc8c4'], core: '4c6460', board: 'b8c8c0', pipe: '2c4c54' },
  laund: { paint: (t, r) => { PAT.glazed(t, r); slime(t, 0.6); }, ramp: ['1c4c4c', '2c6c68', '3c8c84', '5cb0a0', '348078'], trim: ['c8c0a4', 'e8e0c4', 'fff8e4'], core: '2c5050', pipe: '204040' },
  rust: {
    paint: (t, [m, s, b, l, a]) => { for (let x = 0; x < 32; x++) { const k = x & 3; t.rect(x, 0, 1, 32, k === 0 ? l : k === 3 ? m : b); } for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const n = h2(x >> 1, y >> 2, 81); if (n > 0.8) t.set(x, y, (x & 3) === 0 ? 'c87848' : a); } t.rect(0, 15, 32, 1, m); for (let x = 1; x < 32; x += 8) t.set(x, 14, 'd8c8b8'); slime(t, 0.7); },
    ramp: ['2c2430', '4c3c40', '6c5450', '8c7468', '9c5c3c'], trim: ['3c3038', '6c5c58', '948478'], core: '3c3036', pipe: '4c3c40',
  },
  pier: { paint: (t, r) => { PAT.clap(t, r); slime(t); }, ramp: ['1c2838', '2c4058', '3c5878', '5c7c98', '344c6c'], trim: ['a89c88', 'd8ccb4', 'f0e8d4'], core: '2c3444', pipe: '2c3c48' },
};
const kelp = ['1c3c2c', '2c5a3c', '4c7c48'];
// Shop glass: drowned fronts show a dark wet interior, half of it under a black waterline.
const shopGlass = (t, broken) => {
  t.rect(0, 0, 32, 32, '1c2c38');
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const k = (x + y * 2) % 26; if (k < 2) t.set(x, y, '4c7488'); }
  t.rect(0, 18, 32, 14, '0c1c24'); t.rect(0, 18, 32, 1, '5c94a0', 200);
  for (let x = 0; x < 32; x += 3) t.set(x + (x & 1), 20 + ((x * 7) & 3), '2c4c58');
  if (broken) for (let x = 0; x < 32; x++) { const d = Math.abs(x - 14) < 9 ? Math.round(9 - Math.abs(x - 14)) : 0; for (let y = 6; y < 6 + d; y++) t.set(x, y + 4, '0c1018'); }
};
export function paintTiles(a) {
  ashTiles(a);
  paintStyles(a, STYLES);
  a.tile('shopD0', (t) => shopGlass(t, false)); a.tile('shopD1', (t) => shopGlass(t, true));
  a.tile('glassD', (t) => { t.rect(0, 0, 32, 32, '1c2c3c'); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if ((x + y) % 19 < 2) t.set(x, y, '3c5c70'); t.rect(0, 26, 32, 6, '142430'); });
  a.tile('glassDLit', (t) => { t.rect(0, 0, 32, 32, '5cc0b0', 120); t.rect(0, 0, 32, 10, '9ce8d8', 150); t.rect(0, 22, 32, 10, '2c7c78', 90); t.rect(10, 14, 3, 18, '0c3030', 255); });
  a.tile('p.mould', (t) => { t.rect(0, 0, 32, 32, '6c7c70'); for (let x = 0; x < 32; x += 8) { t.rect(x, 0, 1, 28, '5c6c60'); t.rect(x + 4, 4, 1, 3, '8c9c88'); t.rect(x + 4, 16, 1, 3, '8c9c88'); } for (let y = 0; y < 28; y++) for (let x = 0; x < 32; x++) { const n = vnoise(x / 6, y / 5, 91) + (28 - y) / 50; if (n > 0.98) t.set(x, y, '1c2420'); else if (n > 0.86) t.set(x, y, '34403a'); else if (n > 0.8 && (x + y) & 1) t.set(x, y, '4c5c50'); } t.rect(0, 28, 32, 4, '2c3c38'); t.rect(0, 28, 32, 1, '7c8c80'); });
  a.tile('kelp', (t) => { for (let x = 0; x < 32; x++) { const h = 6 + Math.floor(h2(x, 1, 92) * 22); for (let y = 32 - h; y < 32; y++) if ((x + Math.floor(y / 5)) % 3 !== 0) t.set(x, y, kelp[(y + x) % 3]); } });
  a.tile('net', (t) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const u = (x + y) % 6, v = (x - y + 64) % 6; if (u === 0 || v === 0) t.set(x, y, (x * y) % 5 ? 'a89c80' : 'c8b898'); } });
  a.tile('cfloat', (t) => { t.rect(0, 0, 32, 32, 'd84c3c'); for (let y = 0; y < 32; y += 8) t.rect(0, y + 4, 32, 4, 'f0e8dc'); });
  a.tile('hullR', (t) => { t.rect(0, 0, 32, 32, '9c3c3c'); for (let y = 0; y < 32; y += 6) { t.rect(0, y, 32, 1, 'c05c4c'); t.rect(0, y + 5, 32, 1, '5c2430'); } for (let x = 0; x < 32; x++) if (h2(x, 2, 93) > 0.7) t.rect(x, 26, 1, 6, '1c3c2c'); });
  a.tile('hullB', (t) => { t.rect(0, 0, 32, 32, '2c5c7c'); for (let y = 0; y < 32; y += 6) { t.rect(0, y, 32, 1, '4c8ca8'); t.rect(0, y + 5, 32, 1, '1c3048'); } for (let x = 0; x < 32; x++) if (h2(x, 3, 93) > 0.7) t.rect(x, 26, 1, 6, '1c3c2c'); });
  a.tile('slateW', (t) => { for (let r = 0; r < 4; r++) for (let x = 0; x < 32; x++) { const xx = (x + (r & 1 ? 4 : 0)) & 31, k = xx & 7, v = h2(xx >> 3, r, 94), c = v < 0.2 ? '2c4c3c' : v < 0.45 ? '34405a' : '3c4a68'; for (let y = 0; y < 8; y++) t.set(x, r * 8 + y, k === 7 || y === 7 ? '141c2c' : y === 0 ? '5c6c8c' : c); } for (let n = 0; n < 9; n++) t.rect(Math.floor(h2(n, 1, 95) * 28), Math.floor(h2(n, 2, 95) * 30), 3, 2, '3c6c44'); });
  const tarW = (t, wet) => { t.rect(0, 0, 32, 32, '2c3444'); for (const [x, y, w, h, c] of [[2, 3, 13, 9, '343c4c'], [17, 14, 13, 12, '283040'], [5, 20, 9, 8, '30384a']]) { t.rect(x, y, w, h, c); t.rect(x, y, w, 1, '444c5c'); t.rect(x, y + h, w, 1, '1c2434'); } t.rect(0, 0, 32, 1, '444c5c'); t.rect(0, 31, 32, 1, '141c2c'); for (const [x, y] of [[20, 5], [9, 15], [28, 29], [3, 17], [22, 10]]) t.rect(x, y, 2, 1, '2c4c34'); if (wet) { t.rect(6, 9, 15, 8, '182c38'); t.rect(8, 8, 10, 1, '182c38'); t.rect(7, 10, 6, 1, '3c6070'); t.rect(19, 16, 2, 1, '3c6070'); } };
  a.tile('tarW', (t) => tarW(t, false)); a.tile('tarW2', (t) => tarW(t, true));

  boardSprite(a, 's.baths', 128, 20, '1f4c54', 'c8d8d0', (t) => { centre(t, 'PUBLIC BATHS', 3, 'e8f4ec', 2, 255, '0c2428'); t.text('1911', 56, 14, '8cc8c4'); });
  boardSprite(a, 's.suds', 92, 13, 'e8e0c4', '2c5c58', (t) => { centre(t, 'SUDS & TIDES', 4, '1f5c58', 1); for (const [x, y] of [[4, 4], [7, 7], [84, 3], [87, 6]]) t.frame(x, y, 3, 3, '5cb0a0'); });
  boardSprite(a, 's.fish', 92, 13, '2c4c84', 'e8e8f0', (t) => { centre(t, 'HAKE & DAUGHTER', 4, 'f4f4ff', 1, 255, '101c3c'); });
  boardSprite(a, 's.chand', 92, 13, '3c2c24', 'b89c68', (t) => centre(t, 'BRINE CHANDLERY', 4, 'e8cc88', 1, 255, '1c1410'));
  boardSprite(a, 's.dman', 92, 13, '1c2c24', 'b89848', (t) => centre(t, 'THE DROWNED MAN', 4, 'f0d070', 1, 255, '0c1410'));
  boardSprite(a, 's.bet', 92, 13, '6c1c2c', 'e8c060', (t) => centre(t, 'LUCKY ANCHOR', 4, 'fff0c0', 1, 255, '300c18'));
  a.add('n.fish', 40, 18, (t) => { t.rect(0, 0, 40, 18, '0c1418'); t.art(4, 3, ['....cccccccc.....c.', '..ccc.......cc..cc.', '.cc..k.........ccc.', 'cc...............cc', '.cc............ccc.', '..ccc.......cc..cc.', '....cccccccc.....c.'], { c: '5cffe0', k: '5cffe0' }, 230); neonText(t, 'FRESH', 9, 11, 1, 'ff70c0', [2]); });
  a.add('n.open', 30, 12, (t) => { t.rect(0, 0, 30, 12, '0c1014'); t.frame(1, 1, 28, 10, '3cd0ff', 220); neonText(t, 'OPEN', 5, 4, 1, 'ff5c70', [1]); });
  a.add('s.roadD', 16, 16, (t) => { t.rect(0, 0, 16, 16, 'e8e8e0'); t.frame(0, 0, 16, 16, 'c83c3c'); t.frame(1, 1, 14, 14, 'c83c3c'); t.text('!', 7, 5, '1c1c24'); t.rect(2, 12, 12, 2, mix('2c5c7c', 'e8e8e0', 0.2)); });
  a.add('s.stop', 24, 10, (t) => { t.rect(0, 0, 24, 10, 'e8e0c8'); t.rect(0, 0, 10, 10, 'c83c3c'); t.text('B', 3, 3, 'ffffff'); t.text('12', 12, 3, '1c2c48'); });
  a.add('s.tide', 12, 32, (t) => { t.rect(0, 0, 12, 32, 'e8e0c8'); for (let y = 2; y < 32; y += 4) { t.rect(0, y, y % 8 === 2 ? 6 : 3, 1, '1c2c48'); } t.text('3', 7, 3, '1c2c48'); t.text('2', 7, 11, '1c2c48'); t.text('1', 7, 19, '1c2c48'); t.rect(0, 22, 12, 10, '2c6c74'); });
}
