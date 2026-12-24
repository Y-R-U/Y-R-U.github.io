// Fire, smoke, sparks and dust. Stateless like the cartoon sprites: a spawn writes one row and the vertex shader does the rest.
import * as THREE from 'three';
import { RS, COMMON, FIRE, OUT } from './glsl.js';
import { rnd, range } from '../rand.js';
const ST = 28, KIND = { flame: 0, boom: 1, puff: 2, spark: 3, glow: 4, mote: 5 };
const pair = (v, d) => v === undefined ? d : Array.isArray(v) ? v : [v, v];
// tint: linear reflectance; two colours give a range. heat: 1 is a clean wood flame
export const look = d => ({
  kind: KIND[d.kind], life: pair(d.life, [0.5, 0.8]), size: pair(d.size, [0.1, 0.2]), grow: d.grow ?? 1, speed: pair(d.speed, [0, 0]), spread: d.spread ?? 0.5, up: pair(d.up, [0, 0]), grav: d.grav ?? 0, drag: d.drag ?? 0,
  rot: pair(d.rot, [0, 0]), spin: pair(d.spin, [0, 0]), tint: d.tint ? (Array.isArray(d.tint[0]) ? d.tint : [d.tint, d.tint]) : [[0.5, 0.5, 0.5], [0.5, 0.5, 0.5]], op: pair(d.op, [1, 1]), heat: pair(d.heat, [1, 1]), stretch: d.stretch ?? 0, anchor: d.anchor ?? 0,
  swirl: pair(d.swirl, [0, 0]), pull: d.pull ?? 0, jit: d.jit ?? 0, disc: pair(d.disc, [0, 0]), flat: d.flat ?? 0, delay: pair(d.delay, [0, 0]), pri: d.pri ?? 0,
});
const VERT = /* glsl */`
${COMMON}
attribute vec4 aA; attribute vec4 aB; attribute vec4 aC; attribute vec4 aD; attribute vec4 aE; attribute vec4 aF; attribute vec4 aG;   // pos,birth | vel,life | size0,size1,rot,spin | kind,seed,gravity,drag | tint,opacity | home,pull | heat,stretch,anchor,swirl
varying vec4 vUv; varying vec4 vA; varying vec4 vB; varying vec3 vSmoke; varying vec3 vFlash; varying vec3 vW; varying float vBase; varying float vSide; varying vec2 vLoc; varying float vNear;
vec2 cell(float f, float k, vec2 q) {
  vec2 o, s, n; if (k < 0.5) { o = vec2(1536.0, 0.0); s = vec2(128.0, 256.0); n = vec2(8.0); } else if (k < 1.5) { o = vec2(0.0); s = vec2(256.0); n = vec2(6.0); } else { o = vec2(0.0, 1536.0); s = vec2(128.0); n = vec2(12.0, 3.0); }
  return (o + (vec2(mod(f, n.x), floor(f / n.x + 0.001)) + clamp(q, 0.006, 0.994)) * s) / vec2(2560.0, 2048.0);
}
void main() {
  float age = uTime - aA.w, t = age / aB.w, k = aD.x, seed = aD.y;
  if (age < 0.0 || t >= 1.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  float size = mix(aC.x, aC.y, 1.0 - pow(1.0 - t, 2.2)), dr = aD.w, m = dr > 0.01 ? (1.0 - exp(-dr * age)) / dr : age;
  vec3 p = aA.xyz + aB.xyz * m; p.y -= 0.5 * aD.z * age * age;
  if (aF.w != 0.0 || aG.w != 0.0) { vec3 h = p - aF.xyz; float a = aG.w * m, ca = cos(a), sa = sin(a); h.xz = mat2(ca, sa, -sa, ca) * h.xz; h *= 1.0 - aF.w * t * t * (3.0 - 2.0 * t); p = aF.xyz + h; }
  if (k > 2.5 && aD.z > 0.0 && p.y < uFloor + 0.004) p.y = uFloor + 0.004 + (uFloor + 0.004 - p.y) * 0.16 * (1.0 - t);
  if (k > 2.5) size = k < 3.5 || k > 4.5 ? max(size, distance(cameraPosition, p) * 0.0016) : size;
  vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), Up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  if (k < 0.5) { Up = normalize(mix(vec3(0.0, 1.0, 0.0), Up, 0.25)); }
  vec2 q = position.xy; vBase = position.y * 0.5 + 0.5; vSide = position.x; float r = aC.z + aC.w * m, c = cos(r), s = sin(r), flip = fract(seed * 7.31) > 0.5 ? -1.0 : 1.0; vec2 uv = vec2(q.x * flip, -q.y) * 0.5 + 0.5; vec4 fr = vec4(0.0); float crop = 1.0;
  if (k < 0.5) { float f = mod(seed * 64.0 + age * 34.0, 64.0); fr = vec4(floor(f), mod(floor(f) + 1.0, 64.0), fract(f), 0.0); q.x *= 0.56; q.y += 0.88; }
  else { float f = k < 1.5 ? 35.0 * pow(t, 1.15) : 1.0 + 33.9 * pow(t, 0.7); fr = vec4(floor(f), min(floor(f) + 1.0, 35.0), fract(f), 0.0); q.y += aG.z; }
  if (k > 0.5 && k < 2.5) { crop = k < 1.5 ? mix(0.44, 0.93, sqrt(fr.x / 35.0)) : mix(0.52, 0.92, sqrt(fr.x / 35.0)); q = position.xy * crop; uv = vec2(q.x * flip, -q.y) * 0.5 + 0.5; q.y += aG.z; }   // the pictures start small in their cells: no need to pay for the empty border
  vUv = vec4(cell(fr.x, k, uv), cell(fr.y, k, uv));
  vLoc = q * size; vNear = 1.0;
  if (aG.y > 0.0) {
    vec3 v = aB.xyz * exp(-dr * age); v.y -= aD.z * age; vec2 sv = (viewMatrix * vec4(v, 0.0)).xy; float l = length(sv); sv = l > 1e-3 ? sv / l : vec2(0.0, 1.0);
    q = vec2(q.x * size, q.y * size * (1.0 + aG.y * l)); q = vec2(q.x * sv.y + q.y * sv.x, -q.x * sv.x + q.y * sv.y); s = 0.0; c = 1.0;
  } else q = mat2(c, s, -s, c) * q * size;
  vec3 w = p + R * q.x + Up * q.y; vec4 mv = viewMatrix * vec4(w, 1.0); float dist = -(viewMatrix * vec4(p, 1.0)).z;
  float near = k < 2.5 ? (k > 1.5 ? smoothstep(0.35, 1.1, dist - size * 0.2) : smoothstep(0.10, 0.55, dist - size * 0.25)) : smoothstep(0.15, 0.7, dist);
  if (k < 2.5) mv.xyz *= 1.0 - min(size * 0.45 / max(dist, 0.1), 0.45); else if (k > 2.5) mv.xyz *= 0.995;
  vNear = near; if (near < 0.01) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  float env = k < 0.5 ? smoothstep(0.0, 0.12, t) * (1.0 - smoothstep(0.5, 1.0, t)) : k < 1.5 ? 1.0 - smoothstep(0.55, 1.0, t) : k < 2.5 ? smoothstep(0.0, 0.08, t) * (1.0 - smoothstep(0.35, 1.0, t)) : k < 3.5 ? 1.0 - t : sin(3.1416 * sqrt(t));
  vA = vec4(k, fr.z, env, aE.w * near); vB = vec4(aG.x, seed, size, flip); vW = w; vec3 l;
  vec3 amb0 = amb(vec3(0.0, 0.6, 0.0)); vSmoke = aE.rgb * amb0; vFlash = vec3(0.0); for (int i = 0; i < 4; i++) { if (i >= rLN) break; vFlash += rLight(i, p, l) * 0.6; } vFlash = vFlash / (1.0 + 1.6 * vFlash.r) * aE.rgb;
  if (k > 2.5) { vUv.xy = position.xy; if (k > 4.5) { float tw = 0.55 + 0.45 * sin(age * 3.0 + seed * 40.0); vSmoke = aE.rgb * (amb0 * 1.5 + vec3(aG.x)) * tw; } }
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = /* glsl */`
${COMMON} ${FIRE} ${OUT}
uniform sampler2D uSheet; uniform sampler2D uCrack;
varying vec4 vUv; varying vec4 vA; varying vec4 vB; varying vec3 vSmoke; varying vec3 vFlash; varying vec3 vW; varying float vBase; varying float vSide; varying vec2 vLoc; varying float vNear;
void main() {
  vec3 col; float a;
  if (vA.x < 2.5) {
    vec4 t = mix(texture2D(uSheet, vUv.xy), texture2D(uSheet, vUv.zw), vA.y); float soft = smoothstep(0.0, 1.0, inside(vW) / (vB.z * (vA.x < 0.5 ? 0.12 : 0.4)) + (vA.x < 0.5 ? 0.35 : 0.0));
    float fine = texture2D(uCrack, vLoc * 1.6 + vec2(vB.y, vB.y - uTime * (vA.x < 1.5 ? 0.35 : 0.04))).a - 0.5, h = 0.0, op = t.g * vA.w * soft;
    if (vA.x < 0.5) { h = max(pow(t.r, 1.35) * 1.3 - (1.0 - vA.z) * 0.6, 0.0); h *= vB.x * (1.0 + fine * 0.5 * (1.0 - h)) * smoothstep(0.0, 0.15, vBase - 0.05 * abs(vSide)) * smoothstep(0.62 + vBase * 1.6, 0.25 + vBase, abs(vSide)); soft *= smoothstep(0.0, 0.35, vA.z); op *= 0.35 * vA.z; }
    else if (vA.x < 1.5) { h = max(t.r * t.r * (1.6 - 0.6 * t.r) * vB.x * (1.0 + fine * 0.9), 0.0); op *= vA.z; }
    else op = clamp(op * (1.0 + fine * 0.7), 0.0, 1.0) * vA.z;
    float L = vB.w > 0.0 ? t.a : 1.0 - 0.75 * t.a, af = (1.0 - exp(-h * h * 12.0)) * soft * vNear;
    vec3 smoke = vSmoke * (0.22 + 0.80 * t.b + 0.24 * L) + vFlash * (0.1 + 1.3 * (1.0 - t.b) * (1.0 - t.b)) + fire(h * 0.6) * 0.1 * op;
    a = 1.0 - (1.0 - op) * (1.0 - af); if (a < 0.004) discard;
    col = film(mix(smoke, fire(max(h, 0.40)) * (0.6 + 0.4 * smoothstep(0.0, 0.3, h)), af / a)); if (vA.x < 1.5) { gl_FragColor = vec4(col * a, 1.0 - (1.0 - op) * (1.0 - af * mix(0.82, 1.0, smoothstep(0.15, 0.6, h)) * (vA.x < 0.5 ? mix(0.35, 1.0, smoothstep(0.02, 0.34, vBase)) : 1.0))); return; }
  } else if (vA.x < 3.5) {
    float w = exp(-vUv.x * vUv.x * 6.0) * smoothstep(1.0, 0.35, abs(vUv.y)), core = smoothstep(0.35, 0.9, w), h = vB.x * (0.22 + 0.9 * vA.z);
    a = clamp(core + w * 0.35 * vA.z, 0.0, 1.0) * vA.w * min(vA.z * 5.0, 1.0) * smoothstep(0.18, 0.30, h); col = film(mix(vSmoke * 0.12, fire(h) * 1.6, smoothstep(0.2, 0.36, h)));
  } else if (vA.x < 4.5) {
    float r = length(vUv.xy), g = max(1.0 - r, 0.0); g *= g * g; vec3 c = vSmoke * 0.0 + vFlash * 0.0 + vec3(1.0, 0.45, 0.16) * vB.x; a = g * vA.z * vA.w; col = film(c) ; if (a < 0.003) discard; gl_FragColor = vec4(col * a, a * 0.35); return;
  } else {
    float r = length(vUv.xy); a = smoothstep(1.0, 0.25, r) * vA.z * vA.w; col = film(vSmoke + vFlash);
  }
  if (a < 0.004) discard; gl_FragColor = vec4(col * a, a);
}`;
export const BLEND = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
export function createParticles(cap, name, order, mat) {
  const data = new Float32Array(cap * ST), death = new Float32Array(cap).fill(-1); for (let i = 0; i < cap; i++) { data[i * ST + 3] = -99; data[i * ST + 7] = 0.001; }
  const buf = new THREE.InstancedInterleavedBuffer(data, ST, 1); buf.setUsage(THREE.DynamicDrawUsage); const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); ['aA', 'aB', 'aC', 'aD', 'aE', 'aF', 'aG'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(buf, 4, i * 4))); g.instanceCount = 0;
  const mesh = new THREE.Mesh(g, mat || new THREE.ShaderMaterial({ uniforms: RS, vertexShader: VERT, fragmentShader: FRAG, ...BLEND })); mesh.frustumCulled = false; mesh.renderOrder = order; mesh.name = name;
  let cur = 0, lo = cap, hi = -1, now = 0; const up = { start: 0, count: 0 };
  const slot = pri => { for (let k = 0; k < cap; k++) { const i = (cur + k) % cap; if (death[i] <= now) { cur = i + 1; return i; } } return pri ? cur++ % cap : -1; };
  const api = {
    mesh, cap, live: 0, get tris() { return g.instanceCount * 2; },
    emit(P, n, pos, dir, k = 1, home = null, delay = 0, speedK = 1) {
      for (let j = 0; j < n; j++) {
        const i = slot(P.pri); if (i < 0) return; let x = rnd() * 2 - 1, y = rnd() * 2 - 1, z = rnd() * 2 - 1; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; y *= 1 - P.flat;
        const jit = P.jit * k * rnd(), a = rnd() * 6.283, d = range(P.disc) * k, sp = range(P.speed) * speedK, s = dir ? P.spread : 1, u = 1 - s, o = i * ST, sz = range(P.size) * k, life = range(P.life), born = now + delay + range(P.delay), c = rnd(), A = P.tint[0], B = P.tint[1];
        death[i] = born + life; data[o] = pos.x + x * jit + Math.cos(a) * d; data[o + 1] = pos.y + y * jit; data[o + 2] = pos.z + z * jit + Math.sin(a) * d; data[o + 3] = born;
        data[o + 4] = ((dir ? dir.x * u : 0) + x * s) * sp; data[o + 5] = ((dir ? dir.y * u : 0) + y * s) * sp + range(P.up); data[o + 6] = ((dir ? dir.z * u : 0) + z * s) * sp; data[o + 7] = life;
        data[o + 8] = sz; data[o + 9] = sz * P.grow; data[o + 10] = range(P.rot); data[o + 11] = range(P.spin) * (rnd() < 0.5 ? -1 : 1); data[o + 12] = P.kind; data[o + 13] = rnd(); data[o + 14] = P.grav; data[o + 15] = P.drag;
        for (let q = 0; q < 3; q++) data[o + 16 + q] = A[q] + (B[q] - A[q]) * c; data[o + 19] = range(P.op);
        data[o + 20] = home ? home.x : 0; data[o + 21] = home ? home.y : 0; data[o + 22] = home ? home.z : 0; data[o + 23] = home ? P.pull : 0; data[o + 24] = range(P.heat); data[o + 25] = P.stretch; data[o + 26] = P.anchor; data[o + 27] = home ? range(P.swirl) : 0;
        if (i < lo) lo = i; if (i > hi) hi = i;
      }
    },
    update(time) {
      now = time; let n = 0, top = 0; for (let i = 0; i < cap; i++) if (death[i] > now) { n++; top = i + 1; } api.live = n; g.instanceCount = top; mesh.visible = n > 0;
      if (hi >= lo) { up.start = lo * ST; up.count = (hi - lo + 1) * ST; buf.updateRanges.length = 0; buf.updateRanges.push(up); buf.needsUpdate = true; }
    },
    clear() { death.fill(-1); for (let i = 0; i < cap; i++) data[i * ST + 3] = -99; lo = 0; hi = cap - 1; },
  };
  mesh.onBeforeRender = () => { lo = cap; hi = -1; };
  return api;
}
