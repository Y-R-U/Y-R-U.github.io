import { h2 } from '../../sim/rng.js';

// Inverted Heights: office furniture hung from a ceiling that is no longer there, floors floating loose as slabs.
export function props({ Model, Voxels, emis }) {
  const P = {};
  const def = (name, mat, core, fn, o = {}) => { P[name] = { mat, alts: 1, ...o, make: (v) => { const m = new Model({ full: !!o.full, core, mat }); fn(m, v); return m; } }; };
  const B = (m, list) => { for (const [x, y, z, w, h, d, c, t, e] of list) m.box(x, y, z, w, h, d, { c, topC: t || c, e: e || 0 }); };
  const chain = (m, x, y0, y1, z) => { for (let y = y0; y < y1; y += 3) m.box(x, y, z, 1, 2, 1, { c: (y / 3) & 1 ? '6c7470' : '4c5450' }); };
  const desk = (m, x, y, z, v) => { B(m, [[x - 12, y, z - 6, 24, 2, 12, '5c6860', '7c8880'], [x - 11, y + 2, z - 5, 2, 10, 2, '3c4844'], [x + 9, y + 2, z - 5, 2, 10, 2, '3c4844'], [x - 11, y + 2, z + 3, 2, 10, 2, '3c4844'], [x + 9, y + 2, z + 3, 2, 10, 2, '3c4844'], [x - 6, y - 7, z - 2, 10, 7, 2, '1c2420'], [x - 5, y - 6, z, 8, 5, 0.4, v & 1 ? '6cd890' : '2c3c38', '', v & 1 ? 0.6 : 0]]); };

  // A floor torn out of a tower, drifting at head height: carpet on top, concrete and ducting under, a desk still on it.
  def('slabF', 'concrete', '2c3834', (m, v) => {
    const y = 26 + (v % 3) * 9;
    m.box(-28, y, -18, 56, 5, 36, { c: '5c6864', top: 'carpetH' }); m.box(-26, y - 4, -16, 52, 4, 32, { c: '3c4844', topC: '3c4844' });
    for (const x of [-20, 14]) m.box(x, y - 7, -14, 3, 3, 28, { c: '4c5450' });
    for (let i = 0; i < 4; i++) m.box(-24 + i * 14 + (i & 1) * 3, y - 6, 16, 1, 3 + (i % 2) * 2, 1, { c: '7c6c5c' });
    for (let x = -28; x < 28; x += 4) if (h2(x, v, 925) > 0.6) m.box(x, y, 18, 4, 5, 1 + (x & 3), { c: '4c5450', top: 'carpetH' });
    if (v === 0) desk(m, -6, y + 5, 0, 1);
    if (v === 1) { B(m, [[-18, y + 5, -10, 10, 22, 10, '6c7470', '8c948c'], [-17, y + 13, 0, 8, 1, 0.6, '3c4844'], [4, y + 5, -8, 16, 4, 14, 'd8d4c4', 'f0ece0']]); }
    if (v === 2) { B(m, [[-10, y + 5, -6, 8, 12, 8, '3c4c54', '4c5c64'], [2, y + 5, -2, 6, 16, 6, '1c2c24', '2c3c34'], [1, y + 21, -3, 8, 8, 8, '2c5c3c', '3c7c4c']]); }
  }, { useVariant: true, alts: 3, full: true });
  // Furniture on chains, upside down: legs to the sky.
  def('hangdesk', 'wood', '2c3834', (m, v) => {
    const y = 34 + (v & 1) * 8;
    B(m, [[-12, y, -6, 24, 2, 12, '5c6860', '7c8880'], [-11, y + 2, -5, 2, 10, 2, '3c4844'], [9, y + 2, -5, 2, 10, 2, '3c4844'], [-11, y + 2, 3, 2, 10, 2, '3c4844'], [9, y + 2, 3, 2, 10, 2, '3c4844'], [-6, y - 7, -2, 10, 7, 2, '1c2420'], [-5, y - 6, 0, 8, 5, 0.4, '6cd890', '', 0.5]]);
    chain(m, -10, y + 12, 96, -4); chain(m, 10, y + 12, 96, 4);
    for (let i = 0; i < 4; i++) m.box(-8 + i * 5, y - 3 - (i % 2) * 2, 3, 4, 1, 3, { c: 'd8d4c4' });
  }, { useVariant: true, alts: 2, noShadow: false });
  def('hangchair', 'wood', '2c3834', (m, v) => { const y = 40 + v * 6; B(m, [[-6, y, -6, 12, 3, 12, '2c3c44', '3c4c54'], [-6, y - 10, -6, 12, 10, 3, '2c3c44', '3c4c54'], [-1, y + 3, -1, 2, 8, 2, '4c5450'], [-7, y + 11, -7, 14, 2, 14, '3c4440', '4c5450']]); chain(m, 0, y + 13, 96, 0); }, { useVariant: true, alts: 2 });
  def('hanglamp', 'metal', '2c3834', (m) => { B(m, [[-6, 44, -4, 12, 4, 8, '3c4844', '5c6864'], [-3, 48, -2, 6, 3, 4, 'e8f0c8', 'f0fff0', 0.8]]); chain(m, 0, 52, 96, 0); });
  def('lampH', 'metal', '1c2420', (m, v) => {
    B(m, [[-3, 0, -2, 6, 3, 5, '2c3834', '4c5450'], [-1, 3, 0, 2, 42, 2, '4c5450', '6c7470'], [-8, 44, -2, 16, 2, 5, '3c4844', '5c6864']]);
    if (v === 1) B(m, [[-7, 42, -1, 14, 2, 3, '1c2420']]); else B(m, [[-7, 42, -1, 14, 2, 3, 'd8f0d0', 'e8fff0', 0.85]]);
  }, { useVariant: true });
  def('ticker', 'metal', '0c1412', (m) => { B(m, [[-62, 0, -2, 3, 28, 3, '2c3834', '4c5450'], [59, 0, -2, 3, 28, 3, '2c3834', '4c5450'], [-66, 28, -3, 132, 14, 4, '141c1a', '2c3834']]); m.box(-64, 30, 1, 128, 10, 0.6, { fit: 's.ticker', c: 'ffffff' }); });
  def('quoteboard', 'metal', '0c1412', (m) => { B(m, [[-30, 0, -2, 3, 22, 3, '2c3834'], [27, 0, -2, 3, 22, 3, '2c3834'], [-34, 22, -3, 68, 44, 4, '141c1a', '2c3834']]); m.box(-32, 24, 1, 64, 40, 0.6, { fit: 's.quotes', c: 'ffffff' }); }, { noShadow: false });
  // Revolving doors with nothing either side of them.
  def('revolve', 'glass', '1c2420', (m, v) => {
    B(m, [[-14, 0, -10, 28, 2, 20, '3c4844', '8c7c48'], [-14, 32, -10, 28, 4, 20, '8c7c48', 'c8b878'], [-1, 2, -1, 2, 30, 2, '8c7c48']]);
    for (const [x, z, w, d] of [[-13, -1, 12, 1], [1, -1, 12, 1], [-1, -9, 1, 8], [-1, 1, 1, 8]]) m.box(x, 2, z, w, 30, d, { c: v ? '3c5450' : '5c7c74', topC: '8ca8a0' });
    for (const s of [-1, 1]) m.box(s > 0 ? 12 : -14, 2, -9, 2, 30, 18, { c: '2c4440', topC: '8c7c48' });
  }, { full: true, alts: 2 });
  def('reception', 'stone', '2c3834', (m) => { B(m, [[-30, 0, -6, 60, 14, 12, 'c0c8c0', 'e0e8e0'], [-32, 14, -7, 64, 2, 14, '8c7c48', 'c8b878'], [-10, 16, -4, 10, 8, 2, '1c2420'], [-9, 17, -2, 8, 6, 0.4, '6cd890', '', 0.5], [8, 16, -2, 4, 6, 4, 'd8d4c4'], [-30, 4, 6.2, 60, 2, 0.4, '8c7c48']]); });
  def('shredder', 'metal', '1c2420', (m) => { B(m, [[-10, 0, -8, 20, 22, 16, '3c4844', '5c6864'], [-9, 22, -6, 18, 3, 12, '2c3834', '1c2420'], [-6, 14, 8, 4, 2, 0.6, 'ff5040', '', 0.7], [-8, 0, 8, 16, 10, 4, 'd8d4c4', 'e8e4d8']]); for (let i = 0; i < 9; i++) m.box(-8 + i * 2, 25, -3 + (i % 3), 1, 6 + (i % 4) * 2, 1, { c: 'e8e4d8' }); });
  def('filing', 'metal', '1c2420', (m, v) => { B(m, [[-6, 0, -5, 12, 30, 10, '6c7470', '8c948c']]); for (let i = 0; i < 4; i++) { const out = (i + v) % 3 === 0; m.box(-5, 2 + i * 7, out ? 5 : 5, 10, 6, out ? 6 : 0.6, { c: '7c8480', topC: out ? 'd8d4c4' : '7c8480' }); m.box(-1, 4 + i * 7, out ? 11 : 5.6, 2, 1, 0.6, { c: '3c4440' }); } }, { alts: 2 });
  def('paperpile', 'paper', 'a8a498', (m, v) => { const g = new Voxels(20, 6, 14); g.ball(10, 0, 7, 9.5, 4.5 + v, 6.5, (x, y, z) => (h2(x >> 1, z >> 1, 920 + y) > 0.75 ? 'f0ece0' : h2(x, z, 921) > 0.3 ? 'd8d4c4' : 'b8b4a4'), 1.8); m.voxels(g, [-10, 0, -7]); m.box(-8, 2, 4, 6, 0.5, 4, { c: 'f0ece0' }); }, { alts: 2 });
  def('tradedesk', 'metal', '1c2420', (m, v) => { B(m, [[-28, 0, -6, 56, 12, 12, '2c3834', '3c4844'], [-28, 12, -7, 56, 2, 14, '1c2420', '4c5450']]); for (let i = 0; i < 6; i++) { const up = h2(i, v, 922) > 0.7; B(m, [[-26 + i * 9, 14, -4, 8, 8, 2, '0c1412'], [-25 + i * 9, 15, -2, 6, 6, 0.4, up ? '6cf080' : 'ff5040', '', 0.55]]); } }, { alts: 2 });
  def('cooler', 'metal', '2c3834', (m) => { B(m, [[-4, 0, -4, 8, 16, 8, 'd8dcd0', 'e8ece0'], [-4, 16, -4, 8, 10, 8, '5c9cb8', '8cc8e0']]); });
  def('cafeT', 'wood', '2c2420', (m, v) => { B(m, [[-1, 0, -1, 2, 10, 2, '2c2c2c'], [-7, 10, -6, 14, 1, 12, '1c4c34', '2c5c44'], [-4, 11, -2, 3, 3, 3, 'f0ecd8', '1c4c34'], [10, 0, -3, 6, 6, 6, '2c2c2c', '3c3c3c']]); if (v) m.box(-14, 0, -4, 6, 10, 6, { c: '2c2c2c' }); }, { alts: 2 });
  def('espresso', 'metal', '1c2420', (m) => { B(m, [[-14, 0, -6, 28, 14, 12, '1c4c34', 'd8d0b0'], [-12, 14, -5, 24, 12, 10, 'b8bcb8', 'd8dcd8'], [-8, 26, -3, 16, 3, 6, '1c2420'], [-10, 16, 5.2, 6, 6, 0.6, 'ff8040', '', 0.4]]); m.box(4, 16, 5.2, 8, 8, 0.6, { fit: 's.cup', c: 'ffffff' }); });
  def('cashpt', 'metal', '1c2420', (m) => { B(m, [[-6, 0, -4, 12, 24, 8, '3c4844', '5c6864'], [-4, 14, 4.2, 8, 6, 0.6, '6cd890', '', 0.55], [-4, 8, 4.2, 8, 4, 0.6, '1c2420']]); });
  def('safedoor', 'metal', '1c2420', (m) => { B(m, [[-20, 0, -4, 40, 36, 8, '3c4440', '5c6460']]); const g = new Voxels(30, 30, 3); g.ball(15, 15, 1.5, 14.5, 14.5, 1.5, (x, y) => ((x - 15) ** 2 + (y - 15) ** 2 < 25 ? '8c7c48' : '6c7470'), 2); m.voxels(g, [-15, 3, 4]); B(m, [[-1, 16, 7, 2, 2, 2, 'c8b878'], [-12, 17, 7, 24, 1, 1, 'c8b878']]); });
  // The bull, upside down on its back, hooves to the sky
  def('bull', 'metal', '2c2418', (m) => { const g = new Voxels(34, 18, 16); g.ball(15, 7, 8, 13, 6, 6.5, '5c4828', 2.2).ball(28, 6, 8, 5, 4.5, 4.5, '6c5430', 2).box(4, 11, 3, 3, 7, 3, '4c3c20').box(4, 11, 10, 3, 6, 3, '4c3c20').box(22, 11, 3, 3, 6, 3, '4c3c20').box(22, 11, 10, 3, 7, 3, '4c3c20').box(30, 2, 3, 2, 2, 2, 'b8a060').box(30, 2, 11, 2, 2, 2, 'b8a060'); for (let x = 0; x < 34; x++) for (let z = 0; z < 16; z++) g.paint(x, 12, z, '8c7444'); m.voxels(g, [-17, 6, -8]); B(m, [[-22, 0, -10, 44, 6, 20, '3c4440', '5c6460']]); });
  // The tower crown: a skyscraper's top, hung point-down, its spire touching the street. The building rises out of sight.
  def('crown', 'concrete', '1c2828', (m) => {
    B(m, [[-1, 0, -1, 2, 16, 2, '8c9c98'], [-1, 6, 1, 2, 2, 0.6, 'ff5040', '', 0.9], [-3, 16, -3, 6, 10, 6, '6c7c78', '8c9c98'], [-10, 26, -8, 20, 8, 16, '3c4c48', '5c6c68']]);
    for (let k = 0; k < 6; k++) { const w = 26 + k * 10, d = 20 + k * 6; m.box(-w / 2, 34 + k * 8, -d / 2, w, 8, d, { tile: k & 1 ? 'w.curtain' : 'w.granite', top: 'paveH' }); if (!(k & 1)) for (let x = -w / 2 + 2; x < w / 2 - 2; x += 6) m.box(x, 36 + k * 8, d / 2, 3, 3, 0.6, { c: h2(x, k, 923) > 0.75 ? 'd8f0c8' : '1c2c28', e: h2(x, k, 923) > 0.75 ? 0.5 : 0 }); }
    m.box(-40, 82, -26, 80, 12, 52, { tile: 'w.curtain', top: 'paveH' });
    for (let x = -36; x < 36; x += 9) m.box(x, 84, 26.2, 1, 10, 0.6, { c: '7c5c48' });
  }, { full: true });
  def('cashvan', 'metal', '1c2420', (m) => { B(m, [[-30, 0, -11, 60, 6, 22, '1c1c1c'], [-30, 6, -11, 46, 22, 22, '5c6c68', '7c8c88'], [16, 6, -10, 14, 16, 20, '4c5c58', '6c7c78'], [18, 14, 10.2, 10, 6, 0.6, '1c2420'], [-26, 14, 11.2, 36, 2, 0.6, 'c8b848'], [-30, 28, -11, 46, 2, 22, '3c4844', '4c5450']]); }, { full: true });
  def('plantH', 'leaf', '2c2420', (m) => { B(m, [[-5, 40, -5, 10, 8, 10, '6c7470', '8c948c']]); const g = new Voxels(12, 10, 12); g.ball(6, 6, 6, 5.5, 5, 5.5, (x, y) => (h2(x, y, 924) > 0.5 ? '2c4c34' : '3c6c44'), 2); m.voxels(g, [-6, 30, -6]); chain(m, 0, 48, 96, 0); });
  def('ledger', 'paper', '2c2420', (m) => { B(m, [[-10, 0, -7, 20, 4, 14, '3c2c1c', '5c4428'], [-9, 4, -6, 18, 1, 12, 'e8e4d8', 'f0ecd8'], [0, 4, -6, 1, 2, 12, '3c2c1c']]); });
  return P;
}
