import { h2 } from '../../sim/rng.js';
import { vnoise, bayer } from '../px.js';
import { FLOORS } from './ashfall_tiles.js';
import { groundBase } from './kit_walls.js';

// The financial district's floor: granite plaza ruled like a ledger, drifts of paper, fissures where towers tore loose.
export function paintGround(zone, KX, KZ) {
  const G = groundBase(zone, KX, KZ), { s, W, X, Z, each, slab, blob } = G;
  const paint = {
    base: (x, y) => { const n = vnoise(x / 16, y / 12, 951), k = h2(x >> 1, y >> 1, 952); s.set(x, y, n > 0.7 ? (k > 0.6 ? '2c3430' : '262e2a') : k > 0.9 ? '28302c' : k > 0.4 ? '1e2622' : '1a201e'); },
    pave: (x, y) => s.set(x, y, slab(x, y, 24, 16, ['0c1210', '4c5852', '3e4a44', '44504a', '485450', '404c46'], 953, 0.95)),
    // the plaza: polished granite, a brass rule every ninth slab like the lines of a ledger
    plaza: (x, y) => { const i = Math.floor(x / 24), j = Math.floor(y / 19), lx = x % 24, ly = y % 19, v = h2(i, j, 954); let c = v > 0.7 ? '3c4844' : v > 0.35 ? '343e3a' : '2e3834'; if (lx === 23 || ly === 18) c = '141c1a'; else if (ly === 0 || lx === 0) c = '4c5854'; if (j % 4 === 0 && ly === 9) c = '7c6c3c'; if (h2(x, y, 955) > 0.985) c = '6c7874'; s.set(x, y, c); },
    atrium: (x, y) => { const i = Math.floor(x / 32), j = Math.floor(y / 26), lx = x % 32, ly = y % 26, o = (i + j) & 1; let c = o ? '343c38' : '2c3430'; if (lx === 31 || ly === 25) c = '141a18'; const n = vnoise(x / 5, y / 5, 956); if (n > 0.8) c = o ? '3c4440' : '343c38'; s.set(x, y, c); },
    alley: (x, y) => s.set(x, y, slab(x, y, 10, 7, ['0c1210', '2c3430', '262e2a', '2a322e'], 957)),
    yard: (x, y) => { paint.base(x, y); if (vnoise(x / 9, y / 7, 958) > 0.62) s.set(x, y, h2(x, y, 959) > 0.5 ? '3c4440' : '343c38'); },
    road: (x, y) => { const n = vnoise(x / 30, y / 22, 960), k = h2(x >> 1, y >> 1, 961); s.set(x, y, k > 0.985 ? '2c3834' : k < 0.03 ? '242c28' : n > 0.6 ? '1a2220' : n > 0.3 ? '161e1c' : '141a18'); },
  };
  for (const r of zone.ground.rects) {
    if (r.t.startsWith('floor.')) { G.floor(r, FLOORS, '06100c'); continue; }
    each(r, (x, y) => (paint[r.t] || paint.base)(x, y));
  }
  const roads = zone.ground.rects.filter((r) => r.t === 'road');
  const onRoad = (px, pz) => roads.some((r) => px >= X(r.x0) && px < X(r.x1) && pz >= Z(r.z0) && pz < Z(r.z1));
  for (const r of roads) {
    const x0 = Math.max(0, X(r.x0)), x1 = Math.min(W, X(r.x1)), z0 = Math.max(0, Z(r.z0)), z1 = Math.min(G.H, Z(r.z1));
    const kerb = (x, y, i, front) => { if (onRoad(x, y)) return; s.set(x, y, front ? (i === 0 ? '9ca8a0' : i < 3 ? '5c6862' : i < 5 ? '303a36' : '0c1210') : i < 3 ? '6c7872' : '3c4842'); };
    if (r.dir === 'x') for (let x = x0; x < x1; x++) { for (let i = 0; i < 6; i++) kerb(x, z0 - 5 + i, i, true); for (let i = 0; i < 4; i++) kerb(x, z1 + i, i, false); }
    else for (let y = z0; y < z1; y++) for (let i = 0; i < 4; i++) { kerb(x0 - 4 + i, y, 3 - i, false); kerb(x1 + i, y, i, false); }
    // a red bus lane and arrows that point back the way you came
    if (r.dir === 'x') { const m = (z0 + z1) >> 1; for (let x = x0; x < x1; x++) { if ((x >> 3) & 1) s.set(x, m, '8c9c94'); if (x % 120 < 14) { const a = x % 120; if (a < 10) s.set(x, m - 6, '8c9c94'); if (a < 3) { s.set(x, m - 7, '8c9c94'); s.set(x, m - 5, '8c9c94'); } } } }
  }
  const decal = {
    crack(d) { G.crack(d, '06100c'); },
    // loose sheets, each a few pixels, thicker towards the middle of the drift
    paper(d) { const n = Math.round(d.r * d.r * 7); for (let i = 0; i < n; i++) { const a = h2(i, d.x * 7 | 0, 971) * 6.28, r = Math.sqrt(h2(i, d.z * 7 | 0, 972)) * d.r, x = X(d.x + Math.cos(a) * r), y = Z(d.z + Math.sin(a) * r * 0.8), w = 2 + (h2(i, 3, 973) * 3 | 0), c = h2(i, 4, 973) > 0.6 ? '9c9c90' : '7c7e74'; s.rect(x, y, w, 2, c); s.set(x, y + 2, '1a201e'); if (h2(i, 5, 973) > 0.7) s.rect(x + 1, y, w - 1, 1, 'b8b8a8'); } },
    // a fissure where a tower tore its footing out of the street
    rift(d) { let x = X(d.x0), y = Z(d.z0); const x1 = X(d.x1), y1 = Z(d.z1), n = Math.hypot(x1 - x, y1 - y); for (let i = 0; i < n; i++) { const f = i / n, w = 2 + Math.round(Math.sin(f * Math.PI) * d.w * KX * (0.7 + 0.3 * vnoise(i / 6, 0, 975))), cx = x + (x1 - x) * f + Math.sin(i / 7) * 3, cy = y + (y1 - y) * f; for (let k = -w; k <= w; k++) { const a = Math.abs(k) / w; s.set(cx + k * 0.2, cy + k * 0.9, a > 0.8 ? '3c4440' : a > 0.6 ? '0c1210' : '020404'); } } },
    // the seal under the anchor: a coin ringed with ledger rules
    seal(d) {
      const cx = X(d.x), cz = Z(d.z), R = d.r * KX, Q = d.r * KZ;
      for (let j = -Q; j <= Q; j++) for (let i = -R; i <= R; i++) {
        const e = Math.hypot(i / R, j / Q), a = Math.atan2(j / Q, i / R); if (e > 1) continue;
        let c = e > 0.94 ? '7c6c3c' : e > 0.9 ? '2c3430' : e > 0.86 ? '8c7c48' : (Math.floor(e * 14) & 1) && e > 0.5 ? '3c4844' : '343e3a';
        if (e < 0.5 && Math.abs(Math.sin(a * 6)) < 0.06) c = '6c5c34';
        if (e < 0.18) c = '8c7c48';
        s.set(cx + i, cz + j, c);
      }
    },
  };
  const order = ['crack', 'rift', 'paper', 'seal'];
  for (const t of order) for (const d of zone.ground.decals) if (d.t === t) decal[t](d);
  for (let y = 0; y < G.H; y++) for (let x = 0; x < W; x++) if (bayer(x, y) < 0.05 && vnoise(x / 18, y / 14, 976) > 0.72) s.shade(x, y, 0.85);
  return s;
}
