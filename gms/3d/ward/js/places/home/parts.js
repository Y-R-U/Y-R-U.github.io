// Shapes shared by many things in the house and yard.
import { rbox, box, lathe, cyl, tube, bends, ball, surf, noise, rng, geom, xf, lerp, smooth, quad, plate, rect } from '../../props/geo.js';
import { slice } from './art.js';
const { sin, cos, PI, hypot, abs, max, min } = Math;
export const X90 = [PI / 2, 0, 0], BRASS = '#b99b55', OAK = '#a8743f', DARKWOOD = '#6d4526', PINE = '#cfa066', STEEL = '#c9cdce', WHITE = '#f1eee4';
export const lump = (r, seed, k = 0.25, seg = 8, sq = 1) => { const g = ball(r, r * sq, r, seg), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = 1 + k * noise(x / r * 1.7 + seed, y / r * 1.7 + z / r * 1.3 + seed * 2); p.setXYZ(i, x * q, y * q, z * q); } g.computeVertexNormals(); return g; };
export const legs = (k, fn, h, w, d, c, t = 0.045, y = 0) => { for (const x of [-1, 1]) for (const z of [-1, 1]) fn.call(k, rbox(t, h, t, 0.006), c, [x * (w / 2 - t / 2), y + h / 2, z * (d / 2 - t / 2)]); };
// flat, ragged heap: soil, crumbs, spilt sugar
export const spill = (r, h, seed, seg = 20) => { const g = lathe([[0, h], [r * 0.35, h * 0.8], [r * 0.75, h * 0.3], [r, 0.001]], seg, { crease: 180 }), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), q = 1 + 0.26 * sin(a * 2 + seed) * cos(a * 3 + seed * 2) + 0.12 * sin(a * 7 + seed); p.setXYZ(i, p.getX(i) * q, p.getY(i) * (1 + 0.6 * noise(p.getX(i) * 40 + seed, p.getZ(i) * 40)), p.getZ(i) * q); } g.computeVertexNormals(); return g; };
// Pottery that is already in pieces: tiers = [[profile from bottom to top, number of pieces]]. Whole, the seams do not show; from step `loose` on they lie about.
export function shards(k, name, tiers, color, { at = [0, 0, 0], loose = 3, rough = 0.5, seg = 20, turn = 0, tint = null } = {}) {
  let n = 0; tiers.forEach(([profile, pieces], t) => { let a = turn + t * 0.6; const cut = Array.from({ length: pieces }, (_, i) => 1 + 0.45 * sin(i * 2.7 + t * 1.9 + turn)), sum = cut.reduce((x, y) => x + y, 0);
    for (const c of cut) { const arc = c / sum * 2 * PI, s = a; a += arc; k.part(name + n++, { loose }, () => k.solid(lathe(profile, max(3, Math.round(seg * arc / 6.283)), { arc, start: s, crease: 60 }), tint ? tint(n) : color, at, null, null, rough)); } });
}
export const stuffing = (k, n, spots) => { for (let i = 0; i < n; i++) k.part('stuff' + i, { hidden: true, loose: i < spots.length ? 0 : 2 + i % 2, flat: true, size: 0.03, pivot: spots[i] || [0, 0.03, 0] }, () => k.matte(lump(0.05 + 0.02 * (i % 3), i * 3, 0.5, 8, 0.6), '#f2efe4', spots[i] || [0, 0.03, 0])); };

// ---- leaves ----
// One leaf = 4 corners, 2 triangles, folded along the middle. list: [x, y, z, normal x, y, z, length, width, colour r, g, b, sway]
export function leaves(list, seed = 1) {
  const R = rng(seed), pos = [], nor = [], uv = [], col = [], idx = [];
  for (const [x, y, z, nx, ny, nz, L, W, r, g, b, s = 1, up = 0.55] of list) {
    let ax = R() - 0.5, ay = R() * 0.7 - 0.45, az = R() - 0.5; const d = ax * nx + ay * ny + az * nz; ax += nx * (up - d); ay += ny * (up - d); az += nz * (up - d); let l = hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l;       // where it points
    let bx = ay * nz - az * ny, by = az * nx - ax * nz, bz = ax * ny - ay * nx; l = hypot(bx, by, bz) || 1; bx /= l; by /= l; bz /= l; const mx = by * az - bz * ay, my = bz * ax - bx * az, mz = bx * ay - by * ax, o = pos.length / 3, f = W * 0.28, sg = mx * nx + my * ny + mz * nz < 0 ? -1 : 1;
    pos.push(x, y, z, x + ax * L * 0.45 + bx * W / 2 + mx * f * sg, y + ay * L * 0.45 + by * W / 2 + my * f * sg, z + az * L * 0.45 + bz * W / 2 + mz * f * sg, x + ax * L, y + ay * L, z + az * L, x + ax * L * 0.45 - bx * W / 2 + mx * f * sg, y + ay * L * 0.45 - by * W / 2 + my * f * sg, z + az * L * 0.45 - bz * W / 2 + mz * f * sg);
    for (const q of [0, 0.5, 0, -0.5]) { const X = mx * sg * 0.55 + nx * 0.75 + bx * q, Y = my * sg * 0.55 + ny * 0.75 + by * q, Z = mz * sg * 0.55 + nz * 0.75 + bz * q, m = hypot(X, Y, Z) || 1; nor.push(X / m, Y / m, Z / m); } uv.push(0.6 * s, 0, s, 0, s, 0, s, 0); for (const q of [0.72, 1, 1.12, 1]) col.push(r * q, g * q, b * q); idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const g = geom(pos, nor, uv, idx); g.userData.col = col; return g;
}
// puts leaf geometry into a kit without losing its own colours
export function addLeaves(k, g) { k.add('leaf', g); const l = k.parts.leaf, o = l.at(-1); o.attributes.color.array.set(g.userData.col); return k; }
// How a crown looks after each blow. Every leaf decides once whether it falls; fallen ones lie flat around the plant, the rest sag.
export const shed = ({ R = 0.45, fall = [0, 0.22, 0.56, 0.9], sag = [1, 0.96, 0.8, 0.42], spread = [1, 1.02, 1.1, 1.3], h = 1 } = {}) => (step, { pos, nor, count, dir, e }) => {
  const P = new Float32Array(pos.length), N = new Float32Array(nor.length), H = (i, n) => { const s = sin(i * 12.9898 + n * 78.233 + e.id.length * 3.1 + e.home.x * 7.7) * 43758.5453; return s - Math.floor(s); };
  for (let i = 0; i * 4 < count; i++) {
    const o = i * 12, cx = (pos[o] + pos[o + 6]) / 2, cy = (pos[o + 1] + pos[o + 7]) / 2, cz = (pos[o + 2] + pos[o + 8]) / 2, f = H(i, 1) < fall[step] && cy > 0.02;
    if (f) {
      const a = H(i, 2) * 6.283, r = R * (0.35 + 1.25 * H(i, 3) ** 0.7), x = cx * 0.35 + cos(a) * r + dir[0] * R * 0.55, z = cz * 0.35 + sin(a) * r + dir[1] * R * 0.55, y = 0.007 + 0.035 * H(i, 5) * max(0, 1 - r / (R * 1.4)), t = H(i, 4) * 6.283, L = hypot(pos[o + 6] - pos[o], pos[o + 7] - pos[o + 1], pos[o + 8] - pos[o + 2]), W = hypot(pos[o + 3] - pos[o + 9], pos[o + 4] - pos[o + 10], pos[o + 5] - pos[o + 11]), c = cos(t), s = sin(t), tl = (H(i, 6) - 0.5) * 0.5;
      [[-L / 2, 0, 0], [0, W / 2, 0.006], [L / 2, 0, L * 0.12 * H(i, 7)], [0, -W / 2, 0.006]].forEach(([u, v, w], q) => { P[o + q * 3] = x + u * c - v * s; P[o + q * 3 + 1] = y + w; P[o + q * 3 + 2] = z + u * s + v * c; N[o + q * 3] = tl; N[o + q * 3 + 1] = 0.95; N[o + q * 3 + 2] = tl; });
    } else {
      const k = max(0, cy / h), lean = [0, 0.03, 0.12, 0.22][step] * k, nx = cx * spread[step] + dir[0] * lean, ny = cy * sag[step] + 0.012, nz = cz * spread[step] + dir[1] * lean;
      for (let q = 0; q < 12; q += 3) { P[o + q] = pos[o + q] - cx + nx; P[o + q + 1] = max(0.006, pos[o + q + 1] - cy + ny); P[o + q + 2] = pos[o + q + 2] - cz + nz; N[o + q] = nor[o + q]; N[o + q + 1] = nor[o + q + 1]; N[o + q + 2] = nor[o + q + 2]; }
    }
  }
  return { pos: P, nor: N, lift: 0.8 };
};
// A row of books: spines drawn, pages and covers modelled as blocks of three or four
export function books(k, x0, x1, y, z, d, seed, loose = 0) {
  const R = rng(seed); let x = x0, i = 0; while (x < x1 - 0.03) { const w = min(x1 - x, 0.09 + 0.07 * R()), h = 0.19 + 0.06 * R(), u = R() * 0.8, c = ['#7a2f27', '#2f4a63', '#8a5a3a', '#3f6b4a', '#c9a24a'][R() * 5 | 0], lean = R() < 0.2 ? 0.08 : 0;
    k.part(`b${seed}_${i++}`, loose ? { loose } : { still: true }, () => { k.matte(box(w - 0.002, h, d), c, [x + w / 2, y + h / 2, z], [0, 0, -lean]); k.art(w - 0.003, h - 0.002, slice('books', u, u + w * 1.35), [x + w / 2, y + h / 2, z + d / 2 + 0.0012], [0, 0, -lean]); k.matte(box(w - 0.012, 0.004, d - 0.01), '#e9e0c6', [x + w / 2, y + h, z - 0.002], [0, 0, -lean]); }); x += w + 0.001; }
}
// soft bulging block: seat and back cushions
export const plump = (w, h, d, b = 0.018, seed = 1) => { const g = rbox(w, h, d, min(w, h, d) * 0.32, 3, [5, 2, 4]), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), u = 1 - (2 * x / w) ** 2, v = 1 - (2 * y / h) ** 2, q = 1 - (2 * z / d) ** 2, s = 1 + 0.25 * noise(x * 7 + seed, z * 7 + y * 5); p.setXYZ(i, x + Math.sign(x) * b * 0.6 * max(0, v * q) * s, y + Math.sign(y) * b * max(0, u * q) * s, z + Math.sign(z) * b * max(0, u * v) * s); } g.computeVertexNormals(); return g; };
export { rbox, box, lathe, cyl, tube, bends, ball, surf, noise, rng, xf, lerp, smooth, quad, plate, rect, sin, cos, PI, hypot, abs, max, min };
