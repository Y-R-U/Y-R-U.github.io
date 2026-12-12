import { h2 } from '../../sim/rng.js';
import { mix, vnoise } from '../px.js';
import { paintTiles as ashTiles, PAT } from './ashfall_tiles.js';
import { paintStyles, boardSprite, centre } from './kit_walls.js';

// Everything hangs: grime collects at the TOP of each wall (the side that used to be the street), drips run upwards.
const upgrime = (t, k = 1, c = '1c2420') => {
  for (let x = 0; x < 32; x++) { const d = 1 + Math.floor(vnoise(x / 4, 2, 901) * 5 * k); for (let y = 0; y < d; y++) t.blend(x, y, c, 0.5); if (h2(x, 1, 902) > 0.86) { const l = 4 + Math.floor(h2(x, 2, 902) * 12); for (let y = 0; y < l; y++) t.blend(x, 31 - y, '0c1410', 0.25 - y / l * 0.2); } }
};
// Turns a painted sprite upside down (rotated half a turn), for every sign in the district.
export const flip180 = (t) => { const d = t.d, n = t.w * t.h; for (let i = 0; i < n >> 1; i++) for (let c = 0; c < 4; c++) { const a = i * 4 + c, b = (n - 1 - i) * 4 + c, v = d[a]; d[a] = d[b]; d[b] = v; } };
export const STYLES = {
  // curtain-wall glass: green-black panes in a steel grid
  curtain: { paint: (t, [m, s, b, l, a]) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const lx = x & 15, ly = y & 15, n = vnoise(x / 6, y / 3, 903); t.set(x, y, lx === 0 || ly === 0 ? m : lx === 1 || ly === 1 ? l : n > 0.72 ? a : (x + y * 2) % 19 === 0 ? s : b); } upgrime(t, 0.6); }, ramp: ['5c6c68', '1c2c2c', '142424', '8c9c98', '2c4440'], trim: ['3c4c48', '6c7c78', 'a8b8b0'], core: '1c2828', pipe: '2c3c38', doorC: '142020' },
  // polished black granite with brass fluting: the banks
  granite: { paint: (t, [m, s, b, l, a]) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const n = vnoise(x / 3, y / 3, 904), k = h2(x, y, 905); t.set(x, y, (x & 7) === 0 ? a : (x & 7) === 1 ? m : k > 0.94 ? l : n > 0.6 ? s : b); } t.rect(0, 15, 32, 1, a); upgrime(t, 0.5, '0c1410'); }, ramp: ['060a0a', '1c2424', '141a1a', '5c6c68', '8c7c48'], trim: ['4c4430', '8c7c48', 'c8b878'], core: '141a1a', pipe: '0c1010', doorC: '0c1010' },
  // portland stone ashlar, gone green with soot
  portland: { paint: (t, r) => { PAT.ashlar(t, r); upgrime(t); }, ramp: ['4c5850', '7c8c80', '98a498', 'b8c4b4', '8c9c8c'], trim: ['5c6c60', '98a898', 'c8d4c4'], core: '6c7c70', pipe: '3c4c44', doorC: '1c2c24' },
  // aluminium cladding panels with the odd one fallen open
  clad: { paint: (t, r) => { PAT.panel(t, r); if (h2(1, 2, 906) > 0.3) t.rect(18, 4, 10, 8, '1c2420'); upgrime(t, 0.8); }, ramp: ['3c4844', '6c7874', '8c9894', 'b0bcb8', '5c6c68'], trim: ['2c3834', '5c6c68', '9caca8'], core: '5c6864', pipe: '2c3834' },
  // the coffee chain: green tile and cream
  bean: { paint: (t, r) => { PAT.glazed(t, r); t.rect(0, 20, 32, 4, 'd8d0b0'); t.rect(0, 20, 32, 1, 'f0ecd8'); upgrime(t, 0.7); }, ramp: ['0c2c1c', '1c4c34', '245c40', '3c7c58', '1c3c2c'], trim: ['1c3c2c', 'c8c0a0', 'f0ecd8'], core: '1c3c2c', pipe: '0c2014', doorC: '0c2014', board: 'b8b090' },
  // lobby marble, veined grey-green
  lobby: { paint: (t, [m, s, b, l, a]) => { t.rect(0, 0, 32, 32, b); for (let i = 0; i < 3; i++) { let x = Math.floor(h2(i, 1, 907) * 32), y = 0; while (y < 32) { t.set(x, y, a); if (h2(x, y, 908) > 0.7) t.set(x + 1, y, s); y++; x += h2(y, i, 909) > 0.5 ? 1 : -1; } } for (let y = 0; y < 32; y += 16) t.rect(0, y, 32, 1, m); for (let x = 0; x < 32; x += 16) t.rect(x, 0, 1, 32, m); upgrime(t, 0.6); }, ramp: ['5c6460', '9ca4a0', 'c0c8c0', 'e0e8e0', '6c8478'], trim: ['4c5450', '8c948c', 'c8d0c8'], core: '8c948c', pipe: '4c5450', doorC: '1c2420' },
};
export function paintTiles(a) {
  ashTiles(a);
  paintStyles(a, STYLES);
  const pane = (t, lit, k) => { t.rect(0, 0, 32, 32, lit ? 'c8e0b0' : '0c1816', lit ? 140 : 255); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const n = vnoise(x / 5, y / 3, 910 + k) + y / 80; if (n > 0.9) t.set(x, y, lit ? 'f0fff0' : '5c7870', lit ? 170 : 255); else if (n > 0.76) t.set(x, y, lit ? 'd8f0c8' : '24403c', lit ? 160 : 255); } };
  a.tile('glassH', (t) => pane(t, false, 0)); a.tile('glassHLit', (t) => pane(t, true, 0));
  // desks seen through the glass, upside down: their legs point at the sky
  a.tile('shopH0', (t) => { pane(t, false, 1); t.rect(0, 2, 32, 8, '0c1412'); for (let x = 2; x < 30; x += 9) { t.rect(x, 10, 7, 2, '5c6c60'); t.rect(x, 12, 1, 5, '3c4c44'); t.rect(x + 6, 12, 1, 5, '3c4c44'); t.rect(x + 2, 7, 3, 3, '6cd890', 180); } });
  a.tile('shopH1', (t) => { pane(t, false, 2); for (let x = 0; x < 32; x++) { const d = Math.abs(x - 15) < 11 ? Math.round(11 - Math.abs(x - 15)) : 0; for (let y = 0; y < d; y++) t.set(x, 31 - y - 4, '040808'); } });
  a.tile('paveH', (t) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const lx = x % 16, ly = y % 12, v = h2(x >> 4, Math.floor(y / 12), 911); t.set(x, y, lx === 15 || ly === 11 ? '141c18' : v > 0.7 ? '3c4842' : v > 0.3 ? '36403c' : '313a36'); } for (let i = 0; i < 6; i++) t.set(Math.floor(h2(i, 1, 912) * 32), Math.floor(h2(i, 2, 912) * 32), '5c6862'); });
  a.tile('tarH', (t) => { t.rect(0, 0, 32, 32, '242c2a'); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const n = vnoise(x / 5, y / 4, 913); if (n > 0.74) t.set(x, y, '303a36'); else if (n < 0.2) t.set(x, y, '1a2220'); } t.rect(0, 15, 32, 1, 'c8b848'); });
  a.tile('carpetH', (t) => { t.rect(0, 0, 32, 32, '4c6068'); for (let y = 0; y < 32; y += 4) for (let x = (y & 4) ? 2 : 0; x < 32; x += 4) t.set(x, y, '5c7078'); t.frame(0, 0, 32, 32, '34444c'); for (let i = 0; i < 5; i++) t.rect(Math.floor(h2(i, 1, 926) * 28), Math.floor(h2(i, 2, 926) * 30), 4, 2, 'c8c4b4'); });
  a.tile('paperT', (t) => { t.rect(0, 0, 32, 32, 'c8c4b4'); for (let y = 2; y < 32; y += 3) for (let x = 3; x < 29; x++) if (h2(x >> 2, y, 914) > 0.3) t.set(x, y, '8c8c84'); t.rect(0, 0, 1, 32, 'a8a498'); });

  const BG = '0c1412';
  const sign = (n, text, bg, edge, fg, sh = '040808', w = 92, h = 13) => a.add(n, w, h, (t) => { t.rect(0, 0, w, h, bg); t.frame(0, 0, w, h, edge); t.rect(1, 1, w - 2, 1, mix(bg, 'ffffff', 0.2)); centre(t, text, (h - 5) >> 1, fg, 1, 255, sh); flip180(t); });
  a.add('s.bank', 160, 22, (t) => { t.rect(0, 0, 160, 22, '141a1a'); t.frame(0, 0, 160, 22, '8c7c48'); t.frame(2, 2, 156, 18, '4c4430'); centre(t, 'FIRST LEDGER BANK', 6, 'd8c888', 2, 255, '040606'); flip180(t); });
  sign('s.trading', 'TRADING FLOOR', '1c2c2c', '6c7c78', 'c8f0d8');
  sign('s.bean', 'BEANCOUNTER', '1c4c34', 'f0ecd8', 'f0ecd8', '0c2014');
  sign('s.shred', 'SHRED-ALL', '3c4844', 'c8d0c8', 'f0f4f0');
  sign('s.meridian', 'MERIDIAN HOUSE', '141a1a', '8c7c48', 'd8c888');
  sign('s.liquid', 'THE LIQUIDITY', '2c1c1c', 'b8a060', 'e8d090');
  sign('s.bonds', 'BONDS & GILTS', '1c2420', '8c9c98', 'd8e8e0');
  sign('s.merger', 'MERGERS', '3c4844', 'c8d0c8', 'f0f4f0');
  sign('s.audit', 'AUDIT OFFICE', '1c2420', 'c8c070', 'e8e0a0');
  sign('s.compl', 'COMPLIANCE', '2c3834', '9caca8', 'e0e8e4');
  // the ticker never stops: every price is down
  a.add('s.ticker', 128, 10, (t) => { t.rect(0, 0, 128, 10, BG); t.frame(0, 0, 128, 10, '2c3c38'); let x = 3; for (const [s, c] of [['LDG -99', 'ff5040'], ['ASH -12', 'ff5040'], ['SOUL -0.01', 'ff5040'], ['YOU -100', 'ff5040'], ['CHOROCH +', '6cf080']]) { x = t.text(s, x, 3, c, 1, 200) + 6; } });
  a.add('s.quotes', 64, 40, (t) => { t.rect(0, 0, 64, 40, BG); t.frame(0, 0, 64, 40, '2c3c38'); for (let r = 0; r < 6; r++) { const up = h2(r, 1, 915) > 0.8; t.text(['LDG', 'ASH', 'DRN', 'NEO', 'FRS', 'SLG'][r], 3, 3 + r * 6, 'a8c8b8', 1, 210); t.text(up ? '+0.1' : '-' + (1 + Math.floor(h2(r, 2, 915) * 90)), 30, 3 + r * 6, up ? '6cf080' : 'ff5040', 1, 200); } });
  a.add('s.cup', 16, 16, (t) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5); if (d < 7.5) t.set(x, y, d > 6.4 ? 'f0ecd8' : '1c4c34'); } t.text('B', 6, 5, 'f0ecd8'); flip180(t); });
  a.add('s.clockH', 16, 16, (t) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5); if (d < 8) t.set(x, y, d > 6.8 ? '141a1a' : 'd8dcd0', d > 6.8 ? 255 : 200); } t.line(8, 8, 8, 13, '141a1a'); t.line(8, 8, 11, 10, '141a1a'); });
}
