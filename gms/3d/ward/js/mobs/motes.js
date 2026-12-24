// Everything small in one draw call: contact shadows, the shine round eyes, leaves, stuffing, dust, thorns, venom, coals and warning marks.
import { land } from '../engine/land.js';
import * as THREE from 'three';
import { WORLD, WAVE_GLSL, LAMPS_GLSL, LAMP_UNIFORMS } from './material.js';
export const K = { shadow: 0, puddle: 1, mark: 2, halo: 3, leaf: 4, fluff: 5, dust: 6, thorn: 7, goo: 8, coal: 9, flame: 10 };
const CAP = 256, { sin, cos, random, PI } = Math;
const VERT = `${WAVE_GLSL}
attribute vec4 iA, iB, iC; attribute vec2 iD; varying vec2 vU; varying vec4 vC; varying vec3 vP, vN; flat varying int vK; varying float vS;
void main() {
  vU = position.xy * 2.0; vC = iC; vK = int(iD.x + 0.5); vS = iD.y; vec3 p = iA.xyz, v = normalize(cameraPosition - p), r = normalize(cross(vec3(0.0, 1.0, 0.0), v)), u = cross(v, r); float near = smoothstep(0.3, 1.8, distance(cameraPosition, iA.xyz)); if (vK == 8 || vK == 9 || vK == 7) near = max(near, 0.3); if (vK < 3) near = 1.0; vec2 q = position.xy * 2.0 * iA.w * near; vN = v;   // nothing fills the whole screen on its way past
 
  if (vK <= 2) { float c = cos(iB.w), s = sin(iB.w); vec2 g = q * vec2(iB.x, iB.y); p += vec3(g.x * c + g.y * s, 0.0, g.y * c - g.x * s); vN = vec3(0.0, 1.0, 0.0); }
  else if (vK == 4) { float c = cos(iB.w), s = sin(iB.w); vec3 a = normalize(iB.xyz + 1e-4), x = normalize(cross(a, vec3(0.31, 0.2, 0.93))), y = cross(a, x); vec3 X = x * c + y * s, Y = (y * c - x * s) * cos(iB.w * 0.7) + a * sin(iB.w * 0.7); p += X * q.x * 0.55 + Y * q.y; vN = normalize(cross(X, Y)); if (dot(vN, v) < 0.0) vN = -vN; }
  else if (vK == 7 || vK == 8 || vK == 10) { vec3 d = iB.xyz; float l = length(d); d = l > 0.01 ? d / l : u; vec3 w = normalize(cross(d, v)); p += w * q.x + d * q.y * iB.w; vN = v; }
  else { float c = cos(iB.w), s = sin(iB.w); if (vK == 3) { c = 1.0; s = 0.0; p += v * iB.x; } p += r * (q.x * c - q.y * s) + u * (q.x * s + q.y * c); }
  vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
// colours come out premultiplied: alpha 0 adds light, alpha 1 covers
const FRAG = `${WAVE_GLSL} ${LAMPS_GLSL}
varying vec2 vU; varying vec4 vC; varying vec3 vP, vN; flat varying int vK; varying float vS;
void main() {
  if (mbGone(vP)) discard; float r = length(vU), a = 1.0; vec3 to, c = vC.rgb, V = normalize(cameraPosition - vP); vec4 o;
  if (vK == 0) { float s = smoothstep(1.0, 0.05, r); gl_FragColor = vec4(0.0, 0.0, 0.0, s * s * vC.a); return; }
  if (vK == 1) { float e = r + 0.22 * (mbN(vU * 2.3 + vS * 9.0) - 0.5), k = smoothstep(0.92, 0.80, e), rim = smoothstep(0.55, 0.84, e); float b = smoothstep(0.16, 0.05, length(fract(vU * 2.2 + vS) - 0.5)) * mbN(floor(vU * 2.2 + vS) + floor(twTime * 1.7)); o = vec4(c * (0.35 + 0.75 * rim + b) * k, 0.55 * k) * vC.a; }
  else if (vK == 2) { float w = smoothstep(0.10, 0.02, abs(r - 0.88)) + smoothstep(vS, vS - 0.05, r) * 0.45 * step(r, 0.9); o = vec4(c * w, 0.25 * w) * vC.a; }
  else if (vK == 3) { float g = exp(-r * r * 5.0), s = exp(-abs(vU.y) * 16.0) * exp(-abs(vU.x) * 3.2) * 0.35; o = vec4(c * (g * g * 1.1 + g * 0.28 + s) * smoothstep(1.0, 0.6, r), 0.0) * vC.a; }
  else if (vK == 4) { float w = 0.80 * sqrt(max(0.0, 1.0 - vU.y * vU.y)) * (0.78 - 0.32 * vU.y), d = w - abs(vU.x); if (d < 0.0) discard; vec3 L = mbLight(vP, vN, 0.5, to); float rib = smoothstep(0.07, 0.02, abs(vU.x)) + 0.5 * smoothstep(0.12, 0.03, abs(fract(vU.y * 3.0 + abs(vU.x) * 1.3) - 0.5)); o = vec4(c * L * (0.75 + 0.35 * rib + 0.3 * vU.x), 1.0); a = vC.a; if (a < 0.98 && mbH(gl_FragCoord.xy) > a) discard; }
  else if (vK == 5) { float n = mbN(vU * 2.6 + vS * 17.0) * 0.6 + mbN(vU * 6.0 + vS * 5.0) * 0.4, k = smoothstep(0.98, 0.62, r + 0.42 * (n - 0.45)); vec3 N = normalize(vec3(vU.x, vU.y + 0.4, 0.8)); N = normalize(N.x * normalize(cross(vec3(0.0, 1.0, 0.0), V)) + vec3(0.0, N.y, 0.0) + V * N.z); o = vec4(c * mbLight(vP, N, 0.8, to) * (0.60 + 0.65 * n), 1.0) * k * vC.a; }
  else if (vK == 6) { float n = mbN(vU * 1.9 + vS * 11.0 + twTime * 0.2), k = smoothstep(1.0, 0.1, r + 0.5 * (n - 0.4)); o = vec4(c * mbLight(vP, vec3(0.0, 1.0, 0.0), 0.8, to), 1.0) * k * vC.a * 0.6; }
  else if (vK == 7) { float w = 0.42 * (1.0 - vU.y) * 0.5 + 0.02; if (abs(vU.x) > w) discard; float s = vU.x / w; o = vec4(c * mbLight(vP, normalize(V + 0.7 * s * vec3(V.z, 0.0, -V.x)), 0.4, to) * (0.7 + 0.5 * vU.y) + vec3(0.35, 0.30, 0.18) * smoothstep(0.3, 0.0, abs(s + 0.3)) * 0.35 + c * 0.25, 1.0) * vC.a; }
  else if (vK == 8) { float w = 0.62 * sqrt(max(0.0, 1.0 - vU.y * vU.y)) * (0.62 + 0.38 * vU.y), k = smoothstep(w, w - 0.10, abs(vU.x)), h = smoothstep(0.25, 0.05, length(vU - vec2(-0.16, 0.42))); o = vec4(c * (0.55 + 1.1 * smoothstep(0.7, 0.0, abs(vU.x) / max(w, 0.01))) + h * 0.9, 0.8) * k + vec4(c * exp(-r * r * 3.5) * 0.35 * smoothstep(1.0, 0.7, r), 0.0); o *= vC.a; }
  else if (vK == 9) { float n = mbN(vU * 3.0 + vS * 13.0), e = r + 0.20 * (n - 0.5), k = smoothstep(0.62, 0.56, e), cr = smoothstep(0.42, 0.60, mbN(vU * 5.0 + vS * 7.0 + twTime * 0.4)); o = vec4(mix(vec3(0.05, 0.035, 0.03), c * 2.6, cr * 0.85 + 0.15) * k, k) + vec4(c * exp(-r * r * 3.2) * 0.55 * smoothstep(1.0, 0.7, r), 0.0) * (1.0 - k); o *= vC.a; }
  else { float w = 0.60 * smoothstep(-1.0, -0.55, vU.y) * smoothstep(1.0, -0.4, vU.y + 0.35 * (mbN(vec2(vU.x * 2.0 + vS * 9.0, vU.y * 2.0 - twTime * 5.0)) - 0.5)), k = smoothstep(w, w * 0.35, abs(vU.x)); o = vec4(mix(c, vec3(2.4, 1.7, 0.6), k * k * smoothstep(0.6, -0.8, vU.y)) * k, 0.12 * k) * vC.a; }
  float A = clamp(o.a, 0.0, 1.0); gl_FragColor = vec4(o.rgb / max(A, 1.0), 1.0);
  if (A > 0.01) { gl_FragColor.rgb = o.rgb / max(A, 0.35); }
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  if (A > 0.01) gl_FragColor.rgb *= max(A, 0.35); gl_FragColor.a = A;
}`;

export function createMotes(scene) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const at = (n, s) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(CAP * s), s).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; }, A = at('iA', 4), B = at('iB', 4), C = at('iC', 4), D = at('iD', 2);
  const m = new THREE.ShaderMaterial({ name: 'mob-motes', uniforms: { ...WORLD, ...LAMP_UNIFORMS }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(g, m); mesh.name = 'mob-motes'; mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.visible = false; mesh.userData.dynamic = mesh.userData.noOcclude = true; scene.add(mesh); g.instanceCount = 0;
  const bits = [], pool = Array.from({ length: 170 }, () => ({})), col = new THREE.Color(), cache = new Map(), rgb = c => { if (Array.isArray(c)) return c; if (!cache.has(c)) { col.set(c); cache.set(c, [col.r, col.g, col.b]); } return cache.get(c); };
  let n = 0;
  const api = {
    mesh, bits,
    begin() { n = 0; },
    // one thing for this frame only
    put(kind, x, y, z, size, c, a, bx = 1, by = 1, bz = 0, bw = 0, s = 0) { if (n >= CAP) return; const i = n * 4, q = rgb(c); A.array[i] = x; A.array[i + 1] = y; A.array[i + 2] = z; A.array[i + 3] = size; B.array[i] = bx; B.array[i + 1] = by; B.array[i + 2] = bz; B.array[i + 3] = bw; C.array[i] = q[0]; C.array[i + 1] = q[1]; C.array[i + 2] = q[2]; C.array[i + 3] = a; D.array[n * 2] = kind; D.array[n * 2 + 1] = s; n++; },
    // loose bits that fall, drift and fade on their own
    throw(kind, x, y, z, { n = 1, size = 0.05, color = '#fff', life = 1, v = [0, 1, 0], spread = 1, grav = 6, drag = 1.5, grow = 0, floor = true, alpha = 1 } = {}) {
      for (let i = 0; i < n; i++) { const b = pool.pop(); if (!b) return; const a = random() * PI * 2, u = random() * 2 - 1, w = Math.sqrt(1 - u * u) * spread * (0.4 + 0.6 * random()); Object.assign(b, { g: land.at(x, z) + 0.02, kind, x, y, z, vx: v[0] + cos(a) * w, vy: v[1] + u * spread * 0.7, vz: v[2] + sin(a) * w, size: size * (0.65 + 0.7 * random()), c: rgb(Array.isArray(color) && typeof color[0] === 'string' ? color[random() * color.length | 0] : color), life: life * (0.7 + 0.6 * random()), age: 0, grav, drag, grow, floor, rot: random() * 6, rv: (random() - 0.5) * 12, ax: random() - 0.5, ay: random() - 0.5, az: random() - 0.5, s: random(), alpha }); bits.push(b); }
    },
    simulate(dt) {
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i]; b.age += dt; if (b.age >= b.life) { pool.push(b); bits[i] = bits[bits.length - 1]; bits.pop(); continue; }
        const d = Math.exp(-b.drag * dt), leaf = b.kind === K.leaf; b.vx *= d; b.vz *= d; b.vy = b.vy * d - b.grav * dt; b.x += (b.vx + (leaf ? sin(b.age * 5 + b.s * 9) * 0.35 : 0)) * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.rot += b.rv * dt; if (b.floor && b.y < b.g) { b.y = b.g; b.vy *= -0.15; b.vx *= 0.8; b.vz *= 0.8; b.rv *= 0.7; }
        const u = b.age / b.life, a = b.alpha * Math.min(1, (1 - u) * 4), st = b.kind === K.thorn || b.kind === K.goo || b.kind === K.flame; api.put(b.kind, b.x, b.y, b.z, b.size * (1 + b.grow * u), b.c, a, st ? b.vx : b.ax, st ? b.vy : b.ay, st ? b.vz : b.az, st ? 1.4 : b.rot, b.s);
      }
    },
    end() { g.instanceCount = n; mesh.visible = n > 0; for (const b of [A, B, C, D]) { b.clearUpdateRanges?.(); b.addUpdateRange?.(0, n * b.itemSize); b.needsUpdate = true; } },
    get count() { return n; }, clear() { while (bits.length) pool.push(bits.pop()); },
  };
  return api;
}
