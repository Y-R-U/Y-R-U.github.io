import { h2 } from '../../sim/rng.js';
import { vnoise, bayer } from '../px.js';
import { FLOORS } from './ashfall_tiles.js';
import { groundBase } from './kit_walls.js';

// Worn church flags in the forecourt with a pavement labyrinth; dead lawn, the garth, wax drips and old stains.
export function paintGround(zone, KX, KZ) {
  const G = groundBase(zone, KX, KZ), { s, W, X, Z, each, slab, blob } = G;
  const paint = {
    lawn: (x, y) => { const k = h2(x >> 1, y, 3), n = vnoise(x / 20, y / 15, 4); s.set(x, y, k > 0.985 ? '5c5048' : n > 0.62 ? '2a2c24' : n > 0.35 ? '24261f' : '1f201c'); if (k < 0.04) s.set(x, y, '3c3a2c'); },
    pave: (x, y) => s.set(x, y, slab(x, y, 24, 16, ['181420', '5c5464', '4c4454', '484050', '544c5c', '463e4e'], 21, 0.95)),
    flags: (x, y) => s.set(x, y, slab(x, y, 28, 18, ['1c1620', '7c7078', '6c6068', '74686e', '685c64', '706470'], 22, 0.98)),
    cloister: (x, y) => { const i = Math.floor(x / 8), j = Math.floor(y / 7), o = (i + j) & 1; s.set(x, y, x % 8 === 7 || y % 7 === 6 ? '1c1620' : o ? '6c4c48' : '8c847c'); },
    garth: (x, y) => { const n = vnoise(x / 9, y / 7, 31), k = h2(x, y, 32); s.set(x, y, k > 0.97 ? '5c5c3c' : n > 0.6 ? '2c3424' : n > 0.3 ? '24301f' : '1f281c'); },
    alley: (x, y) => s.set(x, y, slab(x, y, 10, 7, ['0c0a10', '34303c', '2a2632', '2e2a36'], 27)),
    yard: (x, y) => { paint.lawn(x, y); if (vnoise(x / 14, y / 10, 29) > 0.62) s.set(x, y, h2(x, y, 30) > 0.5 ? '34303c' : '2c2834'); },
    road: (x, y) => { const n = vnoise(x / 30, y / 22, 41), k = h2(x >> 1, y >> 1, 42); s.set(x, y, k > 0.985 ? '3c3444' : k < 0.02 ? '0a080c' : n > 0.66 ? '1f1c24' : n > 0.34 ? '1a1820' : '16141c'); },
  };
  for (const r of zone.ground.rects) {
    if (r.t.startsWith('floor.')) { G.floor(r, FLOORS, '0c0810'); continue; }
    each(r, (x, y) => (paint[r.t] || paint.lawn)(x, y));
  }
  const roads = zone.ground.rects.filter((r) => r.t === 'road');
  const onRoad = (px, pz) => roads.some((r) => px >= X(r.x0) && px < X(r.x1) && pz >= Z(r.z0) && pz < Z(r.z1));
  for (const r of roads) {
    const x0 = Math.max(0, X(r.x0)), x1 = Math.min(W, X(r.x1)), z0 = Math.max(0, Z(r.z0)), z1 = Math.min(G.H, Z(r.z1));
    const kerb = (x, y, i, front) => { if (onRoad(x, y)) return; s.set(x, y, front ? (i === 0 ? '8c8490' : i < 3 ? '6c6470' : i < 5 ? '3c3444' : '08060c') : i < 3 ? '6c6470' : '3c3444'); };
    if (r.dir === 'x') for (let x = x0; x < x1; x++) { for (let i = 0; i < 6; i++) kerb(x, z0 - 5 + i, i, true); for (let i = 0; i < 4; i++) kerb(x, z1 + i, i, false); }
    else for (let y = z0; y < z1; y++) for (let i = 0; i < 4; i++) { kerb(x0 - 4 + i, y, 3 - i, false); kerb(x1 + i, y, i, false); }
    if (r.dir === 'z') { const m = (x0 + x1) >> 1; for (let y = z0; y < z1; y++) if (y % 30 < 16 && vnoise(m / 9, y / 7, 61) > 0.35) for (let k = -1; k < 1; k++) s.set(m + k, y, '9c94a0'); }
  }
  const decal = {
    crack(d) { G.crack(d, '06040a'); },
    stain(d) { blob(d, 1.2, 0.8, 101, (x, y, e) => { if (e > 0.3) s.blend(x, y, '2c0c14', 0.45); else if (e * 3 > bayer(x, y)) s.blend(x, y, '3c1c24', 0.25); }); },
    wax(d) { blob(d, 1, 0.8, 103, (x, y, e) => { if (h2(x, y, 104) > 0.85 - e * 0.3) s.set(x, y, h2(x, y, 105) > 0.5 ? 'd8ccb4' : 'b8ac98'); }); },
    puddle(d) { blob(d, 1.2, 0.8, 91, (x, y, e) => { if (e < 0.1) s.shade(x, y, 0.6, '0a060c'); else s.set(x, y, e < 0.18 ? '3c3048' : '16121c', 128); }); },
    redline(d) { const x0 = X(d.x0), x1 = X(d.x1), y = Z(d.z); for (let x = x0; x < x1; x++) if (vnoise(x / 7, 1, 106) > 0.25) { s.set(x, y - 1, '8c1c24'); s.set(x, y, '6c1418'); s.set(x, y + 3, '8c1c24'); s.set(x, y + 4, '6c1418'); } },
    // the ambulance bay: hatched box, AMBULANCE ONLY worn to a ghost
    bay(d) { const x0 = X(d.x0), x1 = X(d.x1), z0 = Z(d.z0), z1 = Z(d.z1); for (let y = z0; y < z1; y++) for (let x = x0; x < x1; x++) { const edge = y === z0 || y === z1 - 1 || x === x0 || x === x1 - 1; if ((edge || (x - y + 400) % 14 < 2) && vnoise(x / 6, y / 5, 107) > 0.3) s.set(x, y, edge ? 'c8b030' : '7c6c28'); } },
    // a pavement labyrinth: concentric rings broken by a turning path
    maze(d) {
      const cx = X(d.x), cz = Z(d.z), R = d.r * KX, Q = d.r * KZ;
      for (let j = -Q; j <= Q; j++) for (let i = -R; i <= R; i++) {
        const e = Math.hypot(i / R, j / Q), a = Math.atan2(j / Q, i / R); if (e > 1) continue;
        const ring = Math.floor(e * 7), f = e * 7 - ring, gap = Math.abs(Math.sin(a + ring * 1.3)) < 0.16;
        let c = f < 0.22 && !gap ? '2c2430' : ring === 6 ? '9c8c90' : (ring & 1) ? '8c8088' : '7c7078';
        if (e < 0.14) c = 'b8a8a8'; if (h2(i, j, 108) > 0.97) c = '3c3444';
        s.set(cx + i, cz + j, c);
      }
    },
  };
  const order = ['crack', 'stain', 'bay', 'redline', 'maze', 'puddle', 'wax'];
  for (const t of order) for (const d of zone.ground.decals) if (d.t === t) decal[t](d);
  return s;
}
