import { h2 } from '../../sim/rng.js';

// Ward and chapel furniture of Saint Vesper's. Pixels: 16 across, 9.6 up and 12.8 deep per metre.
export function props({ Model, Voxels, emis }) {
  const P = {};
  const def = (name, mat, core, fn, o = {}) => { P[name] = { mat, alts: 1, ...o, make: (v) => { const m = new Model({ full: !!o.full, core, mat }); fn(m, v); return m; } }; };
  const B = (m, list) => { for (const [x, y, z, w, h, d, c, t, e] of list) m.box(x, y, z, w, h, d, { c, topC: t || c, e: e || 0 }); };
  const CHROME = ['8c8c98', 'b8b8c4'];
  const flame = (m, x, y, z) => { m.box(x, y, z, 1, 2, 1, { c: 'ffd070', e: 1 }); };

  def('wheelchair', 'metal', '1c1c24', (m, v) => {
    const g = new Voxels(14, 14, 3); for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) { const d = Math.hypot(x - 6.5, y - 6.5); if (d < 7 && d > 5.6) g.set(x, y, 1, '3c3c48'); if (Math.abs(x - 6.5) < 0.6 || Math.abs(y - 6.5) < 0.6) if (d < 6) g.set(x, y, 1, CHROME[0]); }
    m.voxels(g, [-7, 0, -8]); m.voxels(g, [-7, 0, 6]);
    B(m, [[-6, 7, -6, 12, 2, 12, '5c2c3c', '7c3c4c'], [-7, 9, -6, 2, 12, 12, '5c2c3c', '7c3c4c'], [-8, 20, -7, 2, 2, 14, CHROME[0], CHROME[1]], [5, 3, -6, 6, 1, 3, CHROME[0]], [5, 3, 3, 6, 1, 3, CHROME[0]]]);
    if (v) B(m, [[-4, 9, -4, 8, 1, 8, 'd8d4cc', 'e8e4dc']]);
  }, { full: true, alts: 2 });
  def('gurney', 'metal', '1c1c24', (m, v) => {
    B(m, [[-24, 8, -7, 48, 2, 14, CHROME[0], CHROME[1]], [-22, 0, -6, 2, 8, 2, CHROME[0]], [20, 0, -6, 2, 8, 2, CHROME[0]], [-22, 0, 4, 2, 8, 2, CHROME[0]], [20, 0, 4, 2, 8, 2, CHROME[0]], [-25, 0, -7, 3, 2, 3, '1c1c1c'], [22, 0, 4, 3, 2, 3, '1c1c1c']]);
    m.box(-22, 10, -6, 44, 3, 12, { tile: 'sheetW', top: 'sheetW' });
    if (v === 1) { const g = new Voxels(40, 5, 11); g.ball(20, 0, 5.5, 19, 4.5, 5, (x) => (x < 6 ? 'c8c4bc' : 'e0dcd4'), 1.8); m.voxels(g, [-20, 13, -5.5]); }
    else B(m, [[-22, 13, -5, 8, 3, 10, 'e8e4dc', 'f8f4ec']]);
  }, { full: true, alts: 2 });
  def('ambulance', 'metal', '1c1c24', (m) => {
    B(m, [[-40, 3, -13, 60, 26, 26, 'e8e4d8', 'f0ece4'], [20, 3, -12, 20, 16, 24, 'e8e4d8', 'f0ece4'], [24, 12, -11, 14, 6, 22, '1c2430'], [20, 19, -12, 6, 6, 24, '1c2430'], [-36, 29, -6, 8, 3, 12, '3c5cff', '6c8cff', 0.6], [-20, 29, -6, 8, 3, 12, 'ff3c3c', 'ff6c6c', 0.6],
      [38, 6, -10, 2, 3, 6, 'fff0c8', 'fff0c8', 0.4], [38, 6, 4, 2, 3, 6, 'fff0c8', 'fff0c8', 0.4], [-40, 3, 13, 80, 2, 0.6, '1c1c24']]);
    m.box(-38, 8, 13, 56, 8, 0.6, { tile: 'ambT', c: 'ffffff' });
    for (const x of [-30, 22]) for (const z of [-14, 12]) m.box(x, 0, z, 10, 8, 2, { c: '0c0c10', topC: '1c1c20' });
    B(m, [[-40, 6, -13, 0.6, 20, 12, '1c2430'], [-14, 12, 13.2, 10, 10, 0.4, 'c82c2c']]);
  }, { full: true });
  def('candles', 'wax', '2c1c1c', (m, v) => {
    B(m, [[-8, 0, -4, 16, 2, 8, '3c2c24', '5c4434'], [-1, 2, -1, 2, 10, 2, 'b89040'], [-10, 12, -5, 20, 2, 10, 'b89040', 'd8b060']]);
    for (let i = 0; i < 7; i++) { const x = -9 + i * 3, z = -3 + (i % 3) * 2, h = 3 + Math.floor(h2(i, v, 390) * 5); m.box(x, 14, z, 2, h, 2, { c: 'e8dcc8', topC: 'f8f0e0' }); if (h2(i, v, 391) > 0.25) flame(m, x + 0.5, 14 + h, z + 0.5); }
  }, { useVariant: true, alts: 2 });
  def('ivstand', 'metal', '1c1c24', (m) => { B(m, [[-6, 0, -4, 12, 1, 8, CHROME[0], CHROME[1]], [-1, 1, -1, 2, 40, 2, CHROME[0], CHROME[1]], [-6, 40, -1, 12, 1, 2, CHROME[0]], [3, 32, 0, 5, 8, 3, 'c8e0e8', 'e0f0f8'], [5, 20, 1, 1, 12, 1, 'c83c3c']]); });
  def('saint', 'stone', '3c3444', (m) => {
    B(m, [[-14, 0, -10, 28, 10, 20, '5c5060', '8c7c88'], [-11, 10, -8, 22, 3, 16, '6c5c6c', '9c8c98']]);
    const g = new Voxels(16, 34, 12);
    g.ball(8, 12, 6, 6.5, 12, 5, (x, y) => (x < 6 ? 'b8acb0' : y < 3 ? '6c5c68' : '9c8c94'), 2);
    g.ball(8, 27, 6, 4, 4, 4, (x) => (x < 6 ? 'c8bcbc' : 'a8989c'), 2.4);
    for (let x = 0; x < 16; x++) for (let z = 0; z < 12; z++) if (Math.hypot(x - 8, z - 6) < 6.5 && Math.hypot(x - 8, z - 6) > 5.3) g.set(x, 33, z, emis('ffd070'));
    g.box(2, 14, 9, 3, 2, 2, 'a8989c'); g.box(11, 14, 9, 3, 2, 2, 'a8989c'); g.box(6, 14, 10, 4, 3, 2, '8c3c4c');
    m.voxels(g, [-8, 13, -6]);
  }, { full: true });
  def('clinbin', 'metal', '3c3418', (m) => { B(m, [[-6, 0, -5, 12, 14, 10, 'e8c830', 'f0d850'], [-7, 14, -6, 14, 2, 12, 'e8c830', 'f8e070'], [-4, 5, 5, 8, 4, 0.6, '1c1c1c'], [-3, 6, 5.2, 6, 2, 0.4, 'e8c830']]); });
  def('medcart', 'metal', '1c1c24', (m) => { B(m, [[-8, 2, -6, 16, 16, 12, '6c8cb0', '8cacd0'], [-8, 18, -6, 16, 1, 12, CHROME[0], CHROME[1]]]); for (let i = 0; i < 3; i++) m.box(-7, 4 + i * 5, 6, 14, 4, 0.6, i === 1 ? 'c83c3c' : '4c6c90'); for (const x of [-7, 5]) m.box(x, 0, 0, 2, 2, 2, '1c1c1c'); m.box(-4, 19, -3, 3, 4, 3, { c: 'e8e4dc', topC: 'f8f4ec' }); });
  def('cloister', 'stone', '3c3444', (m) => { B(m, [[-5, 0, -4, 10, 4, 8, '5c5060', '7c6c78'], [-3, 4, -3, 6, 34, 6, '8c7c88', 'a8989c'], [-5, 38, -4, 10, 4, 8, '6c5c6c', '8c7c88'], [-32, 42, -5, 64, 4, 10, '6c5c6c', '3c3448'], [-32, 41, 5, 64, 2, 1, '4c3c4c']]); m.box(-3, 4, 3, 6, 20, 0.6, { c: '3c4c34' }); }, { full: true });
  def('grave', 'stone', '2c2834', (m, v) => {
    if (v === 2) { B(m, [[-2, 0, -2, 4, 20, 4, '6c6070', '8c8090'], [-8, 12, -2, 16, 4, 4, '6c6070', '8c8090']]); return; }
    B(m, [[-8, 0, -2, 16, 14 + v * 4, 4, '5c5464', '7c7484'], [-6, 14 + v * 4, -2, 12, 2, 4, '5c5464', '7c7484'], [-5, 6, 2, 10, 1, 0.4, '3c3444'], [-5, 9, 2, 8, 1, 0.4, '3c3444'], [-10, 0, 2, 20, 1, 12, '2c3424', '3c4c30']]);
  }, { useVariant: true, alts: 3 });
  def('postA', 'metal', '1c1c24', (m, v) => { B(m, [[-1, 0, -1, 2, 26, 2, CHROME[0], CHROME[1]]]); m.box(-8, 26, 0, 16, 20, 1.5, { fit: 's.postA', c: 'ffffff', topC: '1c3c6c', e: v ? 0 : 0.3 }); });
  def('lampG', 'metal', '14101c', (m, v) => {
    B(m, [[-3, 0, -2, 6, 3, 5, '2c2434', '4c4454'], [-1, 3, 0, 2, 38, 2, '2c2434', '4c4454'], [-4, 41, -2, 8, 2, 6, '2c2434', '4c4454'], [-1, 52, 0, 2, 4, 2, '2c2434']]);
    if (v === 1) B(m, [[-3, 43, -1, 6, 9, 4, '1c1824', '2c2834']]); else B(m, [[-3, 43, -1, 6, 9, 4, 'd8c0ff', 'f0e0ff', 0.7], [-1, 44, 3, 2, 7, 0.4, 'fff0ff', 'fff0ff', 0.9]]);
  }, { useVariant: true });
  def('bedW', 'cloth', '2c2834', (m) => {
    B(m, [[-26, 0, -8, 2, 14, 2, CHROME[0], CHROME[1]], [-26, 0, 6, 2, 14, 2, CHROME[0], CHROME[1]], [24, 0, -8, 2, 10, 2, CHROME[0]], [24, 0, 6, 2, 10, 2, CHROME[0]], [-26, 6, -8, 52, 2, 16, CHROME[0], CHROME[1]], [-26, 14, -8, 2, 2, 16, CHROME[0], CHROME[1]]]);
    m.box(-24, 8, -7, 48, 4, 14, { tile: 'sheetW', top: 'sheetW' }); B(m, [[-22, 12, -5, 9, 2, 10, 'f0ece4', 'f8f4ec'], [-30, 0, -10, 1, 34, 1, CHROME[0]], [-30, 34, -10, 60, 1, 1, CHROME[0]]]);
    m.box(-30, 8, -10, 1, 26, 10, { tile: 'curtain' });
  }, { full: true });
  def('screen', 'cloth', '1c1c24', (m) => { for (let i = 0; i < 3; i++) { m.box(-22 + i * 15, 4, -1 + (i & 1) * 2, 14, 24, 1, { tile: 'curtain' }); m.box(-22 + i * 15, 0, -1 + (i & 1) * 2, 1, 30, 1, CHROME[0]); } });
  def('giftrack', 'metal', '2c2834', (m) => { B(m, [[-2, 0, -2, 4, 30, 4, CHROME[0], CHROME[1]]]); for (let k = 0; k < 4; k++) m.box(-8 + (k & 1) * 4, 8 + k * 5, 2, 12, 16, 0.6, { fit: 's.gift', c: 'ffffff' }); B(m, [[-10, 0, -6, 20, 2, 12, '3c2c3c', '5c4c5c']]); });
  def('flowers', 'leaf', '2c1c24', (m) => { B(m, [[-8, 0, -5, 16, 8, 10, '3c4c6c', '5c6c8c']]); const g = new Voxels(18, 8, 12); g.ball(9, 0, 6, 8.5, 7.5, 5.5, (x, y, z) => (h2(x, z, 392 + y) > 0.6 ? ['3c2c34', '5c3c4c', '4c4438'][(x + y) % 3] : '2c3c24'), 1.6); m.voxels(g, [-9, 8, -6]); });
  def('morgue', 'metal', '1c1c24', (m) => { B(m, [[-30, 0, -6, 60, 30, 8, '9c9ca4', 'b8b8c0']]); for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) { m.box(-28 + i * 12, 2 + r * 10, 2, 10, 8, 0.6, { c: r === 1 && i === 2 ? '1c1c24' : 'b8b8c4' }); m.box(-25 + i * 12, 5 + r * 10, 2.6, 4, 1, 1, '4c4c58'); } B(m, [[0, 12, 2, 10, 2, 24, 'b8b8c4', 'd8d8e0'], [1, 14, 3, 8, 2, 20, 'e0dcd4', 'f0ece4']]); }, { full: true });
  def('slab', 'stone', '3c3c44', (m) => { B(m, [[-3, 0, -3, 6, 10, 6, '6c6c74', '8c8c94'], [-24, 10, -8, 48, 3, 16, 'b8b8c0', 'd0d0d8']]); const g = new Voxels(40, 5, 11); g.ball(20, 0, 5.5, 19, 4.5, 5, (x) => (x < 6 ? 'c8c4bc' : 'e0dcd4'), 1.8); m.voxels(g, [-20, 13, -5.5]); B(m, [[16, 13, -5, 3, 2, 2, 'c8a060']]); }, { full: true });
  def('petals', 'paper', '2c1c24', (m) => { for (let i = 0; i < 8; i++) m.box(-10 + h2(i, 1, 393) * 20, 0, -6 + h2(i, 2, 393) * 12, 2, 0.6, 2, { c: ['8c2c4c', 'c84c6c', 'e8d8e0'][i % 3] }); B(m, [[-2, 0, -1, 10, 1, 3, '2c4c24']]); });
  def('pills', 'paper', '2c1c24', (m) => { B(m, [[-6, 0, -4, 10, 4, 8, 'e8e4dc', 'f8f4ec'], [-5, 4, -3, 8, 0.4, 6, 'c83c3c']]); for (let i = 0; i < 6; i++) m.box(-12 + h2(i, 3, 394) * 22, 0, -6 + h2(i, 4, 394) * 12, 1.4, 0.8, 1, { c: i & 1 ? 'e8e4dc' : '5c8cc8' }); });
  return P;
}
