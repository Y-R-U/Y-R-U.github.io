import { h2 } from '../../sim/rng.js';
import { Surface, vnoise, bayer, mix } from '../px.js';
import { FLOORS } from './ashfall_tiles.js';

// Paints the whole district floor once, 16 x 12.8 px per metre, so one texel is one screen texel.
// Texel alpha: 255 dry, 128 standing water (mirrors what stands behind it).
export function paintGround(zone, KX, KZ) {
  const W = Math.round(zone.size.w * KX), H = Math.round(zone.size.d * KZ), s = new Surface(W, H);
  const X = (x) => Math.round((x + zone.size.w / 2) * KX), Z = (z) => Math.round((z + zone.size.d / 2) * KZ);
  const each = (r, fn) => { const x0 = Math.max(0, X(r.x0)), x1 = Math.min(W, X(r.x1)), z0 = Math.max(0, Z(r.z0)), z1 = Math.min(H, Z(r.z1)); for (let y = z0; y < z1; y++) for (let x = x0; x < x1; x++) fn(x, y, x - x0, y - z0, x1 - x0, z1 - z0); };

  const slab = (x, y, sw, sh, pal, seed) => {
    const row = Math.floor(y / sh), xx = x + (row & 1 ? sw >> 1 : 0), col = Math.floor(xx / sw), lx = xx - col * sw, ly = y - row * sh;
    const v = h2(col, row, seed), c = pal[2 + Math.floor(v * (pal.length - 2))];
    if (lx === sw - 1 || ly === sh - 1) return pal[0];
    if (v > 0.965) return (lx + ly) % 5 === 0 ? '6a5560' : '54465a';                    // lifted slab, bare earth
    if (ly === 0 || lx === 0) return pal[1];
    const k = h2(col, row, seed + 5);
    if (k < 0.3) { const a = 3 + Math.floor(k * 30); if (ly === a % (sh - 3) + 1 && lx > a && lx < a + 6) return mix(c, pal[0], 0.35); }
    if (k > 0.86 && lx + ly * 1.7 < 7) return pal[0];                                  // chipped corner
    return c;
  };
  const PAVE = ['6e5a66', 'c8b09c', 'a89088', 'a08a86', 'b09a8c', '9c8484', 'a89288'];
  const SQ = ['6c5460', 'dcc0a0', 'bc9c84', 'b49280', 'c4a68a', 'ac8a7c'];
  const paint = {
    dirt: (x, y) => { const n = vnoise(x / 26, y / 18, 3) + vnoise(x / 9, y / 6, 4) * 0.4; const c = n > 0.95 ? '6c5c50' : n > 0.62 ? '5e4c4c' : '524248'; return h2(x >> 1, y, 8) > 0.985 ? '8c7864' : c; },
    grass: (x, y) => { const n = vnoise(x / 20, y / 14, 13) + vnoise(x / 7, y / 5, 14) * 0.5; const c = n > 0.98 ? '8a8a50' : n > 0.6 ? '6c7848' : n > 0.4 ? '586844' : '5c5048'; const b = h2(x >> 1, y >> 1, 15); return b > 0.93 && (y & 1) ? 'a8a060' : b < 0.05 ? '48543c' : c; },
    pave: (x, y) => slab(x, y, 24, 16, PAVE, 21), square: (x, y) => slab(x, y, 16, 12, SQ, 25), alley: (x, y) => slab(x, y, 10, 7, ['44384c', '8a7680', '6c5c68', '64546a', '746470'], 27),
    path: (x, y) => slab(x, y, 12, 9, ['5c4c50', 'c0a890', 'a08c80', '988478'], 29),
    // Asphalt with the old setts showing wherever the top coat has peeled away.
    road: (x, y) => {
      const n = vnoise(x / 30, y / 22, 41), w = vnoise(x / 34, y / 20, 43) * 0.8 + vnoise(x / 8, y / 6, 44) * 0.34;
      if (w > 0.8) return w < 0.825 ? '353050' : slab(x, y, 9, 6, ['3c3654', '847c9a', '625a78', '5a5270', '6a6280'], 45);
      if (w > 0.785) return '6c6684';
      const k = h2(x >> 1, y >> 1, 42);
      return k > 0.985 ? '726c88' : k < 0.02 ? '423c58' : n > 0.66 ? '5a5470' : n > 0.34 ? '524c68' : '4c4662';
    },
  };
  for (const r of zone.ground.rects) {
    if (r.t.startsWith('floor.')) {
      const t = new Surface(32, 32); (FLOORS[r.t.slice(6)] || FLOORS.boards)(t);
      each(r, (x, y, lx, ly) => { const k = (((y & 31) << 5) | (x & 31)) * 4, o = (y * W + x) * 4; s.d[o] = t.d[k]; s.d[o + 1] = t.d[k + 1]; s.d[o + 2] = t.d[k + 2]; s.d[o + 3] = 255; });
      each(r, (x, y, lx, ly) => { const n = vnoise(x / 11, y / 8, 51); if (n < 0.3 && bayer(x, y) > n * 2.6) s.shade(x, y, 0.72, '402c48'); if (ly < 3) s.shade(x, y, 0.7, '301c40'); });
      continue;
    }
    const f = paint[r.t] || paint.dirt;
    if (r.t === 'grass') each(r, (x, y, lx, ly, w, h) => {
      const e = Math.min(lx, w - lx, (ly * 1.3), (h - ly) * 1.3) / 22, n = e - vnoise(x / 8, y / 6, 17) * 0.9 - vnoise(x / 3, y / 3, 18) * 0.25;
      s.set(x, y, n > 0 ? f(x, y) : n > -0.12 ? '453e42' : paint.dirt(x, y));
    });
    else each(r, (x, y) => s.set(x, y, f(x, y)));
  }
  // Roads: kerbs, gutters, lane marks. Junctions stay open because a kerb is only drawn where the far side is not road.
  const roads = zone.ground.rects.filter((r) => r.t === 'road');
  const onRoad = (px, pz) => roads.some((r) => px >= X(r.x0) && px < X(r.x1) && pz >= Z(r.z0) && pz < Z(r.z1));
  for (const r of roads) {
    const x0 = Math.max(0, X(r.x0)), x1 = Math.min(W, X(r.x1)), z0 = Math.max(0, Z(r.z0)), z1 = Math.min(H, Z(r.z1));
    const kerb = (x, y, i, joint, front) => { if (onRoad(x, y)) return; const broken = h2(joint >> 4, r.z0 * 10, 33) > 0.93; if (broken) { s.set(x, y, i & 1 ? '6a5a68' : '54465a'); return; } s.set(x, y, joint % 16 === 0 ? '7a6a74' : front ? (i === 0 ? 'e8dcc8' : i < 3 ? 'ccbcb0' : i < 5 ? '8c7c88' : '3a3250') : (i < 3 ? 'd4c4b4' : '94848c')); };
    if (r.dir === 'x') for (let x = x0; x < x1; x++) { for (let i = 0; i < 6; i++) kerb(x, z0 - 5 + i, i, x, true); for (let i = 0; i < 4; i++) kerb(x, z1 + i, i, x, false); }
    else for (let y = z0; y < z1; y++) { for (let i = 0; i < 4; i++) { kerb(x0 - 4 + i, y, 3 - i, y, false); kerb(x1 + i, y, i, y, false); } }
    const worn = (x, y) => vnoise(x / 9, y / 7, 61) > 0.36;
    if (r.dir === 'x') {
      const m = (z0 + z1) >> 1;
      for (let x = x0; x < x1; x++) if (!roads.some((q) => q !== r && x >= X(q.x0) - 8 && x < X(q.x1) + 8)) {
        if (x % 40 < 22) for (let k = -1; k < 2; k++) if (worn(x, m + k)) s.set(x, m + k, k < 0 ? 'f0dca8' : 'd4bc98');
        if (worn(x, z0 + 5) && !((x >> 5) % 5 === 2)) s.set(x, z0 + 6, 'd8b060'); if (worn(x, z1 - 5)) s.set(x, z1 - 7, 'd8b060');
        for (const t of [-19, -12, 13, 20]) if (vnoise(x / 40, t, 62) > 0.5) s.shade(x, m + t, 0.82, '201838');
      }
    } else {
      const m = (x0 + x1) >> 1;
      for (let y = z0; y < z1; y++) if (!roads.some((q) => q !== r && y >= Z(q.z0) - 6 && y < Z(q.z1) + 6)) if (y % 30 < 16) for (let k = -1; k < 2; k++) if (worn(m + k, y)) s.set(m + k, y, k < 0 ? 'f0dca8' : 'd4bc98');
    }
  }
  // Manholes, drains and tar patches on the long roads.
  for (const r of roads) if (r.dir === 'x') for (let x = r.x0 + 6; x < r.x1; x += 11) {
    const px = X(x), pz = Z(r.z0 + 1.3 + h2(x, 1, 2) * 2.6), k = h2(x, r.z0, 63);
    if (k < 0.4) { for (let j = -5; j <= 5; j++) for (let i = -7; i <= 7; i++) { const d = Math.hypot(i / 7, j / 5.2); if (d <= 1) s.set(px + i, pz + j, d > 0.82 ? '8c86a0' : (i + j) % 3 === 0 ? '807894' : '464060'); } }
    else if (k < 0.8) { for (let j = 0; j < 14; j++) for (let i = 0; i < 26; i++) s.set(px + i, pz + j, j === 0 || i === 0 ? '645e78' : j === 13 || i === 25 ? '383250' : '464060'); }
    else for (let j = 0; j < 4; j++) for (let i = 0; i < 12; i++) s.set(px + i, Z(r.z0) + 1 + j, i & 1 ? '2c2644' : '8c86a0');
  }

  const y1 = (y, z1) => z1 - 1 - y;
  const blob = (d, sx, sz, seed, fn) => { const cx = X(d.x), cz = Z(d.z), R = d.r * KX, Q = d.r * KZ; for (let j = -Math.ceil(Q * 1.3); j <= Q * 1.3; j++) for (let i = -Math.ceil(R * 1.3); i <= R * 1.3; i++) { const e = 1 - Math.hypot(i / (R * sx), j / (Q * sz)) + (vnoise((cx + i) / 7, (cz + j) / 5, seed) - 0.5) * 0.7; if (e > 0) fn(cx + i, cz + j, e); } };
  const decal = {
    weeds(d) {
      const x0 = X(d.x0), x1 = X(d.x1), z0 = Z(d.z0), z1 = Z(d.z1);
      for (let y = z0; y < z1; y++) for (let x = x0; x < x1; x++) {
        const e = Math.min(x - x0, x1 - x, y - z0, z1 - y) / 26, n = vnoise(x / 17, y / 12, 121) * 0.75 + vnoise(x / 6, y / 4, 122) * 0.35 - Math.max(0, 0.5 - e) * 0.9;
        if (n > 0.56) s.set(x, y, n > 0.78 ? '7c8448' : n > 0.66 ? '647444' : '54603e'); else if (n > 0.52) s.set(x, y, '403c40');
        const t = h2(x >> 2, y >> 2, 123); if (t > 0.93 && n > 0.4) { const lx = x & 3, ly = y & 3; if (ly >= 3 - [1, 3, 2, 0][lx]) s.set(x, y, ly < 2 ? 'a8ac60' : '74824a'); } else if (t < 0.03 && (x & 3) < 3 && (y & 3) < 2) s.set(x, y, (y & 3) ? '6c6474' : '9c94a0');
      }
    },
    // Decorative band round the square, plus weeds pushing up through its joints.
    inlay(d) {
      const x0 = X(d.x0), x1 = X(d.x1), z0 = Z(d.z0), z1 = Z(d.z1);
      for (let y = z0; y < z1; y++) for (let x = x0; x < x1; x++) {
        const e = Math.min(x - x0, x1 - 1 - x, y - z0, y1(y, z1)); if (e > 17) continue;
        const along = Math.min(x - x0, x1 - 1 - x) < Math.min(y - z0, y1(y, z1)) ? y : x, v = h2(along >> 3, e >> 3, 111);
        if (e < 2) s.set(x, y, e ? 'd8c0a4' : '6c5460'); else if (e > 14) s.set(x, y, e === 15 ? 'd8c0a4' : '6c5460');
        else { const k = along & 15, m = Math.abs(k - 7.5) + Math.abs(e - 8); s.set(x, y, m < 4.5 ? (v > 0.2 ? 'd07a58' : '8c6060') : m < 5.8 ? '54405c' : k === 15 ? '54405c' : v > 0.85 ? '8c7c90' : '786a84'); }
      }
      for (let n = 0; n < 150; n++) { const x = x0 + Math.floor(h2(n, 1, 112) * (x1 - x0)), y = z0 + Math.floor(h2(n, 2, 112) * (z1 - z0) / 12) * 12 + 11; if (vnoise(x / 40, y / 30, 113) < 0.5) continue; for (let i = 0; i < 5; i++) s.set(x + i, y - (i % 3), i & 1 ? '8c9850' : '5c7048'); s.set(x + 2, y - 3, 'a8b060'); }
    },
    medallion(d) {
      const cx = X(d.x), cz = Z(d.z), R = d.r * KX, Q = d.r * KZ;
      for (let j = -Q; j <= Q; j++) for (let i = -R; i <= R; i++) {
        const e = Math.hypot(i / R, j / Q), a = Math.atan2(j / Q, i / R);
        if (e > 1) continue;
        const ring = Math.floor(e * 9), seg = Math.max(1, ring * 5 + 4), u = ((a / 6.2832 + 1 + (ring & 1 ? 0.5 / seg : 0)) * seg) % 1, idx = Math.floor((a / 6.2832 + 1) * seg + (ring & 1 ? 0.5 : 0)), f = (e * 9) % 1;
        const px = 1 / (e * R * 6.2832 / seg + 0.01), joint = f > 0.84 || u < px, v = h2(idx, ring, 71);
        const gold = ring === 8 || ring === 4, star = e < 0.9 && e > 0.48 && Math.abs(((a / 6.2832) * 8 + 8.5) % 1 - 0.5) < (0.9 - e) * 0.52;
        const p = star ? ['7c3c50', 'f0a868', 'd88858', 'c87850'] : gold ? ['8c6448', 'ffe6ac', 'f0c880', 'e0b470'] : ['5c5070', 'b8b0c0', '9488a0', '887c98'];
        s.set(cx + i, cz + j, joint ? p[0] : f < 0.14 ? p[1] : v < 0.5 ? p[2] : p[3]);
        if (v > 0.95 && !gold) s.set(cx + i, cz + j, '544660');
      }
    },
    zebra(d) { const x0 = X(d.x - d.w / 2), x1 = X(d.x + d.w / 2), z0 = Z(d.z - d.d / 2), z1 = Z(d.z + d.d / 2); for (let y = z0; y < z1; y++) for (let x = x0; x < x1; x++) if (((y - z0) % 14) < 7 && vnoise(x / 6, y / 5, 81) > 0.3) s.set(x, y, (y - z0) % 14 === 0 ? 'fff4dc' : 'd8ccc0'); },
    puddle(d) { blob(d, 1, 0.8, 91, (x, y, e) => { if (e < 0.1) s.shade(x, y, 0.7, '30305c'); else { s.set(x, y, e < 0.17 ? '8088b0' : e < 0.45 ? '3c4470' : '343a66', 128); } }); },
    ash(d) { blob(d, 1.1, 0.7, 95, (x, y, e) => { if (s.d[(y * W + x) * 4 + 3] === 128) return; if (e > 0.55) s.blend(x, y, 'cabec6', 0.72); else if (e > 0.3) s.blend(x, y, 'b4a8b2', 0.6); else if (e > 0.12 && ((x + y) & 1)) s.blend(x, y, 'a89ca8', 0.5); }); },
    scorch(d) { blob(d, 1, 0.9, 97, (x, y, e) => { if (e > 0.45) s.shade(x, y, 0.34, '281828'); else if (e * 2.2 > bayer(x, y)) s.shade(x, y, 0.5, '382030'); }); },
    pothole(d) { blob(d, 1, 0.75, 99, (x, y, e) => { s.set(x, y, e < 0.12 ? '746e88' : e < 0.3 ? '342c48' : '5c4a50'); if (e > 0.4 && h2(x >> 1, y >> 1, 98) > 0.8) s.set(x, y, '7c6860'); }); },
    crack(d) {
      let x = X(d.x), y = Z(d.z), a = h2(x, y, 1) * 6.28; const n = d.r * KX;
      for (let i = 0; i < n; i++) { a += (h2(i, x, 3) - 0.5) * 1.1; x += Math.cos(a); y += Math.sin(a) * 0.8; s.shade(x, y, 0.5, '281c3c'); s.shade(x, y + 1, 1.16); if (h2(i, x, 5) > 0.93) { let b = a + 1.2, xx = x, yy = y; for (let k = 0; k < 9; k++) { xx += Math.cos(b); yy += Math.sin(b) * 0.8; s.shade(xx, yy, 0.55, '281c3c'); } } }
    },
  };
  const order = ['weeds', 'inlay', 'medallion', 'zebra', 'crack', 'pothole', 'puddle', 'ash', 'scorch'];
  for (const t of order) for (const d of zone.ground.decals) if (d.t === t) decal[t](d);
  return s;
}
