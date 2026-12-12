import { h2 } from '../../sim/rng.js';

// Street furniture of the Neon Mortuary: club kit, funeral kit, and the two mixed together.
export function props({ Model, Voxels, emis }) {
  const P = {};
  const def = (name, mat, core, fn, o = {}) => { P[name] = { mat, alts: 1, ...o, make: (v) => { const m = new Model({ full: !!o.full, core, mat }); fn(m, v); return m; } }; };
  const B = (m, list) => { for (const [x, y, z, w, h, d, c, t, e] of list) m.box(x, y, z, w, h, d, { c, topC: t || c, e: e || 0 }); };
  const glow = (c, e = 0.95) => ({ c, topC: c, e });

  // A coffin lying down; alt 1 is black lacquer, alt 2 has the lid knocked aside.
  def('coffin', 'wood', '2c1010', (m, v) => {
    const t = v === 1 ? 'coffinB' : 'coffin', trim = v === 1 ? 'b89040' : 'c8a060';
    m.box(-20, 0, -7, 40, 7, 14, { tile: t, top: t }); m.box(-24, 0, -5, 4, 7, 10, { tile: t, top: t }); m.box(20, 0, -4, 3, 6, 8, { tile: t, top: t });
    m.box(-18, 7, -5, 36, 1, 10, { tile: t, top: t, c: v === 1 ? 'c8b8d8' : 'e8c0a8' }); B(m, [[-20, 6, 6, 40, 1, 1, trim, trim], [-20, 6, -7, 40, 1, 1, trim, trim], [-22, 3, 7, 3, 2, 0.6, trim], [16, 3, 7, 3, 2, 0.6, trim], [-4, 3, 7, 3, 2, 0.6, trim]]);
    if (v === 2) B(m, [[-16, 8, -10, 36, 2, 13, '4c2420', '6c3430'], [-14, 7, -5, 26, 1, 10, 'e8dcd0', 'f4ecf0']]);
  }, { full: true, alts: 3 });
  // Coffins stood on end round a bar table: the club kept its stools.
  def('coffinbar', 'wood', '1c0c14', (m) => {
    B(m, [[-3, 0, -3, 6, 14, 6, '2c2838', '4c4858'], [-9, 14, -7, 18, 2, 14, '3c3448', 'b89040']]);
    for (const [x, z, t] of [[-20, -2, 'coffin'], [12, -3, 'coffinB'], [-6, 8, 'coffin']]) { m.box(x, 0, z, 9, 18, 6, { tile: t, top: t }); m.box(x + 1, 18, z + 1, 7, 2, 4, { tile: t, top: t }); m.box(x, 12, z + 6, 9, 1, 0.6, { c: 'c8a060' }); }
    B(m, [[-4, 16, -2, 2, 4, 2, '6cf0ff', '9cf8ff', 0.7], [2, 16, 0, 2, 3, 2, 'ff70d0', 'ffa0e8', 0.7]]);
  }, { full: true });
  def('barstool', 'metal', '1c1c24', (m) => B(m, [[-1, 0, -1, 2, 12, 2, '6c7080', '9ca0b0'], [-4, 0, -3, 8, 1, 6, '3c4048', '6c7080'], [-5, 12, -4, 10, 2, 8, 'b02c5c', 'e04c80']]));
  def('wreath', 'leaf', '1c2c1c', (m, v) => {
    B(m, [[-6, 0, -1, 1, 22, 1, '4c3c28'], [5, 0, -1, 1, 22, 1, '4c3c28'], [-1, 0, -3, 1, 18, 1, '4c3c28']]);
    const g = new Voxels(16, 16, 3), f = v ? ['f0ecf4', 'e070a0'] : ['f0ecf4', 'f0d040'];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5); if (d < 8 && d > 4) g.set(x, y, 1, h2(x, y, 31) > 0.6 ? f[(x + y) & 1] : h2(x, y, 32) > 0.5 ? '2c5c34' : '1c4024'); }
    g.box(6, 0, 2, 4, 6, 1, 'f0ecf4'); m.voxels(g, [-8, 14, -2]);
  }, { alts: 2 });
  const car = (body, hi, o = {}) => (m) => {
    B(m, [[-35, 2, -12, 70, 10, 24, body, hi], [-18, 12, -10, 40, 9, 20, body, hi], [-16, 12, 10, 36, 8, 0.6, '0c0a14'], [-18, 14, -10.5, 1, 6, 20, '0c0a14'], [-33, 5, 12, 6, 3, 0.6, 'fff0d0', 'fff0d0', 0.6], [27, 5, 12, 6, 3, 0.6, 'fff0d0', 'fff0d0', 0.6], [-35, 2, 12, 70, 2, 0.6, '0c0a14']]);
    for (const x of [-26, 18]) for (const z of [-13, 11]) m.box(x, 0, z, 9, 7, 2, { c: '0c0a10', topC: '1c1820' });
    o.fn?.(m);
  };
  def('hearse', 'metal', '08060c', car('14101c', '2c2838', { fn: (m) => { B(m, [[-34, 12, -10, 52, 10, 20, '14101c', '2c2838'], [-30, 13, 10, 40, 7, 0.6, '1c1428'], [-30, 15, 10.5, 40, 1, 0.4, 'b89040']]); m.box(-28, 13, 10.6, 14, 6, 0.4, { tile: 'lilies' }); m.box(-12, 13, 10.6, 14, 6, 0.4, { tile: 'lilies' }); } }), { full: true });
  def('taxi', 'metal', '3c3010', car('d8b030', 'f0d060', { fn: (m) => { m.box(-8, 21, -3, 16, 6, 6, { fit: 's.taxi', topC: 'f0d040', e: 0 }); B(m, [[-35, 7, 12.2, 70, 1, 0.4, '1c1408']]); } }), { full: true });
  def('speakers', 'metal', '0c0c10', (m) => {
    for (const [x, y, w, h] of [[-16, 0, 16, 18], [0, 0, 16, 18], [-12, 18, 24, 14]]) {
      B(m, [[x, y, -6, w, h, 12, '14141c', '2c2c38']]);
      const r = Math.min(w, h) / 2 - 2, cx = x + w / 2, cy = y + h / 2;
      B(m, [[cx - r, cy - r, 6, r * 2, r * 2, 0.6, '2c2c38'], [cx - r / 2, cy - r / 2, 6.4, r, r, 0.6, '0c0c10'], [cx - 1, cy - 1, 6.8, 2, 2, 0.4, '4c4c5c']]);
    }
    B(m, [[-14, 31, 6, 28, 1, 0.6, 'ff4fd8', 'ff4fd8', 0.9]]);
  }, { full: true });
  def('rope', 'cloth', '2c2028', (m) => { for (const x of [-15, 13]) B(m, [[x, 0, -2, 3, 1, 4, 'b89040', 'f0d070'], [x + 1, 1, -1, 1, 13, 1, 'c8a050', 'f0d070'], [x, 14, -2, 3, 2, 3, 'f0d070', 'fff0a0']]); for (let i = 0; i < 7; i++) m.box(-13 + i * 4, 11 - Math.sin(i / 6 * 3.14) * 3, -0.5, 4, 1.5, 1, { c: 'a01c3c', topC: 'd03c5c' }); });
  def('neonarrow', 'metal', '06040a', (m) => { B(m, [[-1, 0, -1, 2, 14, 2, '2c2838', '4c4858']]); m.box(-12, 14, 0, 24, 40, 2, { fit: 'n.arrow', c: 'ffffff', topC: '1c1828' }); });
  def('neonrip', 'metal', '06040a', (m) => { B(m, [[-1, 0, -1, 2, 20, 2, '2c2838', '4c4858'], [-14, 20, -1, 28, 2, 2, '2c2838', '4c4858']]); m.box(-20, 22, 0, 40, 14, 2, { fit: 'n.rip', c: 'ffffff', topC: '1c1828' }); });
  def('kebabspit', 'metal', '2c2018', (m) => {
    B(m, [[-10, 0, -6, 20, 12, 12, '6c7080', '9ca0b0'], [-8, 12, -5, 16, 26, 2, 'c8c8d0', 'e8e8f0'], [-8, 12, -3, 16, 26, 1, 'ff7030', 'ffa060', 0.6], [-1, 12, 0, 2, 28, 2, 'a0a4b0']]);
    const g = new Voxels(8, 20, 8); g.ball(4, 10, 4, 3.6, 10, 3.6, (x, y) => (y % 4 === 0 ? '8c4c24' : 'b8743c'), 2.2); m.voxels(g, [-4, 13, -1]);
  });
  def('cabinet', 'metal', '0c0c18', (m, v) => {
    const c = ['2c3cb0', 'b02c6c', '2c8c3c'][v % 3];
    B(m, [[-7, 0, -6, 14, 26, 10, c, '1c1c24'], [-7, 26, -6, 14, 4, 12, c, c], [-6, 12, 4, 12, 3, 4, '1c1c24', '3c3c48'], [-2, 14.5, 6, 1, 2, 1, 'ff3c3c', 'ff3c3c', 0.8], [2, 14.5, 6, 1, 1, 1, 'ffd040', 'ffd040', 0.8]]);
    m.box(-6, 16, 4, 12, 9, 0.6, { fit: 's.arcadeScr', c: 'ffffff' }); B(m, [[-6, 27, 6, 12, 2, 0.6, 'ffe0f0', 'ffe0f0', 0.85]]);
  }, { alts: 3 });
  def('candles', 'wax', '3c2c28', (m) => {
    for (let i = 0; i < 7; i++) { const x = -9 + (h2(i, 1, 41) * 18 | 0), z = -5 + (h2(i, 2, 41) * 10 | 0), h = 3 + (h2(i, 3, 41) * 7 | 0); B(m, [[x, 0, z, 2, h, 2, 'e8dcc8', 'f8f0e0'], [x + 0.5, h, z + 0.5, 1, 2, 1, 'ffc860', 'ffe8a0', 1]]); }
    B(m, [[-11, 0, -6, 22, 0.5, 13, '3c2c28', '5c4438']]);
  });
  def('atm', 'metal', '1c1c24', (m) => B(m, [[-8, 0, -6, 16, 28, 10, '3c4048', '5c6070'], [-6, 14, 4, 12, 9, 0.6, '0c1c2c'], [-5, 15, 4.6, 10, 6, 0.4, '3cc8ff', '3cc8ff', 0.7], [-5, 9, 4, 10, 4, 1, '6c7080', '9ca0b0'], [-6, 24, 4, 12, 3, 0.6, 'ff4fd8', 'ff4fd8', 0.8]]));
  def('umbrella', 'cloth', '1c1c24', (m, v) => { const c = v ? '2c2440' : '7c1c44', l = v ? '3c3458' : '9c2c5c'; B(m, [[-12, 0, -8, 24, 2, 16, c, c], [-9, 2, -5, 18, 2, 10, c, l], [-3, 4, -2, 6, 1, 4, l, l], [-1, 0, 8, 12, 1, 1, '6c7080']]); for (let i = 0; i < 4; i++) m.box(-12 + i * 8, 0, -8, 1, 2.5, 16, { c: '0c0810', topC: '1c1424' }); }, { full: true, alts: 2 });
  def('meter', 'metal', '1c1c24', (m) => B(m, [[-1, 0, -1, 2, 18, 2, '4c5058', '7c8088'], [-3, 18, -2, 6, 7, 4, '5c6068', '8c9098'], [-2, 20, 2, 4, 3, 0.6, 'ff3c3c', 'ff3c3c', 0.6]]));
  def('discoball', 'glass', '2c2c38', (m) => {
    B(m, [[-1, 0, -1, 2, 30, 2, '4c5058', '7c8088'], [-8, 0, -6, 16, 2, 12, '2c2c38', '4c4c5c']]);
    const g = new Voxels(9, 9, 9); g.ball(4.5, 4.5, 4.5, 4.4, 4.4, 4.4, (x, y, z) => ((x + y + z) % 3 ? 'a8b0c8' : emis((x + z) & 1 ? 'ff9ce8' : '9cf8ff')), 2); m.voxels(g, [-4.5, 30, -4.5]);
  });
  def('lilyvase', 'glass', '2c2c38', (m) => { B(m, [[-3, 0, -3, 6, 7, 6, '3c4c6c', '6c84a8']]); const g = new Voxels(10, 9, 8); g.ball(5, 4, 4, 5, 4.5, 4, (x, y) => (h2(x, y, 51) > 0.55 ? (y > 4 ? 'f0ecf4' : 'e070a0') : '2c5c34'), 1.8); m.voxels(g, [-5, 7, -4]); });
  return P;
}
