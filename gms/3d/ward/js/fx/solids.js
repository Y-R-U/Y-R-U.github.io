import * as THREE from 'three';
import { PAL } from './palette.js';
import { SHARED, PAL_VERT, PAL_FRAG, TOON, OUT } from './glsl.js';
import { rnd } from './rand.js';

const NOISE3 = /* glsl */`
float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`;
const VERT = (blob) => /* glsl */`
${PAL_VERT}
uniform float uTime; attribute float aHull; attribute vec4 iA; attribute vec4 iB; attribute vec4 iC; attribute vec4 iD;   // pos,grow | quat | scale,flash | palette, seed, style, time
varying vec3 vN; varying vec3 vV; varying vec3 vO; varying vec4 vF;
vec3 qrot(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main() {
  if (iA.w <= 0.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  setPal(iD.x); vec3 p = position, n = normal; float k = iA.w;
#ifdef BLOB
  if (iD.z < 0.5) {
    float back = clamp(-p.z, 0.0, 1.0), w = sin(p.x * 5.0 + uTime * 17.0 + iD.y) * sin(p.y * 6.0 - uTime * 13.0) * 0.5 + 0.5;
    p.z -= back * back * (0.5 + 1.0 * w); p.xy *= 1.0 - back * 0.45; p *= 1.0 + 0.09 * sin(p.x * 7.0 + uTime * 9.0 + iD.y) * sin(p.y * 6.0 + p.z * 5.0 + uTime * 11.0);
  } else p *= 1.0 + 0.05 * sin(p.y * 5.0 + uTime * 6.0 + iD.y) + 0.04 * sin(p.x * 6.0 - uTime * 5.0);
#endif
  vO = p; p *= iC.xyz * k; vec3 w = iA.xyz + qrot(iB, p); n = normalize(qrot(iB, n / max(iC.xyz, 1e-3)));
  if (aHull > 0.5) { float d = distance(cameraPosition, w), s = min(iC.x, iC.z) * k; w += n * min(clamp(d * 0.0034, 0.002, 0.02), s * 0.14) * mix(0.55, 1.0, step(0.5, 1.0)); }
  vN = n; vV = cameraPosition - w; vF = vec4(aHull, iC.w, iD.y, iD.z);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`;
const FRAG = {
  crystal: /* glsl */`
    float t = clamp(vO.y, 0.0, 1.0), f = 1.0 - clamp(dot(n, v), 0.0, 1.0), k = dot(n, normalize(vec3(0.4, 0.75, 0.55))) * 0.5 + 0.5;
    float vein = smoothstep(0.80, 0.84, abs(fract((vO.x * 1.7 + vO.y * 1.1 + vF.z) * 2.3 + n.x * 0.7) * 2.0 - 1.0));
    c = mix(mix(vInkC, vMid, 0.72), vMid, smoothstep(0.1, 0.45, t)); c = mix(c, vLight, smoothstep(0.55, 0.60, k) * 0.7); c = mix(c, vCore, smoothstep(0.84, 0.88, k) * 0.85);
    c = mix(c, vLight, vein * 0.55); c = mix(c, vCore, smoothstep(0.78, 1.0, t) * 0.55 + smoothstep(0.7, 0.9, f) * 0.3);`,
  rock: /* glsl */`c = toon(n, v, 0.3); c = mix(c, vInkC, 0.35 * step(0.0, sin(vO.x * 23.0 + vO.y * 31.0) - 0.93));`,
  blob: /* glsl */`
    if (vF.w < 0.5) {
      vec3 q = vO * 3.1 + vec3(0.0, 0.0, uTime * 5.5) + vF.z; float a = n3(q) * 0.65 + n3(q * 2.2) * 0.35, f = clamp(dot(n, v), 0.0, 1.0);
      float m = a + (f - 0.55) * 0.55; c = mix(vInkC, vMid, smoothstep(0.24, 0.29, m)); c = mix(c, vLight, smoothstep(0.50, 0.55, m)); c = mix(c, vCore, smoothstep(0.72, 0.77, m));
    } else {
      float f = clamp(dot(n, v), 0.0, 1.0), s = sin(vO.y * 5.0 + vO.x * 3.0 + uTime * 3.0 + 2.0 * n3(vO * 2.5 + uTime)) * 0.5 + 0.5, m = f * 0.85 + (s - 0.5) * 0.3;
      c = mix(mix(vMid, vInkC, 0.25), vMid, smoothstep(0.2, 0.25, m)); c = mix(c, vLight, smoothstep(0.45, 0.5, m)); c = mix(c, vCore, smoothstep(0.72, 0.77, m));
    }`,
};
const frag = kind => /* glsl */`
${PAL_FRAG} varying vec3 vN; varying vec3 vV; varying vec3 vO; varying vec4 vF;
${TOON} ${NOISE3}
void main() {
  vec3 n = normalize(vN), v = normalize(vV), c;
  if (vF.x > 0.5) c = mix(mix(vMid, vInkC, 0.55), vInkC, uBright);
  else { ${FRAG[kind]} c = mix(c, vCore, vF.y); }
  gl_FragColor = vec4(c, 1.0);
  ${OUT}
}`;
const UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3(0, 0, 1), V = new THREE.Vector3(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
const outBack = t => { t = Math.min(1, Math.max(0, t)) - 1; return 1 + 2.9 * t * t * t + 1.9 * t * t; };

class Solid {
  constructor() { this.on = false; this.q = new THREE.Quaternion(); }
  at(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  scale(x, y = x, z = x) { this.sx = x; this.sy = y; this.sz = z; return this; }
  // points the solid's long axis (y for crystals and rocks, z for blobs) along d
  aim(d, roll = 0) { Q.setFromUnitVectors(this.axis, V.copy(d).normalize()); Q2.setFromAxisAngle(this.axis, roll); this.q.copy(Q).multiply(Q2); return this; }
  spinQ(q) { this.q.copy(q); return this; }
  // grows for `a` seconds after `delay`, holds, then shrinks over `c`; without this it stays until free()
  timed(a, hold, c, delay = 0) { this.a = a; this.life = a + hold + c; this.c = c; this.age = -delay; return this; }
  fling(vx, vy, vz, spin = 0, bounce = 0.35, grav = 9.8) { this.fly = true; this.vx = vx; this.vy = vy; this.vz = vz; this.bounce = bounce; this.grav = grav; this.ws = spin; this.wx = rnd() - 0.5; this.wy = rnd() - 0.5; this.wz = rnd() - 0.5; const l = Math.hypot(this.wx, this.wy, this.wz) || 1; this.wx /= l; this.wy /= l; this.wz /= l; return this; }
  free() { this.on = false; }
}
// own: { material, ease } lets the realistic set reuse the pool with its own look
export function createSolids(kind, geo, cap, own = {}) {
  const ST = 16, data = new Float32Array(cap * ST), buf = new THREE.InstancedInterleavedBuffer(data, ST, 1); buf.setUsage(THREE.DynamicDrawUsage);
  const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
  ['iA', 'iB', 'iC', 'iD'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(buf, 4, i * 4))); g.instanceCount = 0;
  const pop = own.ease || outBack, mat = own.material || new THREE.ShaderMaterial({ uniforms: SHARED, defines: kind === 'blob' ? { BLOB: 1 } : {}, vertexShader: VERT(), fragmentShader: frag(kind), toneMapped: false });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.name = 'fx:' + kind;
  const all = Array.from({ length: cap }, () => { const s = new Solid(); s.axis = kind === 'blob' ? FWD : UP; return s; }), spare = new Solid(); spare.axis = UP;
  const R = { start: 0, count: 0 };
  const api = {
    mesh, live: 0, tris: geo.index.count / 3, cap,
    get(pal, seed = rnd() * 9) {
      let s = null; for (const q of all) if (!q.on) { s = q; break; }
      s ||= spare; s.on = true; s.pal = PAL[pal] ?? pal; s.seed = seed; s.flash = 0; s.style = 0; s.grow = 1; s.age = 0; s.a = 0; s.c = 0; s.life = Infinity; s.fly = false; s.q.identity(); s.sx = s.sy = s.sz = 1; s.x = s.z = 0; s.y = -50; return s;
    },
    update(dt, floor) {
      let k = 0;
      for (const s of all) {
        if (!s.on) continue; s.age += dt;
        if (s.age >= s.life) { s.on = false; continue; }
        let gr = s.grow;
        if (s.age < 0) gr = 0; else { if (s.a > 0 && s.age < s.a) gr *= pop(s.age / s.a); if (s.c > 0 && s.age > s.life - s.c) { const u = (s.life - s.age) / s.c; gr *= u * u * (3 - 2 * u); } }
        if (s.fly && s.age >= 0) {
          s.vy -= s.grav * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
          const r = s.sy * 0.22; if (s.y < floor + r && s.vy < 0) { s.y = floor + r; s.vy *= -s.bounce; s.vx *= 0.6; s.vz *= 0.6; s.ws *= 0.5; if (s.vy < 0.4) { s.vy = 0; s.ws = 0; } }
          if (s.ws) { Q.setFromAxisAngle(V.set(s.wx, s.wy, s.wz), s.ws * dt); s.q.premultiply(Q); }
        }
        s.flash = Math.max(0, s.flash - dt * 5);
        const o = k++ * ST;
        data[o] = s.x; data[o + 1] = s.y; data[o + 2] = s.z; data[o + 3] = gr; data[o + 4] = s.q.x; data[o + 5] = s.q.y; data[o + 6] = s.q.z; data[o + 7] = s.q.w;
        data[o + 8] = s.sx; data[o + 9] = s.sy; data[o + 10] = s.sz; data[o + 11] = Math.min(1, s.flash); data[o + 12] = s.pal; data[o + 13] = s.seed; data[o + 14] = s.style; data[o + 15] = s.age;
      }
      api.live = k; g.instanceCount = k; mesh.visible = k > 0;
      if (k) { R.count = k * ST; buf.updateRanges.length = 0; buf.updateRanges.push(R); buf.needsUpdate = true; }
    },
    clear() { for (const s of all) s.on = false; },
  };
  return api;
}

// ---- brambles: one tube bent along a curve per instance, growing from its root
const VV = /* glsl */`
${PAL_VERT}
uniform float uTime; attribute float aHull; attribute vec4 i0; attribute vec4 i1; attribute vec4 i2; attribute vec4 i3;   // p0,grow | p1,radius | p2,palette | p3,thorn size
varying vec3 vN; varying vec3 vV; varying vec3 vO; varying vec4 vF;
void main() {
  float grow = i0.w; if (grow <= 0.001) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  setPal(i2.w); float u = min(position.y, 1.0) * grow, m = 1.0 - u, sd = i0.x * 7.0 + i0.z * 5.0;
  vec3 p = i0.xyz * m * m * m + i1.xyz * 3.0 * u * m * m + i2.xyz * 3.0 * u * u * m + i3.xyz * u * u * u;
  vec3 T = normalize((i1.xyz - i0.xyz) * m * m + (i2.xyz - i1.xyz) * 2.0 * u * m + (i3.xyz - i2.xyz) * u * u + 1e-4);
  vec3 A = normalize(cross(T, normalize(vec3(0.31, 0.17, 0.93)))), B = cross(T, A);
  p += (A * sin(u * 19.0 + sd) + B * cos(u * 15.0 + sd)) * i1.w * 0.75 * sin(3.14 * clamp(u * 1.1, 0.0, 1.0)) + A * sin(uTime * 5.0 + u * 8.0 + sd) * i1.w * 0.35 * u;
  float r = i1.w * pow(max(1.0 - position.y, 0.0), 0.55) * (1.0 - 0.35 * position.y) * (1.0 + 0.16 * sin(u * 40.0 + sd)) + 0.0015; float th = normal.y, rm = position.z;
  if (th > 0.5 && rm > 1.0) rm = 0.8 + (rm - 0.8) * i3.w * smoothstep(0.0, 0.25, grow - position.y * grow * 0.6);
  vec3 rad = A * cos(position.x) + B * sin(position.x), tan = B * cos(position.x) - A * sin(position.x);
  vec3 n = th > 0.5 ? normalize(tan * normal.x + T * sign(normal.z) * 0.8 + rad * 0.5) : rad;
  vec3 w = p + rad * r * rm;
  if (aHull > 0.5) w += (th > 0.5 && position.z > 1.0 ? rad * 0.6 + T * 0.3 : n) * min(clamp(distance(cameraPosition, w) * 0.0032, 0.002, 0.016), i1.w * 0.4);
  vN = n; vV = cameraPosition - w; vO = vec3(position.x, u, position.z); vF = vec4(aHull, th, sd, i1.w);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`;
const VF = /* glsl */`
${PAL_FRAG} varying vec3 vN; varying vec3 vV; varying vec3 vO; varying vec4 vF; ${TOON}
void main() {
  vec3 c; if (vF.x > 0.5) c = mix(mix(vMid, vInkC, 0.6), vInkC, uBright);
  else { c = toon(normalize(vN), normalize(vV), 0.8); c = mix(c, vInkC, 0.4 * smoothstep(0.86, 0.9, sin(vO.x * 2.0 + vO.y * 60.0)) * (1.0 - vF.y)); c = mix(c, mix(vLight, vCore, 0.55), vF.y * smoothstep(1.1, 2.2, vO.z)); }
  gl_FragColor = vec4(c, 1.0);
  ${OUT}
}`;
class Vine {
  constructor() { this.on = false; this.p = new Float32Array(12); }
  curve(a, b, c, d) { const p = this.p; p[0] = a.x; p[1] = a.y; p[2] = a.z; p[3] = b.x; p[4] = b.y; p[5] = b.z; p[6] = c.x; p[7] = c.y; p[8] = c.z; p[9] = d.x; p[10] = d.y; p[11] = d.z; return this; }
  free() { this.on = false; }
}
export function createVines(geo, cap, own = {}) {
  const ST = 16, data = new Float32Array(cap * ST), buf = new THREE.InstancedInterleavedBuffer(data, ST, 1); buf.setUsage(THREE.DynamicDrawUsage);
  const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
  ['i0', 'i1', 'i2', 'i3'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(buf, 4, i * 4))); g.instanceCount = 0;
  const mesh = new THREE.Mesh(g, own.material || new THREE.ShaderMaterial({ uniforms: SHARED, vertexShader: VV, fragmentShader: VF, toneMapped: false })); mesh.frustumCulled = false; mesh.name = own.name || 'fx:vines';
  const all = Array.from({ length: cap }, () => new Vine()), spare = new Vine(), R = { start: 0, count: 0 };
  const api = {
    mesh, live: 0, cap, tris: geo.index.count / 3,
    get(pal, radius, thorn = 1) { let s = null; for (const q of all) if (!q.on) { s = q; break; } s ||= spare; s.on = true; s.grow = 0; s.r = radius; s.pal = PAL[pal] ?? pal; s.thorn = thorn; return s; },
    update() {
      let k = 0; for (const s of all) { if (!s.on) continue; const o = k++ * ST, p = s.p; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) data[o + i * 4 + j] = p[i * 3 + j]; data[o + 3] = s.grow; data[o + 7] = s.r; data[o + 11] = s.pal; data[o + 15] = s.thorn; }
      api.live = k; g.instanceCount = k; mesh.visible = k > 0; if (k) { R.count = k * ST; buf.updateRanges.length = 0; buf.updateRanges.push(R); buf.needsUpdate = true; }
    },
    clear() { for (const s of all) s.on = false; },
  };
  return api;
}

// ---- bubble: a honeycomb skin with an inked rim; rings run out from wherever it is struck
export function createBubbles(cap = 3) {
  const src = new THREE.IcosahedronGeometry(1, 5), n = src.attributes.position.count, bary = new Float32Array(n * 3); for (let i = 0; i < n; i++) bary[i * 3 + i % 3] = 1;
  const ST = 12, data = new Float32Array(cap * ST), buf = new THREE.InstancedInterleavedBuffer(data, ST, 1);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', src.attributes.position); g.setAttribute('aBary', new THREE.BufferAttribute(bary, 3));
  ['iA', 'iB', 'iC'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4))); g.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({ uniforms: SHARED, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: /* glsl */`${PAL_VERT}
      uniform float uTime; attribute vec3 aBary; attribute vec4 iA; attribute vec4 iB; attribute vec4 iC;   // centre,radius | palette, open, pop, strength | hit direction, hit age
      varying vec3 vB; varying vec3 vN; varying vec3 vV; varying vec4 vS; varying vec4 vH;
      void main() { setPal(iB.x); vec3 n = normalize(position), p = n; float d = acos(clamp(dot(n, iC.xyz), -1.0, 1.0)), h = iC.w;
        p *= 1.0 + 0.012 * sin(n.y * 9.0 + uTime * 3.0) + 0.012 * sin(n.x * 8.0 - uTime * 2.6) - 0.10 * exp(-h * 5.0) * exp(-d * d * 5.0) * cos(h * 22.0) + iB.z * 0.22;
        vec3 w = iA.xyz + p * iA.w * vec3(1.0, 1.08, 1.0); vB = aBary; vN = n; vV = cameraPosition - w; vS = vec4(iB.yzw, w.y); vH = vec4(d, h, 0.0, 0.0); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
    fragmentShader: /* glsl */`${PAL_FRAG} uniform float uFloor; varying vec3 vB; varying vec3 vN; varying vec3 vV; varying vec4 vS; varying vec4 vH;
      void main() {
        if (vS.w < uFloor) discard;
        vec3 v = normalize(vV), n = normalize(vN); float side = gl_FrontFacing ? 1.0 : 0.0; n *= gl_FrontFacing ? 1.0 : -1.0; float f = 1.0 - clamp(dot(n, v), 0.0, 1.0);
        float open = smoothstep(0.0, 0.12, vS.x * 2.3 - 1.15 - vN.y), front = open * (1.0 - smoothstep(0.12, 0.34, vS.x * 2.3 - 1.15 - vN.y));
        float hi = max(vB.x, max(vB.y, vB.z)), lo = min(vB.x, min(vB.y, vB.z)), e = hi - (1.0 - hi - lo), aa = fwidth(e), hex = 1.0 - smoothstep(0.05, 0.05 + aa * 1.5, e);
        float ring = exp(-pow((vH.x - vH.y * 3.6) * 5.0, 2.0)) * exp(-vH.y * 1.7), sweep = smoothstep(0.9, 1.0, sin(vN.y * 2.4 + vN.x * 1.3 - uTime * 1.7));
        vec3 film = mix(vMid, mix(vec3(0.05, 0.75, 1.0), vec3(1.0, 0.25, 0.65), 0.5 + 0.5 * sin(f * 9.0 + vN.y * 4.0 + uTime)), 0.42);
        float rim = smoothstep(0.55, 0.98, f), ink = smoothstep(0.86, 0.93, f) * side;
        float a = (0.07 + 0.55 * rim) * mix(0.35, 1.0, side) + hex * (0.16 + 0.5 * rim + 0.9 * ring + 0.35 * sweep + front) * mix(0.35, 1.0, side) + ring * 0.45 + front * 0.6;
        vec3 c = mix(film, vLight, clamp(hex * 0.35 + ring + front, 0.0, 1.0));
        c = mix(c, mix(vMid, vInkC, uBright * 0.9), clamp(ink * 0.9 + hex * uBright * 0.45 * (1.0 - ring), 0.0, 1.0)); a = max(a, ink * 0.95);
        vec2 q = n.xy - vec2(-0.42, 0.52); float gl = side * step(abs(q.x + q.y * 0.35), 0.13) * step(abs(q.y), 0.16) * step(0.018, abs(q.x + q.y * 0.35)) ;
        c = mix(c, vCore, max(gl, smoothstep(0.7, 1.0, ring))); a = max(a, gl * 0.85);
        a = clamp(a, 0.0, 1.0) * open * (1.0 - vS.y) * vS.z; if (a < 0.004) discard;
        gl_FragColor = vec4(c * a, a * mix(0.75, 1.0, uBright));
        ${OUT}
      }` });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 22; mesh.name = 'fx:bubbles';
  const all = Array.from({ length: cap }, () => ({ on: false, hx: 0, hy: 0, hz: 1, free() { this.on = false; }, hit(dx, dy, dz) { const l = Math.hypot(dx, dy, dz) || 1; this.hx = dx / l; this.hy = dy / l; this.hz = dz / l; this.h = 0; } })), spare = Object.create(all[0]);
  const api = {
    mesh, live: 0, tris: n / 3, cap,
    get(pal) { const b = all.find(q => !q.on) || spare; b.on = true; b.pal = PAL[pal]; b.x = b.y = b.z = 0; b.r = 1; b.open = 0; b.pop = 0; b.k = 1; b.h = 9; return b; },
    update(dt) {
      let k = 0; for (const b of all) { if (!b.on) continue; b.h += dt; const o = k++ * ST; data[o] = b.x; data[o + 1] = b.y; data[o + 2] = b.z; data[o + 3] = b.r; data[o + 4] = b.pal; data[o + 5] = b.open; data[o + 6] = b.pop; data[o + 7] = b.k; data[o + 8] = b.hx; data[o + 9] = b.hy; data[o + 10] = b.hz; data[o + 11] = b.h; }
      api.live = k; g.instanceCount = k; mesh.visible = k > 0; if (k) buf.needsUpdate = true;
    },
    clear() { for (const b of all) b.on = false; },
  };
  return api;
}
