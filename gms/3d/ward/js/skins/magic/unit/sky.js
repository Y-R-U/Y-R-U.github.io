// The water over the house and everybody who commutes in it. All swimmers, the turtle, the rays, the bubbles and the whale's own tail are one draw call.
import { THREE, rng, sin, cos, PI, TAU, abs } from './kit.js';
import { SEA_GLSL } from './world.js';
import { LANTERN_GLSL } from '../world.js';
import { TEX } from '../texture.js';
import { T, allMagic } from '../../../twin/look.js';
const magicOn = () => T.twMix.value.x > 0.5 || T.twMix.value.y > 0.5, noop = () => {};
const HEAD = `uniform float twTime; uniform vec4 twWave, twMix; uniform sampler2D twDet; float twH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } float uDisc(float r, float a) { return smoothstep(a, -a, r); } ${SEA_GLSL}`, OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const base = { ...T, twDet: { value: TEX.det } };
export const dome = () => {
  const o = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), new THREE.ShaderMaterial({ name: 'unit-sea', side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: base,
    vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); gl_Position = vec4(p.xy, p.w * 0.99999, p.w); }',
    fragmentShader: `${HEAD} varying vec3 vD; void main() { gl_FragColor = vec4(uSea(normalize(vD)), mix(twMix.y, twMix.x, twMix.z > 0.0 ? smoothstep(3.0, 12.0, twWave.w) : 1.0)); ${OUT} }` }));
  o.frustumCulled = false; o.renderOrder = -5; o.name = 'dome'; Object.defineProperty(o, 'visible', { get: magicOn, set: noop }); return o;
};
// ---- swimmers: aP = middle and radius of the round it swims, aQ = phase, speed, size, kind (0 fish 1 ray 2 turtle 3 tail 4 bubble)
const HIGH = { value: 0 };
const VERT = `attribute vec4 aP, aQ; attribute vec3 tint; varying vec3 vP, vN, vC; varying float vK; uniform float twTime;
void main() {
  vec3 p = position, n = normal; float k = aQ.w, t = twTime, a = aQ.x * 6.2832 + t * aQ.y; vC = tint; vK = k; vec3 at = aP.xyz;
  if (k < 2.5) { if (k < 0.5) { p.x += 0.16 * sin(t * 7.0 + aQ.x * 90.0 + p.z * 3.5) * (0.35 - p.z); } else if (k < 1.5) { p.y += 0.34 * p.x * p.x * sin(t * 1.5 + aQ.x * 9.0 + p.z * 1.4) ; } else { p.y += 0.35 * max(0.0, abs(p.x) - 0.42) * sin(t * 1.1 + p.z * 2.5); }
    p *= aQ.z; float s = sign(aQ.y), c1 = cos(a), s1 = sin(a), wob = 0.5 * sin(a * 2.0 + aQ.x * 40.0); at += vec3(c1 * aP.w, 0.35 * aQ.z * 3.0 * sin(a * 3.0 + aQ.x * 20.0) * 0.5, s1 * aP.w * (0.75 + 0.1 * wob)); vec3 f = normalize(vec3(-s1, 0.0, c1 * 0.75)) * s, r = vec3(f.z, 0.0, -f.x); p = r * p.x + vec3(0.0, p.y, 0.0) + f * p.z; n = r * n.x + vec3(0.0, n.y, 0.0) + f * n.z; }
  else if (k < 3.5) { float u = clamp(position.y / 7.0, 0.0, 1.0), up = 0.5 + 0.5 * sin(t * 0.22), b = (-0.75 + 1.05 * up) * u; float cb = cos(b * 0.8), sb = sin(b * 0.8); p = vec3(p.x, p.y * cb - p.z * sb, p.z * cb + p.y * sb); p.y -= 2.2 * (1.0 - up); n = vec3(n.x, n.y * cb - n.z * sb, n.z * cb + n.y * sb); }
  else { float h = fract(aQ.x + t * aQ.y); p *= aQ.z * (0.6 + 0.7 * h) * smoothstep(0.0, 0.05, h) * smoothstep(1.0, 0.94, h); at += vec3(0.14 * sin(h * 17.0 + aQ.x * 30.0), h * aP.w, 0.14 * cos(h * 13.0 + aQ.x * 9.0)); }
  vP = at + p; vN = n; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}`, FRAG = `${HEAD} varying vec3 vP, vN, vC; varying float vK; uniform float high;
void main() { float inR = distance(vP, twWave.xyz) < twWave.w ? twMix.x : twMix.y; if (inR < 0.5) discard; vec3 v = vP - cameraPosition; float d = length(v); if (d < 0.55 || high > 0.5 && vP.y > 2.7 && vK != 3.0) discard; vec3 V = -v / d, N = normalize(vN); if (dot(N, V) < 0.0) N = -N; float ndv = max(0.0, dot(N, V)), rim = pow(1.0 - ndv, 3.0); vec2 q = vP.xz - uSun.xz / uSun.y * vP.y; float cau = uNet(q * 0.30) * 1.2; vec3 c;
  if (vK > 3.5) { float hl = smoothstep(0.90, 0.96, dot(reflect(-V, N), normalize(vec3(-0.35, 0.85, 0.2)))); c = uMist(reflect(-V, N)) * (0.35 + 1.2 * rim) + hl; }
  else { c = vC * (mix(vec3(0.26, 0.34, 0.30), vec3(0.32, 0.66, 0.68), N.y * 0.5 + 0.5) + vec3(1.35, 1.0, 0.58) * max(0.0, dot(N, uSun)) * (0.45 + 0.9 * cau)) + rim * vec3(0.10, 0.20, 0.20); if (vK > 2.5) c *= 0.80 + 0.35 * uD(vP.xy * 0.13); }
  c = mix(c, uMist(-V), min(0.80, 1.0 - exp(-pow(d * 0.026, 1.45)))); gl_FragColor = vec4(c, 1.0); ${OUT} }`;
export function swimmers() {
  const pos = [], nor = [], tint = [], P = [], Q = [], ix = [], R = rng(77), col = new THREE.Color(); let n = 0;
  const put = (geo, colour, p, q) => { const a = geo.attributes.position, b = geo.attributes.normal, i = geo.index.array; for (let j = 0; j < a.count; j++) { const x = a.getX(j), y = a.getY(j), z = a.getZ(j); pos.push(x, y, z); nor.push(b.getX(j), b.getY(j), b.getZ(j)); col.set(typeof colour === 'function' ? colour(x, y, z) : colour); tint.push(col.r, col.g, col.b); P.push(...p); Q.push(...q); } for (const j of i) ix.push(j + n); n += a.count; };
  const geo = (V, F) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V.flat(), 3)); g.setIndex(F.flat()); g.computeVertexNormals(); return g; };
  // a fish of eighteen triangles, 1 m long, looking along +z
  const w = 0.10, h = 0.20, fish = geo([[0, 0, 0.5], [w, 0, 0.18], [0, h, 0.12], [-w, 0, 0.18], [0, -h * 0.85, 0.12], [w * 0.7, 0, -0.12], [0, h * 0.6, -0.14], [-w * 0.7, 0, -0.12], [0, -h * 0.55, -0.14], [0, 0, -0.32], [0, 0.20, -0.52], [0, -0.20, -0.52], [0, h * 1.5, -0.02]], [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1], [1, 5, 6], [1, 6, 2], [2, 6, 7], [2, 7, 3], [3, 7, 8], [3, 8, 4], [4, 8, 5], [4, 5, 1], [5, 9, 6], [6, 9, 7], [7, 9, 8], [8, 9, 5], [9, 10, 11], [2, 6, 12]]);
  const shoal = (count, cx, cy, cz, r, size, cols, speed, spread, tall = 0.5) => { for (let i = 0; i < count; i++) { const c = cols[i % cols.length]; put(fish, (x, y, z) => z < -0.4 || y > 0.24 ? cols[(i + 1) % cols.length] : y < -0.05 ? '#f4ead2' : c, [cx + (R() - 0.5) * 0.6, cy + (R() - 0.5) * tall, cz + (R() - 0.5) * 0.6, r * (0.8 + 0.4 * R())], [R() * spread + i * 0.0007, speed * (0.92 + 0.16 * R()), size * (0.75 + 0.5 * R()), 0]); } };
  shoal(34, -1, 5.2, 6, 5.5, 0.26, ['#f0905a', '#f7c766'], 0.20, 0.22); shoal(26, 2, 6.8, 4, 7.5, 0.30, ['#4fb8c0', '#bfe8dc'], -0.14, 0.18); shoal(18, 2.7, 2.5, 7.9, 1.6, 0.13, ['#ffd06a', '#f0705a'], 0.42, 0.55); shoal(10, -5.5, 1.35, 6.5, 2.6, 0.12, ['#f28a78', '#fbe3bf'], -0.26, 0.4, 0.25);
  shoal(9, -1.2, 2.36, -3.8, 1.5, 0.10, ['#5cc7c4', '#ffcf72'], 0.30, 0.5, 0.18); shoal(6, 6.4, 2.38, -3.6, 1.1, 0.10, ['#f0705a', '#a78fd6'], -0.32, 0.5, 0.16);
  // two rays and the turtle who does the post
  const ray = geo([[0, 0.02, 0.55], [0.55, 0, 0.12], [1.0, 0, -0.10], [0.45, 0, -0.32], [0, 0.10, 0.05], [0, 0.02, -0.42], [-0.45, 0, -0.32], [-1.0, 0, -0.10], [-0.55, 0, 0.12], [0.02, 0.01, -1.3], [-0.02, 0.01, -1.3], [0, -0.05, 0.05]], [[0, 1, 4], [1, 2, 3], [1, 3, 4], [4, 3, 5], [0, 4, 8], [8, 6, 7], [8, 4, 6], [4, 5, 6], [5, 9, 10], [0, 11, 1], [1, 11, 3], [3, 11, 5], [0, 8, 11], [8, 6, 11], [6, 5, 11]]);
  put(ray, (x, y) => y < -0.01 ? '#f6e6d0' : abs(x) > 0.8 ? '#f3c9b0' : '#8d79bd', [0, 5.9, 5, 6.5], [0.1, 0.10, 1.1, 1]); put(ray, (x, y) => y < -0.01 ? '#f6e6d0' : '#3f8f9c', [0, 7.6, 3, 8.5], [0.62, 0.085, 1.4, 1]);
  { const V = [[0, 0.34, 0]], F = [], N = 10; for (let i = 0; i < N; i++) { const a = i / N * TAU; V.push([sin(a) * 0.40, 0.22, cos(a) * 0.46], [sin(a) * 0.55, 0.02, cos(a) * 0.62]); } for (let i = 0; i < N; i++) { const a = 1 + i * 2, b = 1 + (i + 1) % N * 2; F.push([0, a, b], [a, a + 1, b + 1], [a, b + 1, b]); } V.push([0, -0.10, 0]); const c = V.length - 1; for (let i = 0; i < N; i++) F.push([c, 2 + (i + 1) % N * 2, 2 + i * 2]); const o = V.length; V.push([-0.12, 0.10, 0.60], [0.12, 0.10, 0.60], [0, 0.22, 0.88], [0, 0.02, 0.92], [-0.12, 0.0, 0.6], [0.12, 0, 0.6]); F.push([o, o + 1, o + 2], [o + 1, o + 5, o + 3], [o + 1, o + 3, o + 2], [o, o + 2, o + 3], [o, o + 3, o + 4], [o + 4, o + 3, o + 5]); for (const s of [-1, 1]) for (const [z, l] of [[0.35, 0.85], [-0.42, 0.42]]) { const q = V.length; V.push([s * 0.42, 0.04, z + 0.10], [s * 0.42, 0.04, z - 0.14], [s * (0.42 + l), 0.02, z - 0.34]); F.push([q, q + 1, q + 2]); } put(geo(V, F), (x, y, z) => y > 0.3 ? '#d99c56' : y > 0.15 && abs(z) < 0.55 ? '#a8693c' : y < -0.05 ? '#f3dcae' : '#7ea46a', [-1.5, 4.4, 5.5, 4.8], [0.4, -0.13, 0.95, 2]); }
  // the tail of the one who carries the house
  { const V = [], F = [], N = 14, M = 9; const W = u => { const e = 0.55 + 0.65 * (1 - u) ** 3 * 2.0; return e + 5.8 * Math.max(0, (u - 0.62) / 0.38) ** 0.62; }; for (const s of [0, 1]) for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const u = j / M, v = i / N * 2 - 1, notch = u * 7 + (u > 0.6 ? (u - 0.6) * (abs(v) ** 0.8 * 3.2 - 1.6) : 0) - 0.0, x = v * W(u) * (u > 0.62 ? 1 : 1), z = (s ? -1 : 1) * (0.62 * (1 - u) ** 0.8 + 0.09) * Math.sqrt(Math.max(0, 1 - v * v)); V.push([x, notch, z]); } const K = N + 1, S = K * (M + 1); for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * K + i; F.push([a, a + 1, a + K + 1], [a, a + K + 1, a + K], [S + a, S + a + K + 1, S + a + 1], [S + a, S + a + K, S + a + K + 1]); } put(geo(V, F), (x, y, z) => z > 0.05 ? '#3d6f86' : (sin(x * 5) * sin(y * 4 + x) > 0.55 ? '#f1e2c8' : '#9db7b4'), [-1.0, 0.2, 21, 0], [0, 0, 1, 3]); }
  // strings of bubbles from here and there
  const bub = new THREE.IcosahedronGeometry(1, 1); bub.setIndex([...Array(bub.attributes.position.count).keys()]); for (const [x, z, c] of [[-2.6, 6.9, 7], [4.1, 5.3, 6], [-7.2, 9.4, 5], [0.9, 9.9, 7], [7.6, 8.3, 4]]) for (let i = 0; i < c; i++) put(bub, '#fff', [x, 0.3, z, 6 + 2 * R()], [i / c + R() * 0.06, 0.055, 0.025 + 0.045 * R(), 4]);
  const g = new THREE.BufferGeometry(), at = (name, l, s) => g.setAttribute(name, new THREE.Float32BufferAttribute(l, s)); at('position', pos, 3); at('normal', nor, 3); at('tint', tint, 3); at('aP', P, 4); at('aQ', Q, 4); g.setIndex(ix);
  const m = new THREE.ShaderMaterial({ name: 'unit-swim', side: THREE.DoubleSide, uniforms: { ...base, high: HIGH }, vertexShader: VERT, fragmentShader: FRAG }), o = new THREE.Mesh(g, m); o.name = 'swimmers'; o.frustumCulled = false; o.userData.dynamic = o.userData.noOcclude = true; return o;
}
export const above = v => { HIGH.value = v ? 1 : 0; };
void allMagic; void cos; void PI; void LANTERN_GLSL;
