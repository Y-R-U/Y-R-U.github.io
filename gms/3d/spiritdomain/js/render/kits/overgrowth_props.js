import { h2 } from '../../sim/rng.js';

// The Overgrowth's street furniture: what the garden centre sold, and what grew out of it.
export function props({ Model, Voxels, emis }) {
  const P = {};
  const def = (name, mat, core, fn, o = {}) => { P[name] = { mat, alts: 1, ...o, make: (v) => { const m = new Model({ full: !!o.full, core, mat }); fn(m, v); return m; } }; };
  const B = (m, list) => { for (const [x, y, z, w, h, d, c, t, e] of list) m.box(x, y, z, w, h, d, { c, topC: t || c, e: e || 0 }); };
  const LEAF = ['2c4c1c', '3c6424', '5c8434', '84a844'];

  // A root that came up through the tarmac: an arch of bark with the broken surface tipped up either side.
  def('root', 'leaf', '2c2018', (m, v) => {
    const n = 9, L = v ? 64 : 48;
    for (let i = 0; i < n; i++) { const t = i / (n - 1), x = -L / 2 + t * L, h = Math.sin(t * Math.PI) * (v ? 14 : 10) + 3; m.box(x - 4, Math.max(0, h - 6), -3 + Math.sin(t * 5 + v) * 3, 9, 6, 7, { tile: 'bark', top: 'bark' }); }
    B(m, [[-L / 2 - 6, 0, -8, 10, 3, 14, '3c3c34', '54544a'], [L / 2 - 4, 0, -7, 10, 4, 12, '3c3c34', '54544a'], [-6, 0, 5, 8, 2, 4, '44443a', '5c5c50']]);
    for (let i = 0; i < 4; i++) m.box(-L / 3 + i * L / 5, 2, 4, 3, 2, 3, { c: '6c8c34', topC: '84a844' });
  }, { full: true, alts: 2 });
  // Glowing caps; the light splat is placed by the layout, the voxels glow on their own.
  def('fungus', 'leaf', '3c3020', (m, v) => {
    const g = new Voxels(22, 14, 16), cap = v ? ['c8ff70', 'e8ffa8'] : ['70ffc8', 'b8ffe8'];
    for (let k = 0; k < 4; k++) {
      const x = 3 + (h2(k, 1, 81 + v) * 16 | 0), z = 3 + (h2(k, 2, 81 + v) * 10 | 0), h = 3 + (h2(k, 3, 81) * 7 | 0), r = 2 + (h2(k, 4, 81) * 2.5);
      g.box(x, 0, z, 1, h, 1, 'e8dcc0');
      g.ball(x + 0.5, h + 0.5, z + 0.5, r, 1.6, r, (X, Y) => (Y > h ? emis(cap[1]) : emis(cap[0])), 2);
    }
    m.voxels(g, [-11, 0, -8]);
  }, { alts: 2 });
  def('sporepod', 'leaf', '2c3c18', (m) => {
    B(m, [[-2, 0, -2, 4, 22, 4, '3c5c24', '5c7c34'], [-6, 0, -4, 12, 3, 8, '2c4c1c', '3c6424']]);
    const g = new Voxels(14, 16, 14); g.ball(7, 8, 7, 6.6, 8, 6.6, (x, y) => emis(y > 11 ? 'fff8a0' : y > 6 ? 'e8f070' : 'b8d040'), 2.2); m.voxels(g, [-7, 20, -7]);
    for (let i = 0; i < 4; i++) m.box(-6 + i * 4, 14 + (i % 2) * 4, 2, 2, 8, 1, { c: '3c6424' });
  });
  def('busstopV', 'glass', '2c3c28', (m) => {
    B(m, [[-30, 0, -8, 3, 26, 3, '3c4c3c', '6c7c6c'], [27, 0, -8, 3, 22, 3, '3c4c3c', '6c7c6c'], [-32, 26, -10, 64, 2, 16, '4c5c4c', '8c9c8c'], [-24, 5, -2, 40, 2, 5, '6c5040', '8c6c58']]);
    m.box(-28, 4, -6, 55, 18, 0.5, { tile: 'shopG1', c: 'c0d8c0' }); m.box(-6, 22, -5.4, 24, 5, 0.4, { fit: 's.stopG' });
    m.box(-30, 0, -9, 60, 30, 0.6, { tile: 'vineA' }); m.box(-32, 28, -10, 64, 4, 16, { tile: 'vineA', top: 'hedge' });
    for (let i = 0; i < 6; i++) m.box(-30 + i * 11, 0, 4, 4, 6 + (i % 3) * 3, 3, { tile: 'bark', top: 'bark' });
  }, { full: true });
  def('potstack', 'clay', '5c2c1c', (m) => {
    for (const [x, y, z, s] of [[-12, 0, -4, 8], [-2, 0, -5, 10], [8, 0, -3, 7], [-8, 0, 4, 7], [-1, 7, -3, 8], [3, 0, 4, 6]]) { m.box(x, y, z, s, s * 0.8, s * 0.8, { tile: 'terracotta', topC: '3c2418' }); m.box(x - 1, y + s * 0.8 - 1, z - 1, s + 2, 1, s * 0.8 + 2, { c: 'd8845c', topC: 'e89c74' }); }
  }, { full: true });
  def('barrow', 'metal', '2c3c28', (m) => {
    B(m, [[-14, 6, -7, 24, 8, 14, '3c7c44', '2c5c34'], [-12, 13, -5, 20, 2, 10, '3c2c20', '4c3828'], [10, 2, -2, 6, 6, 4, '1c1c1c', '3c3c3c'], [-16, 3, -6, 2, 6, 2, '8c8c80'], [-16, 3, 4, 2, 6, 2, '8c8c80'], [-26, 8, -6, 12, 1.4, 2, 'a08060'], [-26, 8, 4, 12, 1.4, 2, 'a08060']]);
    for (let i = 0; i < 3; i++) m.box(-8 + i * 5, 15, -2 + (i & 1) * 2, 4, 3, 3, { c: LEAF[i + 1], topC: LEAF[i] });
  }, { full: true });
  // The gnome is smiling at something behind you.
  def('gnome', 'clay', '5c2c1c', (m) => B(m, [[-3, 0, -2, 6, 4, 5, '3c5ca0', '5c7cc0'], [-3, 4, -2, 6, 5, 5, 'c83c30', 'e85c4c'], [-2, 9, -1, 4, 3, 4, 'f0c8a0', 'f8dcc0'], [-2, 7, 2.6, 4, 3, 1, 'f0ece0'], [-2, 12, -1, 4, 2, 4, 'c83c30', 'e85c4c'], [-1, 14, 0, 2, 2, 2, 'c83c30', 'e85c4c'], [-1, 10.5, 3, 1, 1, 0.4, '100808'], [1, 10.5, 3, 1, 1, 0.4, '100808']]));
  def('hedge', 'leaf', '1c3010', (m, v) => { m.box(-16, 0, -6, 32, 12 + v * 3, 12, { tile: 'hedge', top: 'hedge' }); m.box(-10 + v * 8, 12 + v * 3, -4, 10, 4, 8, { tile: 'hedge', top: 'hedge' }); }, { alts: 2 });
  def('mtree', 'leaf', '2c2018', (m, v) => {
    m.box(-4, 0, -4, 8, 40, 8, { tile: 'bark', top: 'bark' }); m.box(-10, 0, -8, 20, 3, 16, { tile: 'bark', top: 'bark' });
    m.box(4, 22, -2, 14, 4, 4, { tile: 'bark', top: 'bark' }); m.box(-16, 30, -2, 14, 4, 4, { tile: 'bark', top: 'bark' });
    // Sick, lopsided crowns: a few clumps, banded by height so the mesher can merge them.
    for (const [cx, cy, cz, r] of v ? [[-8, 44, -2, 8], [10, 38, 0, 7]] : [[-4, 46, 0, 9], [-16, 34, 2, 5]]) {
      const g = new Voxels(r * 2, r + 2, r * 2); g.ball(r, (r + 2) / 2, r, r - 0.5, (r + 2) / 2, r - 0.5, (x, y) => LEAF[Math.min(3, (y * 4 / (r + 2)) | 0)] , 1.8); m.voxels(g, [cx - r, cy, cz - r]);
    }
    for (const [x, y] of [[4, 10], [-6, 16], [3, 28]]) B(m, [[x, y, 4, 7, 2, 4, 'd8c890', 'e8ffa8', 0.7]]);
    if (v) B(m, [[-8, 6, 4, 5, 2, 3, '70ffc8', '70ffc8', 0.8]]);
  }, { full: true, alts: 2 });
  def('compost', 'cloth', '2c2018', (m) => { for (const [x, y, z, c] of [[-12, 0, -4, '3c6c2c'], [0, 0, -5, '6c4c2c'], [-6, 5, -3, '3c6c2c'], [-4, 0, 4, '8c6c3c']]) B(m, [[x, y, z, 12, 5, 8, c, mix(c)], [x + 3, y + 1, z + 8, 6, 3, 0.4, 'e8e0c0']]); });
  def('trellis', 'wood', '3c3020', (m) => { for (let i = 0; i < 5; i++) m.box(-16 + i * 8, 0, 0, 2, 30, 2, { c: '8c7048', topC: 'a88c60' }); for (let j = 0; j < 4; j++) m.box(-16, 4 + j * 8, 0, 34, 2, 2, { c: '8c7048', topC: 'a88c60' }); m.box(-16, 0, 2, 34, 32, 0.6, { tile: 'vineB' }); });
  def('mower', 'metal', '2c2c28', (m) => B(m, [[-8, 2, -6, 16, 6, 12, 'c84c2c', 'e86c4c'], [-6, 8, -4, 12, 3, 8, '3c3c38', '5c5c54'], [-9, 0, -7, 4, 4, 3, '1c1c1c'], [5, 0, -7, 4, 4, 3, '1c1c1c'], [-9, 0, 4, 4, 4, 3, '1c1c1c'], [5, 0, 4, 4, 4, 3, '1c1c1c'], [-6, 8, 6, 2, 14, 2, '8c8c80'], [4, 8, 6, 2, 14, 2, '8c8c80'], [-6, 22, 6, 12, 2, 2, '8c8c80']]), { full: true });
  def('seedrack', 'metal', '3c3c34', (m) => { B(m, [[-12, 0, -4, 24, 30, 6, '5c5c54', '8c8c80']]); for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) m.box(-11 + i * 4.6, 4 + j * 6.5, 2, 4, 5, 0.6, { c: ['e8c040', 'c84c3c', '84a844', 'e870a0', '70a0e8'][(i + j * 2) % 5] }); });
  def('plantcart', 'metal', '2c2c28', (m) => {
    B(m, [[-14, 2, -6, 28, 2, 12, '6c7064', '9ca094'], [-14, 12, -6, 28, 2, 12, '6c7064', '9ca094'], [-14, 0, -6, 2, 24, 2, '6c7064'], [12, 0, -6, 2, 24, 2, '6c7064'], [-14, 0, 4, 2, 24, 2, '6c7064'], [12, 0, 4, 2, 24, 2, '6c7064']]);
    for (let i = 0; i < 5; i++) for (const y of [4, 14]) { m.box(-12 + i * 5, y, -3, 4, 3, 4, { tile: 'terracotta', topC: '3c2418' }); m.box(-12 + i * 5, y + 3, -3, 4, 3 + (i % 2) * 2, 4, { c: LEAF[(i + y) % 4], topC: LEAF[(i + 1) % 4] }); }
  }, { full: true });
  def('lampV', 'metal', '2c3428', (m, v) => {
    B(m, [[-3, 0, -2, 6, 3, 5, '3c4c38', '5c6c54'], [-1, 3, 0, 2, 37, 2, '4c5c44', '6c7c64'], [-5, 40, -2, 10, 2, 6, '3c4c38', '6c7c64']]);
    if (v === 1) B(m, [[-4, 42, -1, 8, 8, 5, '1c2c18', '3c4c30']]); else B(m, [[-4, 42, -1, 8, 8, 5, 'f0b040', 'ffd070', 0.6], [-2, 43, 4, 4, 5, 0.3, 'fff0c0', 'fff0c0', 0.8]]);
    B(m, [[-5, 50, -2, 10, 2, 7, '4c5c44', '7c8c74']]); m.box(-3, 0, 2, 6, 44, 0.6, { tile: 'vineB' });
  }, { useVariant: true });
  return P;
}
function mix(c) { const n = parseInt(c, 16), f = (s) => Math.min(255, ((n >> s) & 255) + 30); return ((f(16) << 16) | (f(8) << 8) | f(0)).toString(16).padStart(6, '0'); }
