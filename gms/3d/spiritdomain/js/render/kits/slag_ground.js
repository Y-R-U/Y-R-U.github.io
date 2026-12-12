import { h2 } from '../../sim/rng.js';
import { vnoise, bayer } from '../px.js';
import { FLOORS } from './ashfall_tiles.js';
import { groundBase } from './kit_walls.js';

// Black cinder ground, sooty flags, cast-iron chequer plate in the pour yard. Oil pools (alpha 128) reflect the glow.
export function paintGround(zone, KX, KZ) {
  const G = groundBase(zone, KX, KZ), { s, W, X, Z, each, slab, blob } = G;
  const paint = {
    cinder: (x, y) => { const k = h2(x >> 1, y, 3), n = vnoise(x / 20, y / 15, 4); s.set(x, y, k > 0.985 ? '4c3c30' : k > 0.97 ? '5c2c14' : n > 0.62 ? '1c1816' : n > 0.35 ? '171413' : '131010'); },
    pave: (x, y) => s.set(x, y, slab(x, y, 24, 16, ['0c0a0a', '3c3634', '2c2826', '2a2624', '332e2c', '282422'], 21, 0.95)),
    // the pour yard: chequer plate in square panels, worn bright where the boots went
    plate: (x, y) => { const lx = x % 24, ly = y % 20, d = (lx + ly * 2) % 6, wear = vnoise(x / 18, y / 12, 24); let c = lx === 23 || ly === 19 ? '0a0808' : lx === 0 || ly === 0 ? '4c4644' : d < 2 && (lx & 3) < 2 ? (wear > 0.6 ? '6c6460' : '4a4442') : wear > 0.6 ? '3c3634' : '2c2826'; if (h2(x >> 2, y >> 2, 25) > 0.92) c = '4c2c1c'; s.set(x, y, c); },
    works: (x, y) => { paint.cinder(x, y); const n = vnoise(x / 16, y / 10, 26); if (n > 0.72) s.set(x, y, n > 0.8 && h2(x, y, 31) > 0.7 ? '2c1c18' : '0a0808'); },
    trench: (x, y) => s.set(x, y, h2(x, y, 27) > 0.9 ? '2c1810' : '0c0806'),
    alley: (x, y) => s.set(x, y, slab(x, y, 10, 7, ['080606', '2a2624', '201c1a', '242020'], 27)),
    yard: (x, y) => { paint.cinder(x, y); if (vnoise(x / 14, y / 10, 29) > 0.68) s.set(x, y, h2(x, y, 30) > 0.5 ? '3c2418' : '2c2420'); },
    road: (x, y) => { const n = vnoise(x / 30, y / 22, 41), k = h2(x >> 1, y >> 1, 42); s.set(x, y, k > 0.985 ? '3c3430' : k < 0.02 ? '060404' : n > 0.66 ? '1c1818' : n > 0.34 ? '181414' : '141010'); },
  };
  for (const r of zone.ground.rects) {
    if (r.t.startsWith('floor.')) { G.floor(r, FLOORS, '0c0606'); each(r, (x, y) => s.shade(x, y, vnoise(x / 6, y / 5, 52) > 0.6 ? 0.38 : 0.5, '0c0606')); continue; }
    each(r, (x, y) => (paint[r.t] || paint.cinder)(x, y));
  }
  const roads = zone.ground.rects.filter((r) => r.t === 'road');
  const onRoad = (px, pz) => roads.some((r) => px >= X(r.x0) && px < X(r.x1) && pz >= Z(r.z0) && pz < Z(r.z1));
  for (const r of roads) {
    const x0 = Math.max(0, X(r.x0)), x1 = Math.min(W, X(r.x1)), z0 = Math.max(0, Z(r.z0)), z1 = Math.min(G.H, Z(r.z1));
    const kerb = (x, y, i, front) => { if (onRoad(x, y)) return; s.set(x, y, front ? (i === 0 ? '6c6460' : i < 3 ? '4c4644' : i < 5 ? '2c2826' : '060404') : i < 3 ? '4c4644' : '2c2826'); };
    if (r.dir === 'x') for (let x = x0; x < x1; x++) { for (let i = 0; i < 6; i++) kerb(x, z0 - 5 + i, i, true); for (let i = 0; i < 4; i++) kerb(x, z1 + i, i, false); }
    else for (let y = z0; y < z1; y++) for (let i = 0; i < 4; i++) { kerb(x0 - 4 + i, y, 3 - i, false); kerb(x1 + i, y, i, false); }
    // hazard hatching at the kerb where the works traffic crossed
    if (r.dir === 'x') for (let x = x0; x < x1; x++) if (x % 96 < 30) for (let k = 0; k < 3; k++) if (((x + k) >> 2) & 1 && vnoise(x / 9, k, 63) > 0.3) s.set(x, z1 - 2 - k, '9c7c20');
  }
  const decal = {
    crack(d) { G.crack(d, '000000'); },
    soot(d) { blob(d, 1.3, 0.8, 101, (x, y, e) => { if (G.wet(x, y)) return; if (e > 0.35) s.shade(x, y, 0.5, '000000'); else if (e * 3 > bayer(x, y)) s.shade(x, y, 0.72, '000000'); }); },
    cinders(d) { blob(d, 1, 0.8, 103, (x, y, e) => { const k = h2(x, y, 104); if (k > 0.9 - e * 0.1) s.set(x, y, k > 0.985 ? 'c8501c' : k > 0.95 ? '5c4c40' : '0a0808'); }); },
    // cooled slag splashes: black glass with a rust rim
    spill(d) { blob(d, 1.3, 0.8, 105, (x, y, e) => { if (e < 0.12) s.set(x, y, '4c2414'); else s.set(x, y, vnoise(x / 3, y / 3, 106) > 0.7 ? '3c3034' : '0e0a0a'); }); },
    rails(d) { const x0 = X(d.x0), x1 = X(d.x1), y = Z(d.z); for (let x = x0; x < x1; x++) { for (const o of [-9, 9]) { s.set(x, y + o, '6c6460'); s.set(x, y + o + 1, '1c1818'); } if (x % 12 < 4) for (let k = -11; k <= 11; k++) if (vnoise(x / 3, k, 107) > 0.35) s.blend(x, y + k, '2c2018', 0.7); } },
    // a foundry seal cast into the yard: a crucible in a cog
    sigil(d) {
      const cx = X(d.x), cz = Z(d.z), R = d.r * KX, Q = d.r * KZ;
      for (let j = -Q; j <= Q; j++) for (let i = -R; i <= R; i++) {
        const e = Math.hypot(i / R, j / Q), a = Math.atan2(j / Q, i / R); if (e > 1) continue;
        const cog = e > 0.86 && Math.sin(a * 12) > -0.2;
        let c = e > 0.97 ? '0a0808' : cog ? '4c4644' : e > 0.82 ? '0c0a0a' : e > 0.74 ? '5c3420' : '1c1818';
        if (e < 0.6 && Math.abs(i / R) < 0.34 - (j / Q) * 0.22 && j / Q > -0.45 && j / Q < 0.4) c = j / Q < -0.3 ? 'c8601c' : '3c3434';
        if (h2(i, j, 108) > 0.97) c = '2c2826';
        s.set(cx + i, cz + j, c);
      }
    },
  };
  const order = ['crack', 'rails', 'soot', 'cinders', 'spill', 'sigil'];
  for (const t of order) for (const d of zone.ground.decals) if (d.t === t) decal[t](d);
  return s;
}
