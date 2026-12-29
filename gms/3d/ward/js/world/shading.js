// Light of the town in the evening: the park's sky, sun, haze and shadow test (js/places/park/shading.js), for our own small corners (mesh.js).
import * as THREE from 'three';
import { U, COMMON as THEIRS, SKY, patch as parkPatch, enter as parkIn, leave as parkOut } from '../places/park/shading.js';
import { LIST, S } from './surfaces.js';
import { LAYER } from './pixels.js';
import { heightAt } from './map.js';
export { U };
// the car's own small map is steeper lit than a person's: a little further off the surface
const COMMON = THEIRS.replace('(bPlM * vec4(P, 1.0))', '(bPlM * vec4(P + N * 0.055, 1.0))').replace('r / bSunPx * 0.0035', 'r / bSunPx * 0.0011').replace('bSunPx * 1.9', 'bSunPx * 1.45'); if (COMMON === THEIRS) console.error('world: bush/shading.js has changed');
export const AREA = { x0: -220, z0: -900, w: 500, d: 940 }, SUN = { dir: [-0.80, 0.42, -0.46], color: [12.6, 8.4, 4.5] };
export const W = { wTex: { value: null }, wLeaf: { value: null }, wSign: { value: null }, wGlow: { value: 0.75 } };
// uv, colour and the free number as mesh.js packs them
const VERT = inst => /* glsl */`
attribute vec4 color; ${inst ? 'attribute vec4 iA, iB; attribute vec3 iC;' : ''}
varying vec3 vP, vN; varying vec4 vC; varying vec2 vT; flat varying float vL;
#ifdef CUT
uniform sampler2D bLand; uniform vec4 bArea; uniform float bTime;
#endif
void main() {
  vec3 p = position, n = normal; vC = vec4(color.rgb * color.rgb, color.a); vL = floor(floatBitsLayer(normal4.w) + 0.5); vT = uv / 512.0;
#ifdef INST
  p *= iA.w; p.xz += p.y * iB.zw; p = vec3(p.x * iB.x + p.z * iB.y, p.y, p.z * iB.x - p.x * iB.y) + iA.xyz; n = vec3(n.x * iB.x + n.z * iB.y, n.y, n.z * iB.x - n.x * iB.y);
  #ifdef CARPAINT
  if (vL == ${S.paint}.0 && color.a > 0.5) vC.rgb *= iC; vC.a = 0.0;
  #else
  vC.rgb *= iC;
  #endif
#endif
  vec4 w = modelMatrix * vec4(p, 1.0);
#ifdef CUT
  { float h = max(0.0, w.y - texture2D(bLand, (w.xz - bArea.xy) * bArea.zw).x), f = vC.a * smoothstep(0.3, 4.0, h), t = bTime, g = 0.6 + 0.4 * sin(t * 0.23 + w.x * 0.06 + w.z * 0.05);
    w.x += f * g * (sin(t * 1.0 + w.x * 0.5 + w.z * 0.3) * 0.07 + sin(t * 2.7 + w.z * 2.1 + w.y * 1.7) * 0.022); w.z += f * g * cos(t * 0.8 + w.z * 0.5) * 0.05; }
#endif
  vP = w.xyz; vN = normalize(mat3(modelMatrix) * n); gl_Position = projectionMatrix * viewMatrix * w;
}`.replace('floatBitsLayer(normal4.w)', 'aLayer * 127.0').replace('attribute vec4 color;', 'attribute vec4 color; attribute float aLayer;');
const NOISE = /* glsl */`
float wH(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float wN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wH(i), wH(i + vec2(1, 0)), f.x), mix(wH(i + vec2(0, 1)), wH(i + vec2(1, 1)), f.x), f.y); }`;
// beyond the sun's map the openness of the land stands in for it
const LIGHT = /* glsl */`
float wShadow(vec3 P, vec3 N, vec4 g) { vec2 c = abs((bSunM * vec4(P, 1.0)).xy - 0.5) * 2.0; float k = smoothstep(0.86, 0.98, max(c.x, c.y)), far = smoothstep(0.30, 0.75, mix(g.y, 1.0, smoothstep(2.0, 9.0, P.y - g.x))); return k >= 1.0 ? far : mix(bShadow(P, N), far, k); }`;
const f = v => v.toFixed(3), arr = i => `float[${LIST.length}](${LIST.map(l => f(l[i])).join(', ')})`;
const HARD = /* glsl */`
precision highp sampler2DArray;
${COMMON} ${NOISE} ${LIGHT}
uniform sampler2DArray wTex; uniform sampler2D wSign; uniform float wGlow; varying vec3 vP, vN; varying vec4 vC; varying vec2 vT; flat varying float vL;
const float SIZE[${LIST.length}] = ${arr(1)}; const float LAYER[${LIST.length}] = float[${LIST.length}](${LAYER.map(f).join(', ')}); const float SHINE[${LIST.length}] = ${arr(2)}; const float HARD[${LIST.length}] = ${arr(3)};
void main() {
  int L = int(vL + 0.5); vec3 V = vP - cameraPosition; float dist = length(V); V /= dist; vec3 N = normalize(vN), c = vC.rgb, emit = vec3(0.0); float shine = SHINE[L], ao = 1.0; vec4 g = bGround(vP);
  if (L == ${S.window}) {
    vec2 q = vT; float edge = min(q.x, 1.0 - q.x), kind = floor(vC.a * 255.0 / 32.0), lit = step(4.0, kind), way = mod(kind, 4.0), fold = 0.72 + 0.28 * sin(q.x * 95.0 + sin(q.y * 5.0));
    vec3 room = mix(vec3(0.020, 0.024, 0.028), vec3(0.045, 0.042, 0.036), q.y), curtain = c * fold * 0.42; float open = way < 0.5 ? 0.20 : way < 1.5 ? 0.30 : way < 2.5 ? 0.06 : 0.5; float cur = 1.0 - smoothstep(open - 0.012, open, edge), blind = way == 2.0 ? step(0.45, q.y) * (0.78 + 0.22 * step(0.25, fract(q.y * 22.0))) : 0.0;
    c = mix(room, curtain, cur); c = mix(c, vec3(0.42, 0.40, 0.35) * blind, step(0.01, blind)); emit = lit * wGlow * vec3(1.0, 0.60, 0.26) * mix(1.15 - 0.6 * length(q - vec2(0.45, 0.62)), 0.42 * fold, cur) * (1.0 - 0.45 * step(0.01, blind));
  } else if (L == ${S.pane}) { c *= 0.03; emit = vC.a * wGlow * vec3(1.0, 0.72, 0.42) * 0.55; }
  else if (L == ${S.sign}) { c *= pow(texture2D(wSign, vT / 32.0).rgb, vec3(2.2)); emit = c * vC.a * wGlow * 1.6; }
  else if (L == ${S.lamp}) { emit = c * vC.a * 6.0; }
  else {
    vec2 q = vT / SIZE[L]; vec4 t = texture(wTex, vec3(q, LAYER[L])); vec3 tx = t.rgb * t.rgb; float near = 1.0 - smoothstep(5.0, 16.0, dist);
    if (L == ${S.grass}) { float n = wN(vP.xz * 0.23), m = wN(vP.xz * 0.9 + 7.0); tx *= mix(vec3(1.18, 1.08, 0.70), vec3(0.88, 1.04, 0.92), n) * (0.78 + 0.44 * m); tx = mix(tx, tx * vec3(1.5, 1.2, 0.8), smoothstep(0.62, 0.86, wN(vP.xz * 0.11 + 3.0)) * 0.6); }
    else if (L == ${S.asphalt}) { float s = abs(abs(vT.x) - 1.92), wear = smoothstep(0.42, 0.0, abs(s - 0.72)); tx *= 0.86 + 0.34 * wN(vec2(vT.x * 0.5, vP.x * 0.06 + vP.z * 0.06)); tx *= 1.0 - 0.16 * wear; tx *= 1.0 - 0.22 * smoothstep(0.30, 0.0, s) * wN(vP.xz * 0.7);
      float patchy = smoothstep(0.60, 0.72, wN(vP.xz * 0.13 + 5.0)), crack = abs(wN(vP.xz * 1.7 + 0.35 * wN(vP.xz * 6.0)) - 0.5); tx *= mix(1.0, 0.66, smoothstep(0.022, 0.004, crack) * near * patchy); shine += 0.10 * wear;
      if (vC.a > 0.25) { float w = fwidth(vT.x) + 1e-4, line = clamp((0.055 - abs(vT.x)) / w + 0.5, 0.0, 1.0), y = fract(vT.y / 8.0) * 8.0, dash = vC.a > 0.75 ? 1.0 : clamp((1.6 - abs(y - 4.0)) / (fwidth(vT.y) + 1e-4) + 0.5, 0.0, 1.0); tx = mix(tx, vec3(3.1) * (0.8 + 0.35 * t.a), line * dash * (0.72 + 0.28 * wN(vP.xz * 6.0)) * clamp(0.11 / w, 0.0, 1.0)); } }
    else if (L == ${S.iron} || L == ${S.tiles}) tx *= 0.86 + 0.28 * wN(vP.xz * 0.6 + vP.y);
    else if (L < 6) tx *= 0.92 + 0.16 * wN(vP.xz * 0.8 + vP.y * 0.7);
    if (near > 0.0 && L != ${S.paint}) { float h = t.a * (L == ${S.asphalt} ? 0.007 : 0.014); vec3 dx = dFdx(vP), dy = dFdy(vP), r1 = cross(dy, N), r2 = cross(N, dx); float det = dot(dx, r1); N = normalize(max(abs(det), 1e-9) * N - sign(det) * (dFdx(h) * r1 + dFdy(h) * r2) * near); }
    c *= tx; if (L == ${S.cloth}) emit = c * 0.10;
  }
  if (dot(N, V) > 0.0) N = -N;
  float h = vP.y - g.x; ao = mix(1.0, 0.50 + 0.50 * smoothstep(-0.05, 0.7, h), bSet.x * step(0.4, abs(N.y) < 0.5 ? 1.0 : 0.0)); vec3 e = bAmbient(N, vP, g) * ao;
  #ifdef INSIDE
  e = bAmbient(vec3(0.0, 1.0, 0.0), vP, vec4(g.x, 1.0, g.zw)); e = mix(e, vec3(dot(e, vec3(0.3, 0.6, 0.1))) * vec3(1.05, 1.0, 0.92), 0.5) * (1.45 + 0.50 * length(N.xz) + 0.35 * N.y); shine *= 0.35;
  #endif
  float nl = dot(N, bSunDir), sh = nl > 0.0 ? wShadow(vP, N, g) : 0.0;
  vec3 col = c * (e * 0.40 + bSunCol * max(nl, 0.0) * sh / 3.14159);
  if (shine > 0.02) { vec3 R = reflect(V, N); float fr = pow(1.0 - max(dot(-V, N), 0.0), 5.0), k = shine * (0.10 + 0.90 * fr); vec3 sky = mix(vec3(0.10, 0.10, 0.08), bSky(R), smoothstep(-0.06, 0.20, R.y - 0.16 * wN(vec2(atan(R.z, R.x) * 9.0, 2.0)) * step(${f(0.6)}, shine)));
    if (bSet.y < 0.5) sky *= 0.6; col += sky * k * ao; if (sh > 0.0) { float s = pow(max(dot(R, bSunDir), 0.0), HARD[L]); col += bSunCol * sh * s * shine * 0.55; } }
  gl_FragColor = vec4(bFog(col + emit, vP), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const CUT = /* glsl */`
#define B_LEAF
${COMMON} ${LIGHT}
uniform sampler2D wLeaf; varying vec3 vP, vN; varying vec4 vC; varying vec2 vT; flat varying float vL;
void main() {
  vec4 t = texture2D(wLeaf, vT / 32.0); t.a *= smoothstep(0.5, 3.2, distance(vP, cameraPosition)); vec2 du = dFdx(vT) * 32.0, dv = dFdy(vT) * 32.0; float lod = max(0.0, 0.5 * log2(max(dot(du, du), dot(dv, dv)))), a = t.a * (1.0 + 0.30 * lod); a = clamp((a - 0.42) / max(fwidth(a) * 0.75, 0.02) + 0.55, 0.0, 1.0); if (a < 0.12) discard;
  vec3 c = t.rgb * t.rgb * vC.rgb, V = normalize(vP - cameraPosition), N = normalize(vN); vec4 g = bGround(vP); float leaf = step(0.004, vC.a); if (leaf < 0.5 && dot(N, V) > 0.0) N = -N;
  float nl = dot(N, bSunDir), sh = wShadow(vP, N, g); vec3 e = mix(bAmbient(N, vP, g), bAmbient(-N, vP, g), 0.4 * leaf) * mix(1.0, 0.55 + 0.45 * smoothstep(0.0, 0.6, vP.y - g.x), bSet.x);
  vec3 col = c * e * 0.40 + c * bSunCol * sh / 3.14159 * (leaf > 0.5 ? max(nl, 0.0) * 0.66 + 0.10 : max(nl, 0.0));
  col += leaf * c * vec3(1.45, 1.36, 0.60) * bSunCol * sh / 3.14159 * (max(-nl, 0.0) * 0.50 + 0.75 * pow(max(dot(V, bSunDir), 0.0), 3.0));
  gl_FragColor = vec4(bFog(col, vP), a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const mats = {};
export function material(kind, { inst = false, paint = false, inside = false } = {}) {
  const key = kind + inst + paint + inside; if (mats[key]) return mats[key]; const cut = kind === 'cut', m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, ...W }, defines: { ...(cut ? { CUT: 1 } : {}), ...(inst ? { INST: 1 } : {}), ...(paint ? { CARPAINT: 1 } : {}), ...(inside ? { INSIDE: 1 } : {}) }, vertexShader: VERT(inst), fragmentShader: cut ? CUT : HARD }); if (cut) { m.alphaToCoverage = true; m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.ZeroFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; } m.name = 'world-' + key; return mats[key] = m;
}
// the same shapes seen from the sun
export function depth(kind, inst = false) {
  const key = 'depth' + kind + inst; if (mats[key]) return mats[key]; const cut = kind === 'cut'; return mats[key] = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { wLeaf: W.wLeaf }, vertexShader: `${inst ? 'attribute vec4 iA, iB;' : ''} varying vec2 vT; void main() { vT = uv / 16384.0; vec3 p = position; ${inst ? 'p *= iA.w; p.xz += p.y * iB.zw; p = vec3(p.x * iB.x + p.z * iB.y, p.y, p.z * iB.x - p.x * iB.y) + iA.xyz;' : ''} gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.0); }`, fragmentShader: `uniform sampler2D wLeaf; varying vec2 vT; void main() { ${cut ? 'if (texture2D(wLeaf, vT).a < 0.42) discard;' : ''} gl_FragColor = vec4(1.0); }` });
}
// panes of our own car: sky and sun in them, more the flatter one looks
export function glass() { return mats.glass ||= Object.assign(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...U, wIn: { value: 0 } }, vertexShader: 'varying vec3 vP, vN; varying vec2 vT; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = mat3(modelMatrix) * normal; vT = uv / 512.0; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `${COMMON} ${NOISE} uniform float wIn; varying vec3 vP, vN; varying vec2 vT; void main() { vec3 V = normalize(vP - cameraPosition), N = normalize(vN); if (dot(N, V) > 0.0) N = -N; vec3 R = reflect(V, N); float fr = 0.05 + 0.95 * pow(1.0 - max(dot(-V, N), 0.0), 5.0), dust = wN(vT * 26.0) * 0.5 + wN(vT * 90.0) * 0.5, s = pow(max(dot(V, bSunDir), 0.0), 5.0);
    vec3 c = bSky(R) * smoothstep(-0.08, 0.2, R.y); float a = mix(min(0.9, fr + 0.20), 0.012 + 0.035 * s * (0.4 + dust), wIn); c = mix(c * fr / max(a, 0.01) + vec3(0.02, 0.025, 0.026), vec3(1.3, 0.95, 0.6), wIn); gl_FragColor = vec4(c, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` }), { name: 'world-glass' }); }
// the dark under a car: iA = middle and length, iB = cos, sin, width
export function under() { return mats.under ||= Object.assign(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'attribute vec4 iA, iB; varying vec2 vQ; void main() { vQ = position.xz; vec3 p = vec3(position.x * iB.z, 0.0, position.z * iA.w); p = vec3(p.x * iB.x + p.z * iB.y, 0.0, p.z * iB.x - p.x * iB.y) + iA.xyz; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }', fragmentShader: 'varying vec2 vQ; void main() { vec2 q = smoothstep(vec2(1.0), vec2(0.62), abs(vQ)); gl_FragColor = vec4(0.012, 0.012, 0.016, 0.78 * q.x * q.y); }' }), { name: 'world-under' }); }
// people and other things with three's own materials. shade: how much of the sky reaches them
export const patch = (m, o = {}, shade = 1) => parkPatch(m, shade === 1 ? o : { ...o, key: (o.key || '') + 'in' + shade, tail: s => { s.fragmentShader = s.fragmentShader.replace('reflectedLight.indirectDiffuse += bE *', `reflectedLight.indirectDiffuse += ${f(shade)} * bE *`).replace('reflectedLight.indirectSpecular += env *', `reflectedLight.indirectSpecular += ${f(shade * 0.5)} * env *`); } });
// height of the ground and how much sky it sees: under crowns and beside walls less
export async function landMap(trees, walls, turn = async () => {}) {
  const w = AREA.w, h = AREA.d, d = new Uint16Array(w * h * 2), H = THREE.DataUtils.toHalfFloat, shade = new Float32Array(w * h), R = { jac: 4.4, brush: 3.6, plane: 4.0, gum: 5.0, bottle: 2.0, palm: 1.8, cypress: 1.3, frangi: 2.0 }, rows = [];
  for (const t of trees) { const r = (R[t.kind] || 3) * t.s, x = t.x - AREA.x0, z = t.z - AREA.z0; for (let j = Math.max(0, Math.floor(z - r)); j <= Math.min(h - 1, z + r); j++) for (let i = Math.max(0, Math.floor(x - r)); i <= Math.min(w - 1, x + r); i++) { const q = Math.hypot(i + 0.5 - x, j + 0.5 - z) / r; if (q < 1) shade[j * w + i] += (1 - q * q) * 0.8; } } await turn();
  for (const { x, z, w: bw, d: bd, yaw } of walls) { const c = Math.cos(yaw), s = Math.sin(yaw), r = Math.hypot(bw, bd) / 2 + 2.5; for (let j = Math.max(0, Math.floor(z - r - AREA.z0)); j <= Math.min(h - 1, z + r - AREA.z0); j++) for (let i = Math.max(0, Math.floor(x - r - AREA.x0)); i <= Math.min(w - 1, x + r - AREA.x0); i++) { const X = i + 0.5 + AREA.x0 - x, Z = j + 0.5 + AREA.z0 - z, a = Math.max(0, Math.abs(X * c - Z * s) - bw / 2), b = Math.max(0, Math.abs(X * s + Z * c) - bd / 2), q = Math.hypot(a, b) / 2.5; if (q < 1) shade[j * w + i] += (1 - q) * 0.6; } } await turn();
  for (let j = 0; j < h; j++) rows.push(H(heightAt(0, j + 0.5 + AREA.z0))); for (let j = 0; j < h; j++) { for (let i = 0; i < w; i++) { const k = j * w + i; d[k * 2] = rows[j]; d[k * 2 + 1] = H(Math.exp(-0.8 * shade[k])); } if (j % 100 === 99) await turn(); }
  const t = new THREE.DataTexture(d, w, h, THREE.RGFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
export function enter() { parkIn(); U.bArea.value.set(AREA.x0, AREA.z0, 1 / AREA.w, 1 / AREA.d); U.bSunDir.value.set(...SUN.dir).normalize(); U.bSunCol.value.setRGB(...SUN.color); U.bHaze.value.set(0.0052, 0.62, 0.88, 0); }
export const leave = () => parkOut();
const SKYN = NOISE.replace(/wH/g, 'sH').replace(/wN/g, 'sN');
export function sky() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); gl_Position.z = gl_Position.w * 0.99999; }',
    fragmentShader: `varying vec3 vD; uniform vec3 bSunDir; uniform vec4 bHaze; uniform float bTime; ${SKY} ${SKYN} float F(vec2 p) { return sN(p) * 0.5 + sN(p * 2.1 + 3.0) * 0.27 + sN(p * 4.3 + 7.0) * 0.15 + sN(p * 9.1) * 0.08; }
      void main() { vec3 d = normalize(vD), c = bSky(d); float s = max(dot(d, bSunDir), 0.0); vec2 q = d.xz / max(d.y + 0.08, 0.06); q = mat2(0.86, 0.5, -0.5, 0.86) * q; float n = F(q * vec2(0.34, 0.95) + vec2(bTime * 0.0025, 4.0)), cl = smoothstep(0.50, 0.78, n) * smoothstep(0.02, 0.20, d.y), thick = smoothstep(0.55, 0.85, n);
        vec3 lit = mix(vec3(1.25, 0.84, 0.60), vec3(1.5, 1.05, 0.66), s), under = mix(vec3(0.66, 0.52, 0.62), vec3(0.95, 0.60, 0.42), s); c = mix(c, mix(lit, under, thick * 0.65), cl * 0.72); c += vec3(9.0, 6.0, 3.2) * smoothstep(0.9988, 0.9995, s);
        float az = atan(d.z, d.x), t = 0.022 + 0.030 * F(vec2(az * 8.0, 1.0)) + 0.006 * sN(vec2(az * 90.0, 3.0)), hill = 0.055 + 0.022 * sin(az * 3.0 + 1.0) + 0.012 * sN(vec2(az * 9.0, 8.0)); vec3 hz = bHazeCol(normalize(vec3(d.x, 0.04, d.z))) * bHaze.z; c = mix(c, mix(c, hz, 0.55) * 0.92, smoothstep(0.004, -0.004, d.y - hill)); c = mix(c, mix(vec3(0.15, 0.17, 0.075), hz, 0.72), smoothstep(0.004, -0.004, d.y - t));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); m.name = 'sky'; m.renderOrder = 3; m.frustumCulled = false; return m;
}
