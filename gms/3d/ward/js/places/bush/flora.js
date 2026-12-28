import { sendInstances } from '../vegetation.js';
// Trees and undergrowth, drawn with their own instancing: every kind and distance level is one mesh whose list of plants is refilled as the camera moves.
import * as THREE from 'three';
import { Cards } from './kitflora.js';
import { CELL, atlas, bark } from './art.js';
import { patch, depthMaterial } from './shading.js';
import { TREES, UNDER } from './layout.js';
import { rng, noise } from './plan.js';
const { sin, cos, PI, sqrt, max, min, abs, hypot } = Math, V = (...a) => new THREE.Vector3(...a);

class Wood {      // tapered, bent tubes with bark running along them
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.col = []; this.idx = []; }
  tube(P, r, seg, { flare = 0, color = () => [1, 1, 1], rep = 1 } = {}) {
    const o = this.pos.length / 3, n = P.length; let N = V(1, 0, 0), len = 0;
    for (let i = 0; i < n; i++) {
      const t = P[min(n - 1, i + 1)].clone().sub(P[max(0, i - 1)]).normalize(); N.addScaledVector(t, -N.dot(t)).normalize(); const S = t.clone().cross(N), u = i / (n - 1); if (i) len += P[i].distanceTo(P[i - 1]); const c = color(u, P[i].y);
      for (let j = 0; j <= seg; j++) { const a = j / seg * 2 * PI, w = flare * max(0, 1 - P[i].y / 0.75) ** 2, k = r(u) * (1 + w * (0.55 + 0.5 * sin(a * 3 + 1) + 0.3 * sin(a * 5)) + 0.05 * noise(cos(a) * 2 + i, sin(a) * 2 + i * 0.7)), x = cos(a), y = sin(a); this.pos.push(P[i].x + (N.x * x + S.x * y) * k, P[i].y + (N.y * x + S.y * y) * k, P[i].z + (N.z * x + S.z * y) * k); this.nor.push(N.x * x + S.x * y, N.y * x + S.y * y + w * 0.3, N.z * x + S.z * y); this.uv.push(j / seg * rep, len / 1.7); this.col.push(...c); }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = o + i * (seg + 1) + j, b = a + seg + 1; this.idx.push(a, a + 1, b, b, a + 1, b + 1); } return this;
  }
  geometry() { const g = Cards.prototype.geometry.call(this); g.computeVertexNormals(); return g; }
}
// species: height, trunk radius, how the crown is built
const SPEC = [
  { h: 19, r: 0.27, forks: 0, first: 0.46, limbs: 7, reach: 3.1, clump: 1.35, bark: 'smooth', cards: 25 },
  { h: 16, r: 0.34, forks: 2, first: 0.36, limbs: 8, reach: 3.7, clump: 1.5, bark: 'smooth', cards: 25 },
  { h: 17, r: 0.31, forks: 0, first: 0.42, limbs: 8, reach: 2.7, clump: 1.35, bark: 'rough', cards: 26 },
  { h: 7.5, r: 0.085, forks: 0, first: 0.34, limbs: 6, reach: 1.25, clump: 0.85, bark: 'smooth', cards: 20 },
  { h: 15, r: 0.92, forks: 3, first: 0.24, limbs: 11, reach: 5.6, clump: 1.9, bark: 'smooth', cards: 34 },
];
const path = (a, dir, len, n, R, wob, lift) => { const P = [a.clone()], d = dir.clone().normalize(), p = a.clone(); for (let i = 0; i < n; i++) { d.x += (R() - 0.5) * wob; d.z += (R() - 0.5) * wob; d.y += lift; d.normalize(); p.addScaledVector(d, len / n); P.push(p.clone()); } return P; };
function growTree(v) {
  const S = SPEC[v], R = rng(v * 31 + 5), limbs = [], clumps = [], at = (P, t) => { const i = min(P.length - 2, (P.length - 1) * t | 0), f = (P.length - 1) * t - i; return P[i].clone().lerp(P[i + 1], f); };
  const tall = v === 4 ? 4.2 : S.forks ? S.h * 0.4 : S.h * 0.93, trunk = path(V(0, -0.15, 0), V(0, 1, 0), tall, v === 4 ? 7 : 11, R, v === 3 ? 0.16 : 0.10, 0.05), leaders = [];
  limbs.push({ P: trunk, r: u => S.r * (S.forks ? 1 - 0.28 * u : 1 - 0.82 * u ** 1.2), trunk: true, w: S.r });
  if (S.forks) for (let i = 0; i < S.forks; i++) { const a = i / S.forks * 2 * PI + 0.6, L = S.h * (0.55 - 0.05 * i) * (v === 4 ? 0.7 : 1), P = path(trunk.at(-1).clone().add(V(0, -0.12, 0)), V(cos(a) * (v === 4 ? 0.8 : 0.42), 1, sin(a) * (v === 4 ? 0.8 : 0.42)), L, 7, R, 0.24, 0.05); leaders.push(P); limbs.push({ P, r: u => S.r * 0.66 * (1 - 0.8 * u), w: S.r * 0.6 }); } else leaders.push(trunk);
  let k = 0; for (const P of leaders) { const n = Math.ceil(S.limbs / leaders.length); for (let i = 0; i < n; i++) {
    const t = S.forks ? 0.28 + 0.68 * (i + 0.5) / n : S.first + (0.97 - S.first) * (i + 0.5) / n, a = k++ * 2.4 + R(), from = at(P, t), up = 0.35 + 0.5 * R() + t * 0.35, L = S.reach * (1.15 - 0.6 * t) * (0.75 + 0.5 * R()), r0 = S.r * (0.30 - 0.12 * t), Q = path(from, V(cos(a), up, sin(a)), L, 5, R, 0.42, 0.06);
    limbs.push({ P: Q, r: u => r0 * (1 - 0.72 * u), w: r0 }); clumps.push({ p: Q.at(-1), r: S.clump * (0.8 + 0.4 * R()) });
    if (L > 1.6) { const b = a + (R() < 0.5 ? 1 : -1) * (0.7 + 0.5 * R()), Q2 = path(at(Q, 0.55), V(cos(b), 0.55, sin(b)), L * 0.55, 3, R, 0.4, 0.05); limbs.push({ P: Q2, r: u => r0 * 0.5 * (1 - 0.7 * u), w: r0 * 0.4 }); clumps.push({ p: Q2.at(-1), r: S.clump * (0.6 + 0.35 * R()) }); }
  } clumps.push({ p: P.at(-1), r: S.clump * 0.95 }); }
  // crown colours: olive, some clumps greyer, sunlit tops yellower
  const mid = clumps.reduce((m, c) => m.add(c.p), V()).multiplyScalar(1 / clumps.length), top = max(...clumps.map(c => c.p.y + c.r)), cards = [];
  clumps.forEach((c, ci) => { const hue = R(); for (let i = 0; i < S.cards; i++) { const a = R() * 2 * PI, u = R() * 1.7 - 0.7, q = sqrt(max(0, 1 - u * u)), e = 0.5 + 0.5 * sqrt(R()), n = V(cos(a) * q, u, sin(a) * q), p = c.p.clone().add(V(n.x * c.r * e, n.y * c.r * 0.66 * e, n.z * c.r * e)), deep = 0.55 + 0.45 * e * (0.5 + 0.5 * n.y), hi = 0.74 + 0.36 * p.y / top, b = deep * hi * (0.88 + 0.24 * R());
    cards.push({ p, n: n.clone().multiplyScalar(0.8).add(p.clone().sub(mid).normalize().multiplyScalar(0.5)).add(V(0, 0.25, 0)), a: a + (R() - 0.5) * 1.6, L: (0.74 + 0.4 * R()) * (v === 3 ? 0.8 : 1), up: 0.18 * (R() - 0.5), cell: i % 9 === 8 ? CELL.gumTip : i % 2 ? CELL.gumA : CELL.gumB, c: [b * (0.92 + 0.22 * hue), b * (0.98 + 0.06 * hue), b * (0.92 - 0.12 * hue)], ci }); } });
  const leaves = (step, grow) => { const K = new Cards(); cards.forEach((c, i) => { if (i % step) return; const tip = c.cell === CELL.gumTip, L = c.L * grow, f = [cos(c.a), c.up, sin(c.a)], down = tip ? [cos(c.a + 1.5) * 0.7, 0.8, sin(c.a + 1.5) * 0.7] : [sin(i * 1.7) * 0.34, 1, cos(i * 2.3) * 0.34]; const o = tip ? c.p : c.p.clone().add(V(0, -L * 0.55, 0)); K.add(o.toArray(), down, f, L * (tip ? 0.8 : 1.12), L * (tip ? 0.7 : 1.02), c.cell, c.c, c.n.toArray()); }); return K.geometry(); };
  const wood = (seg, least) => { const W = new Wood(); for (const l of limbs) { if (l.w < least) continue; const big = l.trunk || l.w > 0.12, P = seg < 6 && !l.trunk ? l.P.filter((_, i) => i % 2 === 0 || i === l.P.length - 1) : seg < 6 ? l.P.filter((_, i) => i % 3 === 0 || i === l.P.length - 1) : l.P; W.tube(P, l.r, l.trunk ? seg : max(3, Math.round(seg * (big ? 0.65 : 0.45))), { flare: l.trunk ? (v === 4 ? 0.42 : 0.5) : 0, rep: max(1, Math.round(l.w * 2 * PI / 0.85)), color: (u, y) => S.bark === 'rough' ? [0.92, 0.88, 0.84] : l.trunk ? [0.62 + 0.38 * min(1, max(0, y - 0.3) / 2.2), 0.55 + 0.45 * min(1, max(0, y - 0.3) / 2.2), 0.48 + 0.52 * min(1, max(0, y - 0.3) / 2.2)] : [1, 0.98, 0.95] }); } return W.geometry(); };
  const Lf = [leaves(1, 1), leaves(3, 1.55), leaves(8, 2.35)]; return { S, wood: [wood(v === 4 ? 14 : 10, 0), wood(6, 0.05), wood(4, 0.07)], leaves: Lf };
}

// ---- undergrowth shapes, one metre tall ----
const tuft = R => { const K = new Cards(); for (let i = 0; i < 5; i++) { const a = i * 1.257 + R() * 0.5, b = 0.75 + 0.35 * R(); K.add([cos(a * 2.3) * 0.12, -0.03, sin(a * 2.3) * 0.12], [cos(a) * 0.38, 1, sin(a) * 0.38], [cos(a), 0, sin(a)], 0.75 + 0.3 * R(), 1.5, CELL.tuft, [b, b, b], [cos(a) * 0.35, 1, sin(a) * 0.35]); } return K.geometry(); };
export const fronds = (K, R, n, y, L, W, cell, rise = 0.75, c = [1, 1, 1], r0 = 0.03, droop = 0.55) => { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + R() * 0.5, x = cos(a), z = sin(a), up = rise * (0.7 + 0.6 * R()), b = 0.72 + 0.4 * R(), l = L * (0.8 + 0.35 * R()); K.add([x * r0, y, z * r0], [x, up, z], [x * up, -1, z * up], l, W * l, cell, c.map(q => q * b), [x * 0.4, 1, z * 0.4], droop); } return K; };
const SHAPES = {
  grass: () => tuft(rng(3)), fern: () => fronds(new Cards(), rng(8), 9, 0.02, 1.0, 0.6, CELL.fern, 0.8).geometry(),
  herb: () => { const R = rng(4), K = new Cards(); for (let i = 0; i < 5; i++) { const a = i * 1.26 + R(), b = 0.8 + 0.4 * R(); K.add([0, 0, 0], [cos(a) * 0.55, 0.8, sin(a) * 0.55], [cos(a), -0.3, sin(a)], 0.8 + 0.3 * R(), 0.72, [CELL.oval, CELL.heath, CELL.saltbush][i % 3], [b, b, b], [cos(a) * 0.3, 1, sin(a) * 0.3]); } return K.geometry(); },
  sticks: () => { const R = rng(6), K = new Cards(); for (let i = 0; i < 5; i++) { const a = R() * 6.283, x = (R() - 0.5) * 0.9, z = (R() - 0.5) * 0.9, b = 0.85 + 0.4 * R(), leaf = i > 0; K.add([x, 0.015 + 0.012 * i, z], [cos(a), leaf ? 0.10 : 0.05, sin(a)], [0.1, 1, 0], leaf ? 0.17 : 0.8, leaf ? 0.045 : 0.62, leaf ? CELL.leaf : CELL.dry, [b, b, b], [0.1, 1, 0], leaf ? 0.25 : 0, leaf ? [(i % 4) / 4, (i % 4 + 1) / 4] : null); } return K.geometry(); },
  stone: () => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = 1 + 0.28 * noise(x * 1.6 + 5, y * 1.6 + z * 1.3); p.setXYZ(i, x * q, y * q * 0.66, z * q * 0.82); } g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(p.count * 3).fill(1), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.count * 2), 2)); g.setIndex([...Array(p.count).keys()]); return g; },
  shrub: () => { const R = rng(12), K = new Cards(); for (let i = 0; i < 64; i++) { const a = R() * 6.283, u = R(), q = sqrt(1 - u * u * 0.8), e = 0.55 + 0.45 * sqrt(R()), n = [cos(a) * q, u * 0.9 + 0.1, sin(a) * q], b = (0.45 + 0.55 * u) * (0.8 + 0.4 * R()); K.add([n[0] * 0.62 * e, n[1] * 0.85 * e - 0.12, n[2] * 0.62 * e], [n[0] * 0.7, 0.75, n[2] * 0.7], [cos(a + 0.7), 0.1, sin(a + 0.7)], 0.46, 0.44, i % 3 ? CELL.oval : CELL.gumTip, [b * 0.95, b, b * 0.9], n); } return K.geometry(); },
};
const FAR = { low: { tree: [14, 30], under: { grass: 12, fern: 22, herb: 10, sticks: 7, stone: 12, shrub: 40 } }, medium: { tree: [18, 40], under: { grass: 16, fern: 26, herb: 13, sticks: 9, stone: 15, shrub: 46 } }, high: { tree: [21, 44], under: { grass: 20, fern: 30, herb: 16, sticks: 11, stone: 18, shrub: 52 } }, ultra: { tree: [32, 64], under: { grass: 28, fern: 40, herb: 22, sticks: 16, stone: 24, shrub: 60 } } };

export function buildFlora({ quality = 'high' } = {}) {
  const F = FAR[quality] || FAR.high, group = new THREE.Group(); group.name = 'flora'; const map = atlas(quality === 'low' ? 512 : 1024), sets = [];
  const leafMat = (sway, cut) => patch(new THREE.MeshLambertMaterial({ map, vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.01, alphaToCoverage: true }), { leaf: true, inst: true, card: true, sway, cut, key: 'fl' });
  const crownMat = leafMat(1.6, true), lowMat = leafMat(0.9, false), flatMat = leafMat(0, false), stoneMat = patch(new THREE.MeshLambertMaterial({ color: '#8d857a', vertexColors: true }), { inst: true, key: 'st' });
  const barkMat = Object.fromEntries(['smooth', 'rough'].map(k => [k, patch(new THREE.MeshLambertMaterial({ map: bark(k), vertexColors: true }), { inst: true, cut: true, key: 'bk' })]));
  const depth = { leaf: depthMaterial(map, true), solid: depthMaterial(null, true) };
  function set(geo, mat, cap, shade) { const g = new THREE.InstancedBufferGeometry(); g.setIndex(geo.index); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4), b = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(THREE.DynamicDrawUsage); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', a); g.setAttribute('iB', b); g.instanceCount = 0; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; group.add(m); const s = { m, g, a, b, n: 0, cap, shade, depth: shade && depth[shade] }; sets.push(s); return s; }
  const put = (s, x, y, z, k, yaw, lean, tint) => { if (s.n >= s.cap) return; const o = s.n++ * 4, A = s.a.array, B = s.b.array; A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = k; B[o] = cos(yaw); B[o + 1] = sin(yaw); B[o + 2] = lean; B[o + 3] = tint; };

  const kinds = SPEC.map((_, v) => { const t = growTree(v), n = TREES.filter(q => q.v === v).length, l = [0, 1, 2].map(i => [set(t.wood[i], barkMat[t.S.bark], n, 'solid'), set(t.leaves[i], crownMat, n, 'leaf')]); return { l, h: t.S.h, w: t.S.reach + 2 }; });
  const under = Object.fromEntries(Object.entries(UNDER).map(([k, l]) => [k, { l, s: set(SHAPES[k](), k === 'stone' ? stoneMat : k === 'sticks' ? flatMat : lowMat, min(l.length, 1700), k === 'stone' || k === 'fern' || k === 'shrub' ? (k === 'stone' ? 'solid' : 'leaf') : null) }]));
  const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), ball = new THREE.Sphere(), last = V(1e9, 0, 0), dir = V(), was = V();
  let projectionX, projectionY;
  function fill(camera, everything) {
    if (camera) { fr.setFromProjectionMatrix(pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); }
    const c = camera ? camera.position : null; sets.forEach(s => { s.n = 0; });
    for (const t of TREES) { const k = kinds[t.v], s = t.s; let i = 1; if (c) { const d = hypot(t.x - c.x, t.z - c.z); ball.center.set(t.x, t.y + k.h * s * 0.5, t.z); ball.radius = k.h * s * 0.5 + 1.5; if (!fr.intersectsSphere(ball)) continue; i = d < F.tree[0] || t.v === 4 && d < F.tree[1] ? 0 : d < F.tree[1] ? 1 : 2; } else if (t.v === 4) i = 0; for (const q of k.l[i]) put(q, t.x, t.y, t.z, s, t.yaw, t.lean, t.tint * 0.5); }
    for (const k in under) { const { l, s } = under[k], R = F.under[k]; for (const p of l) { let f = 1; if (c) { const d2 = (p[0] - c.x) ** 2 + (p[2] - c.z) ** 2; if (d2 > R * R) continue; ball.center.set(p[0], p[1] + 0.4 * p[3], p[2]); ball.radius = p[3] * 1.3; if (!fr.intersectsSphere(ball)) continue; f = min(1, (R - sqrt(d2)) / (R * 0.22)); } else if (!s.shade) break; put(s, p[0], p[1], p[2], p[3] * f, p[4], 0, p[5]); } }
    sets.forEach(sendInstances); void everything;
  }
  return { group, sets, fill,
    // only when the view has really moved
    update(camera) { camera.getWorldDirection(dir);
      const projection = camera.projectionMatrix.elements;
      if (projectionX === projection[0] && projectionY === projection[5] && camera.position.distanceToSquared(last) < 0.05 && dir.dot(was) > 0.9995) return;
      projectionX = projection[0]; projectionY = projection[5];
      last.copy(camera.position); was.copy(dir); fill(camera); }, stale() { last.x = 1e9; } };
}
void abs;
