import * as THREE from 'three';
import { RS, COMMON, OUT } from './glsl.js';
import { createSolids, createVines } from '../solids.js';
const flat = P => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); g.setIndex(Array.from({ length: P.length / 3 }, (_, i) => i)); return g; };
// a splinter of ice: uneven rings drawn out to a point, one side sheared off
function iceGeo() {
  const S = 7, R = [[-0.02, 0.10], [0.08, 0.135], [0.27, 0.12], [0.50, 0.098], [0.72, 0.066], [0.88, 0.034], [1.0, 0.0]], P = [], at = (r, i) => { i %= S; const a = i / S * 6.2832 + 0.35 * Math.sin(i * 3.1), w = R[r][1] * (1 + 0.3 * Math.sin(i * 2.7 + r * 0.8) + 0.12 * Math.sin(i * 5 + r * 2.4)); let z = Math.sin(a) * w; const cut = -0.075 + 0.02 * R[r][0]; if (z < cut) z = cut + (z - cut) * 0.35; return [Math.cos(a) * w + 0.03 * R[r][0] ** 2, R[r][0] + (r && r < 6 ? 0.035 * Math.sin(i * 2.1 + r * 1.7) : 0), z]; };
  for (let r = 0; r < R.length - 1; r++) for (let i = 0; i < S; i++) { const a = at(r, i), b = at(r, i + 1), c = at(r + 1, i), d = at(r + 1, i + 1); if ((i + r) % 2) { P.push(...a, ...c, ...b); if (r < R.length - 2) P.push(...b, ...c, ...d); } else { if (r < R.length - 2) P.push(...a, ...c, ...d); P.push(...a, ...d, ...b); } } return flat(P);
}
function stoneGeo() { const g = new THREE.IcosahedronGeometry(0.5, 1), p = g.attributes.position, v = new THREE.Vector3(), P = []; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + 0.24 * Math.sin(v.x * 11 + 2) * Math.cos(v.y * 9) + 0.2 * Math.sin(v.z * 15 + v.x * 7); v.multiplyScalar(k); v.y = Math.max(-0.26, Math.min(0.22, v.y * 0.85)); P.push(v.x, v.y, v.z); } return flat(P); }
const VERT = /* glsl */`
${COMMON} attribute vec4 iA; attribute vec4 iB; attribute vec4 iC; attribute vec4 iD;
varying vec3 vN; varying vec3 vW; varying vec3 vO; varying vec4 vF; varying vec3 vL;
vec3 qr(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main() {
  if (iA.w <= 0.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  vec3 p = position, n = normal; float sd = iD.y * 5.0; p.xz *= 1.0 + 0.16 * vec2(sin(sd + p.y * 7.0), cos(sd * 1.3 + p.y * 6.0)); p.x += 0.05 * sin(sd * 1.7) * p.y * p.y;
  vO = p * vec3(1.0, iC.y / max(iC.x, 1e-3), 1.0) * iC.x; vec3 w = iA.xyz + qr(iB, p * iC.xyz * iA.w); vN = normalize(qr(iB, n / max(iC.xyz, 1e-3))); vW = w; vF = vec4(position.y, iD.xyz); vL = lit(w, vN, 0.3);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`;
const ICE = /* glsl */`
${COMMON} ${OUT} uniform sampler2D uFrost; uniform sampler2D uCrack; varying vec3 vN; varying vec3 vW; varying vec3 vO; varying vec4 vF; varying vec3 vL;
void main() {
  vec3 v = normalize(cameraPosition - vW), n = normalize(vN); vec2 q = vec2(vO.x + vO.z * 0.8, vO.y) * 2.3 + vF.z * 0.37; vec4 fr = texture2D(uFrost, q); n = normalize(n + 0.16 * vec3(fr.b - 0.5, fr.a - 0.5, fr.r - 0.35)); float nv = clamp(dot(n, v), 0.0, 1.0), F = 0.03 + 0.97 * pow(1.0 - nv, 4.0);
  vec3 rd = refract(-v, n, 0.763), inn = vO + rd * 0.06; float veil = texture2D(uCrack, vec2(inn.x + inn.z, inn.y) * 1.7 + vF.z).a, bub = texture2D(uFrost, vec2(inn.x - inn.z, inn.y * 0.7) * 3.1 + vF.z * 0.7).r;
  float milk = clamp(smoothstep(0.54, 0.80, veil) * 0.7 + smoothstep(0.45, 0.85, bub) * 0.35 + smoothstep(0.30, 0.0, vF.x) * 0.65 + vF.w * 0.5, 0.0, 0.92), len = 0.25 + nv * 0.9;
  vec3 see = mix(envAt(vW, rd, 2.2), envAt(vW, refract(rd, normalize(vec3(-n.z, 0.35, n.x)), 0.9) + 1e-3, 2.4), 0.45) * exp(-len * vec3(0.30, 0.085, 0.045)) * 1.15, snow = vec3(0.80, 0.88, 0.94) * vL;
  vec3 c = mix(see * mix(vec3(0.42, 0.52, 0.60), vec3(1.0), smoothstep(0.02, 0.55, nv)), snow, milk); c = mix(c, envAt(vW, reflect(-v, n), 0.8), F * (1.0 - milk * 0.6)) + shine(vW, n, v, 90.0) * 0.5; float edge = smoothstep(0.55, 0.2, nv) * 0.12; c += edge * snow + snow * 0.09 * (1.0 - smoothstep(0.1, 0.5, see.g)); gl_FragColor = vec4(film(c), 1.0);
}`;
const STONE = /* glsl */`
${COMMON} ${OUT} uniform sampler2D uCrack; varying vec3 vN; varying vec3 vW; varying vec3 vO; varying vec4 vF; varying vec3 vL;
void main() {
  vec3 v = normalize(cameraPosition - vW), n = normalize(vN); float a = texture2D(uCrack, vO.xy * 5.0 + vO.zz * 3.0 + vF.z).a, b = texture2D(uCrack, vO.zy * 23.0 + vO.xx * 9.0).a, top = smoothstep(0.20, 0.215, vF.x);
  vec3 al = vF.y < 0.5 ? vec3(0.34, 0.325, 0.30) : vF.y < 1.5 ? vec3(0.33, 0.305, 0.28) : vF.y < 2.5 ? vec3(0.055, 0.036, 0.022) : vec3(0.45, 0.29, 0.15); al *= 0.55 + 0.6 * a + 0.35 * b; if (vF.y > 0.5 && vF.y < 1.5) al = mix(al, vec3(0.36, 0.45, 0.43), top);
  vec3 c = al * vL * (0.75 + 0.35 * b); c += top * step(0.5, vF.y) * step(vF.y, 1.5) * envAt(vW, reflect(-v, n), 3.0) * 0.05; gl_FragColor = vec4(film(c), 1.0);
}`;
const lit3 = f => new THREE.ShaderMaterial({ uniforms: RS, vertexShader: VERT, fragmentShader: f, side: THREE.DoubleSide });
export const createIce = cap => createSolids('ice', iceGeo(), cap, { material: lit3(ICE), ease: t => 1 - (1 - t) ** 3 });
export const createStones = cap => createSolids('stone', stoneGeo(), cap, { material: lit3(STONE), ease: t => t });

// ---- brambles
function stemGeo(segs = 34, sides = 7, thorns = 24) {
  const P = [], N = [], I = []; for (let i = 0; i <= segs; i++) for (let j = 0; j <= sides; j++) { P.push(j / sides * 6.2832, i / segs, 1); N.push(0, 0, 0); } for (let i = 0; i < segs; i++) for (let j = 0; j < sides; j++) { const a = i * (sides + 1) + j, b = a + 1, c = a + sides + 1; I.push(a, b, c, b, c + 1, c); }
  for (let t = 0; t < thorns; t++) { const u = 0.04 + 0.9 * t / thorns, a = t * 2.4, o = P.length / 3; for (const [da, d, r, sx] of [[-0.34, 0, 0.9, -1], [0.34, 0, 0.9, 1], [0, -0.014, 0.9, 0], [0, 0.010, 0.9, 0], [0, -0.012, 2.5, 0]]) { P.push(a + da, u + d, r); N.push(sx, 1, d * 60); } I.push(o + 2, o + 1, o + 4, o + 1, o + 3, o + 4, o + 3, o, o + 4, o, o + 2, o + 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
const VV = /* glsl */`
${COMMON} attribute vec4 i0; attribute vec4 i1; attribute vec4 i2; attribute vec4 i3; varying vec3 vN; varying vec3 vW; varying vec4 vO; varying vec2 vF;
void main() {
  float grow = i0.w; if (grow <= 0.001) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; } float u = min(position.y, 1.0) * grow, m = 1.0 - u, sd = i1.x * 7.0 + i1.z * 5.0;
  vec3 p = i0.xyz * m * m * m + i1.xyz * 3.0 * u * m * m + i2.xyz * 3.0 * u * u * m + i3.xyz * u * u * u, T = normalize((i1.xyz - i0.xyz) * m * m + (i2.xyz - i1.xyz) * 2.0 * u * m + (i3.xyz - i2.xyz) * u * u + 1e-4), A = normalize(cross(T, normalize(vec3(0.31, 0.17, 0.93)))), B = cross(T, A);
  p += (A * sin(u * 11.0 + sd) + B * cos(u * 8.0 + sd)) * i1.w * 0.9 * sin(3.14 * u) + A * sin(uTime * 1.3 + u * 4.0 + sd) * i1.w * 0.25 * u;
  float node = pow(abs(sin(u * 13.0 + sd)), 22.0), r = i1.w * pow(max(1.0 - position.y, 0.0), 0.42) * (1.0 - 0.4 * position.y) * (1.0 + 0.28 * node) + 0.0012, th = normal.y, rm = position.z; if (th > 0.5 && rm > 1.0) rm = 0.9 + (rm - 0.9) * i3.w * smoothstep(0.0, 0.2, grow - position.y * grow * 0.7);
  vec3 rad = A * cos(position.x) + B * sin(position.x), tn = B * cos(position.x) - A * sin(position.x); vW = p + rad * r * rm; vN = th > 0.5 ? normalize(tn * normal.x + T * normal.z + rad * 0.4) : rad; vO = vec4(position.x, u, position.z, sd); vF = vec2(th, i2.w); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
}`;
const VF = /* glsl */`
${COMMON} ${OUT} uniform sampler2D uCrack; varying vec3 vN; varying vec3 vW; varying vec4 vO; varying vec2 vF;
void main() {
  vec3 v = normalize(cameraPosition - vW), n = normalize(vN); float a = texture2D(uCrack, vec2(vO.x * 0.55, vO.y * 1.6 + vO.w)).a, b = texture2D(uCrack, vec2(vO.x * 1.3, vO.y * 9.0 + vO.w)).a, sun = 0.5 + 0.5 * sin(vO.x + vO.w);
  vec3 al = mix(vec3(0.10, 0.17, 0.045), vec3(0.24, 0.085, 0.065), smoothstep(0.35, 0.75, a * 0.7 + sun * 0.4)); al = mix(al, vec3(0.24, 0.18, 0.12), clamp(vF.y + smoothstep(0.35, 0.0, vO.y) * 0.8, 0.0, 1.0)); al *= 0.6 + 0.8 * b; al = mix(al, mix(vec3(0.16, 0.05, 0.03), vec3(0.42, 0.30, 0.17), smoothstep(1.2, 2.4, vO.z)), vF.x);
  float nv = max(dot(n, v), 0.0); vec3 c = al * lit(vW, n, 0.25) * (0.7 + 0.3 * nv) + envAt(vW, reflect(-v, n), 4.0) * (0.02 + 0.10 * pow(1.0 - nv, 4.0)) + shine(vW, n, v, 30.0) * 0.04; gl_FragColor = vec4(film(c), 1.0);
}`;
export const createStems = cap => createVines(stemGeo(), cap, { material: new THREE.ShaderMaterial({ uniforms: RS, vertexShader: VV, fragmentShader: VF, side: THREE.DoubleSide }), name: 'fx:stems' });
