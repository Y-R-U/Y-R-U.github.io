import { h2 } from '../../sim/rng.js';
import { Model, heap } from '../model.js';
import { Surface, vnoise, bayer, mix, textW } from '../px.js';

// Shared by the drowned, neon and overgrowth kits: wall parts for a STYLES table, sign boards and ground helpers.
// A style is { paint(t), ramp[5], trim[3], core, glass?[4], shop?[2], decor?(m, part, v) }.
const Z0 = -4, D = 4;

export function paintStyles(a, STYLES) {
  for (const [k, s] of Object.entries(STYLES)) {
    a.tile('w.' + k, (t) => s.paint(t, s.ramp));
    a.tile('cap.' + k, (t) => { t.rect(0, 0, 32, 32, s.trim[1]); for (let y = 0; y < 32; y += 8) { t.rect(0, y, 32, 1, s.trim[2]); t.rect(0, y + 7, 32, 1, s.trim[0]); } for (let x = 0; x < 32; x += 16) t.rect(x, 0, 1, 32, s.trim[0]); });
  }
}

function walls(s, key) {
  const tile = 'w.' + key, cap = 'cap.' + key, t = s.trim, W = (m, x, y, w, h) => m.box(x, y, Z0, w, h, D, { tile, top: cap }), g = s.glass || ['glass', 'glassB', 'glassLit', 'void'];
  const fin = (m, part, v) => { s.decor?.(m, part, v); return m; };
  const P = {
    plain(v) {
      const m = new Model({ core: s.core, mat: key }); W(m, -16, 0, 32, 32); m.box(-16, 0, 0, 32, 3, 1, t[0]);
      if (v === 1) { m.box(9, 0, 0, 3, 32, 2, s.pipe || '3c4858'); m.box(8, 22, 0, 5, 2, 3, mix(s.pipe || '3c4858', 'ffffff', 0.25)); m.box(8, 8, 0, 5, 2, 3, mix(s.pipe || '3c4858', 'ffffff', 0.25)); }
      if (v === 2) { m.box(-8, 14, 0, 12, 8, 2, t[1]); m.box(-7, 15, 2, 10, 6, 0.5, t[0]); }
      return fin(m, 'plain', v);
    },
    window(v) {
      const m = new Model({ core: s.core, mat: key });
      W(m, -16, 0, 32, 9); W(m, -16, 27, 32, 5); W(m, -16, 9, 6, 18); W(m, 10, 9, 6, 18);
      m.box(-10, 9, -5, 20, 18, 1, { tile: g[v] });
      if (v !== 3) { m.box(-1, 9, -4, 2, 18, 2, t[1]); m.box(-10, 18, -4, 20, 1, 2, t[1]); } else { m.box(-1, 18, -4, 2, 9, 2, t[1]); m.box(-10, 18, -4, 5, 1, 2, t[1]); }
      m.box(-12, 7, -1, 24, 2, 3, { c: t[1], topC: t[2] }); m.box(-12, 27, -1, 24, 3, 2, { c: t[1], topC: t[2] });
      return fin(m, 'window', v);
    },
    boarded() {
      const m = P.window(3);
      m.box(-13, 11, 0, 25, 4, 1, { tile: 'plank', top: 'plank', c: s.board || 'ffffff' }); m.box(-11, 17, 0, 24, 4, 1, { tile: 'plank', top: 'plank', c: s.board || 'ffffff' }); m.box(-13, 23, 0, 23, 3, 1, { tile: 'plank', top: 'plank', c: s.board || 'ffffff' });
      m.box(-6, 8, 1, 4, 20, 1, { tile: 'plank', top: 'plank', c: s.board || 'ffffff' });
      return fin(m, 'boarded', 0);
    },
    shop(v) {
      const m = new Model({ core: s.core, mat: key });
      m.box(-16, 0, Z0, 32, 7, D, { c: t[0], topC: t[2] }); m.box(-14, 1, 0, 12, 4, 1, t[1]); m.box(2, 1, 0, 12, 4, 1, t[1]);
      m.box(-16, 26, Z0, 32, 6, D + 1, { c: t[1], topC: t[2] }); m.box(-16, 25, 0, 32, 1, 2, t[2]);
      m.box(-16, 7, Z0, 2, 18, D, { c: t[1], topC: t[2] }); m.box(14, 7, Z0, 2, 18, D, { c: t[1], topC: t[2] });
      m.box(-14, 7, -3, 28, 19, 1, { tile: (s.shop || ['shardA', 'shardB'])[v], topC: '88b4cc' });
      return fin(m, 'shop', v);
    },
    door() {
      const m = new Model({ core: s.core, mat: key });
      W(m, -16, 0, 6, 32); W(m, 10, 0, 6, 32); W(m, -10, 28, 20, 4);
      m.box(-11, 0, -1, 2, 27, 2, t[1]); m.box(9, 0, -1, 2, 27, 2, t[1]); m.box(-12, 25, -1, 24, 3, 3, { c: t[1], topC: t[2] });
      m.box(-9, 0, -13, 2, 25, 10, { c: s.doorC || '3f5c78', topC: mix(s.doorC || '3f5c78', 'ffffff', 0.3) });
      m.box(-10, 0, 0, 20, 1, 3, { c: t[0], topC: t[2] });
      return fin(m, 'door', 0);
    },
  };
  return P;
}

// Adds every wall part, side, cornice and rubble model for a STYLES table into the kit's model map.
export function defineStyles(M, STYLES) {
  for (const [k, s] of Object.entries(STYLES)) {
    const P = walls(s, k), def = (name, make, alts = 1) => { M[name] = { mat: k, make, alts }; };
    def(`${k}.plain`, P.plain, 3); def(`${k}.window`, P.window, 4); def(`${k}.boarded`, P.boarded); def(`${k}.shop`, P.shop, 2); def(`${k}.door`, P.door);
    def(`side.${k}`, () => { const m = new Model({ core: s.core, mat: k }).box(-2, 0, -16, 4, 32, 32, { tile: 'w.' + k, top: 'cap.' + k }); s.decor?.(m, 'side', 0); return m; });
    def(`cornice.${k}`, () => {
      const m = new Model({ core: s.core, mat: k }), t = s.trim;
      m.box(-16, 0, -4, 32, 5, 5, { c: t[1], top: 'cap.' + k }); m.box(-16, 3, 1, 32, 2, 2, { c: t[2], topC: t[2] });
      for (let x = -15; x < 16; x += 4) m.box(x, 1, 1, 2, 2, 1, t[0]);
      s.decor?.(m, 'cornice', 0);
      return m;
    });
    const r = s.ramp, pal = [r[2], r[1], r[3], s.core, r[0], r[2]];
    for (let j = 0; j < 3; j++) M[`rubble.${k}${j}`] = { mat: k, alts: 1, heapPal: pal, make: () => heap(pal, 13 + j * 7 + k.length, 22 + j * 5, 9 + j * 2, 15 + j * 3, (m) => {
      if (j === 1) m.box(-9, 5, -2, 18, 2, 3, { tile: 'plank', top: 'plank' });
      if (j === 2) { m.box(2, 4, -6, 2, 13, 2, '384050'); m.box(-8, 4, 1, 12, 2, 2, s.trim[0]); }
    }) };
  }
}
export const rubblePal = (STYLES) => Object.fromEntries(Object.entries(STYLES).map(([k, s]) => [k, [s.ramp[2], s.ramp[1], s.ramp[3], s.core, s.ramp[0]]]));

// A sign board: sprite stretched 1:1 on the front, `e` lets the sprite's own alpha glow.
export const signBoard = (M, name, sp, w, h, topC, core = '201828', y = 1) => { M[name] = { mat: 'metal', alts: 1, make: () => new Model({ core }).box(-w / 2, y, 0, w, h, 3, { fit: sp, c: 'ffffff', topC }) }; };
export function boardSprite(a, name, w, h, bg, edge, paint) {
  a.add(name, w, h, (t) => { t.rect(0, 0, w, h, bg); t.frame(0, 0, w, h, edge); t.rect(1, 1, w - 2, 1, mix(bg, 'ffffff', 0.25)); t.rect(1, h - 2, w - 2, 1, mix(bg, '100818', 0.4)); paint(t); });
}
export const centre = (t, s, y, c, k, al = 255, sh = null) => { const x = (t.w - textW(s, k)) >> 1; if (sh) t.text(s, x + 1, y + 1, sh, k); t.text(s, x, y, c, k, al); return x; };
// Neon lettering: a dim tube, a hot core (alpha < 255 = emissive), dead letters stay dark.
export function neonText(t, s, x, y, k, c, dead = []) {
  let cx = x;
  [...s].forEach((ch, i) => {
    const off = dead.includes(i);
    t.text(ch, cx + 1, y + 1, '100818', k);
    t.text(ch, cx, y, off ? mix(c, '302838', 0.7) : c, k, off ? 255 : 230);
    cx += textW(ch, k) + k;
  });
}

// Ground painting helpers. Same conventions as ashfall_ground.js: 16 x 12.8 px per metre, alpha 128 = standing water.
export function groundBase(zone, KX, KZ) {
  const W = Math.round(zone.size.w * KX), H = Math.round(zone.size.d * KZ), s = new Surface(W, H);
  const X = (x) => Math.round((x + zone.size.w / 2) * KX), Z = (z) => Math.round((z + zone.size.d / 2) * KZ);
  const each = (r, fn) => { const x0 = Math.max(0, X(r.x0)), x1 = Math.min(W, X(r.x1)), z0 = Math.max(0, Z(r.z0)), z1 = Math.min(H, Z(r.z1)); for (let y = z0; y < z1; y++) for (let x = x0; x < x1; x++) fn(x, y, x - x0, y - z0, x1 - x0, z1 - z0); };
  const slab = (x, y, sw, sh, pal, seed, lift = 0.965) => {
    const row = Math.floor(y / sh), xx = x + (row & 1 ? sw >> 1 : 0), col = Math.floor(xx / sw), lx = xx - col * sw, ly = y - row * sh;
    const v = h2(col, row, seed), c = pal[2 + Math.floor(v * (pal.length - 2))];
    if (lx === sw - 1 || ly === sh - 1) return pal[0];
    if (v > lift) return (lx + ly) % 5 === 0 ? pal[1] : pal[0];
    if (ly === 0 || lx === 0) return pal[1];
    const k = h2(col, row, seed + 5);
    if (k > 0.86 && lx + ly * 1.7 < 7) return pal[0];
    return c;
  };
  const blob = (d, sx, sz, seed, fn) => { const cx = X(d.x), cz = Z(d.z), R = d.r * KX, Q = d.r * KZ; for (let j = -Math.ceil(Q * 1.3); j <= Q * 1.3; j++) for (let i = -Math.ceil(R * 1.3); i <= R * 1.3; i++) { const e = 1 - Math.hypot(i / (R * sx), j / (Q * sz)) + (vnoise((cx + i) / 7, (cz + j) / 5, seed) - 0.5) * 0.7; if (e > 0) fn(cx + i, cz + j, e); } };
  const crack = (d, ink) => {
    let x = X(d.x), y = Z(d.z), a = h2(x, y, 1) * 6.28; const n = d.r * KX;
    for (let i = 0; i < n; i++) { a += (h2(i, x, 3) - 0.5) * 1.1; x += Math.cos(a); y += Math.sin(a) * 0.8; s.shade(x, y, 0.5, ink); s.shade(x, y + 1, 1.16); }
  };
  const floor = (r, FLOORS, ink) => {
    const t = new Surface(32, 32); (FLOORS[r.t.slice(6)] || FLOORS.boards)(t);
    each(r, (x, y) => { const k = (((y & 31) << 5) | (x & 31)) * 4, o = (y * W + x) * 4; s.d[o] = t.d[k]; s.d[o + 1] = t.d[k + 1]; s.d[o + 2] = t.d[k + 2]; s.d[o + 3] = 255; });
    each(r, (x, y, lx, ly) => { const n = vnoise(x / 11, y / 8, 51); if (n < 0.3 && bayer(x, y) > n * 2.6) s.shade(x, y, 0.72, ink); if (ly < 3) s.shade(x, y, 0.7, ink); });
  };
  const wet = (x, y) => s.d[(y * W + x) * 4 + 3] === 128;
  return { s, W, H, X, Z, each, slab, blob, crack, floor, wet };
}

export const RUBBLE_BASE = {
  wood: ['8c6a50', '6c5040', '54403c', 'a88464'], metal: ['707890', '4c5470', '9098a8', '3c3c54'], cloth: ['8c4c5c', 'b8a490', '6c3448'],
  glass: ['7ca4b8', 'b8d8e0', '4c7494'], paper: ['d0c0a0', 'b8a488', '948070'], leaf: ['4c4a40', '6c6048', '383430'],
};
