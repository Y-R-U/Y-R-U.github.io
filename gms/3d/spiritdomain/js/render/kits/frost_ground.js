import { h2 } from '../../sim/rng.js';
import { vnoise, bayer } from '../px.js';
import { FLOORS } from './ashfall_tiles.js';
import { groundBase } from './kit_walls.js';

// Frozen station floor: frost-split tiles, snow in the corners, black ice (alpha 128) on the roads and the track bed.
export function paintGround(zone, KX, KZ) {
  const G = groundBase(zone, KX, KZ), { s, W, X, Z, each, slab, blob } = G;
  const ICE = 128;
  const snowy = (x, y, k) => vnoise(x / 9, y / 7, k) + vnoise(x / 3, y / 3, k + 1) * 0.18 > 0.86;
  const paint = {
    ballast: (x, y) => { const k = h2(x >> 1, y >> 1, 3), n = vnoise(x / 18, y / 14, 4); s.set(x, y, n > 0.78 ? (k > 0.5 ? '8c9cb0' : '74849c') : k > 0.8 ? '4c4c54' : k > 0.4 ? '34343c' : '2a2a32'); },
    pave: (x, y) => { const c = slab(x, y, 24, 16, ['181c28', '5c6474', '4c5464', '465060', '545c6c', '4a5262'], 21, 0.95); s.set(x, y, snowy(x, y, 22) ? (h2(x, y, 23) > 0.2 ? 'a8b4c8' : '8c9cb4') : c); },
    // The concourse: cream and terracotta tiles, frost-split
    concourse: (x, y) => { const i = Math.floor(x / 12), j = Math.floor(y / 10), lx = x % 12, ly = y % 10, o = (i + j) & 1; let c = lx === 11 || ly === 9 ? '2c2830' : ly === 0 || lx === 0 ? (o ? 'b0a490' : '84564a') : o ? '948a7c' : '6a4038'; if (h2(i, j, 24) > 0.86) c = o ? '8c8070' : '5c3428'; if (vnoise(x / 7, y / 6, 25) + vnoise(x / 2.5, y / 2, 26) * 0.2 > 0.92) c = 'b8c4d4'; s.set(x, y, c); },
    platform: (x, y) => { const c = slab(x, y, 32, 12, ['1c1c24', '6c6c74', '5c5c66', '646470', '585862'], 26, 0.99); s.set(x, y, snowy(x, y, 27) ? 'aab6c8' : c); },
    track: (x, y) => { const ly = y % 41, lx = x % 10; let c = (h2(x >> 1, y >> 1, 28) > 0.5 ? '2c2c34' : '24242c'); if (lx < 4) c = h2(x >> 3, 1, 29) > 0.5 ? '3c3028' : '342a24'; if (ly === 10 || ly === 30) c = '8c94a8'; if (ly === 11 || ly === 31) c = '3c404c'; s.set(x, y, c); if (vnoise(x / 11, y / 6, 30) > 0.78) s.set(x, y, '8c98ac'); },
    alley: (x, y) => s.set(x, y, snowy(x, y, 31) ? '9ca8bc' : slab(x, y, 10, 7, ['101418', '3c4048', '30343c', '343840'], 27)),
    yard: (x, y) => { paint.ballast(x, y); if (vnoise(x / 14, y / 10, 29) > 0.66) s.set(x, y, '9caabc'); },
    road: (x, y) => {
      const n = vnoise(x / 30, y / 22, 41), k = h2(x >> 1, y >> 1, 42), sn = vnoise(x / 16, y / 9, 44);
      if (sn > 0.8) { s.set(x, y, sn > 0.86 ? '9ca8bc' : '6c7c94'); return; }
      s.set(x, y, k > 0.985 ? '3c4c60' : k < 0.03 ? '2c3444' : n > 0.6 ? '1c2230' : n > 0.3 ? '1a1f2c' : '171c28');
    },
  };
  for (const r of zone.ground.rects) {
    if (r.t.startsWith('floor.')) { G.floor(r, FLOORS, '0c1020'); each(r, (x, y) => { if (vnoise(x / 6, y / 5, 52) > 0.72) s.blend(x, y, 'b8c4d8', 0.35); }); continue; }
    each(r, (x, y) => (paint[r.t] || paint.ballast)(x, y));
  }
  const roads = zone.ground.rects.filter((r) => r.t === 'road');
  const onRoad = (px, pz) => roads.some((r) => px >= X(r.x0) && px < X(r.x1) && pz >= Z(r.z0) && pz < Z(r.z1));
  for (const r of roads) {
    const x0 = Math.max(0, X(r.x0)), x1 = Math.min(W, X(r.x1)), z0 = Math.max(0, Z(r.z0)), z1 = Math.min(G.H, Z(r.z1));
    const kerb = (x, y, i, front) => { if (onRoad(x, y)) return; s.set(x, y, front ? (i === 0 ? 'e8eef8' : i < 3 ? '8c94a4' : i < 5 ? '4c5464' : '101420') : i < 3 ? '9ca4b4' : '5c6474'); };
    if (r.dir === 'x') for (let x = x0; x < x1; x++) { for (let i = 0; i < 6; i++) kerb(x, z0 - 5 + i, i, true); for (let i = 0; i < 4; i++) kerb(x, z1 + i, i, false); }
    else for (let y = z0; y < z1; y++) for (let i = 0; i < 4; i++) { kerb(x0 - 4 + i, y, 3 - i, false); kerb(x1 + i, y, i, false); }
    for (let x = x0; x < x1; x++) for (const [y0, dy] of [[z0, 1], [z1 - 1, -1]]) { const k = Math.floor(vnoise(x / 6, y0, 62) * 7) - 1; for (let i = 0; i < k; i++) s.set(x, y0 + i * dy, i === k - 1 ? '5c6c84' : '8c9cb0'); }
    // ruts in the snow where the last cars went
    if (r.dir === 'x') for (const f of [0.3, 0.7]) { const m = Math.round(z0 + (z1 - z0) * f); for (let x = x0; x < x1; x++) for (let k = -1; k < 2; k++) if (vnoise(x / 13, m, 61) > 0.25) s.set(x, m + k, k ? '2c3444' : '1c2230', ICE); }
  }
  const decal = {
    crack(d) { G.crack(d, '0c1020'); const x = X(d.x), y = Z(d.z); for (let i = 0; i < d.r * 8; i++) s.blend(x + Math.round(Math.cos(i) * i * 0.4), y + Math.round(Math.sin(i * 1.7) * 2), 'e8f0fc', 0.5); },
    snow(d) { blob(d, 1.3, 0.8, 101, (x, y, e) => { if (G.wet(x, y)) return; if (e > 0.4) s.set(x, y, h2(x, y, 102) > 0.94 ? 'c8d4e4' : 'a4b0c4'); else if (e > 0.18) s.blend(x, y, '8c9cb4', 0.7); else if (e * 4 > bayer(x, y)) s.blend(x, y, '7c8ca4', 0.4); }); },
    ice(d) { blob(d, 1.4, 0.7, 103, (x, y, e) => { if (e > 0.12) s.set(x, y, e < 0.2 ? '6c8cb0' : vnoise(x / 4, y / 3, 104) > 0.7 ? '3c5c80' : '1c2c44', ICE); }); },
    grit(d) { blob(d, 1.2, 0.8, 105, (x, y, e) => { if (h2(x, y, 106) > 0.9 - e * 0.2) s.set(x, y, h2(x, y, 107) > 0.5 ? '8c6c4c' : '5c4c3c'); }); },
    // platform edge: a yellow line on the slab, a dark lip down to the track
    edge(d) { const x0 = X(d.x0), x1 = X(d.x1), y = Z(d.z); for (let x = x0; x < x1; x++) { if (d.up) { s.set(x, y, '6c6c74'); s.set(x, y + 1, 'e8c838'); s.set(x, y + 2, 'e8c838'); s.set(x, y - 1, '0c0c10'); } else { s.set(x, y - 1, '0c0c10'); s.set(x, y - 2, '8c8c94'); s.set(x, y - 3, 'e8c838'); s.set(x, y - 4, 'e8c838'); } } },
    // brass compass rose let into the concourse floor
    compass(d) {
      const cx = X(d.x), cz = Z(d.z), R = d.r * KX, Q = d.r * KZ;
      for (let j = -Q; j <= Q; j++) for (let i = -R; i <= R; i++) {
        const e = Math.hypot(i / R, j / Q), a = Math.atan2(j / Q, i / R); if (e > 1) continue;
        const star = Math.abs(Math.cos(a * 2)) ** 6 > e * 1.1 || Math.abs(Math.cos(a * 2 + 0.785)) ** 8 > e * 1.6;
        let c = e > 0.92 ? '6c5428' : e > 0.86 ? 'c8a050' : star ? (Math.sin(a * 4) > 0 ? 'e8c870' : 'a07838') : e > 0.5 && e < 0.56 ? 'c8a050' : '2c2c3c';
        if (h2(i, j, 108) > 0.96) c = 'd8e4f4';
        s.set(cx + i, cz + j, c);
      }
      for (let i = 0; i < R; i++) { s.set(cx + Math.round(i * 0.6), cz + Math.round(i * 0.2), '0c0c14'); s.set(cx - Math.round(i * 0.3), cz + Math.round(i * 0.45), '0c0c14'); }
    },
  };
  const order = ['crack', 'grit', 'snow', 'ice', 'edge', 'compass'];
  for (const t of order) for (const d of zone.ground.decals) if (d.t === t) decal[t](d);
  return s;
}
