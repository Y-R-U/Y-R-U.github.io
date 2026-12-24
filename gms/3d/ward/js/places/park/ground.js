// Lawn, paths, beds, pond and sky, and what the ground is made of, for the blades of grass too.
import * as THREE from 'three';
import { GRID, HEIGHT, PATHS, LAWN, FOUNTAIN, BAND, PLAY, POND, MAZE, IN, along, landAt, pondD, soilD, mazeD, shore, noise, rng, ss } from './plan.js';
import { TREES, PETALS } from './layout.js';
import { lawn, gravel, brick, atlas, CELL } from './art.js';
import { U, SKY, patch } from './shading.js';
import { Cards } from '../bush/kitflora.js';
const { sin, cos, PI, max, min, abs, hypot, floor } = Math, W1 = GRID.nx + 1, f = v => v.toFixed(3);
const AREA = [-37, -28, 74, 60], white = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); white.needsUpdate = true;
export const GU = { pMask: { value: white }, pMaskArea: { value: new THREE.Vector4(AREA[0], AREA[1], 1 / AREA[2], 1 / AREA[3]) } };
// mask: distances to gravel, brick and soil (0.5 = the edge, 1.4 m from 0 to 1), fallen petals
export const GROUND = /* glsl */`
float pN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1, 0), vec2(127.1, 311.7)), dot(i + vec2(0, 1), vec2(127.1, 311.7)), dot(i + vec2(1, 1), vec2(127.1, 311.7)))) * 43758.5453); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
float pLawnD(vec2 p) { return (length((p - vec2(${f(LAWN.x)}, ${f(LAWN.z)})) / vec2(${f(LAWN.rx)}, ${f(LAWN.rz)})) - 1.0) * 11.0; }
float pPlayD(vec2 p) { vec2 q = abs(p - vec2(${f(PLAY.x)}, ${f(PLAY.z)})) - vec2(${f(PLAY.hw)}, ${f(PLAY.hd)}); return max(q.x, q.y); }
float pEdgeD(vec4 k) { return (0.5 - max(k.r, k.g)) * 1.4; }
float pGrass(vec2 p, vec4 k) { return smoothstep(0.10, 0.17, min(pEdgeD(k), (0.5 - k.b) * 1.4 + 0.06)) * step(0.16, pPlayD(p)) * step(p.y, 26.7); }
float pTall(vec2 p) { return mix(1.0, 1.55, smoothstep(-0.3, 1.0, pLawnD(p))) * (0.8 + 0.45 * pN(p * 0.7)); }
vec3 pTone(vec2 p) { float d = pLawnD(p), s = sin(dot(p, vec2(0.62, 0.785)) * 2.35), st = clamp(s * 5.0, -1.0, 1.0) * (1.0 - smoothstep(-0.6, 0.0, d)), n = pN(p * 0.21 + 3.0), m = pN(p * 0.9);
  return mix(vec3(0.94, 0.96, 0.86), vec3(1.14, 1.04, 0.92), n) * (1.0 + 0.13 * st) * (0.90 + 0.2 * m) * mix(vec3(1.0), vec3(1.05, 1.02, 0.80), 0.6 * max(st, 0.0)); }
`;
function maskTexture() {
  const w = 1024, h = 830, d = new Uint8Array(w * h * 4), sx = AREA[2] / w, sz = AREA[3] / h, D = [0, 1].map(() => new Float32Array(w * h).fill(9)), P = new Float32Array(w * h);
  const stamp = (x, z, r, g) => { for (let j = max(0, floor((z - r - AREA[1]) / sz)); j <= min(h - 1, (z + r - AREA[1]) / sz); j++) for (let i = max(0, floor((x - r - AREA[0]) / sx)); i <= min(w - 1, (x + r - AREA[0]) / sx); i++) { const q = hypot(AREA[0] + (i + 0.5) * sx - x, AREA[1] + (j + 0.5) * sz - z); if (q < r) g(j * w + i, q); } };
  for (const p of PATHS) { const A = D[p.brick ? 1 : 0]; for (let i = 1; i < p.line.length; i++) { const a = p.line[i - 1], b = p.line[i], n = Math.ceil(hypot(b[0] - a[0], b[1] - a[1]) / 0.16); for (let k = 0; k < n; k++) stamp(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, p.w + 0.72, (q, r) => { if (r - p.w < A[q]) A[q] = r - p.w; }); } }
  stamp(BAND.x, BAND.z, BAND.r + 2.3, (q, r) => { D[0][q] = min(D[0][q], r - BAND.r - 1.5); }); stamp(FOUNTAIN.x, FOUNTAIN.z, 4.1, (q, r) => { D[1][q] = min(D[1][q], r - 3.35); });
  for (const [x, z, r] of PETALS) stamp(x, z, r * 1.25, (q, e) => { P[q] = max(P[q], 1 - ss(0.35, 1.2, e / r)); });
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i, x = AREA[0] + (i + 0.5) * sx, z = AREA[1] + (j + 0.5) * sz; let g = min(D[0][k], x > 16 && z < -10 ? mazeD(x, z) + 0.25 : 9, x > 28 && z < -1 && z > -5 ? max(abs(x - 31.4) - 2.2, abs(z + 3.1) - 1.3) : 9); const b = D[1][k], wob = 0.05 * noise(x * 2.3, z * 2.3), s = min(soilD(x, z), x < -16 ? pondD(x, z) - 0.12 + 2 * wob : 9) + wob; if (b < 0.02) g = max(g, 0.02 - b); const e = v => Math.round(255 * min(1, max(0, 0.5 - v / 1.4))); d[k * 4] = e(g); d[k * 4 + 1] = e(b); d[k * 4 + 2] = e(s); d[k * 4 + 3] = Math.round(255 * P[k]); }
  const t = new THREE.DataTexture(d, w, h); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
// height, sky openness, unused, damp
function landTexture() {
  const w = 512, h = 384, d = new Uint16Array(w * h * 4), H = THREE.DataUtils.toHalfFloat, sx = GRID.nx * GRID.c / w, sz = GRID.nz * GRID.c / h, shade = new Float32Array(w * h);
  const stamp = (x, z, r, k) => { for (let j = max(0, floor((z - r - GRID.z0) / sz)); j <= min(h - 1, (z + r - GRID.z0) / sz); j++) for (let i = max(0, floor((x - r - GRID.x0) / sx)); i <= min(w - 1, (x + r - GRID.x0) / sx); i++) { const q = hypot(GRID.x0 + (i + 0.5) * sx - x, GRID.z0 + (j + 0.5) * sz - z); if (q < r) shade[j * w + i] += (1 - (q / r) ** 2) * k; } };
  for (const t of TREES) stamp(t.x, t.z, { fig: 7.6, jac: 4.9, plane: 4.6, palm: 2.8 }[t.kind] * t.s, { fig: 1.25, jac: 0.6, plane: 0.8, palm: 0.3 }[t.kind]); stamp(BAND.x, BAND.z, 3.4, 1.3);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i, x = GRID.x0 + (i + 0.5) * sx, z = GRID.z0 + (j + 0.5) * sz, y = landAt(x, z), m = mazeD(x, z); d[k * 4] = H(y); d[k * 4 + 1] = H(Math.exp(-0.75 * shade[k]) * (m < 0 ? 0.62 : 1) * (0.55 + 0.45 * ss(0, 1.6, min(x - IN[0], IN[2] - x, z - IN[1])))); d[k * 4 + 2] = 0; d[k * 4 + 3] = H(1 - ss(-0.36, -0.12, y) * 1); }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
function land() {
  const maps = { pLawn: lawn(), pGravel: gravel(), pBrick: brick() }, mat = patch(new THREE.MeshLambertMaterial({ color: '#ffffff' }), { land: true, key: 'pland', pars: `
uniform sampler2D pLawn, pGravel, pBrick, pMask; uniform vec4 pMaskArea; float bLandAO = 1.0; float pRelief = 0.02;
${GROUND}`,
    map: `{ vec3 P = cameraPosition - vViewPosition * mat3(viewMatrix); vec4 G = texture2D(bLand, (P.xz - bArea.xy) * bArea.zw), K = texture2D(pMask, (P.xz - pMaskArea.xy) * pMaskArea.zw); if (P.x < -36.9 || P.x > 36.9 || P.z < -27.9) K = vec4(0.0); float n = pN(P.xz * 0.55), far = smoothstep(4.0, 22.0, length(vViewPosition)); vec2 du = vec2(P.x, P.z);
      vec3 A = texture2D(pLawn, du / 1.8).rgb, B = texture2D(pLawn, vec2(P.z, -P.x) / 3.1 + 0.37).rgb, L = mix(A, B, smoothstep(0.35, 0.65, n)); L = mix(L, vec3(0.128, 0.176, 0.036), 0.45 * far) * pTone(P.xz) * 1.10; float gl = dot(L, vec3(0.33));
      float wild = smoothstep(0.5, 3.0, pLawnD(P.xz)) * smoothstep(0.52, 0.75, pN(P.xz * 0.35 + 9.0)); L = mix(L, L * vec3(1.35, 1.10, 0.85), wild * 0.6);
      float gd = (0.5 - K.r) * 1.4, bd = (0.5 - K.g) * 1.4, sd = (0.5 - K.b) * 1.4, px = max(fwidth(gd) + fwidth(bd), 0.012), pd = pPlayD(P.xz);
      vec3 gv = texture2D(pGravel, du / 1.3).rgb * mix(vec3(0.88, 0.86, 0.84), vec3(1.10, 1.05, 0.98), pN(P.zx * 0.4)); vec3 br = texture2D(pBrick, du / 0.96).rgb * mix(0.82, 1.14, n) * mix(vec3(1.0), vec3(0.72, 0.86, 0.62), 0.45 * smoothstep(0.55, 0.8, pN(P.xz * 0.8 + 5.0)));
      vec3 so = vec3(0.098, 0.058, 0.034) * (0.55 + 0.95 * pN(P.xz * 9.0)) * (0.75 + 0.5 * pN(P.xz * 31.0)), ch = texture2D(pGravel, vec2(P.x * 0.55 + P.z * 0.35, P.z * 1.0 - P.x * 0.6)).rgb; ch = mix(vec3(0.095, 0.050, 0.026), vec3(0.42, 0.25, 0.13), smoothstep(0.10, 0.62, ch.g)) * (0.8 + 0.4 * pN(P.xz * 1.7));
      vec3 c = mix(L, so, smoothstep(px, -px, sd)); c = mix(c, ch, smoothstep(px, -px, pd)); float ed = min(gd, bd), lip = smoothstep(0.10 + px, 0.10 - px, ed); vec3 kerb = vec3(0.40, 0.35, 0.28) * (0.75 + 0.4 * pN(P.xz * 14.0)); c = mix(c, kerb * mix(1.0, 0.55, smoothstep(0.075, 0.10, ed)), lip * (1.0 - smoothstep(0.0, 0.05, -sd) * 0.0)); c = mix(c, gv, smoothstep(px, -px, gd)); c = mix(c, br, smoothstep(px, -px, bd));
      vec2 q = P.xz * 11.0, i = floor(q), o = fract(q) - 0.5; float r = fract(sin(dot(i, vec2(41.3, 289.1))) * 43758.5), an = r * 40.0; o += (vec2(r, fract(r * 57.0)) - 0.5) * 0.5; o = mat2(cos(an), sin(an), -sin(an), cos(an)) * o; float pet = smoothstep(0.30, 0.22, length(o * vec2(1.0, 1.7))) * step(fract(r * 91.7), K.a * K.a * 0.62); vec3 mauve = mix(vec3(0.30, 0.19, 0.56), vec3(0.44, 0.32, 0.68), fract(r * 13.0)); c = mix(c, mix(mauve, c, 0.0), pet * (1.0 - far * 0.3)); c = mix(c, mauve * 0.8, 0.24 * K.a * far);
      c *= mix(vec3(1.0), vec3(0.42, 0.40, 0.36), G.w); pRelief = mix(0.022, 0.030, smoothstep(px, -px, min(ed, pd))); if (P.y < -0.32 && P.z > 27.0) c = vec3(0.12); diffuseColor.rgb = c; }`,
    tail: s => { for (const k in maps) s.uniforms[k] = { value: maps[k] }; Object.assign(s.uniforms, GU);
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `{ float h = dot(diffuseColor.rgb, vec3(0.33)) * pRelief; vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec3 r1 = cross(py, normal), r2 = cross(normal, px); float dt = dot(px, r1), fade = 1.0 - smoothstep(4.0, 14.0, length(vViewPosition)); vec3 gr = sign(dt) * (dFdx(h) * r1 + dFdy(h) * r2) * fade; normal = normalize(max(abs(dt), 1e-9) * normal - gr); }`); } });
  const g = new THREE.Group(), T = 28, nor = new Float32Array(HEIGHT.length * 3); g.name = 'ground';
  for (let j = 0; j <= GRID.nz; j++) for (let i = 0; i <= GRID.nx; i++) { const k = j * W1 + i, a = HEIGHT[k - (i ? 1 : 0)], b = HEIGHT[k + (i < GRID.nx ? 1 : 0)], c = HEIGHT[k - (j ? W1 : 0)], d = HEIGHT[k + (j < GRID.nz ? W1 : 0)], x = (a - b) / (2 * GRID.c), z = (c - d) / (2 * GRID.c), l = hypot(x, 1, z); nor.set([x / l, 1 / l, z / l], k * 3); }
  for (let J = 0; J < GRID.nz; J += T) for (let I = 0; I < GRID.nx; I += T) { const nx = min(T, GRID.nx - I), nz = min(T, GRID.nz - J), x0 = GRID.x0 + I * GRID.c, z0 = GRID.z0 + J * GRID.c, x1 = x0 + nx * GRID.c, z1 = z0 + nz * GRID.c, st = x1 < IN[0] - 1 || x0 > IN[2] + 1 || z1 < IN[1] - 1 ? 4 : 1, xs = [], zs = [], pos = [], N = [], uv = [], idx = []; for (let i = 0; i < nx; i += st) xs.push(i); xs.push(nx); for (let j = 0; j < nz; j += st) zs.push(j); zs.push(nz);
    for (const j of zs) for (const i of xs) { const k = (J + j) * W1 + I + i; pos.push(GRID.x0 + (I + i) * GRID.c, HEIGHT[k], GRID.z0 + (J + j) * GRID.c); N.push(nor[k * 3], nor[k * 3 + 1], nor[k * 3 + 2]); uv.push(0, 0); }
    const w = xs.length; for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i; idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(idx); const m = new THREE.Mesh(q, mat); m.name = 'land'; m.userData.shade = 'solid'; g.add(m); }
  return g;
}
const NOISE = 'float N(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1, 0), vec2(127.1, 311.7)), dot(i + vec2(0, 1), vec2(127.1, 311.7)), dot(i + vec2(1, 1), vec2(127.1, 311.7)))) * 43758.5453); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }';
export const RIPPLES = { pRings: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -99, 0)) } };       // x, z, birth, strength: ducks leave them
function water() {
  const N = 48, pos = [POND.x, POND.y, POND.z], idx = []; for (let i = 0; i <= N; i++) { const p = shore(i / N * 2 * PI), x = p[0] + (p[0] - POND.x) * 0.09, z = p[1] + (p[1] - POND.z) * 0.09; pos.push(x, POND.y, z); if (i) idx.push(0, i + 1, i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, ...RIPPLES }, transparent: true, vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vP; uniform sampler2D bLand; uniform highp sampler2D bSunMap; uniform mat4 bSunM; uniform vec4 bArea, bHaze, pRings[6]; uniform vec3 bSunDir, bSunCol; uniform float bTime; ${SKY} ${NOISE}
      float H(vec2 p) { float h = N(p * 1.6 + vec2(bTime * 0.32, bTime * 0.18)) * 0.5 + N(p * 3.7 - vec2(bTime * 0.36, -bTime * 0.27)) * 0.3 + N(p * 8.5 + bTime * 0.5) * 0.12; for (int i = 0; i < 6; i++) { float a = bTime - pRings[i].z, d = length(p - pRings[i].xy); if (a > 0.0 && a < 4.0) h += pRings[i].w * sin((d - a * 0.8) * 16.0) * smoothstep(0.35, 0.0, abs(d - a * 0.8)) * (1.0 - a / 4.0); } return h; }
      void main() { vec4 g = texture2D(bLand, (vP.xz - bArea.xy) * bArea.zw); float d = vP.y - g.x; if (d < 0.0) discard; float e = 0.07, h = H(vP.xz), l = length(cameraPosition - vP), k = 0.075 / (1.0 + l * 0.05); vec3 n = normalize(vec3((h - H(vP.xz + vec2(e, 0.0))) / e * k, 1.0, (h - H(vP.xz + vec2(0.0, e))) / e * k)), v = normalize(cameraPosition - vP), r = reflect(-v, n); r.y = abs(r.y);
        float f = 0.03 + 0.97 * pow(1.0 - max(dot(n, v), 0.0), 5.0), az = atan(r.z, r.x), line = 0.17 + 0.13 * N(vec2(az * 5.0, 2.0)) + 0.05 * N(vec2(az * 21.0, 7.0)); vec3 leaf = mix(vec3(0.050, 0.065, 0.025), vec3(0.17, 0.15, 0.055), N(vec2(az * 26.0, r.y * 22.0))) * (0.7 + 0.8 * max(dot(r, bSunDir), 0.0)), sky = mix(leaf, bSky(r), smoothstep(-0.04, 0.05, r.y - line));
        vec3 c = (bSunM * vec4(vP, 1.0)).xyz; float s = step(c.z, texture2D(bSunMap, c.xy).x); vec3 deep = mix(vec3(0.10, 0.085, 0.035), vec3(0.030, 0.048, 0.030), smoothstep(0.1, 0.8, d)) * (0.6 + 1.0 * s);
        vec3 col = mix(deep, sky, clamp(f * 1.5 + 0.10, 0.0, 1.0)) + bSunCol * s * (0.9 * pow(max(dot(r, bSunDir), 0.0), 260.0) + 0.05 * pow(max(dot(r, bSunDir), 0.0), 24.0)); float a = clamp(smoothstep(0.0, 0.30, d) * 0.88 + f, 0.0, 1.0); gl_FragColor = vec4(bFog(col, vP), a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); m.name = 'water'; m.renderOrder = 2; return m;
}
function lilies() {      // pads and a few flowers, flat on the water
  const P = [], C = [], I = [], R = rng(9), tri = (p, c) => { const o = P.length / 3; P.push(...p.flat()); for (let i = 0; i < p.length; i++) C.push(...c.map(v => v * (0.85 + 0.3 * R()))); for (let i = 1; i < p.length - 1; i++) I.push(o, o + i, o + i + 1); };
  for (let i = 0, n = 0; i < 900 && n < 64; i++) { const x = POND.x + (R() * 2 - 1) * 7, z = POND.z + (R() * 2 - 1) * 9, d = pondD(x, z); if (d > -0.5 || d < -3.4 || noise(x * 0.42 + 4, z * 0.42) < 0.05 || abs(z + 4.6) < 1.5 && x > -26) continue; n++; const r = 0.12 + 0.14 * R(), a = R() * 6.28, y = POND.y + 0.012 + 0.006 * R(), c = R() < 0.2 ? [0.26, 0.17, 0.05] : [0.09, 0.19, 0.045]; tri([[x, y, z], ...Array.from({ length: 10 }, (_, k) => { const t = a - k / 9 * 5.7; return [x + cos(t) * r, y + 0.006, z + sin(t) * r]; })], c);
    if (n % 7 === 0) for (let l = 0; l < 2; l++) for (let k = 0; k < 7; k++) { const t = k * 0.898 + l * 0.45, q = 0.075 - 0.025 * l, u = [cos(t), sin(t)], w = [-u[1] * 0.02, u[0] * 0.02]; tri([[x + 0.05, y + 0.02, z], [x + 0.05 + u[0] * q * 0.6 - w[0], y + 0.045 + l * 0.02, z + u[1] * q * 0.6 - w[1]], [x + 0.05 + u[0] * q, y + 0.075 + l * 0.025, z + u[1] * q], [x + 0.05 + u[0] * q * 0.6 + w[0], y + 0.045 + l * 0.02, z + u[1] * q * 0.6 + w[1]]], [0.80, 0.52, 0.60]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I); const m = new THREE.Mesh(g, patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { leaf: true, key: 'lily' })); m.name = 'lilies'; return m;
}
function sky() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(82, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...U }, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); gl_Position.z = gl_Position.w * 0.99999; }',
    fragmentShader: `varying vec3 vD; uniform vec3 bSunDir; uniform vec4 bHaze; uniform float bTime; ${SKY} ${NOISE} float F(vec2 p) { return N(p) * 0.5 + N(p * 2.1 + 3.0) * 0.27 + N(p * 4.3 + 7.0) * 0.15 + N(p * 9.1) * 0.08; }
      void main() { vec3 d = normalize(vD), c = bSky(d); float s = max(dot(d, bSunDir), 0.0); vec2 q = d.xz / max(d.y + 0.08, 0.06); q = mat2(0.86, 0.5, -0.5, 0.86) * q; float n = F(q * vec2(0.34, 0.95) + vec2(bTime * 0.0025, 4.0)), cl = smoothstep(0.50, 0.78, n) * smoothstep(0.02, 0.20, d.y), thick = smoothstep(0.55, 0.85, n);
        vec3 lit = mix(vec3(1.25, 0.84, 0.60), vec3(1.5, 1.05, 0.66), s), under = mix(vec3(0.66, 0.52, 0.62), vec3(0.95, 0.60, 0.42), s); c = mix(c, mix(lit, under, thick * 0.65), cl * 0.72); c += vec3(9.0, 6.0, 3.2) * smoothstep(0.9988, 0.9995, s);
        float az = atan(d.z, d.x), t = 0.115 + 0.055 * F(vec2(az * 8.0, 1.0)) + 0.018 * N(vec2(az * 52.0, 3.0)); vec3 hz = bHazeCol(normalize(vec3(d.x, 0.04, d.z))); c = mix(c, mix(vec3(0.15, 0.17, 0.075) * (0.7 + 0.6 * N(vec2(az * 40.0, d.y * 60.0))), hz, 0.42), smoothstep(0.006, -0.006, d.y - t)); float hill = 0.19 + 0.03 * sin(az * 3.0 + 1.0) + 0.02 * N(vec2(az * 9.0, 8.0)); (void)0; c = mix(c, c * 0.92 + hz * 0.08, smoothstep(0.004, -0.004, d.y - hill) * step(t, d.y));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`.replace('(void)0;', '') })); m.name = 'sky'; m.renderOrder = 3; m.frustumCulled = false; return m;
}
export function buildGround() { U.bLand.value = landTexture(); GU.pMask.value = maskTexture(); const g = new THREE.Group(); g.name = 'land'; const w = water(); g.add(land(), w, lilies(), sky()); return { group: g, water: w, dispose() { GU.pMask.value.dispose(); GU.pMask.value = white; } }; }
void Cards; void atlas; void CELL; void MAZE; void along;
