import * as THREE from 'three';
import { GeoWriter, mulberry, C, mul, mix } from './geo.js';
import { fountainWater } from './city.js';
import { face, limb, outline, knob, rockMass } from './reef.js';

// Dino Plains world (D24): the city map as open grassland. Every building footprint is a swamp (water, a mud bank,
// reeds, ferns, cycads, prehistoric trees); nothing taller than the grass stands on open ground. The water itself is
// drawn by the ground shader from plainsLayout's mask, so a swamp costs no extra draw. Same return shape as buildCity.
// Cut-away: swamp vegetation is tagged with its building (aBld) and dissolves above ~2 m when it hides the crowd.
// win tags: -9 sways from its root (reeds, fronds).

const pick = (rnd, a) => a[Math.floor(rnd() * a.length) % a.length];
const jit = (c, rnd, k = 0.12) => mul(c, 1 - k + rnd() * k * 2);
const CAM = [Math.sin(0.55), Math.cos(0.55)];

// ---------------- layout: shared by the ground paint (water mask, shadows, trails) and the geometry ----------------
const LAY = new WeakMap();
// inside a swamp's rounded water rect with margin m (ignores bays: callers keep a margin), not on an island
export function swampWater(sw, x, z, m) {
  const qx = Math.abs(x - sw.wx) - (sw.whw - sw.rmax), qz = Math.abs(z - sw.wz) - (sw.whd - sw.rmax);
  const d = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - sw.rmax;
  return d < -m - sw.bay * 0.9 && !sw.islands.some((i) => Math.hypot(x - i.x, z - i.z) < i.r + 1);
}
export function plainsLayout(map) {
  let L = LAY.get(map);
  if (L) return L;
  const rnd = mulberry(map.seed * 977 + 13);
  const H = map.size / 2, E = map.edge, S = map.sidewalk;
  const cf = map.fountains.find((f) => f.kind === 'grand') || { x: 0, z: 0, r: 7 };
  const swamps = [], ponds = [], trees = [], trails = [];
  const inWater = swampWater;
  const addSwamp = (x, z, w, d, side) => {
    const hw = w / 2, hd = d / 2, sw = { x, z, hw, hd, side, islands: [] };
    if (!side) {
      sw.wx = x; sw.wz = z; sw.whw = hw - 0.9; sw.whd = hd - 0.9; sw.ext = null;
      const m = Math.min(sw.whw, sw.whd);
      sw.rr = [0, 1, 2, 3].map(() => Math.min(6, m * (0.22 + rnd() * 0.22)));
      sw.bay = 0.6 + rnd() * 0.9;
    } else {
      // perimeter strip: a channel along the inner side, forest behind it
      const o = { s: [0, -H + (3.5 + E - 1.3) / 2, H - 3.5, (E - 4.8) / 2], n: [0, H - (3.5 + E - 1.3) / 2, H - 3.5, (E - 4.8) / 2],
        e: [-H + (3.5 + E - 1.3) / 2, 0, (E - 4.8) / 2, H - E - 1], w: [H - (3.5 + E - 1.3) / 2, 0, (E - 4.8) / 2, H - E - 1] }[side];
      [sw.wx, sw.wz, sw.whw, sw.whd] = o;
      sw.ext = { [side]: true };
      sw.rr = [1.6, 1.6, 1.6, 1.6];
      sw.bay = 1.2 + rnd() * 0.6;
    }
    sw.rmax = Math.max(...sw.rr);
    sw.water = outline(rnd, sw.wx, sw.wz, sw.whw, sw.whd, sw.rr, sw.ext, sw.bay, 2.0).map((p) => ({ x: p.x - p.nx * p.bay, z: p.z - p.nz * p.bay, nx: p.nx, nz: p.nz, bay: p.bay, e: p.e, s: p.s }));
    // the grass edge: the footprint, softly rounded, wandering ±0.4 m
    sw.skirt = outline(rnd, x, z, hw, hd, [0, 1, 2, 3].map(() => 1.6 + rnd() * 1.2), side ? { [side]: true } : null, 0.75, 2.2).map((p) => ({ x: p.x + p.nx * (0.4 - p.bay), z: p.z + p.nz * (0.4 - p.bay) }));
    if (!side && sw.whw > 7 && sw.whd > 7) {
      const n = sw.whw * sw.whd > 150 && rnd() < 0.7 ? 2 : 1;
      for (let k = 0, t = 0; k < n && t < 30; t++) {
        const r = 1.8 + rnd() * 1.4, ix = sw.wx + (rnd() - 0.5) * 2 * (sw.whw - r - 4.5), iz = sw.wz + (rnd() - 0.5) * 2 * (sw.whd - r - 4.5);
        if (sw.islands.some((i) => Math.hypot(i.x - ix, i.z - iz) < i.r + r + 3)) continue;
        sw.islands.push({ x: ix, z: iz, r, seed: Math.floor(rnd() * 1e9) }); k++;
      }
    }
    // trees: on the islands, standing in the water, never on open ground
    for (const i of sw.islands) {
      const q = rnd();
      trees.push({ x: i.x + (rnd() - 0.5) * i.r * 0.5, z: i.z + (rnd() - 0.5) * i.r * 0.5, kind: q < 0.55 ? 'araucaria' : q < 0.8 ? 'conifer' : 'treefern', s: 0.9 + rnd() * 0.35 });
      for (let j = 0; j < 2; j++) { const a = rnd() * 6.28, rr = i.r * 0.6; trees.push({ x: i.x + Math.cos(a) * rr, z: i.z + Math.sin(a) * rr, kind: rnd() < 0.5 ? 'cycad' : 'fern', s: 0.8 + rnd() * 0.4 }); }
    }
    if (!side) {
      const n = Math.round(sw.whw * sw.whd / 70);
      for (let k = 0, t = 0; k < n && t < 60; t++) {
        const x2 = sw.wx + (rnd() - 0.5) * 2 * sw.whw, z2 = sw.wz + (rnd() - 0.5) * 2 * sw.whd;
        if (!inWater(sw, x2, z2, 1.6) || trees.some((o) => Math.hypot(o.x - x2, o.z - z2) < 3.2)) continue;
        const q = rnd(), deep = inWater(sw, x2, z2, 3.4);
        const kind = deep ? (q < 0.3 ? 'araucaria' : q < 0.55 ? 'conifer' : q < 0.8 ? 'treefern' : 'snag') : (q < 0.5 ? 'treefern' : q < 0.75 ? 'cycad' : 'snag');
        trees.push({ x: x2, z: z2, kind, s: 0.8 + rnd() * 0.4 });
        k++;
      }
      // thickets fill the footprint corners the rounded water leaves dry
      const cs = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
      for (let k = 0; k < 4; k++) {
        if (sw.rr[k] < 2.4) continue;
        const [sx, sz] = cs[k], t = 0.42 * sw.rr[k];
        const cx = x + sx * (hw - t - 0.6), cz = z + sz * (hd - t - 0.6);
        trees.push({ x: cx, z: cz, kind: rnd() < 0.6 ? 'cycad' : 'treefern', s: 0.75 + rnd() * 0.3, corner: true });
        trees.push({ x: cx + sx * 0.4 - sz * 1.6 * (rnd() - 0.5), z: cz + sz * 0.4 + sx * 1.6 * (rnd() - 0.5), kind: 'fern', s: 0.9 + rnd() * 0.4, corner: true });
      }
    } else {
      // forest behind the channel: from its outer bank out past the map edge
      const along = side === 's' || side === 'n';
      const inward = side === 's' || side === 'e' ? 1 : -1;
      for (let u = -H + 4; u < H - 4; u += 4.5 + rnd() * 3) {
        const v0 = (side === 's' || side === 'e' ? -H : H) + inward * (1.5 + rnd() * 1.5);
        const v1 = v0 - inward * (4 + rnd() * 8);
        for (const v of [v0, v1, v1 - inward * (3 + rnd() * 6)]) {
          const q = rnd(), j = (rnd() - 0.5) * 3, px = along ? u + j : v, pz = along ? v : u + j;
          if ((!along && Math.abs(u) > H - E - 2) || rnd() < 0.3) continue;
          trees.push({ x: px, z: pz, kind: q < 0.3 ? 'araucaria' : q < 0.72 ? 'conifer' : 'treefern', s: 0.75 + rnd() * 0.6, perim: true });
        }
      }
    }
    swamps.push(sw);
  };
  for (const b of map.blocks) if (b.kind === 'build') addSwamp(b.x, b.z, b.w - S * 2, b.d - S * 2, null);
  addSwamp(0, -H + E / 2, map.size, E, 's');
  addSwamp(0, H - E / 2, map.size, E, 'n');
  addSwamp(-H + E / 2, 0, E, map.size - E * 2, 'e');
  addSwamp(H - E / 2, 0, E, map.size - E * 2, 'w');
  for (const f of map.fountains) if (f.kind !== 'grand') ponds.push({ x: f.x, z: f.z, r: f.r, kind: 'pond' });
  for (const p of map.planters) { ponds.push({ x: p.x, z: p.z, r: p.r, kind: 'tiny' }); trees.push({ x: p.x, z: p.z, kind: 'treefern', s: 0.85 }); }
  for (const p of ponds) if (p.kind === 'pond') trees.push({ x: p.x + (rnd() - 0.5) * 1.2, z: p.z + (rnd() - 0.5) * 1.2, kind: rnd() < 0.5 ? 'cycad' : 'treefern', s: 0.85 + rnd() * 0.25 });
  // the landmark: a crag on the plaza's centre, offset away from the camera so its pool and waterfall face the player
  const land = { x: cf.x, z: cf.z, r: cf.r, rx: cf.x - CAM[0] * 1.7, rz: cf.z - CAM[1] * 1.7, rr: 4.9 };
  // game trails along the old road lines, wandering, broken by the landmark
  const lane = (x0, z0, x1, z1, amp, seed) => {
    const r2 = mulberry(seed), L2 = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L2 / 2.5), dx = (x1 - x0) / L2, dz = (z1 - z0) / L2;
    const f1 = 0.03 + r2() * 0.03, f2 = 0.09 + r2() * 0.05, p1 = r2() * 6, p2 = r2() * 6, off = (r2() - 0.5) * amp;
    let cur = [], gap = 0;
    for (let i = 0; i <= n; i++) {
      const t = i / n * L2, o = off + Math.sin(t * f1 + p1) * amp + Math.sin(t * f2 + p2) * amp * 0.35;
      const x = x0 + dx * t - dz * o, z = z0 + dz * t + dx * o;
      if (gap > 0 || Math.hypot(x - land.x, z - land.z) < 10.5 || r2() < 0.04) { if (cur.length > 1) trails.push(cur); cur = []; gap = gap > 0 ? gap - 1 : 2 + Math.floor(r2() * 5); continue; }
      cur.push([x, z]);
    }
    if (cur.length > 1) trails.push(cur);
  };
  const lo = -H + E + 1, hi = H - E - 1;
  map.roadsX.forEach((r, i) => lane(r.c, lo, r.c, hi, Math.min(4, r.w * 0.2), map.seed * 7 + i));
  map.roadsZ.forEach((r, i) => lane(lo, r.c, hi, r.c, Math.min(4, r.w * 0.2), map.seed * 13 + i));
  // wildflower meadows on open ground
  const meadows = [];
  const walk = (x, z) => !map.walkable || map.walkable(x, z);
  for (let k = 0; k < 300 && meadows.length < 26; k++) {
    const x = (rnd() * 2 - 1) * (H - E), z = (rnd() * 2 - 1) * (H - E), r = 4 + rnd() * 7;
    if (!walk(x, z) || Math.hypot(x - land.x, z - land.z) < 13 || meadows.some((m) => Math.hypot(m.x - x, m.z - z) < m.r + r)) continue;
    meadows.push({ x, z, r, seed: Math.floor(rnd() * 1e9) });
  }
  for (const t of trees) {
    const k = t.kind;
    t.h = (k === 'araucaria' ? 10 + rnd() * 4 : k === 'conifer' ? 7 + rnd() * 4 : k === 'treefern' ? 3.2 + rnd() * 2 : k === 'snag' ? 4 + rnd() * 3 : k === 'cycad' ? 1.4 + rnd() * 1.4 : 1.1) * t.s;
    t.cr = (k === 'araucaria' ? 3.6 : k === 'conifer' ? 2.2 : k === 'treefern' ? 2.4 : k === 'cycad' ? 1.5 : k === 'fern' ? 1.2 : 0.4) * t.s;
    t.seed = Math.floor(rnd() * 1e9);
  }
  // P3 hook: open water a wading giant could stand in (no trees within 5 m)
  const wading = [];
  for (const sw of swamps) {
    if (sw.side) continue;
    const ok = (x, z) => inWater(sw, x, z, 3.5) && !trees.some((t) => t.h > 2 && Math.hypot(t.x - x, t.z - z) < 5);
    if (ok(sw.wx, sw.wz)) wading.push({ x: sw.wx, z: sw.wz, sw: swamps.indexOf(sw) });
  }
  L = { swamps, ponds, trees, trails, meadows, land, wading };
  LAY.set(map, L);
  return L;
}

// ---------------- small shapes ----------------
function blade(G, x, z, y0, tip, w, col, col2) {
  const dx = tip[0] - x, dz = tip[2] - z, l = Math.hypot(dx, dz) || 1, sx = -dz / l * w, sz = dx / l * w;
  const a = l > 0.01 ? [x - sx, y0, z - sz] : [x - w, y0, z], b = l > 0.01 ? [x + sx, y0, z + sz] : [x + w, y0, z];
  face(G, [a, b, tip], col, [x - dz, y0, z + dx], 0, col2);
}

function reeds(G, rnd, x, z, h, cat) {
  const base = C(0x6e7a30), top = C(0xb0a256), n = 4 + Math.floor(rnd() * 3);
  G.win = -9;
  for (let k = 0; k < n; k++) {
    const a = rnd() * Math.PI * 2, lean = 0.1 + rnd() * 0.3, H = h * (0.6 + rnd() * 0.5);
    const bx = x + (rnd() - 0.5) * 0.6, bz = z + (rnd() - 0.5) * 0.6;
    const c = jit(mix(base, top, rnd() * 0.7), rnd);
    blade(G, bx, bz, 0, [bx + Math.cos(a) * lean * H, H, bz + Math.sin(a) * lean * H], 0.07, c, mul(c, 0.8));
  }
  if (cat) {
    const H = h * 1.05, tx = x + (rnd() - 0.5) * 0.3, tz = z + (rnd() - 0.5) * 0.3;
    limb(G, [x, 0, z], [tx, H, tz], 0.03, 0.03, 3, C(0x6a7430));
    limb(G, [tx, H - 0.05, tz], [tx, H + 0.4, tz], 0.09, 0.08, 4, C(0x5a3820));
  }
  G.win = 0;
}

function lily(G, rnd, x, z, r) {
  const n = 7, a0 = rnd() * 6.28, c = jit(C(0x4a7a2c), rnd, 0.18), y = 0.06;
  for (let k = 0; k < n - 1; k++) {
    const a = a0 + k / n * Math.PI * 2, b = a0 + (k + 1) / n * Math.PI * 2;
    G.tri([x, y, z], [x + Math.cos(b) * r, y, z + Math.sin(b) * r], [x + Math.cos(a) * r, y, z + Math.sin(a) * r], k % 2 ? c : mul(c, 0.9));
  }
  if (rnd() < 0.22) {
    const fc = C(rnd() < 0.6 ? 0xf2b4cc : 0xf6f0e2), h = 0.22, rr = r * 0.4;
    for (let k = 0; k < 4; k++) { const a = k * 1.57 + a0; G.tri([x, y + 0.02, z], [x + Math.cos(a + 0.5) * rr, y + h, z + Math.sin(a + 0.5) * rr], [x + Math.cos(a - 0.5) * rr, y + h, z + Math.sin(a - 0.5) * rr], k % 2 ? fc : mul(fc, 0.85)); }
  }
}

// arched frond from (x, y, z) heading a: rises then droops; w = half width
function frond(G, x, y, z, a, L, rise, droop, w, col, seg = 3) {
  const ca = Math.cos(a), sa = Math.sin(a);
  let prev = null;
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, d = L * t, yy = y + rise * Math.sin(t * Math.PI * 0.75) - droop * t * t;
    const ww = w * Math.sin(Math.max(0.12, t) * Math.PI) * (i === seg ? 0.1 : 1);
    const c = [x + ca * d, yy, z + sa * d], l = [c[0] - sa * ww, yy + ww * 0.25, c[2] + ca * ww], r = [c[0] + sa * ww, yy + ww * 0.25, c[2] - ca * ww];
    if (prev) {
      const cc = mul(col, 0.85 + 0.25 * t);
      face(G, [prev[0], prev[1], c], cc, [c[0], yy - 5, c[2]]);
      face(G, [prev[1], prev[2], c], mul(cc, 0.92), [c[0], yy - 5, c[2]]);
      face(G, [prev[1], c, l], cc, [c[0], yy - 5, c[2]]);
      face(G, [prev[1], r, c], mul(cc, 0.92), [c[0], yy - 5, c[2]]);
    }
    prev = [l, c, r];
  }
}

function fern(G, rnd, x, z, s) {
  const n = 6 + Math.floor(rnd() * 3), col = jit(C(0x557e2a), rnd), a0 = rnd() * 6.28;
  G.win = -9;
  for (let k = 0; k < n; k++) frond(G, x, 0.08, z, a0 + k / n * 6.28 + rnd() * 0.3, (0.9 + rnd() * 0.5) * s, 0.75 * s, 0.6 * s, 0.2 * s, k % 2 ? col : mul(col, 0.88), 2);
  G.win = 0;
}

function cycad(G, rnd, x, z, h, s) {
  const bark = C(0x5e4c34), bark2 = C(0x4a3c2a), leaf = jit(C(0x3a5a22), rnd);
  const segs = Math.max(2, Math.round(h / 0.5));
  for (let i = 0; i < segs; i++) {
    const y0 = h * i / segs, y1 = h * (i + 1) / segs, r = 0.36 * s * (1 - 0.15 * i / segs);
    G.cyl(x, z, y0, y1, r * (i % 2 ? 1.06 : 0.94), r, 6, i % 2 ? bark : bark2, { top: false, a0: i * 0.5 });
  }
  const n = 9 + Math.floor(rnd() * 3), a0 = rnd() * 6.28;
  G.win = -9;
  for (let k = 0; k < n; k++) frond(G, x, h, z, a0 + k / n * 6.28, (1.5 + rnd() * 0.5) * s, 0.55 * s, 0.75 * s, 0.17 * s, k % 2 ? leaf : mul(leaf, 1.15), 3);
  G.win = 0;
  G.cyl(x, z, h, h + 0.45 * s, 0.22 * s, 0.05, 5, C(0xb89a46));
}

function treeFern(G, rnd, x, z, h, s) {
  const bark = C(0x4a3a2a), leaf = jit(C(0x5a8a2c), rnd);
  const lean = [(rnd() - 0.5) * 0.6, (rnd() - 0.5) * 0.6];
  const mid = [x + lean[0] * 0.4, h * 0.5, z + lean[1] * 0.4], top = [x + lean[0], h, z + lean[1]];
  limb(G, [x, 0, z], mid, 0.24 * s, 0.2 * s, 5, bark);
  limb(G, mid, top, 0.2 * s, 0.17 * s, 5, mul(bark, 1.1));
  const n = 9, a0 = rnd() * 6.28;
  G.win = -9;
  for (let k = 0; k < n; k++) frond(G, top[0], top[1], top[2], a0 + k / n * 6.28 + rnd() * 0.2, (2.3 + rnd() * 0.6) * s, 0.5 * s, 1.5 * s, 0.32 * s, k % 2 ? leaf : mul(leaf, 0.86), 4);
  G.win = 0;
}

function araucaria(G, rnd, x, z, h, s) {
  const bark = C(0x7a6450), dark = jit(C(0x243c1a), rnd, 0.08), mid = jit(C(0x2e4c24), rnd, 0.08);
  G.cyl(x, z, 0, h, 0.38 * s, 0.16 * s, 6, bark, { top: false });
  // monkey-puzzle crown: whorls of thick ropey branches on the top third, out and then up, an umbrella from above
  const W = 3;
  for (let w = 0; w < W; w++) {
    const y = h * (0.7 + 0.11 * w), L = (4.0 - w * 1.0) * s, nb = 7 - w, a0 = rnd() * 6.28;
    for (let k = 0; k < nb; k++) {
      const a = a0 + (k + rnd() * 0.4) / nb * 6.28, ca = Math.cos(a), sa = Math.sin(a), LL = L * (0.85 + rnd() * 0.3);
      const p0 = [x, y, z], p1 = [x + ca * LL * 0.6, y - 0.25 * s, z + sa * LL * 0.6], p2 = [x + ca * LL * 1.1, y + 0.35 * s, z + sa * LL * 1.1];
      const c = jit(w % 2 ? dark : mid, rnd, 0.08);
      limb(G, p0, p1, 0.36 * s, 0.32 * s, 4, c);
      limb(G, p1, p2, 0.32 * s, 0.16 * s, 4, mul(c, 1.15));
    }
  }
  G.cyl(x, z, h * 0.92, h + 0.9 * s, 0.9 * s, 0.1, 6, mid);
}

function conifer(G, rnd, x, z, h, s) {
  const c0 = jit(C(0x2a4426), rnd, 0.1), c1 = jit(C(0x38542c), rnd, 0.1);
  G.cyl(x, z, 0, h * 0.25, 0.26 * s, 0.2 * s, 5, C(0x5a4632), { top: false });
  const tiers = 3;
  for (let t = 0; t < tiers; t++) {
    const y0 = h * (0.18 + t * 0.24), y1 = y0 + h * (0.42 - t * 0.04), r = (2.1 - t * 0.5) * s;
    G.cyl(x, z, y0, y1, r, 0.02, 7, t % 2 ? c1 : c0, { top: false, a0: t * 0.45 });
    G.cyl(x, z, y0 - 0.25, y0, r * 0.7, r, 7, mul(t % 2 ? c1 : c0, 0.7), { top: false, a0: t * 0.45 });
  }
}

function snag(G, rnd, x, z, h, s) {
  const c = jit(C(0x8a8070), rnd, 0.1);
  const top = [x + (rnd() - 0.5) * 0.8, h, z + (rnd() - 0.5) * 0.8];
  limb(G, [x, 0, z], top, 0.3 * s, 0.12 * s, 5, c);
  for (let k = 0; k < 2; k++) {
    const t = 0.5 + rnd() * 0.35, a = rnd() * 6.28, b = [x + (top[0] - x) * t, h * t, z + (top[2] - z) * t];
    limb(G, b, [b[0] + Math.cos(a) * 1.4 * s, b[1] + 0.9 * s, b[2] + Math.sin(a) * 1.4 * s], 0.09 * s, 0.03, 4, mul(c, 0.9));
  }
}

function rock(G, rnd, x, z, r, y = 0, mossy = true) {
  const col = jit(C(pick(rnd, [0x7a7064, 0x6a6258, 0x80766a])), rnd);
  knob(G, rnd, x, y + r * 0.25, z, r, col, 0.62);
  if (mossy) knob(G, rnd, x + (rnd() - 0.5) * r * 0.3, y + r * 0.62, z + (rnd() - 0.5) * r * 0.3, r * 0.62, jit(C(0x5a6a2c), rnd), 0.35);
}

function log(G, rnd, x, z, a, L, r) {
  const c = jit(C(0x5e4a32), rnd), ca = Math.cos(a), sa = Math.sin(a);
  const p0 = [x - ca * L / 2, r * 0.5, z - sa * L / 2], p1 = [x + ca * L / 2, r * 0.35, z + sa * L / 2];
  limb(G, p0, p1, r, r * 0.9, 6, c);
  limb(G, [p0[0] + ca * L * 0.15, p0[1] + r * 0.75, p0[2] + sa * L * 0.15], [p1[0] - ca * L * 0.2, p1[1] + r * 0.7, p1[2] - sa * L * 0.2], r * 0.45, r * 0.4, 4, jit(C(0x5a6a2a), rnd));
  for (const [p, s] of [[p0, -1], [p1, 1]]) {
    const pts = [];
    for (let k = 0; k < 6; k++) { const t = k / 6 * 6.28; pts.push([p[0] - sa * Math.cos(t) * r * 0.95, p[1] + Math.sin(t) * r * 0.95, p[2] + ca * Math.cos(t) * r * 0.95]); }
    face(G, pts, C(0xa08660), [p[0] - ca * s, p[1], p[2] - sa * s]);
  }
}

function tree(G, D, rnd, t) {
  const r = mulberry(t.seed);
  if (t.kind === 'araucaria') araucaria(G, r, t.x, t.z, t.h, t.s);
  else if (t.kind === 'conifer') conifer(G, r, t.x, t.z, t.h, t.s);
  else if (t.kind === 'treefern') treeFern(G, r, t.x, t.z, t.h, t.s);
  else if (t.kind === 'cycad') cycad(G, r, t.x, t.z, t.h, t.s);
  else if (t.kind === 'snag') snag(G, r, t.x, t.z, t.h, t.s);
  else fern(G, r, t.x, t.z, t.s);
  // roots in the water: a reed ring and a stone
  if (!t.perim && t.kind !== 'fern' && r() < 0.6) reeds(D, r, t.x + 0.9, t.z - 0.6, 1.1, false);
  void rnd;
}

// the mud bank round a water outline: a low lip (0.25 m) with a wet inner slope, then out to the grass edge
function bank(G, rnd, W, out) {
  const n = W.length, wet = C(0x332a1c), mud = C(0x4a4226), lip = C(0x50502a);
  const crest = [], foot = [], edge = [];
  for (let k = 0; k < n; k++) {
    const p = W[k], o = out(p);
    edge.push([p.x, 0.02, p.z]);
    crest.push([p.x + p.nx * 0.45, 0.16 + rnd() * 0.1, p.z + p.nz * 0.45]);
    foot.push([p.x + p.nx * o, 0.01, p.z + p.nz * o]);
  }
  for (let k = 0; k < n; k++) {
    const k1 = (k + 1) % n, ref = [W[k].x, -40, W[k].z];
    face(G, [edge[k], edge[k1], crest[k1], crest[k]], jit(wet, rnd, 0.08), ref);
    face(G, [crest[k], crest[k1], foot[k1], foot[k]], jit(mix(mud, lip, rnd()), rnd, 0.08), ref);
  }
}

function swampGeo(G, D, rnd, sw, lod, bldAt) {
  const W = sw.water, n = W.length;
  G.bld = D.bld = -1;
  // pads, rocks and logs in the water, for the diplodocus' foot clearance (P4)
  sw.props = [];
  bank(G, rnd, W, (p) => (sw.side && !p.e ? 1.2 : 0.75 + p.bay * 0.9));
  // reeds and cattails along the water edge, thick enough to read as a hedge of "not here"
  for (let k = 0; k < n; k++) {
    const p = W[k], q = W[(k + 1) % n];
    const segs = Math.max(1, Math.round(Math.hypot(q.x - p.x, q.z - p.z) / 1.3));
    for (let j = 0; j < segs; j++) {
      const t = j / segs, x = p.x + (q.x - p.x) * t, z = p.z + (q.z - p.z) * t;
      if (sw.side && !p.e && rnd() < 0.6) continue;
      const inn = -0.2 + rnd() * 1.0, X = x - p.nx * inn, Z = z - p.nz * inn;
      G.bld = D.bld = bldAt(X, Z);
      const w = (j + k) % 2 ? G : D;
      if (rnd() < 0.8) reeds(w, rnd, X, Z, 1.0 + rnd() * 0.8, rnd() < 0.25);
      if (rnd() < 0.08) { const r = 0.3 + rnd() * 0.35, v0 = D.verts; rock(D, rnd, X - p.nx * 0.8, Z - p.nz * 0.8, r); sw.props.push({ x: X - p.nx * 0.8, z: Z - p.nz * 0.8, r, d: 1, v0, v1: D.verts }); }
    }
  }
  // islands: a mud hump with moss
  for (const i of sw.islands) {
    G.bld = bldAt(i.x, i.z);
    const ir = mulberry(i.seed);
    G.cyl(i.x, i.z, 0, 0.32, i.r, i.r * 0.72, 10, C(0x4a3c26), { topCol: jit(C(0x5a6430), ir) });
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28 + ir(); reeds(D, ir, i.x + Math.cos(a) * i.r * 0.95, i.z + Math.sin(a) * i.r * 0.95, 1.1, ir() < 0.3); }
  }
  if (sw.side) { G.bld = D.bld = -1; return; }
  // lily pads, rocks and a mossy log in the open water
  const area = sw.whw * sw.whd, inside = (x, z, m) => {
    const qx = Math.abs(x - sw.wx) - (sw.whw - sw.rmax), qz = Math.abs(z - sw.wz) - (sw.whd - sw.rmax);
    return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - sw.rmax < -m - sw.bay && !sw.islands.some((i) => Math.hypot(x - i.x, z - i.z) < i.r + 0.6);
  };
  const nl = Math.round(area / 9);
  for (let k = 0; k < nl; k++) {
    const cx = sw.wx + (rnd() - 0.5) * 2 * sw.whw, cz = sw.wz + (rnd() - 0.5) * 2 * sw.whd;
    if (!inside(cx, cz, 0.8)) continue;
    const m = 2 + Math.floor(rnd() * 4);
    for (let j = 0; j < m; j++) { const x = cx + (rnd() - 0.5) * 2.2, z = cz + (rnd() - 0.5) * 2.2; if (inside(x, z, 0.5)) { const r = 0.35 + rnd() * 0.3, w = j % 2 ? D : G, v0 = w.verts; lily(w, rnd, x, z, r); sw.props.push({ x, z, r, d: w === D ? 1 : 0, v0, v1: w.verts }); } }
  }
  for (let k = 0; k < Math.round(area / 140) + 1; k++) {
    const x = sw.wx + (rnd() - 0.5) * 2 * sw.whw, z = sw.wz + (rnd() - 0.5) * 2 * sw.whd;
    if (!inside(x, z, 1.2)) continue;
    G.bld = bldAt(x, z);
    const r = 0.6 + rnd() * 0.8, v0 = G.verts;
    rock(G, rnd, x, z, r, -0.2);
    sw.props.push({ x, z, r, d: 0, v0, v1: G.verts });
  }
  if (lod === 0 && rnd() < 0.75) {
    for (let t = 0; t < 10; t++) {
      const x = sw.wx + (rnd() - 0.5) * 2 * sw.whw, z = sw.wz + (rnd() - 0.5) * 2 * sw.whd;
      if (!inside(x, z, 2.5)) continue;
      G.bld = bldAt(x, z);
      const a = rnd() * 3.14, L = 3.5 + rnd() * 2.5, v0 = G.verts;
      log(G, rnd, x, z, a, L, 0.32 + rnd() * 0.12);
      const lg = { d: 0, v0, v1: G.verts };
      for (let k = -2; k <= 2; k++) sw.props.push({ x: x + Math.cos(a) * L * k / 4, z: z + Math.sin(a) * L * k / 4, r: 0.6, g: lg });
      break;
    }
  }
  G.bld = D.bld = -1;
}

function pond(G, D, rnd, p) {
  const n = p.kind === 'tiny' ? 10 : 16, W = [];
  const wr = p.kind === 'tiny' ? p.r - 0.5 : p.r - 0.7;
  for (let k = 0; k < n; k++) { const a = k / n * 6.28, w = 1 + 0.07 * Math.sin(a * 3 + p.x); W.push({ x: p.x + Math.cos(a) * wr * w, z: p.z + Math.sin(a) * wr * w, nx: Math.cos(a), nz: Math.sin(a) }); }
  bank(G, rnd, W, () => p.r + 0.45 - wr);
  for (let k = 0; k < n; k++) if (rnd() < 0.7) reeds(k % 2 ? G : D, rnd, W[k].x - W[k].nx * 0.2, W[k].z - W[k].nz * 0.2, 0.9 + rnd() * 0.6, rnd() < 0.3);
  if (p.kind === 'pond') for (let k = 0; k < 6; k++) { const a = rnd() * 6.28, rr = wr * (0.35 + rnd() * 0.4); lily(G, rnd, p.x + Math.cos(a) * rr, p.z + Math.sin(a) * rr, 0.35 + rnd() * 0.2); }
  rock(G, rnd, p.x, p.z, p.kind === 'tiny' ? 0.6 : 0.9, -0.25);
}

// basalt columns for the obelisk square
function columns(G, D, rnd, s) {
  const dark = C(0x4e4a48), top = C(0x5e6a34);
  const n = 7;
  for (let k = 0; k < n; k++) {
    const a = k / n * 6.28 + rnd() * 0.3, rr = k === 0 ? 0 : 0.9 + rnd() * 0.9, x = s.x + Math.cos(a) * rr, z = s.z + Math.sin(a) * rr;
    const h = k === 0 ? 7.5 : 2.5 + rnd() * 4;
    G.cyl(x, z, 0, h, 0.62, 0.58, 6, jit(dark, rnd), { topCol: jit(top, rnd), a0: rnd() });
  }
  for (let k = 0; k < 4; k++) { const a = rnd() * 6.28; fern(D, rnd, s.x + Math.cos(a) * 2.3, s.z + Math.sin(a) * 2.3, 0.7); }
}

// a raptor nest for the bandstand: a mud mound, a rim of sticks, a clutch of speckled eggs
function nest(G, D, rnd, s) {
  const { x, z } = s, R = s.r * 0.95;
  G.cyl(x, z, 0, 0.55, R, R * 0.8, 12, C(0x5a4630), { topCol: C(0x4a3a26) });
  G.cyl(x, z, 0.55, 0.85, R * 0.8, R * 0.55, 12, C(0x6a5638), { topCol: C(0x3e3020) });
  for (let k = 0; k < 16; k++) {
    const a = k / 16 * 6.28 + rnd() * 0.3, a2 = a + 0.9 + rnd() * 0.5, r0 = R * 0.72, y = 0.75 + rnd() * 0.15;
    limb(G, [x + Math.cos(a) * r0, y, z + Math.sin(a) * r0], [x + Math.cos(a2) * r0, y + 0.1, z + Math.sin(a2) * r0], 0.07, 0.05, 3, jit(C(0x8a6e48), rnd));
  }
  const egg = C(0xe8dcc0);
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * 6.28 + rnd() * 0.4, rr = k === 0 ? 0 : R * 0.32;
    G.blob(x + Math.cos(a) * rr, 1.05, z + Math.sin(a) * rr, 0.34, jit(egg, rnd, 0.06), rnd, 1.35, true);
  }
  for (let k = 0; k < 6; k++) { const a = rnd() * 6.28; rock(D, rnd, x + Math.cos(a) * (R + 0.4), z + Math.sin(a) * (R + 0.4), 0.3 + rnd() * 0.3); }
}

// the central crag: a stepped basalt mass offset north of the plaza, a waterfall down its camera face into the pool
function landmark(G, D, rnd, L) {
  const { rx, rz, rr } = L;
  // warm, banded rock (lighter toward the top) so the crag still reads as the landmark when pulled out
  const r1 = C(0x84766a), r2 = C(0x62564e), r3 = C(0x9c8c7a), r4 = C(0xb0a08a), moss = C(0x62762e);
  rockMass(G, rnd, rx, rz, rr, rr, [
    { y: -0.2, i0: 0, i1: 0.3 }, { y: 3.0, i0: 0.5, i1: 1.0, jy: 0.5, cr: 0.4 }, { y: 6.2, i0: 1.6, i1: 2.2, jy: 0.6, cr: 0.6 },
    { y: 9.2, i0: 2.6, i1: 3.1, jy: 0.6, cr: 0.7 }, { y: 11.0, i0: 3.3, i1: 3.6, jy: 0.4, cr: 0.5, cap: -0.5 },
  ], [r2, r1, r3, r4], moss, { rr: rr * 0.98, bay: 1.1, sp: 1.3 });
  // a second, taller spire on the far side for the silhouette
  const sx = rx - CAM[0] * 1.5 + CAM[1] * 1.3, sz = rz - CAM[1] * 1.5 - CAM[0] * 1.3;
  rockMass(G, rnd, sx, sz, 1.8, 1.8, [{ y: 8, i0: 0, i1: 0.3 }, { y: 13, i0: 0.35, i1: 0.6, jy: 0.5 }, { y: 16.5, i0: 0.8, i1: 1.1, cap: 0.4 }], [r3, r4], moss, { rr: 1.7, bay: 0.4, sp: 0.9 });
  // vegetation on the ledges
  for (let k = 0; k < 6; k++) {
    const a = rnd() * 6.28, lv = Math.floor(rnd() * 2), y = lv ? 6.2 : 3.0, ins = lv ? 2.3 : 1.1;
    const x = rx + Math.cos(a) * (rr - ins - 0.5), z = rz + Math.sin(a) * (rr - ins - 0.5);
    if (Math.cos(a) * CAM[0] + Math.sin(a) * CAM[1] > 0.8) continue;
    D.win = -9;
    for (let j = 0; j < 5; j++) frond(D, x, y, z, a + j * 1.25, 1.1, 0.5, 0.7, 0.18, C(0x5a842c), 2);
    D.win = 0;
  }
  cycad(G, rnd, rx - CAM[0] * 0.6, rz - CAM[1] * 0.6, 1.4, 0.9);
  // the waterfall: ribbons from a cleft at ~7.6 m down to the pool, bulging outward, turning white as they fall
  const top = [rx + CAM[0] * (rr - 3.0), 8.8, rz + CAM[1] * (rr - 3.0)], foot = [rx + CAM[0] * (rr + 0.45), 0.05, rz + CAM[1] * (rr + 0.45)];
  const sxn = [-CAM[1], CAM[0]], segs = 7;
  for (const [off, wd, push, k0] of [[0, 0.75, 0, 0], [-0.45, 0.28, 0.08, 1], [0.38, 0.22, 0.08, 1]]) {
    const fall = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs, out = Math.sin(t * Math.PI * 0.9) * 0.9 + t * 0.25 + push;
      fall.push([top[0] + (foot[0] - top[0]) * t + CAM[0] * out + sxn[0] * off, top[1] + (foot[1] - top[1]) * Math.pow(t, 1.3), top[2] + (foot[2] - top[2]) * t + CAM[1] * out + sxn[1] * off, wd * (1 + t * 0.6)]);
    }
    for (let i = 0; i < segs; i++) {
      if (k0 && (i + (off > 0 ? 1 : 0)) % 3 === 0) continue;
      const a = fall[i], b = fall[i + 1];
      const c = mix(C(0x8cc4c8), C(0xf0f8f4), (i + 0.5) / segs * (k0 ? 0.6 : 1) + (k0 ? 0.4 : 0));
      face(G, [[a[0] - sxn[0] * a[3], a[1], a[2] - sxn[1] * a[3]], [a[0] + sxn[0] * a[3], a[1], a[2] + sxn[1] * a[3]], [b[0] + sxn[0] * b[3], b[1], b[2] + sxn[1] * b[3]], [b[0] - sxn[0] * b[3], b[1], b[2] - sxn[1] * b[3]]], c, [rx, a[1], rz], 0.35);
    }
  }
  // foam where it lands, and a stone rim round the pool
  for (let k = 0; k < 4; k++) knob(G, rnd, foot[0] + (rnd() - 0.5) * 1.6, 0.08, foot[2] + (rnd() - 0.5) * 1.6, 0.4 + rnd() * 0.3, C(0xe8f2ee), 0.3);
  for (let k = 0; k < 22; k++) {
    const a = k / 22 * 6.28 + rnd() * 0.15, rr2 = L.r - 0.3 + rnd() * 0.4;
    rock(G, rnd, L.x + Math.cos(a) * rr2, L.z + Math.sin(a) * rr2, 0.35 + rnd() * 0.3, -0.05, rnd() < 0.5);
  }
  for (let k = 0; k < 10; k++) { const a = rnd() * 6.28, rr2 = L.r - 0.9; reeds(D, rnd, L.x + Math.cos(a) * rr2, L.z + Math.sin(a) * rr2, 1.0, rnd() < 0.3); }
  return { top, foot };
}

// small bones and a rib cage or two on the open grass, all under 0.5 m
function bones(G, rnd, x, z) {
  const c = C(0xe2d6bc), a = rnd() * 6.28, ca = Math.cos(a), sa = Math.sin(a);
  limb(G, [x - ca * 1.6, 0.12, z - sa * 1.6], [x + ca * 1.6, 0.16, z + sa * 1.6], 0.09, 0.07, 4, c);
  for (let k = -3; k <= 3; k++) {
    const bx = x + ca * k * 0.42, bz = z + sa * k * 0.42, L = 0.9 - Math.abs(k) * 0.1;
    for (const s of [-1, 1]) limb(G, [bx, 0.16, bz], [bx - sa * s * L, 0.42 - 0.3 * (1 - Math.abs(k) / 4), bz + ca * s * L], 0.04, 0.03, 3, mul(c, 0.95));
  }
  G.blob(x + ca * 2.0, 0.2, z + sa * 2.0, 0.32, mul(c, 0.9), rnd, 0.6);
}

function tuft(G, rnd, x, z, h, col) {
  G.win = -9;
  for (let k = 0; k < 3; k++) {
    const a = rnd() * 6.28, l = 0.12 + rnd() * 0.1;
    blade(G, x + (rnd() - 0.5) * 0.2, z + (rnd() - 0.5) * 0.2, 0, [x + Math.cos(a) * l, h * (0.7 + rnd() * 0.4), z + Math.sin(a) * l], 0.06, jit(col, rnd), mul(col, 0.8));
  }
  G.win = 0;
}

function flowers(G, rnd, x, z) {
  const col = C(pick(rnd, [0xe8483a, 0xf2c83a, 0xf4f0e8, 0xb06ad8, 0xf08a3a]));
  for (let k = 0; k < 4; k++) {
    const fx = x + (rnd() - 0.5) * 0.7, fz = z + (rnd() - 0.5) * 0.7, y = 0.18 + rnd() * 0.12, r = 0.1;
    G.tri([fx - r, y, fz], [fx + r * 0.5, y + 0.02, fz + r * 0.87], [fx + r * 0.5, y + 0.02, fz - r * 0.87], k % 2 ? col : mul(col, 0.88));
  }
}

// cheap forest for the visual-only outer ring, plus a few volcano cones lost in the haze
function outerForest(G, rnd, b) {
  const n = Math.max(2, Math.round(b.w * b.d / 38));
  for (let k = 0; k < n; k++) {
    const x = b.x + (rnd() - 0.5) * b.w, z = b.z + (rnd() - 0.5) * b.d, s = 1.0 + rnd() * 0.8, h = (8 + rnd() * 9) * s * 0.8;
    const c = jit(C(rnd() < 0.3 ? 0x34482a : 0x26381e), rnd, 0.12);
    G.cyl(x, z, h * 0.25, h, 2.2 * s, 0.02, 6, c, { top: false, a0: rnd() });
    G.cyl(x, z, h * 0.12, h * 0.25, 1.4 * s, 2.2 * s, 6, mul(c, 0.7), { top: false });
  }
}

function volcano(G, rnd, x, z, R, H) {
  const c = C(0x5a4e48), c2 = C(0x4a3c38), n = 14, top = R * 0.16;
  for (let k = 0; k < n; k++) {
    const a = k / n * 6.28, b = (k + 1) / n * 6.28, j = 0.85 + rnd() * 0.3;
    const P = (an, r, y) => [x + Math.cos(an) * r, y, z + Math.sin(an) * r];
    G.quad(P(b, R, 0), P(a, R * j, 0), P(a, R * 0.45, H * 0.55), P(b, R * 0.45, H * 0.55), k % 2 ? c : c2);
    G.quad(P(b, R * 0.45, H * 0.55), P(a, R * 0.45, H * 0.55), P(a, top, H), P(b, top, H), k % 2 ? mul(c, 0.9) : c2);
    G.quad(P(a, top, H), P(a, top * 0.6, H - 2), P(b, top * 0.6, H - 2), P(b, top, H), C(0x2a1a14));
  }
}

// drops the swamp props a wading diplodocus' legs would pass through (placeDiplos marks them): their triangles collapse
export function hideProps(city) {
  const pos = city.geometry.getAttribute('position'), a = pos.array;
  let n = 0;
  for (const sw of city.life.swamps) for (const p of sw.props || []) {
    if (!p.hide) continue;
    for (let i = p.a0 + 1; i < p.a1; i++) { a[i * 3] = a[p.a0 * 3]; a[i * 3 + 1] = a[p.a0 * 3 + 1]; a[i * 3 + 2] = a[p.a0 * 3 + 2]; }
    p.hide = false; n++;
  }
  if (n) pos.needsUpdate = true;
  return n;
}

export function buildPlains(map, quality, T) {
  void quality; void T;
  const L = plainsLayout(map);
  const G = new GeoWriter(), D = new GeoWriter();
  const rnd = mulberry(map.seed * 53 + 5);
  const blds = [];
  let innerVerts = -1;
  for (const b of map.buildings) if (!b.outer) blds.push({ x0: b.x - b.w / 2, z0: b.z - b.d / 2, x1: b.x + b.w / 2, z1: b.z + b.d / 2, top: 0.5, cut: 0, want: 0 });
  const bldAt = (x, z) => { for (let i = 0; i < blds.length; i++) { const b = blds[i]; if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) return i; } return -1; };
  for (const sw of L.swamps) swampGeo(G, D, rnd, sw, 0, bldAt);
  for (const t of L.trees) { G.bld = D.bld = bldAt(t.x, t.z); tree(G, D, rnd, t); }
  G.bld = D.bld = -1;
  for (const p of L.ponds) pond(G, D, rnd, p);
  for (const s of map.statues) { if (s.kind === 'obelisk') columns(G, D, rnd, s); else if (s.kind === 'bandstand') nest(G, D, rnd, s); }
  const fall = landmark(G, D, rnd, L.land);
  // open ground: low tufts, flowers in the meadows, the odd skeleton; nothing above 0.5 m
  const H = map.size / 2 - map.edge - 1, walk = (x, z) => !map.walkable || map.walkable(x, z);
  const grass = [C(0x8a8a3a), C(0x9a9244), C(0x6e7a30), C(0xa89a52)];
  for (let k = 0; k < 2800; k++) {
    const x = (rnd() * 2 - 1) * H, z = (rnd() * 2 - 1) * H;
    if (walk(x, z)) tuft(D, rnd, x, z, 0.28 + rnd() * 0.2, pick(rnd, grass));
  }
  for (const m of L.meadows) {
    const r2 = mulberry(m.seed), nf = Math.round(m.r * 1.6);
    for (let k = 0; k < nf; k++) { const a = r2() * 6.28, rr = Math.sqrt(r2()) * m.r * 0.8, x = m.x + Math.cos(a) * rr, z = m.z + Math.sin(a) * rr; if (walk(x, z)) flowers(D, r2, x, z); }
  }
  for (let k = 0, m = 0; k < 40 && m < 5; k++) {
    const x = (rnd() * 2 - 1) * H, z = (rnd() * 2 - 1) * H;
    if (!walk(x, z) || !walk(x + 2.5, z) || !walk(x - 2.5, z) || Math.hypot(x - L.land.x, z - L.land.z) < 14) continue;
    bones(D, rnd, x, z); m++;
  }
  for (let k = 0; k < 90; k++) {
    const x = (rnd() * 2 - 1) * H, z = (rnd() * 2 - 1) * H;
    if (walk(x, z)) knob(D, rnd, x, 0.03, z, 0.12 + rnd() * 0.2, jit(C(0x8a8070), rnd), 0.5);
  }
  innerVerts = G.verts;
  for (const b of map.buildings) if (b.outer) outerForest(G, rnd, b);
  const R = map.size / 2;
  for (const [x, z, r, h] of [[-R * 0.9, -R * 2.3, 70, 62], [-R * 2.2, -R * 0.7, 56, 48], [R * 0.6, -R * 2.5, 48, 40]]) volcano(G, rnd, x, z, r, h);
  const baseVerts = G.verts;
  G.append(D);
  for (const sw of L.swamps) for (const p of sw.props || []) { const q = p.g || p; p.a0 = q.v0 + (q.d ? baseVerts : 0); p.a1 = q.v1 + (q.d ? baseVerts : 0); }
  for (let i = 0; i < blds.length; i++) if (G.tops[i] > 0) blds[i].top = G.tops[i];
  const geometry = G.build();
  const range = (n) => { const g = new THREE.BufferGeometry(); for (const k of Object.keys(geometry.attributes)) g.setAttribute(k, geometry.getAttribute(k)); g.setDrawRange(0, n); return g; };
  const reflGeometry = range(baseVerts), liteGeometry = range(baseVerts), reflCheap = range(innerVerts);
  const { water, jets } = fountainWater(map);
  // life: P3 (wading diplodocuses, renderer.js + diplo.js) and P4 (critters scattering from packs)
  const life = { wading: L.wading, swamps: L.swamps, trees: L.trees, blds, inWater: swampWater, open: walk, land: L.land, half: H };
  return { geometry, reflGeometry, liteGeometry, reflCheap, halos: new Float32Array(0), water, jets, verts: G.verts, baseVerts, blds, props: [], bulbs: [], fall, life };
}
