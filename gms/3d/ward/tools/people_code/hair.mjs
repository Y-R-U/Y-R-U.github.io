// Hair as ribbons of strands grown over the head field, following a flow direction for each style. Head-local mm.
import { clamp, mix, ss, gs, curve, noise, rng } from './sdf.mjs'; import { grad } from './mesh.mjs';
const N3 = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], X3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export function hairline(sex, w = 0) {      // lowest hair height by azimuth (0 = front, 180 = back)
  const M = sex === 'man', k = M ? 1 : 0.95;
  const c = curve([[0, (M ? 71 : 68) + w * 14], [16, (M ? 73 : 68) + w * 26], [29, (M ? 71 : 62) + w * 22], [40, (M ? 55 : 48) + w * 8], [48, 33], [55, M ? 8 : 12], [59, M ? -16 : 0], [65, M ? -18 : -4], [70, 4], [76, 16], [98, 15], [108, -8], [120, -42], [140, -66], [180, -70]].map(([a, y]) => [a, y * k]));
  return (x, y, z) => { const a = Math.atan2(Math.abs(x), z + 4) * 57.3; return y - c(a) - 2.2 * noise(x / 6, y / 9, z / 6) - 1.5 * noise(x / 2.5, 3, z / 2.5); };
}
const STYLES = {
  short: { n: 240, part: 26, len: p => 26 + 34 * ss(25, 80, p[1]) * ss(-80, 20, p[2]), h: p => 3 + 11 * ss(20, 95, p[1]), w: 15, seg: 4,
    dir: (p, n, s) => { const top = ss(35, 82, p[1]), side = p[0] > s.part ? 1 : -1; return [side * mix(0.12, 0.9, top), mix(-1, 0.1, top), mix(-0.35, 0.35 * ss(-30, 60, p[2]) - 0.25, top)]; }, lift: p => 0.4 * ss(45, 72, p[2]) * ss(40, 70, p[1]) + 0.06 },
  swept: { n: 212, len: p => 24 + 52 * ss(30, 80, p[1]) * ss(-90, 30, p[2]), h: p => 3 + 15 * ss(15, 95, p[1]), w: 16, seg: 5,
    dir: (p, n) => { const top = ss(20, 80, p[1]); return [p[0] / 90 * 0.6, mix(-0.8, 0.15, top) - 0.6 * ss(20, -60, p[2]), -1]; }, lift: p => 0.75 * ss(40, 80, p[2]) * ss(40, 70, p[1]) + 0.1 },
  crop: { n: 330, flat: 1, len: p => 15 + 9 * ss(40, 90, p[1]), h: p => 1.2 + 4.5 * ss(20, 95, p[1]), w: 12, seg: 2, dir: p => [p[0] / 80 * 0.4, mix(-1, 0, ss(30, 90, p[1])), mix(-0.5, -0.8, ss(30, 80, p[1]))], lift: () => 0.12 },
  curly: { n: 205, len: () => 40, h: p => 8 + 14 * ss(-20, 90, p[1]), w: 18, seg: 5, curl: 7, dir: (p, n, s, r) => [r() - 0.5, r() - 0.6, r() - 0.5], lift: () => 0.9 },
  bob: { n: 180, part: 10, len: p => 175 + 34 * ss(-20, 95, p[1]) + 40 * ss(20, 95, p[1]) - 40 * ss(-20, -70, p[1]), h: (p, t) => 5 + 13 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.62), w: 23, seg: 7, end: -112,
    dir: (p, n, s) => { const side = p[0] > s.part ? 1 : -1, top = ss(40, 100, p[1]); return [side * top * 1.2, -1 + 0.9 * top, -0.25 - 0.35 * ss(20, 80, p[2])]; }, lift: p => 0.35 * ss(30, 90, p[1]), fall: 1, bend: 0.35 },
  tied: { n: 215, len: p => Math.hypot(p[0], p[1] - 22, p[2] + 96) * 1.12 + 6, h: (p, t) => 3 + 7 * Math.sin(Math.min(1, t * 1.1) * Math.PI), w: 17, seg: 6, to: [0, 22, -100], bun: 30, dir: (p) => [-p[0], 22 - p[1], -100 - p[2]], lift: p => 0.3 * ss(30, 80, p[2]) },
  pixie: { n: 260, part: -24, len: p => 38 + 46 * ss(15, 85, p[1]) * ss(-80, 20, p[2]), h: p => 4 + 12 * ss(10, 95, p[1]), w: 16, seg: 5,
    dir: (p, n, s) => { const top = ss(35, 90, p[1]), side = p[0] > s.part ? 1 : -1; return [side * mix(0.1, 1, top), mix(-1, -0.15, top), mix(-0.15, 0.5 * ss(0, 70, p[2]) - 0.4, top)]; }, lift: p => 0.35 * ss(45, 72, p[2]) * ss(40, 70, p[1]) + 0.12, fall: 0.4 },
};
export const STYLE_NAMES = { man: ['short', 'swept', 'crop', 'curly'], woman: ['bob', 'tied', 'pixie', 'curly'] };
export function growHair(name, f, sex) {
  const s = STYLES[name], r = rng(name.length * 77 + name.charCodeAt(0)), line = hairline(sex), g = [0, 0, 0], V = [], N = [], U = [], T = [], C = [];
  const normal = p => N3(grad(f, ...p, 2.5, g).slice()), onto = (p, h) => { for (let i = 0; i < 4; i++) { const d = f(...p) - h; grad(f, ...p, 1.5, g); const l = dot(g, g); if (l < 0.05) break; p = p.map((v, k) => v - g[k] * clamp(d, -8, 8) / Math.max(l, 0.4)); } return p; };
  const roots = []; for (let i = 0; i < s.n; i++) { let best = null, bd = -1; for (let t = 0; t < 14; t++) { const d = N3([r() - 0.5, r() - 0.42, r() - 0.5]); let p = [d[0] * 80, 25 + d[1] * 85, d[2] * 95]; p = onto(p, 0); const l = line(...p); if (l < 0.5) continue; if (Math.abs(p[0]) > 54 && p[2] < 34 && p[2] > -50 && p[1] < 23 || p[1] < -25 && l < 11) continue; let m = 1e9; for (const q of roots) m = Math.min(m, Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])); m *= 1 + 0.8 * ss(22, 4, l); if (m > bd) { bd = m; best = p; } } if (best) roots.push(best); }
  if (s.part !== undefined) for (let i = 0; i < 30; i++) { const z = mix(78, -40, (i >> 1) / 14.5); let p = onto([s.part + (i % 2 ? 1.5 : -1.5), 90 - Math.max(0, z - 20) * 0.35, z], 0); if (line(...p) > 1) roots.push(p); }
  const rib = (pts, nor, w, shade, v0 = 0) => { const n = pts.length, b = V.length / 3, col = Math.floor(r() * 4) / 4; for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], c = pts[Math.min(n - 1, i + 1)], d = N3(c.map((v, k) => v - a[k])), sd = N3(X3(d, nor[i])), t = i / (n - 1), ww = w * (0.8 + 0.35 * Math.sin(t * Math.PI)) * (1 - 0.55 * t * t); for (const q of [-1, 1]) { V.push(...pts[i].map((v, k) => v + sd[k] * q * ww / 2 - nor[i][k] * ww * 0.09)); const nn = N3(nor[i].map((v, k) => v + sd[k] * q * 0.35)); N.push(...nn); U.push(col + (q > 0 ? 0.245 : 0.005), v0 + t * (0.98 - v0)); C.push(s.flat ? mix(0.8, 1, t) * (0.9 + 0.1 * shade) : shade * mix(0.62, 1, ss(0, 0.55, t))); } } for (let i = 0; i < n - 1; i++) { const a = b + i * 2; T.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } };
  for (const root of roots) {
    const L = s.len(root) * mix(0.82, 1.15, r()), lay = r(), step = L / s.seg, n0 = normal(root); let p = root.map((v, k) => v - n0[k] * 1.0), nn = n0; const edge = ss(14, 2, line(...root)), pts = [p], nor = [n0], jit = [r() - 0.5, r() - 0.5, r() - 0.5].map(v => v * (s.fall ? 0.2 : 0.3)), side = root[0] > (s.part ?? 0) ? 1 : -1; let d = null;
    for (let i = 1; i <= s.seg; i++) {
      const t = i / s.seg; let w = s.dir(p, nn, { part: s.part ?? 0 }, r); if (s.part !== undefined && Math.abs(root[0] - s.part) < 30) w[0] = Math.abs(w[0]) * side; w = N3(w).map((v, k) => v + jit[k]); const k0 = dot(w, nn); w = N3(w.map((v, k) => v - nn[k] * k0)); const up = i === 1 ? s.lift(root) * (1 - 0.3 * edge) : 0; w = N3(w.map((v, k) => v + nn[k] * up)); d = d ? N3(d.map((v, k) => v * 0.45 + w[k])) : w;
      if (s.fall && p[1] < 20) d = N3([d[0] * (1 - s.fall * 0.5), d[1] - s.fall, d[2] * (1 - s.fall * 0.4)]);
      let q = p.map((v, k) => v + d[k] * step); const h = (s.h(root, t) * (0.72 + 0.33 * lay) + 2.4 * noise(root[0] / 14 + 9, root[1] / 14, root[2] / 14)) * ss(0, 0.3, t + 0.15), fv = f(...q);
      if (s.fall && q[1] < -5) { if (fv < h || q[1] > -34) q = onto(q, h); if (s.bend && q[1] < -70) { q[0] *= 1 - 0.07 * s.bend; } if (s.end && q[1] < s.end + 14 * lay) q[1] = mix(q[1], s.end + 14 * lay, 0.85); } else q = onto(q, Math.max(h, q[1] < -15 ? 3.5 : 1));
      if (s.curl) q = q.map((v, k) => v + nn[k] * s.curl * 0.6 * Math.sin(t * 7 + lay * 9) + (r() - 0.5) * s.curl);
      p = q; nn = s.fall && q[1] < -40 ? N3(nor.at(-1).map((v, k) => v * 0.8 + 0.2 * [q[0] / 80, 0, (q[2] + 10) / 90][k])) : normal(q); pts.push(p); nor.push(nn);
    }
    rib(pts, nor, s.w * mix(0.8, 1.2, r()) * (1 - 0.35 * edge), 0.72 + 0.28 * lay + 0.1 * (r() - 0.5));
  }
  if (s.bun) for (let i = 0; i < 26; i++) { const a = r() * 6.28, e = Math.acos(2 * r() - 1), c = [0, s.to[1] + 2, s.to[2] - s.bun * 0.55], ax = N3([Math.sin(e) * Math.cos(a) * 0.4, Math.cos(e) * 0.5, i % 3 ? 1 : 0.12]), u = N3(X3(ax, [0, 1, 0.3])), v = X3(ax, u), R = s.bun * mix(0.8, 1.02, r()), off = (r() - 0.5) * 1.3, pts = [], nor = [], a0 = r() * 6.28; for (let k = 0; k <= 6; k++) { const q = a0 + k * 0.5, n = N3(ax.map((x, j) => x * Math.sin(off) + (u[j] * Math.cos(q) + v[j] * Math.sin(q)) * Math.cos(off))); nor.push(n); pts.push(n.map((x, j) => c[j] + x * R * [1, 1, 0.8][j])); } rib(pts, nor, 17, 0.7 + 0.3 * r(), 0.15); }
  return { V, N, U, T, C };
}
export function lashes(P, eye, surf) {      // upper and lower lash fringes, one ribbon per lid
  const V = [], N = [], U = [], T = [], C = [], n = 12;
  for (const s of [1, -1]) for (const low of [0, 1]) { const b = V.length / 3; for (let i = 0; i <= n; i++) { const t = i / n, o = mix(P.inX + 2.2, P.outX - 0.4, t), y = low ? eye.lo(o) : eye.up(o), z = surf(P.ex + o, P.ey + y) - 0.5, L = (low ? 1.7 : 5.4) * (P.adam ? 0.72 : 1) * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, t * 0.72 + 0.12))), fan = (t - 0.35) * 0.9; V.push(s * (P.ex + o), P.ey + y, z); V.push(s * (P.ex + o + L * fan * 0.8), P.ey + y + (low ? -L * 0.75 : L * 0.55), z + L * (low ? 0.5 : 0.85)); for (let k = 0; k < 2; k++) { N.push(0, 0.3, 0.95); C.push(-1); } U.push(t * 0.98, low ? 0.02 : 0.02, t * 0.98, 0.98); } for (let i = 0; i < n; i++) { const a = b + i * 2; T.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  return { V, N, U, T, C };
}
