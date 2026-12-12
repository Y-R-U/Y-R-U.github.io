import { h2 } from '../../sim/rng.js';
import { vnoise, bayer } from '../px.js';
import { FLOORS } from './ashfall_tiles.js';
import { FLOORS_N } from './neon_tiles.js';
import { groundBase } from './drowned_walls.js';

// Black wet streets. Puddles (alpha 128) are where the signs show twice.
export function paintGround(zone, KX, KZ) {
  const G = groundBase(zone, KX, KZ), { s, W, X, Z, each, slab, blob } = G, FL = { ...FLOORS, ...FLOORS_N };
  const paint = {
    lot: (x, y) => { const n = vnoise(x / 24, y / 18, 3) + vnoise(x / 8, y / 6, 4) * 0.4; s.set(x, y, h2(x >> 1, y, 5) > 0.985 ? '2c2438' : n > 0.95 ? '1a1620' : n > 0.6 ? '15121a' : '110e16'); },
    pave: (x, y) => { const c = slab(x, y, 16, 16, ['08060c', '2c2438', '1f1a28', '1c1724', '231d2e', '1a1622'], 21, 0.96); s.set(x, y, h2(x, y, 22) > 0.993 ? 'c8a0ff' : c); },
    // The square was the club's outdoor floor: black and violet chequer, scuffed.
    square: (x, y) => { const i = Math.floor(x / 16), j = Math.floor(y / 13), lx = x % 16, ly = y % 13, o = (i + j) & 1, sc = vnoise(x / 9, y / 7, 24) > 0.68; s.set(x, y, lx === 15 || ly === 12 ? '06040a' : ly === 0 ? (o ? '3c2c50' : '2c2438') : sc ? '1c1824' : o ? '2c1c3c' : '141018'); if (h2(x, y, 23) > 0.995) s.set(x, y, 'ff9ce8'); },
    alley: (x, y) => s.set(x, y, slab(x, y, 10, 7, ['06040a', '1f1a24', '16121c', '1a1620'], 27)),
    road: (x, y) => { const n = vnoise(x / 30, y / 22, 41), k = h2(x >> 1, y >> 1, 42); s.set(x, y, k > 0.985 ? '2c2838' : k < 0.02 ? '0a080e' : n > 0.66 ? '18141f' : n > 0.34 ? '15121b' : '121018'); },
    carpark: (x, y) => paint.road(x, y),
  };
  for (const r of zone.ground.rects) {
    if (r.t.startsWith('floor.')) { G.floor(r, FL, '06020a'); continue; }
    each(r, (x, y) => (paint[r.t] || paint.lot)(x, y));
  }
  const roads = zone.ground.rects.filter((r) => r.t === 'road');
  const onRoad = (px, pz) => roads.some((r) => px >= X(r.x0) && px < X(r.x1) && pz >= Z(r.z0) && pz < Z(r.z1));
  for (const r of roads) {
    const x0 = Math.max(0, X(r.x0)), x1 = Math.min(W, X(r.x1)), z0 = Math.max(0, Z(r.z0)), z1 = Math.min(G.H, Z(r.z1));
    const kerb = (x, y, i, front) => { if (onRoad(x, y)) return; s.set(x, y, front ? (i === 0 ? '6c6480' : i < 3 ? '4c4460' : i < 5 ? '2c2438' : '06040a') : i < 3 ? '4c4460' : '2c2438'); };
    if (r.dir === 'x') for (let x = x0; x < x1; x++) { for (let i = 0; i < 6; i++) kerb(x, z0 - 5 + i, i, true); for (let i = 0; i < 4; i++) kerb(x, z1 + i, i, false); }
    else for (let y = z0; y < z1; y++) for (let i = 0; i < 4; i++) { kerb(x0 - 4 + i, y, 3 - i, false); kerb(x1 + i, y, i, false); }
    // Gutters run with rain along the kerbs.
    if (r.dir === 'x') for (let x = x0; x < x1; x++) for (let k = 0; k < 3; k++) { if (vnoise(x / 14, k, 63) > 0.35) s.set(x, z0 + 1 + k, '1c1830', 128); if (vnoise(x / 14, k + 9, 64) > 0.45) s.set(x, z1 - 2 - k, '1c1830', 128); }
    const worn = (x, y) => vnoise(x / 9, y / 7, 61) > 0.3;
    if (r.dir === 'x') { const m = (z0 + z1) >> 1; for (let x = x0; x < x1; x++) if (!roads.some((q) => q !== r && x >= X(q.x0) - 8 && x < X(q.x1) + 8) && x % 40 < 22) for (let k = -1; k < 2; k++) if (worn(x, m + k)) s.set(x, m + k, k < 0 ? 'e85cc8' : 'b8449c'); }
    else { const m = (x0 + x1) >> 1; for (let y = z0; y < z1; y++) if (!roads.some((q) => q !== r && y >= Z(q.z0) - 6 && y < Z(q.z1) + 6) && y % 30 < 16) for (let k = -1; k < 2; k++) if (worn(m + k, y)) s.set(m + k, y, k < 0 ? '5ce0f0' : '3cb0c8'); }
  }
  const decal = {
    crack(d) { G.crack(d, '000000'); },
    puddle(d) { blob(d, 1.2, 0.8, 91, (x, y, e) => { if (e < 0.08) s.shade(x, y, 0.6, '06020a'); else s.set(x, y, e < 0.16 ? '2c2448' : e < 0.45 ? '120e20' : '0e0a1a', 128); }); },
    glitter(d) { blob(d, 1, 0.8, 93, (x, y, e) => { if (G.wet(x, y)) return; const k = h2(x, y, 94); if (k > 0.982 - e * 0.04) s.set(x, y, ['ff9ce8', '9cf8ff', 'f0e070', 'c8a0ff'][Math.floor(k * 97) % 4]); }); },
    flyers(d) { for (let n = 0; n < 3; n++) { const x = X(d.x) + Math.round((h2(n, d.x * 7, 95) - 0.5) * d.r * 30), y = Z(d.z) + Math.round((h2(n, d.z * 7, 96) - 0.5) * d.r * 22), c = ['8c8098', 'a05c90', '5c8c9c'][n % 3]; for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) if (!((i + j * 2 + n) % 7 === 0)) s.set(x + i + (j >> 1), y + j, j === 1 && i > 0 && i < 4 ? '2c1c38' : c); } },
    butts(d) { blob(d, 1, 0.8, 97, (x, y, e) => { if (h2(x, y, 98) > 0.97) { s.set(x, y, 'e8dcc8'); s.set(x + 1, y, 'c87040'); } }); },
    runner(d) { const x0 = X(d.x - d.w / 2), x1 = X(d.x + d.w / 2), z0 = Z(d.z0), z1 = Z(d.z1); for (let y = z0; y < z1; y++) for (let x = x0; x < x1; x++) { const e = Math.min(x - x0, x1 - 1 - x); if (vnoise(x / 5, y / 4, 99) < 0.2 && y > z1 - 20) continue; s.set(x, y, e === 0 ? '6c5428' : e === 1 ? 'b89040' : (y & 3) === 0 ? '4c0818' : '5c0c1c'); } },
    zebra(d) { const x0 = X(d.x - d.w / 2), x1 = X(d.x + d.w / 2), z0 = Z(d.z - d.d / 2), z1 = Z(d.z + d.d / 2); for (let y = z0; y < z1; y++) for (let x = x0; x < x1; x++) if (((y - z0) % 14) < 7 && vnoise(x / 6, y / 5, 81) > 0.3) s.set(x, y, (y - z0) % 14 === 0 ? 'b8609c' : '7c3470'); },
    bays(d) { const x0 = X(d.x0), x1 = X(d.x1), z0 = Z(d.z0), z1 = Z(d.z1); for (let x = x0; x < x1; x++) { if (vnoise(x / 8, 1, 101) > 0.3) { s.set(x, z0, 'd8d0e0'); s.set(x, z1, 'd8d0e0'); } if ((x - x0) % 40 === 0) for (let y = z0; y < z0 + (z1 - z0) * 0.42; y++) if (vnoise(x, y / 6, 102) > 0.25) { s.set(x, y, 'd8d0e0'); s.set(x + 1, y, 'a8a0b8'); } if ((x - x0) % 40 === 0) for (let y = z1 - (z1 - z0) * 0.42; y < z1; y++) if (vnoise(x, y / 6, 103) > 0.25) { s.set(x, y, 'd8d0e0'); s.set(x + 1, y, 'a8a0b8'); } } },
    // Chalk round where someone fell. The district never cleaned up.
    outline(d) { const cx = X(d.x), cy = Z(d.z), pts = [[0, -9], [4, -8], [5, -4], [11, -6], [12, -4], [6, 0], [6, 8], [10, 15], [7, 16], [2, 9], [-2, 16], [-5, 15], [-3, 7], [-4, 0], [-11, -2], [-10, -5], [-5, -4], [-4, -8]]; for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]; const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay)); for (let k = 0; k <= n; k++) if (bayer(k, i) > 0.15) s.set(cx + Math.round(ax + (bx - ax) * k / n), cy + Math.round((ay + (by - ay) * k / n) * 0.8), 'c8c0d8'); } },
    skid(d) { for (let k = 0; k < 2; k++) for (let i = 0; i < d.r * KX; i++) { const x = X(d.x) + i, y = Z(d.z) + k * 6 + Math.round(Math.sin(i / 14) * 3); if (vnoise(i / 5, k, 104) > 0.3) { s.shade(x, y, 0.55, '000000'); s.shade(x, y + 1, 0.6, '000000'); } } },
  };
  const order = ['crack', 'bays', 'zebra', 'runner', 'skid', 'outline', 'puddle', 'glitter', 'flyers', 'butts'];
  for (const t of order) for (const d of zone.ground.decals) if (d.t === t) decal[t](d);
  return s;
}
