import { h2 } from '../../sim/rng.js';
import { vnoise, bayer } from '../px.js';
import { FLOORS } from './ashfall_tiles.js';
import { groundBase } from './drowned_walls.js';

// Tarmac split by roots, moss in every joint, lawns gone to seed. Roots are painted, the big ones are also props.
export function paintGround(zone, KX, KZ) {
  const G = groundBase(zone, KX, KZ), { s, W, X, Z, each, slab, blob } = G;
  const FL = { ...FLOORS, soil: (t) => { t.rect(0, 0, 32, 32, '2c2018'); for (let k = 0; k < 60; k++) t.set(h2(k, 1, 74) * 32, h2(k, 2, 74) * 32, ['3c2c20', '1c140c', '4c3828'][k % 3]); } };
  const moss = (x, y, c) => (vnoise(x / 7, y / 5, 9) > 0.58 ? (vnoise(x / 2, y / 2, 10) > 0.5 ? '4c6c24' : '3c5c20') : c);
  const paint = {
    earth: (x, y) => { const n = vnoise(x / 24, y / 18, 3) + vnoise(x / 8, y / 6, 4) * 0.4; s.set(x, y, h2(x >> 1, y, 5) > 0.985 ? '6c7c34' : n > 0.95 ? '3c3420' : n > 0.6 ? '2c2a1a' : '24241a'); },
    pave: (x, y) => { const c = slab(x, y, 24, 16, ['1c2410', '6c6c58', '54544a', '4c4c42', '5c5c50', '50504a'], 21, 0.93); s.set(x, y, c === '1c2410' ? (h2(x, y, 22) > 0.4 ? '3c6024' : '2c4c1c') : moss(x, y, c)); },
    square: (x, y) => s.set(x, y, moss(x, y, slab(x, y, 16, 12, ['2c3018', '8c8468', '6c6854', '646050', '747058', '6c6450'], 25))),
    gravel: (x, y) => { const k = h2(x, y, 26); s.set(x, y, k > 0.8 ? '8c8470' : k > 0.5 ? '6c6858' : k > 0.2 ? '5c5848' : '4c4838'); if (vnoise(x / 10, y / 8, 27) > 0.66) s.set(x, y, moss(x, y, '3c5c20')); },
    lawn: (x, y) => { const n = vnoise(x / 18, y / 12, 13) + vnoise(x / 6, y / 4, 14) * 0.5; const b = h2(x >> 1, y >> 1, 15); s.set(x, y, b > 0.95 && (y & 1) ? 'b8b050' : b < 0.04 ? '1c2c10' : n > 0.98 ? '7c8c3c' : n > 0.6 ? '5c742c' : n > 0.4 ? '4c6424' : '3c5020'); },
    alley: (x, y) => s.set(x, y, moss(x, y, slab(x, y, 10, 7, ['1c2010', '5c5c4c', '4c4c40', '545448'], 27))),
    road: (x, y) => { const n = vnoise(x / 30, y / 22, 41), k = h2(x >> 1, y >> 1, 42); s.set(x, y, k > 0.985 ? '5c5c50' : k < 0.02 ? '2c2c24' : n > 0.66 ? '44443a' : n > 0.34 ? '3c3c34' : '38382f'); },
  };
  for (const r of zone.ground.rects) {
    if (r.t.startsWith('floor.')) { G.floor(r, FL, '1c2410'); each(r, (x, y) => { if (vnoise(x / 6, y / 5, 52) > 0.62) s.set(x, y, moss(x, y, '3c5c20')); }); continue; }
    if (r.t === 'lawn') { each(r, (x, y, lx, ly, w, h) => { const e = Math.min(lx, w - lx, ly * 1.3, (h - ly) * 1.3) / 18, n = e - vnoise(x / 8, y / 6, 17) * 0.8; if (n > 0) paint.lawn(x, y); else if (n > -0.12) s.set(x, y, '2c2a1a'); }); continue; }
    each(r, (x, y) => (paint[r.t] || paint.earth)(x, y));
  }
  const roads = zone.ground.rects.filter((r) => r.t === 'road');
  const onRoad = (px, pz) => roads.some((r) => px >= X(r.x0) && px < X(r.x1) && pz >= Z(r.z0) && pz < Z(r.z1));
  for (const r of roads) {
    const x0 = Math.max(0, X(r.x0)), x1 = Math.min(W, X(r.x1)), z0 = Math.max(0, Z(r.z0)), z1 = Math.min(G.H, Z(r.z1));
    const kerb = (x, y, i, front) => { if (onRoad(x, y)) return; if (vnoise(x / 6, y / 6, 33) > 0.7) { s.set(x, y, i & 1 ? '3c5c20' : '2c4c1c'); return; } s.set(x, y, front ? (i === 0 ? 'b8b49c' : i < 3 ? '9c9884' : i < 5 ? '6c6858' : '24241a') : i < 3 ? 'a8a490' : '6c6858'); };
    if (r.dir === 'x') for (let x = x0; x < x1; x++) { for (let i = 0; i < 6; i++) kerb(x, z0 - 5 + i, i, true); for (let i = 0; i < 4; i++) kerb(x, z1 + i, i, false); }
    else for (let y = z0; y < z1; y++) for (let i = 0; i < 4; i++) { kerb(x0 - 4 + i, y, 3 - i, false); kerb(x1 + i, y, i, false); }
    const worn = (x, y) => vnoise(x / 9, y / 7, 61) > 0.45;
    if (r.dir === 'x') { const m = (z0 + z1) >> 1; for (let x = x0; x < x1; x++) if (!roads.some((q) => q !== r && x >= X(q.x0) - 8 && x < X(q.x1) + 8) && x % 40 < 22) for (let k = -1; k < 2; k++) if (worn(x, m + k)) s.set(x, m + k, k < 0 ? 'e8d888' : 'c8b870'); }
    else { const m = (x0 + x1) >> 1; for (let y = z0; y < z1; y++) if (!roads.some((q) => q !== r && y >= Z(q.z0) - 6 && y < Z(q.z1) + 6) && y % 30 < 16) for (let k = -1; k < 2; k++) if (worn(m + k, y)) s.set(m + k, y, k < 0 ? 'e8d888' : 'c8b870'); }
  }
  const decal = {
    crack(d) { G.crack(d, '141808'); },
    // A root under the surface: a lifted ridge of broken tarmac with bark showing along the split.
    roots(d) {
      let x = X(d.x), y = Z(d.z), a = d.a ?? h2(x, y, 1) * 6.28; const n = d.r * KX;
      for (let i = 0; i < n; i++) {
        a += (h2(i, x, 3) - 0.5) * 0.5; x += Math.cos(a); y += Math.sin(a) * 0.8; const w = Math.max(1, Math.round((1 - i / n) * (d.w || 3)));
        for (let k = -w - 2; k <= w + 2; k++) { const px = Math.round(x - Math.sin(a) * k), py = Math.round(y + Math.cos(a) * k * 0.8); if (Math.abs(k) <= w) s.set(px, py, k === -w ? '7c6040' : k < 0 ? '5c4430' : '3c2c20'); else if (Math.abs(k) === w + 1) s.shade(px, py, k < 0 ? 1.25 : 0.5, '141808'); else if (h2(px, py, 4) > 0.6) s.set(px, py, '2c4c1c'); }
        if (h2(i, x, 5) > 0.92) decal.roots({ x: (x / KX) - zone.size.w / 2, z: (y / KZ) - zone.size.d / 2, r: d.r * 0.35, w: Math.max(1, w - 1), a: a + (h2(i, 1, 6) > 0.5 ? 1 : -1) });
      }
    },
    moss(d) { blob(d, 1.2, 0.8, 101, (x, y, e) => { if (e > 0.45) s.set(x, y, vnoise(x / 2, y / 2, 102) > 0.5 ? '4c6c24' : '3c5c20'); else if (e > 0.2) s.blend(x, y, '3c5c20', 0.6); else if (e * 3 > bayer(x, y)) s.blend(x, y, '2c4c1c', 0.45); }); },
    leaves(d) { blob(d, 1.2, 0.8, 103, (x, y, e) => { const k = h2(x, y, 104); if (k > 0.82 - e * 0.25) s.set(x, y, ['c8883c', 'a8682c', 'e0a848', '8c5c28', '6c7c2c'][Math.floor(k * 89) % 5]); }); },
    spores(d) { blob(d, 1, 0.8, 105, (x, y, e) => { if (h2(x, y, 106) > 0.9 - e * 0.15) s.set(x, y, e > 0.4 ? 'f0f0a0' : 'c8d070'); }); },
    ring(d) { const cx = X(d.x), cz = Z(d.z), R = d.r * KX; for (let a = 0; a < 6.283; a += 0.9 / R) { const x = Math.round(cx + Math.cos(a) * R), y = Math.round(cz + Math.sin(a) * R * 0.8); s.set(x, y, 'e8dcc0'); s.set(x + 1, y, 'c8bca0'); s.set(x, y + 1, '5c5040'); s.set(x - 1, y - 1, '84ffc8'); } blob({ x: d.x, z: d.z, r: d.r * 0.9 }, 1, 0.8, 107, (x, y, e) => { if (e < 0.3) s.blend(x, y, '6c8c34', 0.4); }); },
    puddle(d) { blob(d, 1, 0.8, 91, (x, y, e) => { if (e < 0.1) s.shade(x, y, 0.7, '141c08'); else s.set(x, y, e < 0.17 ? '5c6c3c' : e < 0.45 ? '28341c' : '24301a', 128); }); },
    bed(d) { const x0 = X(d.x0), x1 = X(d.x1), z0 = Z(d.z0), z1 = Z(d.z1); for (let y = z0; y < z1; y++) for (let x = x0; x < x1; x++) { const e = Math.min(x - x0, x1 - 1 - x, y - z0, z1 - 1 - y); s.set(x, y, e === 0 ? '8c8470' : e === 1 ? '5c5848' : h2(x >> 1, y, 108) > 0.7 ? '3c2c20' : '2c2018'); } },
  };
  const order = ['crack', 'bed', 'moss', 'roots', 'ring', 'puddle', 'leaves', 'spores'];
  for (const t of order) for (const d of zone.ground.decals) if (d.t === t) decal[t](d);
  return s;
}
