import { h2 } from '../../sim/rng.js';
import { vnoise, bayer, mix } from '../px.js';
import { FLOORS } from './ashfall_tiles.js';
import { groundBase } from './drowned_walls.js';

// The district floor. Roads and the basin are standing water (alpha 128); pavements are wet slate with algae in the joints.
export function paintGround(zone, KX, KZ) {
  const G = groundBase(zone, KX, KZ), { s, W, X, Z, each, slab, blob } = G;
  const WATER = 128;
  const water = (x, y, deep) => {
    const n = vnoise(x / 22, y / 16, 7) + vnoise(x / 6, y / 4, 8) * 0.3, k = h2(x >> 1, y, 9);
    const c = k > 0.992 ? '4c8c94' : n > 1.05 ? '1f4a50' : n > 0.7 ? (deep ? '102a34' : '163a40') : deep ? '0c2028' : '12323a';
    s.set(x, y, c, WATER);
  };
  const PAVE = ['141c24', '3c4c58', '2c3844', '28343e', '30404a', '263038'];
  const paint = {
    silt: (x, y) => { const n = vnoise(x / 24, y / 18, 3) + vnoise(x / 8, y / 6, 4) * 0.4, k = h2(x >> 1, y, 6); s.set(x, y, k > 0.985 ? '4c5c48' : n > 0.95 ? '2c3a30' : n > 0.6 ? '222e28' : '1c2624'); if (vnoise(x / 9, y / 7, 5) > 0.8) s.set(x, y, '12282c', WATER); },
    pave: (x, y) => { const c = slab(x, y, 24, 16, PAVE, 21, 0.94); s.set(x, y, c === PAVE[0] && h2(x >> 1, y >> 1, 22) > 0.5 ? '1f3a2c' : c); },
    square: (x, y) => s.set(x, y, slab(x, y, 16, 12, ['1c2028', '6c7484', '545c6c', '4c5464', '5c6474', '646c7c'], 25)),
    quay: (x, y) => s.set(x, y, slab(x, y, 32, 12, ['181c24', '6c6c74', '50545e', '4a4e58', '585c66'], 26, 0.99)),
    alley: (x, y) => { const c = slab(x, y, 10, 7, ['101418', '34404a', '28323c', '2c3640'], 27); if (vnoise(x / 10, y / 8, 28) > 0.55) water(x, y); else s.set(x, y, c); },
    yard: (x, y) => { paint.silt(x, y); if (vnoise(x / 14, y / 10, 29) > 0.6) water(x, y); },
    water: (x, y) => water(x, y, true),
    // A drowned road: asphalt, lane paint and kerbs still visible a hand's depth under the surface.
    road: (x, y) => {
      const n = vnoise(x / 30, y / 22, 41), k = h2(x >> 1, y >> 1, 42), sh = vnoise(x / 26, y / 15, 44) + vnoise(x / 7, y / 5, 45) * 0.25;
      if (sh > 0.86) { s.set(x, y, sh < 0.9 ? '2c4038' : k > 0.9 ? '34443c' : n > 0.5 ? '1f2a2c' : '1c2628'); return; }
      let c = n > 0.66 ? '1c3038' : n > 0.34 ? '182a32' : '16262e'; if (k > 0.985) c = '2c4850';
      s.set(x, y, c, WATER);
    },
  };
  for (const r of zone.ground.rects) {
    if (r.t.startsWith('floor.')) {
      G.floor(r, FLOORS, '0c1c20');
      each(r, (x, y, lx, ly, w, h) => { const e = Math.min(lx, w - 1 - lx, ly, h - 1 - ly); if (e > 2 || vnoise(x / 6, y / 5, 52) > 0.7) { s.shade(x, y, 0.45, '0c2830'); s.alpha(x, y, WATER); } });
      continue;
    }
    if (r.t === 'pool') { each(r, (x, y, lx, ly, w, h) => { const e = Math.min(lx, w - 1 - lx, ly, h - 1 - ly); if (e < 4) s.set(x, y, e === 0 ? '2c4048' : (x + y) % 8 === 0 ? '6c9ca8' : '8cc0c8'); else s.set(x, y, ((x >> 3) + (y >> 3)) & 1 ? '1c5c6c' : '206474', WATER); if (e >= 4 && ((y - 6) % 22 === 0)) s.set(x, y, 'c8d8d0', WATER); }); continue; }
    const f = paint[r.t] || paint.silt;
    each(r, (x, y) => f(x, y));
  }
  // Kerbs become the edge of the flood: a pale stone lip with a dark wet line under it.
  const roads = zone.ground.rects.filter((r) => r.t === 'road');
  const onRoad = (px, pz) => roads.some((r) => px >= X(r.x0) && px < X(r.x1) && pz >= Z(r.z0) && pz < Z(r.z1));
  for (const r of roads) {
    const x0 = Math.max(0, X(r.x0)), x1 = Math.min(W, X(r.x1)), z0 = Math.max(0, Z(r.z0)), z1 = Math.min(G.H, Z(r.z1));
    const kerb = (x, y, i, front) => { if (onRoad(x, y)) return; if (h2(x >> 4, y >> 4, 33) > 0.9) return; s.set(x, y, front ? (i === 0 ? '9ca4a8' : i < 3 ? '747c84' : i < 5 ? '3c4450' : '0c1418') : i < 3 ? '7c848c' : '4c545c'); };
    if (r.dir === 'x') for (let x = x0; x < x1; x++) { for (let i = 0; i < 6; i++) kerb(x, z0 - 5 + i, i, true); for (let i = 0; i < 4; i++) kerb(x, z1 + i, i, false); }
    else for (let y = z0; y < z1; y++) for (let i = 0; i < 4; i++) { kerb(x0 - 4 + i, y, 3 - i, false); kerb(x1 + i, y, i, false); }
    if (r.dir === 'x') { const m = (z0 + z1) >> 1; for (let x = x0; x < x1; x++) if (x % 40 < 22 && vnoise(x / 9, m / 7, 61) > 0.4) for (let k = -1; k < 2; k++) s.set(x, m + k, '3c5c58', WATER); }
    else { const m = (x0 + x1) >> 1; for (let y = z0; y < z1; y++) if (y % 30 < 16 && vnoise(m / 9, y / 7, 61) > 0.4) for (let k = -1; k < 2; k++) s.set(m + k, y, '3c5c58', WATER); }
  }
  const decal = {
    algae(d) { blob(d, 1.2, 0.8, 101, (x, y, e) => { if (G.wet(x, y)) return; if (e > 0.5) s.blend(x, y, '1c3c24', 0.75); else if (e > 0.25) s.blend(x, y, '24482c', 0.6); else if (e * 3 > bayer(x, y)) s.blend(x, y, '2c4c34', 0.45); }); },
    ripple(d) { const cx = X(d.x), cz = Z(d.z); for (let k = 1; k <= 3; k++) { const R = d.r * KX * k / 3; for (let a = 0; a < 6.283; a += 0.5 / R) { const x = Math.round(cx + Math.cos(a) * R), y = Math.round(cz + Math.sin(a) * R * 0.8); if (G.wet(x, y) && h2(x, y, 102) > 0.3 * k) s.set(x, y, k === 1 ? '6ca8a8' : '3c7478', 128); } } },
    sheen(d) { blob(d, 1.3, 0.7, 103, (x, y, e) => { if (!G.wet(x, y)) return; const b = Math.floor((e * 9 + vnoise(x / 5, y / 4, 104) * 3)) % 4; if (e > 0.15) s.set(x, y, ['2c2c48', '1c4038', '3c2c40', '183440'][b], 128); }); },
    flotsam(d) { const x0 = X(d.x0), x1 = X(d.x1), y = Z(d.z); for (let x = x0; x < x1; x++) { const yy = y + Math.round(Math.sin(x / 13) * 3 + vnoise(x / 7, 1, 105) * 4); if (h2(x, 1, 106) > 0.55) s.set(x, yy, ['8c7c60', '5c5040', 'a8a090', '3c4c40', 'c8c0b0'][Math.floor(h2(x, 2, 106) * 5)], h2(x, 3, 106) > 0.5 ? 255 : 128); if (h2(x, 4, 106) > 0.9) s.set(x, yy + 1, '6c5c48'); } },
    tidemark(d) { const x0 = X(d.x0), x1 = X(d.x1), y = Z(d.z); for (let x = x0; x < x1; x++) for (let k = 0; k < 3; k++) { const yy = y + k + Math.round(vnoise(x / 11, 2, 107) * 2); if (!G.wet(x, yy)) s.blend(x, yy, k === 1 ? 'a8b4a8' : '5c6c64', 0.55); } },
    drain(d) { const px = X(d.x), pz = Z(d.z); for (let j = 0; j < 8; j++) for (let i = 0; i < 16; i++) s.set(px + i, pz + j, j === 0 || i === 0 ? '4c5c64' : (i & 1) ? '0c1418' : '2c3840', 128); },
    crack(d) { G.crack(d, '0c1418'); },
    puddle(d) { blob(d, 1, 0.8, 91, (x, y, e) => { if (e < 0.1) s.shade(x, y, 0.7, '102030'); else s.set(x, y, e < 0.17 ? '3c6c74' : e < 0.45 ? '163840' : '12303a', 128); }); },
    // The pump-square mosaic: a ring of waves with a fish in the middle.
    rose(d) {
      const cx = X(d.x), cz = Z(d.z), R = d.r * KX, Q = d.r * KZ;
      for (let j = -Q; j <= Q; j++) for (let i = -R; i <= R; i++) {
        const e = Math.hypot(i / R, j / Q), a = Math.atan2(j / Q, i / R); if (e > 1) continue;
        const ring = Math.floor(e * 8), f = (e * 8) % 1, wave = Math.sin(a * 14 + e * 30) > 0.3;
        let c = ring === 7 ? (f > 0.7 ? '1c2430' : '8c949c') : ring === 6 ? (wave ? '2c7c84' : '1c4c58') : ring === 5 ? '8c949c' : ring >= 2 ? ((Math.floor(a * 4 + 9.5) + ring) & 1 ? '3c5c6c' : '4c6c7c') : 'c8b880';
        if (f > 0.9 && ring < 6) c = '1c2430';
        if (h2(i, j, 108) > 0.97) c = '1c3c24';
        s.set(cx + i, cz + j, c);
      }
      const fish = ['..kkkk....k', '.kwwwwk..kk', 'kwbwwwwkkwk', '.kwwwwk..kk', '..kkkk....k'];
      fish.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = { k: '1c2430', w: 'e8e0c8', b: '1c2430' }[r[i]]; if (c) for (let q = 0; q < 2; q++) s.set(cx - 11 + i * 2 + q, cz - 5 + j * 2, c), s.set(cx - 11 + i * 2 + q, cz - 4 + j * 2, c); } });
    },
  };
  const order = ['crack', 'algae', 'rose', 'tidemark', 'drain', 'puddle', 'sheen', 'ripple', 'flotsam'];
  for (const t of order) for (const d of zone.ground.decals) if (d.t === t) decal[t](d);
  return s;
}
