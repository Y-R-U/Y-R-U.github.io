// Trees (own instancing, refilled as the camera moves, two levels of detail) and the grass (one mesh of blades that travels with the viewer).
// Crowns have a solid dark heart, so few leaf cards are needed and little is drawn twice.
import * as THREE from 'three';
import { Cards } from '../bush/kitflora.js';
import { CELL, atlas, bark, hedge, lawn } from './art.js';
import { patch, depthMaterial, U, COMMON } from './shading.js';
import { TREES } from './layout.js';
import { rng, noise } from './plan.js';
import { GROUND, GU } from './ground.js';
const { sin, cos, PI, sqrt, max, min, hypot, abs } = Math, TAU = 2 * PI, V = (...a) => new THREE.Vector3(...a);

class Wood {      // tapered, bent tubes and lumps, one opaque mesh
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.col = []; this.idx = []; this.round = []; }
  tube(P, r, seg, { flare = 0, lobes = 5, color = () => [1, 1, 1], rep = 1 } = {}) {
    const o = this.pos.length / 3, n = P.length; let N = V(1, 0, 0), len = 0;
    for (let i = 0; i < n; i++) {
      const t = P[min(n - 1, i + 1)].clone().sub(P[max(0, i - 1)]).normalize(); N.addScaledVector(t, -N.dot(t)).normalize(); const S = t.clone().cross(N), u = i / (n - 1); if (i) len += P[i].distanceTo(P[i - 1]); const c = color(u, P[i].y);
      for (let j = 0; j <= seg; j++) { const a = j / seg * TAU, w = flare * max(0, 1 - P[i].y / 1.3) ** 2, k = r(u) * (1 + w * (0.8 + 0.8 * cos(a * lobes)) + 0.06 * noise(cos(a) * 2 + i, sin(a) * 2 + i * 0.7)), x = cos(a), y = sin(a); this.pos.push(P[i].x + (N.x * x + S.x * y) * k, P[i].y + (N.y * x + S.y * y) * k, P[i].z + (N.z * x + S.z * y) * k); this.nor.push(0, 1, 0); this.uv.push(j / seg * rep, len / 1.4); this.col.push(...c); }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = o + i * (seg + 1) + j, b = a + seg + 1; this.idx.push(a, a + 1, b, b, a + 1, b + 1); } return this;
  }
  lump(p, r, sq, color, det = 1, seed = 1) { const g = new THREE.IcosahedronGeometry(1, det), q = g.attributes.position, o = this.pos.length / 3; for (let i = 0; i < q.count; i++) { const f = i - i % 3, m = h => abs(q['get' + h](f) + q['get' + h](f + 1) + q['get' + h](f + 2)), ax = m('X'), ay = m('Y'), az = m('Z'), x = q.getX(i), y = q.getY(i), z = q.getZ(i), k = r * (1 + 0.24 * noise(x * 2.1 + seed, y * 2.1 + z * 1.7)); this.pos.push(p.x + x * k, p.y + y * k * sq, p.z + z * k); this.nor.push(x, y, z); this.round.push(o + i); this.uv.push(50 + (ax > ay && ax > az ? z : x) * r * 1.1, 50 + (ay >= ax && ay >= az ? z : y) * r * 1.1); const b = 0.7 + 0.5 * max(0, y); this.col.push(color[0] * b, color[1] * b, color[2] * b); this.idx.push(o + i); } return this; }
  geometry() { const g = Cards.prototype.geometry.call(this); g.computeVertexNormals(); const n = g.attributes.normal; for (const i of this.round) n.setXYZ(i, this.nor[i * 3], this.nor[i * 3 + 1], this.nor[i * 3 + 2]); return g; }
}
const SPEC = {
  fig:   { h: 10.5, r: 0.62, trunk: 2.1, forks: 7, spread: 5.9, rise: 5.4, clump: 1.75, n: 48, cards: 29, L: 1.12, cells: [CELL.figA, CELL.figB], heart: [0.17, 0.235, 0.075], bark: [0.80, 0.76, 0.70], sq: 0.72, flare: 0.75 },
  jac:   { h: 7.8, r: 0.22, trunk: 1.9, forks: 5, spread: 3.7, rise: 4.1, clump: 1.12, n: 32, cards: 28, L: 0.86, cells: [CELL.jacA, CELL.jacA, CELL.jacB], heart: [0.68, 0.46, 1.15], bark: [0.52, 0.46, 0.42], sq: 0.7, flare: 0.35 },
  plane: { h: 11.5, r: 0.27, trunk: 2.8, forks: 5, spread: 2.9, rise: 7.2, clump: 1.45, n: 34, cards: 27, L: 1.05, cells: [CELL.planeA, CELL.planeB], heart: [0.19, 0.25, 0.08], bark: [0.86, 0.82, 0.72], sq: 0.9, flare: 0.35, oval: true },
  palm:  { h: 9.5, r: 0.27, palm: true, clump: 1, spread: 3 },
};
const bez = (a, b, c, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return V(a.x * u * u + 2 * b.x * u * t + c.x * t * t, a.y * u * u + 2 * b.y * u * t + c.y * t * t, a.z * u * u + 2 * b.z * u * t + c.z * t * t); });
function growPalm() {
  const W = [new Wood(), new Wood()], K = [new Cards(), new Cards()], H = 6.6, R = rng(5), trunk = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => V(0.04 * sin(i), -0.15 + H * i / 8, 0.05 * sin(i * 0.7)));
  for (const [i, w] of W.entries()) { w.tube(trunk, u => 0.30 - 0.05 * u + 0.05 * Math.exp(-u * 12) + 0.10 * max(0, u - 0.86) / 0.14, i ? 6 : 11, { color: u => u > 0.86 ? [0.55, 0.42, 0.25] : [0.62, 0.52, 0.42], rep: 2 }); w.lump(V(0, H + 0.12, 0), 0.42, 0.8, [0.34, 0.26, 0.12], 1); }
  for (let l = 0; l < 2; l++) for (let i = 0; i < (l ? 30 : 58); i++) { const a = i * 2.4, u = i / (l ? 30 : 58), up = 1.5 - 1.95 * u, x = cos(a), z = sin(a), L = 2.5 + 0.5 * R(), b = (0.72 + 0.3 * R()) * (1.12 - 0.35 * u); K[l].add([x * 0.16, H + 0.18, z * 0.16], [x, up, z], [x * up, -1, z * up], L, l ? 0.95 : 0.66, CELL.palm, [b, b, b * 0.9], [x * 0.5, 0.9, z * 0.5], 0.62); }
  return { wood: W.map(w => w.geometry()), leaves: K.map(k => k.geometry()) };
}
function grow(kind) {
  const S = SPEC[kind]; if (S.palm) return growPalm(); const R = rng(kind.length * 31 + 7), limbs = [], clumps = [], top = V(0.05, S.trunk, 0.03);
  limbs.push({ P: [0, 0.12, 0.3, 0.55, 0.8, 1].map(t => V(0.06 * sin(t * 5), -0.2 + (S.trunk + 0.2) * t, 0.05 * sin(t * 4 + 1))), r: u => S.r * (1 - 0.2 * u), trunk: true });
  if (kind === 'fig') for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.5 * R(), L = 1.7 + 1.7 * R(), b = a + (R() - 0.5) * 0.7; limbs.push({ P: [V(cos(a) * 0.35, 0.75, sin(a) * 0.35), V(cos(a) * 0.85, 0.30, sin(a) * 0.85), V(cos(a) * 1.35, 0.10, sin(a) * 1.35), V(cos(b) * L, -0.02, sin(b) * L), V(cos(b) * (L + 0.5), -0.16, sin(b) * (L + 0.5))], r: u => 0.24 * (1 - 0.75 * u), root: true }); }
  const ends = []; for (let i = 0; i < S.forks; i++) { const a = i / S.forks * TAU + 0.5 * R(), q = S.oval ? 0.55 : 0.75 + 0.25 * R(), e = V(cos(a) * S.spread * q, S.trunk + S.rise * (S.oval ? 0.45 + 0.5 * (i % 3) / 2 : 0.5 + 0.25 * R()), sin(a) * S.spread * q), m = V(cos(a) * S.spread * 0.28 * q, S.trunk + S.rise * 0.34, sin(a) * S.spread * 0.28 * q), P = bez(top.clone().add(V(0, -0.25, 0)), m, e, 7); limbs.push({ P, r: u => S.r * 0.62 * (1 - 0.8 * u) }); ends.push(P);
    for (let j = 0; j < 2; j++) { const f = P[4 + j], b = a + (j ? -0.7 : 0.7), g = f.clone().add(V(cos(b) * S.spread * 0.36, S.rise * 0.22, sin(b) * S.spread * 0.36)); limbs.push({ P: bez(f, f.clone().lerp(g, 0.5).add(V(0, 0.2, 0)), g, 3), r: u => S.r * 0.26 * (1 - 0.75 * u), thin: true }); } }
  if (S.oval) limbs.push({ P: bez(top, top.clone().add(V(0.1, S.rise * 0.4, 0)), V(0.1, S.trunk + S.rise * 0.9, 0.1), 5), r: u => S.r * 0.75 * (1 - 0.85 * u) });
  // clumps over a dome, or an egg for the upright trees
  const mid = V(0, S.trunk + S.rise * (S.oval ? 0.5 : 0.38), 0), up = S.oval ? S.rise * 0.52 : S.rise * 0.62; for (let i = 0; i < S.n; i++) { const t = (i + 0.5) / S.n, y = S.oval ? 1 - 1.9 * t : 1 - 1.28 * t, q = sqrt(max(0, 1 - y * y)), a = i * 2.39996 + 0.4 * R(), e = 0.80 + 0.2 * R(), p = V(cos(a) * q * S.spread * e, y * up * e, sin(a) * q * S.spread * e).add(mid); clumps.push({ p, r: S.clump * (0.78 + 0.42 * R()), h: R() }); }
  const hi = max(...clumps.map(c => c.p.y + c.r)), cards = [];
  clumps.forEach((c, ci) => { for (let i = 0; i < S.cards; i++) { const a = R() * TAU, u = R() * 1.65 - 0.65, q = sqrt(max(0, 1 - u * u)), n = V(cos(a) * q, u, sin(a) * q), e = 0.80 + 0.28 * R(), p = c.p.clone().add(V(n.x * c.r * e, n.y * c.r * S.sq * e, n.z * c.r * e)), b = (0.62 + 0.38 * (0.5 + 0.5 * n.y)) * (0.78 + 0.32 * p.y / hi) * (0.88 + 0.24 * R()); cards.push({ p, a: a + (R() - 0.5) * 1.3, tilt: u * 0.7 + (R() - 0.5) * 0.4, roll: R() * TAU, n: n.clone().multiplyScalar(0.85).add(p.clone().sub(mid).normalize().multiplyScalar(0.55)).add(V(0, 0.2, 0)), L: S.L * (0.78 + 0.45 * R()), cell: S.cells[(i + ci) % S.cells.length], c: [b * (0.92 + 0.2 * c.h), b * (0.97 + 0.07 * c.h), b * (1.0 - 0.14 * c.h)] }); } });
  const leaves = (step, big) => { const K = new Cards(); cards.forEach((c, i) => { if (i % step) return; const L = c.L * big, f = [cos(c.a), c.tilt, sin(c.a)], w = V(-sin(c.a), 0, cos(c.a)), up2 = V(0, 1, 0).multiplyScalar(cos(c.roll)).addScaledVector(w, sin(c.roll)), l = hypot(...f), F = V(...f).divideScalar(l); up2.addScaledVector(F, -up2.dot(F)).normalize(); K.add(c.p.clone().addScaledVector(up2, -L / 2).toArray(), up2.toArray(), f, L, L, c.cell, c.c, c.n.toArray()); }); return K.geometry(); };
  const wood = lod => { const W = new Wood(); for (const l of limbs) { if (lod && (l.thin || l.root)) continue; const P = lod && !l.trunk ? l.P.filter((_, i) => i % 2 === 0 || i === l.P.length - 1) : l.P; W.tube(P, l.r, l.trunk ? (lod ? 7 : 18) : lod ? 4 : l.thin ? 4 : 7, { flare: l.trunk ? S.flare : 0, lobes: kind === 'fig' ? 6 : 4, rep: max(1, Math.round((l.trunk ? S.r : S.r * 0.6) * 5)), color: (u, y) => S.bark.map(c => c * (0.72 + 0.28 * min(1, max(0, y) / 1.2))) }); } clumps.forEach((c, i) => { if (!lod || i % 2 === 0) W.lump(c.p, c.r * (lod ? 0.66 : 0.52) * (kind === 'jac' ? 0.85 : 1), S.sq, S.heart, lod ? 0 : 1, i); }); return W.geometry(); };
  return { wood: [wood(0), wood(1)], leaves: [leaves(1, 1), leaves(3, 1.6)] };
}
const FAR = { low: [9, 0.35], medium: [15, 0.6], high: [17, 0.88], ultra: [40, 1.5] };

export function buildFlora({ quality = 'high' } = {}) {
  const [near, thick] = FAR[quality] || FAR.high, group = new THREE.Group(), sets = []; group.name = 'flora'; const map = atlas(quality === 'low' ? 512 : 1024);
  const crown = patch(new THREE.MeshLambertMaterial({ map, vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.01, alphaToCoverage: true }), { leaf: true, inst: true, card: true, sway: 1.3, cut: true, key: 'pfl' }), trunk = patch(new THREE.MeshLambertMaterial({ map: bark(), vertexColors: true }), { inst: true, cut: true, sway: 0.5, key: 'pbk', pars: 'uniform sampler2D pLeafy;', tail: s => { s.uniforms.pLeafy = { value: hedge() }; s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '{ vec3 wood = texture2D(map, vMapUv).rgb, green = texture2D(pLeafy, vMapUv).rgb; diffuseColor.rgb *= vMapUv.x > 30.0 ? vec3(pow(dot(green, vec3(0.34)), 1.25) * 9.0) : wood; }'); } }), depth = { leaf: depthMaterial(map, true), solid: depthMaterial(null, true) };
  function set(geo, mat, cap, shade) { const g = new THREE.InstancedBufferGeometry(); g.setIndex(geo.index); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4), b = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(THREE.DynamicDrawUsage); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', a); g.setAttribute('iB', b); g.instanceCount = 0; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; group.add(m); const s = { m, g, a, b, n: 0, cap, depth: depth[shade] }; sets.push(s); return s; }
  const put = (s, t) => { if (s.n >= s.cap) return; const o = s.n++ * 4, A = s.a.array, B = s.b.array; A[o] = t.x; A[o + 1] = t.y; A[o + 2] = t.z; A[o + 3] = t.s; B[o] = cos(t.yaw); B[o + 1] = sin(t.yaw); B[o + 2] = 0; B[o + 3] = t.kind === 'jac' ? t.tint * 0.15 : t.tint * 0.6; };
  const send = s => { s.g.instanceCount = s.n; s.m.visible = s.n > 0; for (const q of [s.a, s.b]) { q.clearUpdateRanges(); q.addUpdateRange(0, s.n * 4); q.needsUpdate = true; } };
  const kinds = {}; for (const k in SPEC) { const t = grow(k), n = TREES.filter(q => q.kind === k).length, S = SPEC[k]; kinds[k] = { h: S.h, w: S.spread + S.clump + 0.6, l: [0, 1].map(i => [set(t.wood[i], trunk, n, 'solid'), set(t.leaves[i], crown, n, 'leaf')]) }; }
  const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), ball = new THREE.Sphere(), last = V(1e9, 0, 0), dir = V(), was = V(), grass = thick && quality !== 'low' ? blades(thick) : null; if (grass) group.add(grass);
  function fill(camera) {
    if (camera) fr.setFromProjectionMatrix(pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const c = camera?.position; sets.forEach(s => { s.n = 0; });
    const list = c ? TREES.map(t => [hypot(t.x - c.x, t.z - c.z), t]).sort((a, b) => a[0] - b[0]) : TREES.map(t => [0, t]);
    for (const [d, t] of list) { const k = kinds[t.kind], s = t.s; if (c) { ball.center.set(t.x, t.y + k.h * s * 0.5, t.z); ball.radius = max(k.h * 0.5, k.w) * s; if (!fr.intersectsSphere(ball)) continue; } const i = c ? (d < near * (t.kind === 'fig' ? 1.5 : 1) ? 0 : 1) : t.in ? 0 : 1; for (const q of k.l[i]) put(q, t); }
    sets.forEach(send);
  }
  return { group, sets, fill, grass, update(camera) { camera.getWorldDirection(dir); if (camera.position.distanceToSquared(last) < 0.05 && dir.dot(was) > 0.9995) return; last.copy(camera.position); was.copy(dir); fill(camera); }, stale() { last.x = 1e9; }, dispose() { grass?.geometry.dispose(); } };
}

// Blades stand on a square that wraps round the viewer: two sizes, dense close by, sparse and broad further out. Each is one triangle and grows where the mask says lawn.
function blades(thick) {
  const R = rng(66), P = [], A = [], rings = [[7, Math.round(13000 * thick), 0.0052, 0.046], [21, Math.round(17000 * thick), 0.011, 0.055]];
  for (const [L, n, w, h] of rings) for (let i = 0; i < n; i++) { const x = R(), z = R(), a = R() * TAU, t = R(), lean = 0.35 + 0.75 * R(); for (let q = 0; q < 3; q++) { P.push(x, q, z); A.push(a, t * 10 + min(0.99, lean / 2), w * (0.8 + 0.5 * t), h * (0.6 + 0.7 * t) + L * 10); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(A, 4));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, ...GU, pLawn: { value: lawn() } }, vertexShader: `attribute vec4 aB; uniform sampler2D bLand, pMask; uniform vec4 bArea, bEye, bSet, pMaskArea; uniform float bTime; varying vec3 vP, vC; varying float vT;
    ${GROUND}
    void main() { float L = floor(aB.w / 10.0), h = aB.w - L * 10.0, t = floor(aB.y) / 10.0; vec2 c = mix(cameraPosition.xz, bEye.xz, step(0.5, bSet.w)), p = mod(position.xz * L - c, L) - L * 0.5 + c;
      vec4 k = texture2D(pMask, (p - pMaskArea.xy) * pMaskArea.zw); float d = length(p - c), grow = pGrass(p, k) * (1.0 - smoothstep(L * 0.30, L * 0.5, d)); if (L > 10.0) grow *= smoothstep(1.4, 3.6, d); else grow *= 1.0 - 0.5 * smoothstep(0.7, 2.6, d); if (bSet.w > 0.5) grow *= 0.8;
      float y = texture2D(bLand, (p - bArea.xy) * bArea.zw).x, tip = step(1.5, position.y), s = position.y < 0.5 ? -1.0 : 1.0, lean = fract(aB.y) * 2.0; h *= grow * pTall(p); vec2 q = vec2(cos(aB.x), sin(aB.x)), w = vec2(-q.y, q.x);
      vec2 o = tip > 0.5 ? q * h * lean * 0.7 + vec2(sin(bTime * 1.7 + p.x * 0.9 + p.y * 0.6), cos(bTime * 1.3 + p.y)) * h * 0.12 : w * s * aB.z; vP = vec3(p.x + o.x, y - 0.004 + tip * h, p.y + o.y); vT = tip; vC = pTone(p) * mix(vec3(0.86, 0.94, 0.80), vec3(1.34, 1.18, 0.92), t);
      gl_Position = grow < 0.04 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
  fragmentShader: `#define B_LEAF\n#define PI 3.14159265\n${COMMON}\nvarying vec3 vP, vC; varying float vT;
    void main() { vec4 g = bGround(vP); vec3 V = normalize(vP - cameraPosition); float sh = bShadow(vP, vec3(0.0, 1.0, 0.0)); vec3 a = vec3(0.150, 0.205, 0.045) * vC * mix(0.62, 1.32, vT), e = bAmbient(vec3(0.0, 1.0, 0.0), vP, g) * mix(0.7, 1.0, vT);
      vec3 col = a * e * 0.40 + a * bSunCol * sh / PI * (bSunDir.y + 0.10) + a * vec3(1.4, 1.25, 0.5) * bSunCol * sh / PI * vT * 0.55 * pow(max(dot(V, bSunDir), 0.0), 3.0); gl_FragColor = vec4(bFog(col, vP), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); m.frustumCulled = false; m.name = 'blades'; return m;
}
void abs;
