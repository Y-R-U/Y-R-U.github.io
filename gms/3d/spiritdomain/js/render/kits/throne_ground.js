import { h2 } from '../../sim/rng.js';
import { vnoise, bayer } from '../px.js';
import { FLOORS } from './ashfall_tiles.js';
import { groundBase } from './kit_walls.js';

// Black flags laced with gold, and patches of the nine cities' floors folded in with gold-filled seams.
export function paintGround(zone, KX, KZ) {
  const G = groundBase(zone, KX, KZ), { s, W, X, Z, each, slab, blob } = G;
  const paint = {
    base: (x, y) => { const n = vnoise(x / 14, y / 10, 1051), k = h2(x >> 1, y >> 1, 1052); s.set(x, y, n > 0.7 ? (k > 0.5 ? '1c1418' : '181216') : k > 0.92 ? '1c161a' : k > 0.4 ? '120e10' : '0e0a0c'); },
    pave: (x, y) => s.set(x, y, slab(x, y, 24, 16, ['060406', '2c242a', '221c22', '262026', '2a2228', '1e181e'], 1053, 0.95)),
    // the throne room: polished black marble, gold inlay lines running to the dais
    hall: (x, y) => { const i = Math.floor(x / 26), j = Math.floor(y / 21), lx = x % 26, ly = y % 21, v = h2(i, j, 1054); let c = v > 0.6 ? '1e181e' : '181418'; if (lx === 25 || ly === 20) c = '6c4c18'; else if (vnoise(x / 5, y / 4, 1055) > 0.78) c = '2a222a'; else if (lx === 0 || ly === 0) c = '262026'; s.set(x, y, c); },
    carpet: (x, y) => { const e = Math.min(x - X(-1.9), X(1.9) - 1 - x); let c = e < 2 ? 'a07828' : e < 4 ? '3c0808' : (y + (x >> 1)) % 6 === 0 ? '6c1418' : '581014'; if (vnoise(x / 6, y / 5, 1056) > 0.82) c = '3c0a0c'; s.set(x, y, c); },
    alley: (x, y) => s.set(x, y, slab(x, y, 10, 7, ['040304', '1c161c', '181218', '1a141a'], 1057)),
    yard: (x, y) => { paint.base(x, y); if (vnoise(x / 9, y / 7, 1058) > 0.66) s.set(x, y, h2(x, y, 1059) > 0.5 ? '241c20' : '1c1418'); },
    road: (x, y) => { const n = vnoise(x / 30, y / 22, 1060), k = h2(x >> 1, y >> 1, 1061); s.set(x, y, k > 0.99 ? '6c5020' : k < 0.03 ? '1c1418' : n > 0.6 ? '141012' : n > 0.3 ? '110d10' : '0e0a0c'); },
    // folded-in floors of earlier cities
    fFrost: (x, y) => { const i = Math.floor(x / 12), j = Math.floor(y / 10), o = (i + j) & 1; s.set(x, y, x % 12 === 11 || y % 10 === 9 ? '2c2830' : o ? '6c6458' : '4c2e28'); },
    fCarnival: (x, y) => { const b = Math.floor(x / 8); s.set(x, y, x % 8 === 7 ? '1c1014' : b % 3 === 0 ? '4c2422' : '4a3e2a'); },
    fNeon: (x, y) => { const o = ((x >> 4) + (y >> 4)) & 1; s.set(x, y, o ? '2c1438' : '120a18'); },
    fMoss: (x, y) => { const n = vnoise(x / 5, y / 4, 1062); s.set(x, y, n > 0.6 ? '2c3c20' : n > 0.3 ? '243018' : '1c2414'); },
    fWater: (x, y) => { const n = vnoise(x / 9, y / 4, 1063); s.set(x, y, n > 0.7 ? '2c4c4c' : '142828', 128); },
    fSlag: (x, y) => { const lx = x % 20, ly = y % 16; s.set(x, y, lx === 19 || ly === 15 ? '0c0806' : (x + y) % 5 === 0 ? '3c2c24' : '2c201c'); },
    fVesper: (x, y) => s.set(x, y, slab(x, y, 16, 12, ['140c14', '4c4048', '423840', '463c44'], 1064)),
    fLedger: (x, y) => { const lx = x % 24, ly = y % 19; s.set(x, y, lx === 23 || ly === 18 ? '141c1a' : ly === 9 ? '6c5c34' : '2e3834'); },
    fAsh: (x, y) => s.set(x, y, slab(x, y, 12, 9, ['2c1c24', '5c4450', '4c3c48', '54404c'], 1065)),
  };
  for (const r of zone.ground.rects) {
    if (r.t.startsWith('floor.')) { G.floor(r, FLOORS, '0a0604'); continue; }
    each(r, (x, y) => (paint[r.t] || paint.base)(x, y));
    // every folded patch is hemmed with a gold seam
    if (r.t[0] === 'f' && r.t !== 'field') each(r, (x, y, lx, ly, w, h) => { if (lx < 2 || ly < 2 || lx >= w - 2 || ly >= h - 2) s.set(x, y, (lx + ly) & 1 ? 'c89838' : 'f0d070'); });
  }
  const roads = zone.ground.rects.filter((r) => r.t === 'road');
  const onRoad = (px, pz) => roads.some((r) => px >= X(r.x0) && px < X(r.x1) && pz >= Z(r.z0) && pz < Z(r.z1));
  for (const r of roads) {
    const x0 = Math.max(0, X(r.x0)), x1 = Math.min(W, X(r.x1)), z0 = Math.max(0, Z(r.z0)), z1 = Math.min(G.H, Z(r.z1));
    const kerb = (x, y, i, front) => { if (onRoad(x, y)) return; s.set(x, y, front ? (i === 0 ? 'b88c30' : i < 3 ? '3c3038' : i < 5 ? '1c161c' : '060406') : i < 2 ? '8c6c28' : '2c242a'); };
    if (r.dir === 'x') for (let x = x0; x < x1; x++) { for (let i = 0; i < 6; i++) kerb(x, z0 - 5 + i, i, true); for (let i = 0; i < 4; i++) kerb(x, z1 + i, i, false); }
    else for (let y = z0; y < z1; y++) for (let i = 0; i < 4; i++) { kerb(x0 - 4 + i, y, 3 - i, false); kerb(x1 + i, y, i, false); }
  }
  const decal = {
    crack(d) { G.crack(d, '0a0604'); },
    // a vein of gold that has run into a crack in the floor
    vein(d) { let x = X(d.x), y = Z(d.z), a = h2(x, y, 1070) * 6.28; const n = d.r * KX * 2; for (let i = 0; i < n; i++) { a += (h2(i, x, 1071) - 0.5) * 0.8; x += Math.cos(a); y += Math.sin(a) * 0.8; s.set(x, y, i % 9 < 2 ? 'f8e090' : 'c89838'); s.set(x + 1, y, '6c4c18'); if (h2(i, y, 1072) > 0.93) { s.set(x, y - 1, 'b88c30'); s.set(x, y + 1, 'b88c30'); } } },
    dust(d) { blob(d, 1.3, 0.9, 1073, (x, y, e) => { if (h2(x, y, 1074) > 0.95 - e * 0.1) s.set(x, y, h2(x, y, 1075) > 0.5 ? '8c6c28' : '5c4418'); }); },
    blood(d) { blob(d, 1.2, 0.8, 1076, (x, y, e) => { if (e > 0.25) s.set(x, y, e > 0.45 ? '2c0404' : '3c0808'); }); },
    // the great sigil around the anchor: two rings, nine spokes, one for each city
    sigil(d) {
      const cx = X(d.x), cz = Z(d.z), R = d.r * KX, Q = d.r * KZ;
      for (let j = -Q; j <= Q; j++) for (let i = -R; i <= R; i++) {
        const e = Math.hypot(i / R, j / Q), a = Math.atan2(j / Q, i / R); if (e > 1) continue;
        let c = null;
        if (e > 0.95) c = 'b88c30'; else if (e > 0.92) c = '3c0808'; else if (Math.abs(e - 0.7) < 0.025) c = 'c89838'; else if (Math.abs(e - 0.45) < 0.02) c = '9c2024';
        else if (e > 0.45 && e < 0.92 && Math.abs(Math.sin(a * 4.5)) < 0.05) c = 'a07828'; else if (e < 0.45 && h2(i, j, 1077) > 0.97) c = '6c4c18';
        if (c) s.set(cx + i, cz + j, c);
      }
    },
  };
  const order = ['crack', 'dust', 'blood', 'vein', 'sigil'];
  for (const t of order) for (const d of zone.ground.decals) if (d.t === t) decal[t](d);
  for (let y = 0; y < G.H; y++) for (let x = 0; x < W; x++) if (bayer(x, y) < 0.05 && vnoise(x / 18, y / 14, 1078) > 0.72 && !G.wet(x, y)) s.shade(x, y, 0.85);
  return s;
}
