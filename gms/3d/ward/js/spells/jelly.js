// The soft state of the tool: one body of rings along the handle. Its outline runs from any shape to any other; `uFront` is the line between soft and firm, measured from the grip outwards.
import * as THREE from 'three';
import { WAVE_GLSL, LAMPS_GLSL } from '../mobs/material.js';
import { formGeometry, SLOT } from './toolforms.js';
const N = 56, SIDES = 22, GRIP = 16, { abs, max, min, sqrt, sin, PI } = Math, ss = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const SHUT = -0.2, OPEN = 1.5;      // front: all soft, all firm

// seconds a calm change into this form takes: the more there is to it, the longer. A need that cannot wait overrules the table; `share` = when the last of the old is soft, when the mass has arrived
export const CHANGE = { lump: 1.5, key: 1.6, sword: 1.7, pick: 2.0, lantern: 2.1, axe: 2.1, broom: 2.2, hammer: 2.4, shield: 2.4, rod: 2.5 };
export const NEED = { calm: { share: [0.30, 0.74] }, fight: { seconds: 0.95, share: [0.26, 0.66] }, blow: { seconds: 0.55, share: [0.20, 0.52] } };

export const JELLY_GLSL = /* glsl */`
uniform float uFront; uniform float uReach; uniform float uGlow;
float jlD(vec3 p) { return (abs(p.y) + 0.9 * length(p.xz)) / uReach + 0.028 * sin(p.y * 83.0 + p.x * 120.0 + 1.0) + 0.022 * sin(p.z * 97.0 - p.y * 51.0); }
// deep sea glass: dark in the middle, a little light inside, pale where it turns away
vec3 jlC(vec3 P, vec3 N, vec3 V, vec3 O, vec3 I, float t) {
  vec3 to, t2, L = mbLight(P, N, 0.9, to), B = mbLight(P, -N, 0.6, t2); float nv = max(0.0, dot(N, V)), rim = pow(1.0 - nv, 2.6); vec3 q = O - I * 0.020;
  float a = mbN(vec2(q.y * 34.0 - t * 0.35, q.z * 42.0 + q.x * 31.0)), b = mbN(vec2(q.y * 71.0 + t * 0.5, q.x * 88.0 - q.z * 63.0) + a * 2.0), vein = smoothstep(0.10, 0.0, abs(b - 0.5)) * smoothstep(0.3, 0.8, a);
  vec2 g = vec2(q.y, q.z + q.x * 0.7) * 95.0 + vec2(-t * 0.8, 0.0), c = floor(g), f = fract(g) - 0.5; float h = mbH(c), bub = step(0.86, h) * smoothstep(0.30, 0.22, length(f - (h - 0.93) * 3.0)) ;
  vec3 o = mix(vec3(0.001, 0.010, 0.022), vec3(0.007, 0.050, 0.078), a * a * 1.2) * (0.35 + 0.95 * L) + vec3(0.004, 0.030, 0.044) * B * (0.3 + 0.7 * b);
  o += vec3(0.008, 0.070, 0.098) * uGlow * pow(nv, 1.6) * (0.10 + 1.1 * a * a) + vec3(0.03, 0.21, 0.27) * vein * 0.36 * nv + vec3(0.07, 0.24, 0.29) * bub * nv * 0.5;
  o += vec3(0.055, 0.215, 0.275) * rim * (0.22 + 0.55 * L);
  o = mix(o, vec3(dot(o, vec3(0.3, 0.5, 0.2))), 0.18) * 0.84;
  vec3 R = reflect(-V, N); to = normalize(to + vec3(0.0, 0.05, 0.0)); vec3 S = mbLight(P, normalize(R + vec3(0.0, 0.2, 0.0)), 0.3, t2), K = mbLight(P, to, 0.0, t2); float hv = max(0.0, dot(N, normalize(V + to)));
  return o + S * (0.05 + 0.30 * rim) * smoothstep(-0.2, 0.7, R.y) + K * (pow(hv, 140.0) * 1.5 + pow(hv, 18.0) * 0.10);
}`;
const VERT = /* glsl */`
uniform vec4 uRing[${N}]; uniform float uTime; uniform float uFront; uniform float uReach; uniform float uFlow; uniform float uSlosh; uniform float uBlob; uniform vec3 uLag;
varying vec3 vN; varying vec3 vP; varying vec3 vO; varying vec3 vI;
void main() {
  int i = int(position.x + 0.5); float a = position.y, c = cos(a), s = sin(a), t = uTime; vec4 r = uRing[i], lo = uRing[max(i - 1, 0)], hi = uRing[min(i + 1, ${N - 1})]; vec2 h = max(max(r.yz, 0.5 * (lo.yz + hi.yz)), 1e-4);
  vec3 n = normalize(cross(vec3((hi.y - lo.y) * c, hi.x - lo.x, hi.w - lo.w + (hi.z - lo.z) * s), vec3(-h.x * s, 0.0, h.y * c)) + vec3(0.0, i == 0 ? -1e-7 : i == ${N - 1} ? 1e-7 : 0.0, 0.0));
  vec3 p = vec3(r.y * sign(c) * pow(abs(c) + 1e-5, 0.82), r.x, r.w + r.z * sign(s) * pow(abs(s) + 1e-5, 0.82)); vO = p;
  float d = (abs(p.y) + 0.9 * length(p.xz)) / uReach, soft = smoothstep(0.0, 0.32, d - uFront), lip = (d - uFront - 0.03) / 0.05;
  float w = 0.0022 * (1.0 + 2.5 * uSlosh) * (sin(p.y * 26.0 + t * 3.1) + sin(p.y * 41.0 - t * 4.3 + a * 2.0)) + uFlow * 0.0065 * sin(p.y * 31.0 - t * 12.0 + sin(a) * 0.8);
  w += uBlob * (0.0085 * sin(p.x * 46.0 + p.y * 21.0 + t * 1.3 + 1.0) + 0.0075 * sin(p.y * 58.0 - t * 1.7 + p.z * 33.0) + 0.0050 * sin(p.z * 71.0 + t * 2.3));
  p += n * (0.0016 + soft * (0.0040 + w) + 0.0032 * exp(-lip * lip)); p += uLag * soft * (0.25 + 1.2 * abs(p.y));
  // the surface leans the way the waves on it run
  float c1 = cos(vO.x * 46.0 + vO.y * 21.0 + t * 1.3 + 1.0), c2 = cos(vO.y * 58.0 - t * 1.7 + vO.z * 33.0), c3 = cos(vO.z * 71.0 + t * 2.3); vec3 g = uBlob * vec3(0.39 * c1, 0.18 * c1 + 0.435 * c2, 0.25 * c2 + 0.355 * c3); g.y += uFlow * 0.20 * cos(vO.y * 31.0 - t * 12.0 + sin(a) * 0.8);
  n = normalize(n - soft * (g - n * dot(g, n)));
  vec4 wp = modelMatrix * vec4(p, 1.0); vP = wp.xyz; vN = mat3(modelMatrix) * n; vI = (cameraPosition - vP) * mat3(modelMatrix); gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const FRAG = /* glsl */`
${WAVE_GLSL}
${LAMPS_GLSL}
${JELLY_GLSL}
uniform float uTime; uniform float uFlash; varying vec3 vN; varying vec3 vP; varying vec3 vO; varying vec3 vI;
void main() {
  float d = jlD(vO) - uFront; if (d < 0.0) discard;
  vec3 V = normalize(cameraPosition - vP), N = normalize(vN), G = normalize(cross(dFdx(vP), dFdy(vP))); G *= sign(dot(G, V)); N = normalize(mix(G, N, smoothstep(-0.10, 0.35, dot(N, V)))); float nv = max(0.0, dot(N, V));
  vec3 o = jlC(vP, N, V, vO, normalize(vI), uTime) + vec3(0.04, 0.16, 0.17) * smoothstep(0.10, 0.0, d) + vec3(0.10, 0.20, 0.22) * uFlash;
  gl_FragColor = vec4(o, mix(0.80, 0.97, max(pow(1.0 - nv, 2.0), smoothstep(0.08, 0.0, d))));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// ---- outlines: N rings of [height, half thickness, half width, middle of the width], the first GRIP of them below the hand's upper edge
const cache = {};
function lump() {
  const o = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const u = i / (N - 1), a = u * PI, r = sin(a) ** 0.85; o.set([-0.066 * Math.cos(a) * (1 + 0.16 * sin(u * 5)), 0.046 * r * (1 + 0.14 * sin(u * 7 + 1)), 0.053 * r * (1 + 0.16 * sin(u * 6 + 3)), 0.011 * sin(u * 5.2 + 0.6)], i * 4); } return o;
}
export function outline(form, tier = 0) {
  if (form === 'lump') return cache.lump ||= lump(); tier = Math.round(tier); const key = form + tier; if (cache[key]) return cache[key];
  const g = formGeometry(form).geo.attributes, p = g.position.array, I = g.aInfo.array, STEP = 0.004, bins = new Map(); let lo = 9, hi = -9;
  const put = (x, y, z) => { const k = Math.round(y / STEP), b = bins.get(k); x = abs(x); if (!b) bins.set(k, [x, z, z]); else { b[0] = max(b[0], x); b[1] = min(b[1], z); b[2] = max(b[2], z); } lo = min(lo, y); hi = max(hi, y); };
  const skip = v => I[v * 4 + 1] > tier + 0.5 || form === 'rod' && p[v * 3 + 2] > 0.13 || form === 'rod' && I[v * 4] === SLOT.straw;
  for (let v = 0; v < p.length / 3; v += 3) { if (skip(v) || skip(v + 1) || skip(v + 2)) continue; for (let e = 0; e < 3; e++) { const a = (v + e) * 3, b = (v + (e + 1) % 3) * 3, n = Math.ceil(abs(p[b + 1] - p[a + 1]) / STEP * 1.5) + 1; for (let k = 0; k <= n; k++) { const q = k / n; put(p[a] + (p[b] - p[a]) * q, p[a + 1] + (p[b + 1] - p[a + 1]) * q, p[a + 2] + (p[b + 2] - p[a + 2]) * q); } } }
  const at = y => { const k = y / STEP, a = Math.floor(k), f = k - a; let A = bins.get(a), B = bins.get(a + 1); A ||= B; B ||= A; if (!A) return [0.004, 0.004, 0]; const x = A[0] + (B[0] - A[0]) * f, l = A[1] + (B[1] - A[1]) * f, h = A[2] + (B[2] - A[2]) * f; return [max(0.003, x), max(0.004, (h - l) / 2), (h + l) / 2]; };
  // rings gather where the outline turns
  const o = new Float32Array(N * 4), run = (from, to, a, b) => { const M = 240, len = [0]; let was = at(from); for (let i = 1; i <= M; i++) { const q = at(from + (to - from) * i / M); len.push(len[i - 1] + (to - from) / M + 1.3 * (abs(q[0] - was[0]) + abs(q[1] - was[1]) + abs(q[2] - was[2]))); was = q; } for (let i = a, j = 0; i <= b; i++) { const want = len[M] * (i - a) / (b - a); while (j < M - 1 && len[j + 1] < want) j++; const y = from + (to - from) * min(1, (j + (want - len[j]) / max(1e-9, len[j + 1] - len[j])) / M); o.set([y, ...at(y)], i * 4); } };
  const mid = min(max(0.06, lo + 0.03), hi - 0.03); run(lo, mid, 1, GRIP); run(mid, hi, GRIP, N - 2); const a = at(lo), b = at(hi); o.set([lo - 0.003, 0, 0, a[2]], 0); o.set([hi + 0.003, 0, 0, b[2]], (N - 1) * 4);
  return cache[key] = o;
}

export function createJelly(U) {
  const ring = new Float32Array(N * 4), from = new Float32Array(N * 4), start = new Float32Array(N), stop = new Float32Array(N); let to = outline('lump');
  Object.assign(U, { uRing: { value: ring }, uFront: { value: SHUT }, uGlow: { value: 1 }, uFlow: { value: 0 }, uBlob: { value: 1 }, uLag: { value: new THREE.Vector3() } });
  const P = [], ix = []; for (let i = 0; i < N; i++) for (let j = 0; j <= SIDES; j++) { P.push(i, j / SIDES * PI * 2, 0); if (i < N - 1 && j < SIDES) { const a = i * (SIDES + 1) + j, b = a + SIDES + 1; ix.push(a, b, b + 1, a, b + 1, a + 1); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(ix);
  const mat = new THREE.ShaderMaterial({ name: 'jelly', uniforms: U, vertexShader: VERT, fragmentShader: FRAG, transparent: true }), mesh = new THREE.Mesh(geo, mat); mesh.name = 'fx:jelly'; mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.userData.noOcclude = true;
  return {
    mesh, ring,
    set(form, tier) { to = outline(form, tier); ring.set(to); },
    // from wherever the mass is now. front, reach: how far out the old thing is still firm; gone, there: seconds until its last part is soft, until the mass has arrived
    aim(form, tier, front, reach, gone, there) {
      to = outline(form, tier); from.set(ring); let far = 0.05; for (let i = 0; i < N; i++) far = max(far, abs(to[i * 4]));
      for (let i = 0; i < N; i++) { const u = abs(from[i * 4]) / reach, v = abs(to[i * 4]) / far; start[i] = gone > 0 ? gone * min(1, max(0, (front - u) / (front - SHUT))) : 0; stop[i] = max(start[i] + 0.05, gone + (there - gone) * (0.66 + 0.34 * v)); }
    },
    flow(t) {
      for (let i = 0; i < N; i++) {
        const k = ss(start[i], stop[i], t), q = 4 * k * (1 - k), e = i / (N - 1) * 2 - 1, cap = sqrt(1 - e ** 12), j = i * 4, l = (a, b) => a + (b - a) * k;
        ring[j] = l(from[j], to[j]) * (1 - 0.30 * q); const x = l(from[j + 1], to[j + 1]), z = l(from[j + 2], to[j + 2]); ring[j + 1] = x + max(0, 0.031 * cap - x) * 0.85 * q; ring[j + 2] = z + (0.037 * cap - z) * 0.75 * q; ring[j + 3] = l(from[j + 3], to[j + 3]) * (1 - 0.5 * q);
      }
    },
    get end() { return ring[(N - 1) * 4]; }, get foot() { return ring[0]; },
    dispose() { geo.dispose(); mat.dispose(); },
  };
}
