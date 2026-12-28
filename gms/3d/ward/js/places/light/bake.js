import { bakeScene } from '../../engine/bake_scene.js';
// Light baking for a place made of box-shaped rooms and open ground. Same method as js/room/bake.js (N directions, one orthographic depth map
// each, every receiver gathers what arrives), run once per room with only that room's things in the depth map. Rooms get their light from a small
// CPU radiosity of the box (windows, lamps, sun patches, neighbours through open doors), open ground from the sky.
import * as THREE from 'three';
import { turn as coveredTurn } from '../../engine/turn.js';
import { kept } from '../../engine/keep.js';
import { fitOrtho, shadowMatrix, depthTarget } from '../../room/bake.js';

export const G = 12, LUM = 'vec3(0.2126, 0.7152, 0.0722)';
const cross = (f, u, v) => f.o.map((o, k) => o + f.u[k] * u + f.v[k] * v);
export function boxFaces([x0, y0, z0, x1, y1, z1]) {
  const X = [x1 - x0, 0, 0], Y = [0, y1 - y0, 0], Z = [0, 0, z1 - z0];
  return [
    { k: 'floor', o: [x0, y0, z0], u: X, v: Z, n: [0, 1, 0] }, { k: 'ceil', o: [x0, y1, z0], u: X, v: Z, n: [0, -1, 0] },
    { k: 'w', o: [x0, y0, z0], u: Z, v: Y, n: [1, 0, 0] }, { k: 'e', o: [x1, y0, z0], u: Z, v: Y, n: [-1, 0, 0] },
    { k: 'n', o: [x0, y0, z0], u: X, v: Y, n: [0, 0, 1] }, { k: 's', o: [x0, y0, z1], u: X, v: Y, n: [0, 0, -1] },
  ];
}
// emitters: [{ face, a0, a1, b0, b1, L }] in world metres along the face's u and v axis. sun: { dir, color, holes: [same shape] }
const radiance = o => { const { data, more } = kept(JSON.stringify(o) + G + boxFaces + solveBox, G * G * 24, () => solveBox(o)), t = new THREE.DataTexture(data, G * 3, G * 2, THREE.RGBAFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return { texture: t, mean: more }; };
export { radiance as boxRadiance };
export function solveBox({ box, albedo, emitters, sun }) {
  const F = boxFaces(box), N = 6 * G * G, P = new Float32Array(N * 3), E = new Float32Array(N * 3), A = F.map(f => Math.hypot(...f.u) * Math.hypot(...f.v) / (G * G));
  const lap = (a0, a1, b0, b1) => Math.max(0, Math.min(a1, b1) - Math.max(a0, b0)), ax = f => f.u.findIndex(v => v), ay = f => f.v.findIndex(v => v);
  F.forEach((f, i) => {
    const iu = ax(f), iv = ay(f), du = f.u[iu] / G, dv = f.v[iv] / G;
    for (let b = 0; b < G; b++) for (let a = 0; a < G; a++) {
      const c = i * G * G + b * G + a, p = cross(f, (a + 0.5) / G, (b + 0.5) / G); P.set(p, c * 3);
      const u0 = f.o[iu] + a * du, v0 = f.o[iv] + b * dv;
      for (const e of emitters) if (e.face === f.k) { const w = lap(u0, u0 + du, e.a0, e.a1) * lap(v0, v0 + dv, e.b0, e.b1) / (du * dv); for (let k = 0; k < 3; k++) E[c * 3 + k] += w * e.L[k]; }
      const nl = sun ? f.n[0] * sun.dir[0] + f.n[1] * sun.dir[1] + f.n[2] * sun.dir[2] : 0;
      if (nl > 0) { let w = 0; for (let s = 0; s < 9; s++) { const q = cross(f, (a + (s % 3 + 0.5) / 3) / G, (b + ((s / 3 | 0) + 0.5) / 3) / G);     // follow the sun back to a window
        let t = 1e9, hit = null; F.forEach(g => { const d = g.n[0] * sun.dir[0] + g.n[1] * sun.dir[1] + g.n[2] * sun.dir[2]; if (d < -1e-4) { const m = g.n.findIndex(v => v), s1 = (g.o[m] - q[m]) / sun.dir[m]; if (s1 < t) { t = s1; hit = g; } } });
        const h = q.map((v, k) => v + sun.dir[k] * t); if (hit && sun.holes.some(o => o.face === hit.k && h[ax(hit)] > o.a0 && h[ax(hit)] < o.a1 && h[ay(hit)] > o.b0 && h[ay(hit)] < o.b1)) w += 1 / 9; }
        for (let k = 0; k < 3; k++) E[c * 3 + k] += w * nl * sun.color[k] / Math.PI * albedo[f.k][k]; }
    }
  });
  const FF = new Float32Array(N * N);
  for (let i = 0; i < N; i++) { const n = F[i / (G * G) | 0].n; let sum = 0;
    for (let j = 0; j < N; j++) { const jf = j / (G * G) | 0, m = F[jf].n, dx = P[j * 3] - P[i * 3], dy = P[j * 3 + 1] - P[i * 3 + 1], dz = P[j * 3 + 2] - P[i * 3 + 2], r2 = dx * dx + dy * dy + dz * dz;
      const ci = dx * n[0] + dy * n[1] + dz * n[2], cj = -(dx * m[0] + dy * m[1] + dz * m[2]); if (ci > 0 && cj > 0) sum += FF[i * N + j] = ci * cj * A[jf] / (r2 * (Math.PI * r2 + A[jf])); }
    for (let j = 0; j < N; j++) FF[i * N + j] /= sum; }
  let L = E.slice(); const B = new Float32Array(N * 3);
  for (let it = 0; it < 6; it++) { for (let i = 0; i < N; i++) { const al = albedo[F[i / (G * G) | 0].k]; let r = 0, g = 0, b = 0; for (let j = 0; j < N; j++) { const w = FF[i * N + j]; if (w) { r += L[j * 3] * w; g += L[j * 3 + 1] * w; b += L[j * 3 + 2] * w; } } B[i * 3] = E[i * 3] + al[0] * r; B[i * 3 + 1] = E[i * 3 + 1] + al[1] * g; B[i * 3 + 2] = E[i * 3 + 2] + al[2] * b; } L = B.slice(); }
  const mean = [0, 0, 0]; let area = 0; for (let i = 0; i < N; i++) { const a = A[i / (G * G) | 0]; area += a; for (let k = 0; k < 3; k++) mean[k] += L[i * 3 + k] * a; }
  // each baked direction stands for a wide cone, so soften the copy that is looked up
  for (let pass = 0; pass < 3; pass++) { const src = L.slice(); for (let i = 0; i < N; i++) { const f0 = i - i % (G * G), a = i % G, b = (i % (G * G)) / G | 0, c = [0, 0, 0]; let w = 0; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const k = (2 - Math.abs(x)) * (2 - Math.abs(y)), j = f0 + Math.min(G - 1, Math.max(0, b + y)) * G + Math.min(G - 1, Math.max(0, a + x)); w += k; for (let q = 0; q < 3; q++) c[q] += src[j * 3 + q] * k; } for (let q = 0; q < 3; q++) L[i * 3 + q] = c[q] / w; } }
  const data = new Uint16Array(G * 3 * G * 2 * 4), h = THREE.DataUtils.toHalfFloat;
  for (let i = 0; i < N; i++) { const f = i / (G * G) | 0, c = i % (G * G), o = (((f / 3 | 0) * G + (c / G | 0)) * G * 3 + (f % 3) * G + c % G) * 4; for (let k = 0; k < 3; k++) data[o + k] = h(L[i * 3 + k]); data[o + 3] = h(1); }
  return { data, more: mean.map(v => v / area) };
}

const clipU = { uLo: { value: new THREE.Vector3() }, uHi: { value: new THREE.Vector3() } };
export const depthMaterial = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: clipU,
  vertexShader: 'varying vec3 vW; void main() { vec4 p = modelMatrix * vec4(position, 1.0); vW = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
  fragmentShader: 'varying vec3 vW; uniform vec3 uLo, uHi; void main() { if (any(lessThan(vW, uLo)) || any(greaterThan(vW, uHi))) discard; gl_FragColor = vec4(1.0); }' });
export function renderDepth(renderer, scene, cam, layers, lo, hi) {
  clipU.uLo.value.copy(lo); clipU.uHi.value.copy(hi); cam.layers.disableAll(); for (const l of layers) cam.layers.enable(l);
  const s = [scene.overrideMaterial, scene.background, scene.environment, scene.fog]; scene.overrideMaterial = depthMaterial; scene.background = scene.environment = scene.fog = null;
  renderer.render(scene, cam); [scene.overrideMaterial, scene.background, scene.environment, scene.fog] = s;
}

const K = 4;
const GATHER = /* glsl */`
  precision highp sampler2D; varying vec3 vP; varying vec3 vN;
  uniform sampler2D tDepth, tRad; uniform mat4 uM[${K}]; uniform vec3 uDir[${K}]; uniform float uBias, uTexel, uW, uOpen; uniform int uCount; uniform vec3 uBounce, uA, uB, uSkyT, uSkyH, uGround, uSunD, uSunG;
  vec2 cell(float i, vec2 uv) { return (vec2(mod(i, 3.0), floor(i / 3.0)) * ${G}.0 + clamp(uv * ${G}.0, 0.5, ${G - 0.5})) / vec2(${G * 3}.0, ${G * 2}.0); }
  vec3 room(vec3 p, vec3 w) {
    vec3 t = mix(uA - p, uB - p, step(0.0, w)) / (w + sign(w) * 1e-6); float m = min(t.x, min(t.y, t.z)); vec3 u = (p + w * m - uA) / (uB - uA);
    if (m == t.y) return texture2D(tRad, cell(w.y < 0.0 ? 0.0 : 1.0, u.xz)).rgb;
    if (m == t.x) return texture2D(tRad, cell(w.x < 0.0 ? 2.0 : 3.0, u.zy)).rgb;
    return texture2D(tRad, cell(w.z < 0.0 ? 4.0 : 5.0, u.xy)).rgb;
  }
  vec3 sky(vec3 w) { if (w.y < 0.0) return uGround; float s = max(dot(w, uSunD), 0.0); return mix(uSkyH, uSkyT, pow(w.y, 0.55)) + uSunG * (0.35 * pow(s, 3.0) + 0.9 * pow(s, 14.0)); }
  float vis(int i, vec3 p) {
    vec3 c = (uM[i] * vec4(p, 1.0)).xyz; vec2 b = c.xy * 0.5 + vec2(float(i - (i / 2) * 2), float(i / 2)) * 0.5; float z = c.z - uBias, s = 0.0;
    for (int k = 0; k < 4; k++) s += step(z, texture2D(tDepth, b + uTexel * vec2(k == 0 || k == 3 ? -0.75 : 0.75, k < 2 ? -0.5 : 0.8)).x);
    return s * 0.25;
  }
  vec3 arrive(int i, vec3 p, out float v, out vec3 open) { p.xz = clamp(p.xz, uA.xz + 0.015, uB.xz - 0.015); vec3 L = uOpen > 0.5 ? sky(uDir[i]) : room(p, uDir[i]); v = vis(i, p); open = L; return mix(uBounce * (0.35 + 0.65 * smoothstep(0.0, 1.0, p.y)), L, v); }`;
const VS = 'attribute vec3 aP; attribute vec3 aN; varying vec3 vP; varying vec3 vN; void main() { vP = aP; vN = aN; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const quadVS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

// quads in a target: [{ px: [x0, y0, x1, y1] in pixels, o, u, v, n }]
function receivers(list, w, h) {
  const p = [], q = [], n = [], ix = [];
  for (const r of list) { const b = p.length / 3; for (const [s, t] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { p.push((s ? r.px[2] : r.px[0]) / w * 2 - 1, (t ? r.px[3] : r.px[1]) / h * 2 - 1, 0); q.push(...cross(r, s, t)); n.push(...r.n); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aP', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('aN', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix); return g;
}

// zones: [{ id, box, cell, open, layers, radiance, bounce, N, depth, lo, hi }]   walls: [{ zone, px, o, u, v, n }]   size/min: the whole place
export async function bake({ renderer, scene, zones, walls, min, size, opt, sky, turn = coveredTurn }) {
  const { floorPx, wallPx, voxel } = opt, fw = Math.round(size.x * floorPx), fh = Math.round(size.z * floorPx), nx = Math.round(size.x / voxel), nz = Math.round(size.z / voxel), ny = Math.round(size.y / voxel), cols = 5, rows = Math.ceil(ny / cols);
  const HF = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }, NE = { ...HF, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
  const acc = { floor: new THREE.WebGLRenderTarget(fw, fh, NE), wall: new THREE.WebGLRenderTarget(wallPx, wallPx, NE), a: new THREE.WebGLRenderTarget(nx * cols, nz * rows, NE), b: new THREE.WebGLRenderTarget(nx * cols, nz * rows, NE) };
  const uni = { tDepth: { value: null }, tRad: { value: null }, uM: { value: Array.from({ length: K }, () => new THREE.Matrix4()) }, uDir: { value: Array.from({ length: K }, () => new THREE.Vector3()) }, uBias: { value: 0 }, uTexel: { value: 0 }, uW: { value: 0 }, uOpen: { value: 0 }, uCount: { value: K },
    uBounce: { value: new THREE.Vector3() }, uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() }, uSkyT: { value: new THREE.Vector3(...sky.top) }, uSkyH: { value: new THREE.Vector3(...sky.horizon) }, uGround: { value: new THREE.Vector3(...sky.ground) }, uSunD: { value: new THREE.Vector3(...sky.sunDir).normalize() }, uSunG: { value: new THREE.Vector3(...sky.glow) } };
  const mk = body => new THREE.ShaderMaterial({ uniforms: uni, vertexShader: VS, side: THREE.DoubleSide, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, fragmentShader: GATHER + `void main() { vec4 o = vec4(0.0); for (int i = 0; i < ${K}; i++) { if (i >= uCount) break; float v; vec3 op; ${body} } gl_FragColor = o; }` });
  const mats = {
    flat: mk(`float c = dot(uDir[i], vN) * uW; if (c <= 0.0) continue; vec3 l = arrive(i, vP, v, op); o += vec4(l, dot(op, ${LUM})) * c;`),
    a: mk('vec3 l = arrive(i, vP, v, op) * uW / 12.56637; o += vec4(l, v * uW / 12.56637);'),
    b: mk(`vec3 l = arrive(i, vP, v, op) * uW / 12.56637; o += vec4(uDir[i] * dot(l, ${LUM}), dot(op, ${LUM}) * uW / 12.56637);`),
  };
  const mesh = new THREE.Mesh(new THREE.BufferGeometry()), qs = new THREE.Scene(), qc = new THREE.Camera(); mesh.frustumCulled = false; qs.add(mesh);
  const draw = (g, m, rt, l) => { mesh.geometry = g; mesh.material = m; renderer.setRenderTarget(rt, l); renderer.render(qs, qc); };
  const save = { rt: renderer.getRenderTarget(), ac: renderer.autoClear, col: renderer.getClearColor(new THREE.Color()), al: renderer.getClearAlpha() };
  renderer.autoClear = false; renderer.setClearColor(0, 0); for (const k in acc) { renderer.setRenderTarget(acc[k]); renderer.clear(); }

  const cam = new THREE.OrthographicCamera(), dir = new THREE.Vector3(), GA = Math.PI * (3 - Math.sqrt(5));
  const pause = async () => { renderer.setRenderTarget(save.rt); renderer.autoClear = save.ac; renderer.setClearColor(save.col, save.al); await turn(); renderer.autoClear = false; renderer.setClearColor(0, 0); };
  const depths = new Map();
  for (const z of zones) {
    const [x0, z0, x1, z1] = z.cell, px = [Math.max(0, Math.round((x0 - min.x) * floorPx)), Math.max(0, Math.round((z0 - min.z) * floorPx)), Math.min(fw, Math.round((x1 - min.x) * floorPx)), Math.min(fh, Math.round((z1 - min.z) * floorPx))];
    const wx = p => min.x + p / floorPx, wz = p => min.z + p / floorPx, I = 0.03, B = z.box, C = (v, a, b) => Math.min(b, Math.max(a, v));
    const floor = receivers([{ px, o: [wx(px[0]), 0.004, wz(px[1])], u: [wx(px[2]) - wx(px[0]), 0, 0], v: [0, 0, wz(px[3]) - wz(px[1])], n: [0, 1, 0] }], fw, fh), wall = receivers(walls.filter(w => w.zone === z.id), wallPx, wallPx);
    const vi = [Math.max(0, Math.round((x0 - min.x) / voxel)), Math.max(0, Math.round((z0 - min.z) / voxel)), Math.min(nx, Math.round((x1 - min.x) / voxel)), Math.min(nz, Math.round((z1 - min.z) / voxel))], vol = [];
    for (let l = 0; l < ny; l++) { const ox = l % cols * nx, oz = (l / cols | 0) * nz, y = min.y + (l + 0.5) * size.y / ny; vol.push({ px: [ox + vi[0], oz + vi[1], ox + vi[2], oz + vi[3]], o: [min.x + vi[0] * voxel, C(y, 0.04, B[4] - I), min.z + vi[1] * voxel], u: [(vi[2] - vi[0]) * voxel, 0, 0], v: [0, 0, (vi[3] - vi[1]) * voxel], n: [0, 1, 0] }); }
    const volume = receivers(vol, nx * cols, nz * rows);
    const { N, depth } = z;
    if (!depths.has(depth)) depths.set(depth, depthTarget(depth * 2));
    const dRT = depths.get(depth), lo = new THREE.Vector3(...z.lo), hi = new THREE.Vector3(...z.hi);
    const casters = bakeScene(scene, z.layers, lo, hi);
    uni.tDepth.value = dRT.depthTexture; uni.tRad.value = z.radiance; uni.uOpen.value = z.open ? 1 : 0; uni.uW.value = 4 * Math.PI / N; uni.uTexel.value = 0.5 / depth; uni.uBounce.value.set(...z.bounce); uni.uA.value.set(B[0], B[1], B[2]); uni.uB.value.set(B[3], B[4], B[5]);
    for (let b = 0; b < N; b += K) {
      uni.uCount.value = Math.min(K, N - b); renderer.setRenderTarget(dRT); renderer.clear(); let range = 1;
      for (let i = 0; i < K && b + i < N; i++) {
        const k = b + i, y = 1 - 2 * (k + 0.5) / N, r = Math.sqrt(1 - y * y), a = GA * k; dir.set(Math.cos(a) * r, y, Math.sin(a) * r); uni.uDir.value[i].copy(dir); range = fitOrtho(cam, dir, lo, hi);
        dRT.viewport.set((i & 1) * depth, (i >> 1) * depth, depth, depth); renderer.setRenderTarget(dRT); renderDepth(renderer, casters, cam, z.layers, lo, hi); shadowMatrix(cam, uni.uM.value[i]);
      }
      uni.uBias.value = 0.012 / range;
      draw(floor, mats.flat, acc.floor); if (wall.index.count) draw(wall, mats.flat, acc.wall); draw(volume, mats.a, acc.a); draw(volume, mats.b, acc.b);
      renderer.getContext().flush(); await pause();
    }
    for (const g of [floor, wall, volume]) g.dispose();
  }

  for (const target of depths.values()) target.dispose();

  // resolve: alpha = how much of the light got through; a smoothing that evens out the steps between the baked directions but keeps real shadow edges, and fills the gutters
  const quad = new THREE.PlaneGeometry(2, 2), res = src => new THREE.ShaderMaterial({ uniforms: { t: { value: src.texture } }, vertexShader: quadVS, depthTest: false, depthWrite: false,
    fragmentShader: `uniform sampler2D t; void main() { ivec2 p = ivec2(gl_FragCoord.xy), m = textureSize(t, 0) - 1; vec4 s = vec4(0.0), me = texelFetch(t, p, 0); float w = 1e-5, lm = dot(me.rgb, vec3(0.333)); for (int y = -6; y <= 6; y++) for (int x = -6; x <= 6; x++) { vec4 c = texelFetch(t, clamp(p + ivec2(x, y), ivec2(0), m), 0); if (c.a <= 0.0) continue; float k = exp(-float(x * x + y * y) / 16.0), d = me.a > 0.0 ? (dot(c.rgb, vec3(0.333)) - lm) / (0.22 * lm + 1e-4) : 0.0; k *= exp(-d * d); s += c * k; w += k; }
      s /= w; gl_FragColor = vec4(s.rgb, clamp(dot(s.rgb, ${LUM}) / max(s.a, 1e-4), 0.0, 1.0)); }` });
  const out = { floor: new THREE.WebGLRenderTarget(fw, fh, HF), wall: new THREE.WebGLRenderTarget(wallPx, wallPx, HF) }; out.floor.texture.anisotropy = 4;
  const floorResolve = res(acc.floor), wallResolve = res(acc.wall);
  draw(quad, floorResolve, out.floor); draw(quad, wallResolve, out.wall);
  const v3 = () => { const t = new THREE.WebGL3DRenderTarget(nx, nz, ny); Object.assign(t.texture, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }); t.depthBuffer = false; return t; };
  out.volA = v3(); out.volB = v3();
  // voxels buried in furniture borrow from their open neighbours so surfaces do not pick up black
  const vr = B => new THREE.ShaderMaterial({ uniforms: { a: { value: acc.a.texture }, b: { value: acc.b.texture }, uL: { value: 0 } }, vertexShader: quadVS, depthTest: false, depthWrite: false,
    fragmentShader: `uniform sampler2D a, b; uniform int uL; void main() { ivec3 p = ivec3(ivec2(gl_FragCoord.xy), uL), m = ivec3(${nx - 1}, ${nz - 1}, ${ny - 1}); vec4 A = vec4(0.0), B = vec4(0.0); float w = 1e-5, raw = 0.0;
      for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { ivec3 q = clamp(p + ivec3(x, y, z), ivec3(0), m); ivec2 c = ivec2(q.z - (q.z / ${cols}) * ${cols}, q.z / ${cols}) * ivec2(${nx}, ${nz}) + q.xy; vec4 s = texelFetch(a, c, 0), r = texelFetch(b, c, 0); bool me = x == 0 && y == 0 && z == 0; if (me) raw = s.a;
        float k = r.a <= 0.0 ? 0.0 : me ? 1.6 * smoothstep(0.03, 0.12, s.a) + 0.002 : 0.10 * smoothstep(0.06, 0.2, s.a) / float(abs(x) + abs(y) + abs(z)); A += s * k; B += r * k; w += k; }
      A /= w; B /= w; ${B ? `gl_FragColor = vec4(B.xyz, clamp(dot(A.rgb, ${LUM}) / max(B.a, 1e-4), 0.0, 1.0));` : 'gl_FragColor = vec4(A.rgb, raw);'} }` });
  const ma = vr(false), mb = vr(true); for (let l = 0; l < ny; l++) { ma.uniforms.uL.value = mb.uniforms.uL.value = l; draw(quad, ma, out.volA, l); draw(quad, mb, out.volB, l); }
  renderer.setRenderTarget(save.rt); renderer.autoClear = save.ac; renderer.setClearColor(save.col, save.al);
  for (const k in acc) acc[k].dispose(); for (const k in mats) mats[k].dispose(); quad.dispose();
  for (const m of [floorResolve, wallResolve, ma, mb]) m.dispose();
  out.bytes = (fw * fh + wallPx * wallPx + 2 * nx * ny * nz) * 8; out.uni = uni; out.dims = { fw, fh, nx, ny, nz }; return out;
}

// Re-bakes a square patch of the floor after something moved: a few directions a frame, then blended in with a soft edge.
export function createFloorPatch({ renderer, scene, baked, min, size, sky }) {
  const PX = 256, N = 96, D = 256, HF = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: false }, jobs = [];
  let gear = null, cur = null;
  const setup = () => {
    const acc = new THREE.WebGLRenderTarget(PX, PX, { ...HF, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), dRT = depthTarget(D * 2), uni = {}; for (const k in baked.uni) uni[k] = { value: k === 'uM' || k === 'uDir' ? baked.uni[k].value.map(v => v.clone()) : baked.uni[k].value?.clone && !baked.uni[k].value.isTexture ? baked.uni[k].value.clone() : baked.uni[k].value };
    uni.tDepth.value = dRT.depthTexture; uni.uTexel.value = 0.5 / D; uni.uW.value = 4 * Math.PI / N; uni.uCount.value = K;
    const gather = new THREE.ShaderMaterial({ uniforms: uni, vertexShader: VS, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, fragmentShader: GATHER + `void main() { vec4 o = vec4(0.0); for (int i = 0; i < ${K}; i++) { float c = uDir[i].y * uW; if (c <= 0.0) continue; float v; vec3 op, l = arrive(i, vP, v, op); o += vec4(l, dot(op, ${LUM})) * c; } gl_FragColor = o; }` });
    const lay = new THREE.ShaderMaterial({ uniforms: { t: { value: acc.texture }, k: { value: 1 } }, vertexShader: quadVS, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      fragmentShader: `uniform sampler2D t; varying vec2 vUv; void main() { vec4 s = vec4(0.0); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) s += texture2D(t, vUv + vec2(float(x), float(y)) / ${PX}.0); s /= 9.0; vec2 e = abs(vUv - 0.5) * 2.0; gl_FragColor = vec4(s.rgb, 1.0); gl_FragColor.a = 1.0 - smoothstep(0.7, 1.0, max(e.x, e.y)); }` });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), s = new THREE.Scene(); mesh.frustumCulled = false; s.add(mesh);
    return { acc, dRT, uni, gather, lay, mesh, s, c: new THREE.Camera(), plane: mesh.geometry, cam: new THREE.OrthographicCamera() };
  };
  const guard = fn => { const rt = renderer.getRenderTarget(), ac = renderer.autoClear, col = renderer.getClearColor(new THREE.Color()), al = renderer.getClearAlpha(); renderer.autoClear = false; renderer.setClearColor(0, 0); fn(); renderer.setRenderTarget(rt); renderer.autoClear = ac; renderer.setClearColor(col, al); };
  return {
    // An unfinished patch needs its accumulation buffer until the final batch.
    sleep() { if (gear && !cur) { gear.acc.dispose(); gear.dRT.dispose(); } },
    get busy() { return !!cur || jobs.length > 0; },
    dispose() { jobs.length = 0; if (gear) { gear.acc.dispose(); gear.dRT.dispose(); gear.gather.dispose(); gear.lay.dispose(); gear.plane.dispose(); cur?.geo?.dispose(); } cur = gear = null; },
    // zone: as given to bake(); r = half the side of the square
    add(zone, x, z, r = 1.7) { const j = jobs.find(q => q.zone === zone && Math.hypot(q.x - x, q.z - z) < 0.5); if (j) return; jobs.push({ zone, x, z, r, b: 0 }); },
    step(batches = 1) {
      if (!cur) { cur = jobs.shift(); if (!cur) return false; }
      gear ||= setup(); const g = gear, u = g.uni, { zone: q, x, z, r } = cur, B = q.box;
      const x0 = Math.max(B[0], x - r), x1 = Math.min(B[3], x + r), z0 = Math.max(B[2], z - r), z1 = Math.min(B[5], z + r), lo = new THREE.Vector3(Math.max(q.lo[0], x0 - 1.4), q.lo[1], Math.max(q.lo[2], z0 - 1.4)), hi = new THREE.Vector3(Math.min(q.hi[0], x1 + 1.4), Math.min(q.hi[1], 3.4), Math.min(q.hi[2], z1 + 1.4)), dir = new THREE.Vector3(), GA = Math.PI * (3 - Math.sqrt(5));
      guard(() => {
        if (!cur.b) { renderer.setRenderTarget(g.acc); renderer.clear(); cur.geo = receivers([{ px: [0, 0, PX, PX], o: [x0, 0.004, z0], u: [x1 - x0, 0, 0], v: [0, 0, z1 - z0], n: [0, 1, 0] }], PX, PX); u.tRad.value = q.radiance; u.uOpen.value = q.open ? 1 : 0; u.uBounce.value.set(...q.bounce); u.uA.value.set(B[0], B[1], B[2]); u.uB.value.set(B[3], B[4], B[5]); }
        for (let n = 0; n < batches && cur.b < N / 2; n++, cur.b += K) {        // only the upper half reaches a floor
          renderer.setRenderTarget(g.dRT); renderer.clear(); let range = 1;
          for (let i = 0; i < K; i++) { const k = cur.b + i, y = 1 - 2 * (k + 0.5) / N, rr = Math.sqrt(1 - y * y), a = GA * k; dir.set(Math.cos(a) * rr, y, Math.sin(a) * rr); u.uDir.value[i].copy(dir); range = fitOrtho(g.cam, dir, lo, hi); g.dRT.viewport.set((i & 1) * D, (i >> 1) * D, D, D); renderer.setRenderTarget(g.dRT); renderDepth(renderer, scene, g.cam, q.layers, lo, hi); shadowMatrix(g.cam, u.uM.value[i]); }
          u.uBias.value = 0.012 / range; g.mesh.geometry = cur.geo; g.mesh.material = g.gather; renderer.setRenderTarget(g.acc); renderer.render(g.s, g.c);
        }
        if (cur.b >= N / 2) {
          const W = baked.floor.width, HH = baked.floor.height; baked.floor.viewport.set((x0 - min.x) / size.x * W, (z0 - min.z) / size.z * HH, (x1 - x0) / size.x * W, (z1 - z0) / size.z * HH);
          g.mesh.geometry = g.plane; g.mesh.material = g.lay; renderer.setRenderTarget(baked.floor); renderer.render(g.s, g.c); baked.floor.viewport.set(0, 0, W, HH); cur.geo.dispose(); cur = null;
        }
      });
      return true;
    },
  };
}
