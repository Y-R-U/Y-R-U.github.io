import { h2 } from '../../sim/rng.js';
import { vnoise, bayer } from '../px.js';
import { FLOORS } from './ashfall_tiles.js';
import { groundBase } from './kit_walls.js';

// Fairground floor: trampled grass gone to mud, duckboard midways, a sawdust ring, steel dodgem plate. Mud pools are wet.
export function paintGround(zone, KX, KZ) {
  const G = groundBase(zone, KX, KZ), { s, W, X, Z, each, slab, blob } = G;
  const WET = 128;
  const paint = {
    field: (x, y) => { const n = vnoise(x / 14, y / 10, 851), k = h2(x, y, 852); let c = n > 0.62 ? (k > 0.7 ? '3c3424' : '342c20') : n > 0.4 ? (k > 0.8 ? '3c4428' : '2c3420') : k > 0.85 ? '34402a' : '283020'; if (k > 0.97) c = '8c7c48'; if (((x * 3 + y * 7) % 23 === 0) && n < 0.5) c = '4c5434'; s.set(x, y, c); },
    pave: (x, y) => s.set(x, y, slab(x, y, 24, 16, ['120a0c', '4a3e3c', '3a3032', '403436', '463a36', '3c3232'], 853, 0.95)),
    // the midway: big plywood boards once painted red and mustard, now scuffed to the grain, sawdust in the joints
    midway: (x, y) => { const i = Math.floor(x / 32), j = Math.floor(y / 26), lx = x % 32, ly = y % 26, o = (i + j) & 1, v = h2(i, j, 854); let c = o ? (v > 0.5 ? '4c2422' : '462020') : (v > 0.5 ? '4a3e2a' : '443a28'); if ((lx % 8) === 7) c = o ? '3c1c1a' : '3a3022'; if (lx === 31 || ly === 25) c = h2(x, y, 855) > 0.55 ? '7c6640' : '160c0e'; else if (ly === 0) c = o ? '5c302c' : '5c4e34'; const n = vnoise(x / 9, y / 7, 856); if (n > 0.8) c = '3a2e28'; s.set(x, y, c); },
    dodgem: (x, y) => { const lx = x % 24, ly = y % 18; let c = (x + y) % 4 === 0 && x & 1 ? '4c4c58' : '34343c'; if (lx === 23 || ly === 17) c = '1c1c22'; if (vnoise(x / 9, y / 7, 857) > 0.75) c = '5c3c30'; s.set(x, y, c); },
    alley: (x, y) => s.set(x, y, slab(x, y, 10, 7, ['100808', '342828', '2c2224', '302628'], 858)),
    yard: (x, y) => { paint.field(x, y); if (vnoise(x / 10, y / 8, 859) > 0.6) s.set(x, y, h2(x, y, 860) > 0.5 ? '4c3c2c' : '3c3024'); },
    road: (x, y) => { const n = vnoise(x / 30, y / 22, 861), k = h2(x >> 1, y >> 1, 862); s.set(x, y, k > 0.985 ? '3c2c30' : k < 0.03 ? '2c2024' : n > 0.6 ? '201618' : n > 0.3 ? '1c1416' : '181214'); },
  };
  for (const r of zone.ground.rects) {
    if (r.t.startsWith('floor.')) { G.floor(r, FLOORS, '14060c'); continue; }
    each(r, (x, y) => (paint[r.t] || paint.field)(x, y));
  }
  const roads = zone.ground.rects.filter((r) => r.t === 'road');
  const onRoad = (px, pz) => roads.some((r) => px >= X(r.x0) && px < X(r.x1) && pz >= Z(r.z0) && pz < Z(r.z1));
  for (const r of roads) {
    const x0 = Math.max(0, X(r.x0)), x1 = Math.min(W, X(r.x1)), z0 = Math.max(0, Z(r.z0)), z1 = Math.min(G.H, Z(r.z1));
    const kerb = (x, y, i, front) => { if (onRoad(x, y)) return; s.set(x, y, front ? (i === 0 ? 'a89880' : i < 3 ? '6c5c54' : i < 5 ? '3c3034' : '100808') : i < 3 ? '7c6c60' : '4c3c3c'); };
    if (r.dir === 'x') for (let x = x0; x < x1; x++) { for (let i = 0; i < 6; i++) kerb(x, z0 - 5 + i, i, true); for (let i = 0; i < 4; i++) kerb(x, z1 + i, i, false); }
    else for (let y = z0; y < z1; y++) for (let i = 0; i < 4; i++) { kerb(x0 - 4 + i, y, 3 - i, false); kerb(x1 + i, y, i, false); }
    // faded yellow lines, half scuffed away
    if (r.dir === 'x') { const m = (z0 + z1) >> 1; for (let x = x0; x < x1; x++) if ((x >> 3) & 1 && vnoise(x / 9, m, 863) > 0.35) { s.set(x, m, '8c7c3c'); s.set(x, m + 1, '6c5c30'); } }
  }
  const decal = {
    crack(d) { G.crack(d, '14060c'); },
    mud(d) { blob(d, 1.4, 0.8, 871, (x, y, e) => { if (e > 0.3) s.set(x, y, e > 0.45 ? (vnoise(x / 4, y / 3, 872) > 0.7 ? '3c2c30' : '1c1214') : '2c2018', e > 0.45 ? WET : 255); else if (e > 0.12) s.blend(x, y, '2c2018', 0.6); }); },
    straw(d) { blob(d, 1.2, 0.9, 873, (x, y, e) => { if (h2(x, y, 874) > 0.82 - e * 0.3) s.set(x, y, h2(x, y, 875) > 0.5 ? '8c7440' : '6c5830'); }); },
    popcorn(d) { blob(d, 1, 0.8, 876, (x, y, e) => { if (h2(x, y, 877) > 0.96 - e * 0.1) s.set(x, y, h2(x, y, 878) > 0.4 ? '9c9070' : '7c7054'); }); },
    confetti(d) { blob(d, 1.3, 0.9, 879, (x, y, e) => { if (h2(x, y, 880) > 0.965 - e * 0.05) s.set(x, y, ['8c2c2c', '8c7838', '6c6c88', '8c5868'][(h2(x, y, 881) * 4) | 0]); }); },
    tickets(d) { for (let i = 0; i < d.r * 6; i++) { const x = X(d.x) + Math.round((h2(i, 1, 882) - 0.5) * d.r * KX * 2), y = Z(d.z) + Math.round((h2(i, 2, 882) - 0.5) * d.r * KZ * 2); s.rect(x, y, 3, 2, i & 1 ? '8c3c34' : '9c8c5c'); } },
    // power cables snaking from the generator
    cable(d) { let x = X(d.x0), y = Z(d.z0); const x1 = X(d.x1), y1 = Z(d.z1), n = Math.hypot(x1 - x, y1 - y); for (let i = 0; i < n; i++) { const f = i / n; s.set(x + (x1 - x) * f, y + (y1 - y) * f + Math.sin(i / 9) * 3, '0c0808'); s.set(x + (x1 - x) * f, y + (y1 - y) * f + Math.sin(i / 9) * 3 + 1, '2c2424'); } },
    // the ring: a disc of sawdust around the anchor, its edge raked in a circle
    ring(d) {
      const cx = X(d.x), cz = Z(d.z), R = d.r * KX, Q = d.r * KZ;
      for (let j = -Q; j <= Q; j++) for (let i = -R; i <= R; i++) { const e = Math.hypot(i / R, j / Q); if (e > 1) continue; const k = h2(i, j, 883); let c = e > 0.93 ? '6c2c28' : e > 0.88 ? 'b89c68' : k > 0.7 ? '8c7450' : k > 0.3 ? '7c6444' : '6c5638'; if (Math.abs(e - 0.62) < 0.02 && (Math.atan2(j, i) * 8 | 0) & 1) c = '5c4630'; s.set(cx + i, cz + j, c); }
    },
  };
  const order = ['crack', 'straw', 'mud', 'cable', 'popcorn', 'confetti', 'tickets', 'ring'];
  for (const t of order) for (const d of zone.ground.decals) if (d.t === t) decal[t](d);
  for (let y = 0; y < G.H; y++) for (let x = 0; x < W; x++) if (bayer(x, y) < 0.04 && vnoise(x / 20, y / 16, 884) > 0.7 && !G.wet(x, y)) s.shade(x, y, 0.85);
  return s;
}
