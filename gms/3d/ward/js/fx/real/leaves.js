// Real leaves, petals and dry scraps: folded cards lit from both sides, either growing on a stem or tumbling down.
import * as THREE from 'three';
import { RS, COMMON, OUT } from './glsl.js';
import { rnd } from '../rand.js';
const ST = 20;
const VERT = /* glsl */`
${COMMON}
attribute vec4 aA; attribute vec4 aQ; attribute vec4 aC; attribute vec4 aV; attribute vec4 aT;   // pos,birth | quat | size, grow time, life, cell | velocity, gravity | tint, tumble
varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying vec4 vC;
vec3 qr(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main() {
  float age = uTime - aA.w, left = aC.z - age; if (age < 0.0 || left <= 0.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  float s = aC.x * smoothstep(0.0, 1.0, age / aC.y) * smoothstep(0.0, 0.35, left), side = position.x; vec3 q = vec3(position.x * 0.98, position.y + 1.0, 0.34 * abs(position.x) + 0.10 * position.y * position.y), n = normalize(vec3(-0.34 * sign(side + 1e-3), -0.2 * position.y, 1.0));
  if (aT.w != 0.0) { float a = aT.w * age, c = cos(a), z = sin(a); q.yz = mat2(c, z, -z, c) * (q.yz - vec2(1.0, 0.0)); n.yz = mat2(c, z, -z, c) * n.yz; float b = aT.w * 0.6 * age; c = cos(b); z = sin(b); q.xz = mat2(c, z, -z, c) * q.xz; n.xz = mat2(c, z, -z, c) * n.xz; }
  else { float a = 0.10 * sin(uTime * 1.7 + aA.x * 9.0 + aA.z * 7.0); q.z += a * q.y * q.y * 0.5; }
  float m = aV.w > 0.0 ? (1.0 - exp(-1.9 * age)) / 1.9 : age; vec3 p = aA.xyz + aV.xyz * m; p.y -= aV.w * (age - m) * 0.55; p.xz += aV.w * 0.03 * vec2(sin(age * 5.0 + aT.w), cos(age * 4.0 + aT.w)); p.y = max(p.y, uFloor + 0.012);
  vW = p + qr(aQ, q * s); vN = qr(aQ, n); vUv = (vec2(aC.w * 128.0, 1920.0) + clamp(vec2(position.x, -position.y) * 0.5 + 0.5, 0.01, 0.99) * 128.0) / vec2(2560.0, 2048.0); vC = vec4(aT.rgb, aC.w);
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
}`;
const FRAG = /* glsl */`
${COMMON} ${OUT} uniform sampler2D uSheet; varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying vec4 vC;
void main() {
  vec4 t = texture2D(uSheet, vUv); if (t.g < 0.5) discard; vec3 v = normalize(cameraPosition - vW), n = normalize(vN); float back = gl_FrontFacing ? 0.0 : 1.0; if (dot(n, v) < 0.0) n = -n;
  vec3 al = vC.rgb * (0.55 + 0.9 * t.b) * (0.75 + 0.5 * t.r); al = mix(al, al * 1.7 + 0.02, t.a * 0.55); al = mix(al, al * 0.8 + vec3(0.05, 0.06, 0.045), back);
  vec3 c = al * lit(vW, n, 0.2) + al * vec3(1.25, 1.35, 0.5) * lit(vW, -n, 0.2) * 0.35 + (envAt(vW, reflect(-v, n), 4.0) * 0.05 * (0.4 + t.r) + shine(vW, n, v, 24.0) * 0.06) * (1.0 - back);
  gl_FragColor = vec4(film(c), 1.0);
}`;
export function createLeaves(cap) {
  const data = new Float32Array(cap * ST), death = new Float32Array(cap).fill(-1); for (let i = 0; i < cap; i++) data[i * ST + 3] = -99; const buf = new THREE.InstancedInterleavedBuffer(data, ST, 1); buf.setUsage(THREE.DynamicDrawUsage);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 0, -1, 0, 1, -1, 0, -1, 1, 0, 0, 1, 0, 1, 1, 0]), 3)); g.setIndex([0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4]);
  ['aA', 'aQ', 'aC', 'aV', 'aT'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(buf, 4, i * 4))); g.instanceCount = 0;
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: RS, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide })); mesh.frustumCulled = false; mesh.name = 'fx:leaves';
  let cur = 0, now = 0, dirty = false; const Q = new THREE.Quaternion(), E = new THREE.Euler();
  const TINT = { leaf: [[0.06, 0.13, 0.025], [0.15, 0.24, 0.05]], dry: [[0.16, 0.09, 0.035], [0.3, 0.19, 0.08]], petal: [[0.75, 0.68, 0.66], [0.8, 0.77, 0.75]] }, CELL = { leaf: [0, 4], slim: [4, 2], petal: [6, 2], dry: [8, 4] };
  const put = (pos, q, size, grow, life, kind, tint, vx, vy, vz, grav, tumble, delay) => { let i = -1; for (let k = 0; k < cap; k++) { const j = (cur + k) % cap; if (death[j] <= now) { i = j; break; } } if (i < 0) return -1; cur = i + 1; const o = i * ST, [c0, cn] = CELL[kind], [A, B] = TINT[tint], c = rnd();
    data[o] = pos.x; data[o + 1] = pos.y; data[o + 2] = pos.z; data[o + 3] = now + delay; data[o + 4] = q.x; data[o + 5] = q.y; data[o + 6] = q.z; data[o + 7] = q.w; data[o + 8] = size; data[o + 9] = grow; data[o + 10] = life; data[o + 11] = c0 + (rnd() * cn | 0); data[o + 12] = vx; data[o + 13] = vy; data[o + 14] = vz; data[o + 15] = grav; for (let k = 0; k < 3; k++) data[o + 16 + k] = A[k] + (B[k] - A[k]) * c; data[o + 19] = tumble; death[i] = now + delay + life; dirty = true; return i; };
  const api = {
    mesh, cap, live: 0, get tris() { return g.instanceCount * 4; },
    // grows on a stem; returns a handle for drop()
    sprout(pos, dir, size, life, { kind = 'leaf', tint = 'leaf', delay = 0, roll = rnd() * 6 } = {}) { const n = Math.hypot(dir.x, dir.y, dir.z) || 1; Q.setFromUnitVectors(UP, V.set(dir.x / n, dir.y / n, dir.z / n)); Q.multiply(Q2.setFromAxisAngle(UP, roll)); return put(pos, Q, size, 0.35, life, kind, tint, 0, 0, 0, 0, 0, delay); },
    scatter(n, pos, dir, speed, size, { kind = 'leaf', tint = 'leaf', jit = 0.05, life = 1.6, up = 0.6 } = {}) { for (let i = 0; i < n; i++) { Q.setFromEuler(E.set(rnd() * 6, rnd() * 6, rnd() * 6)); const s = speed * (0.4 + rnd() * 0.8); P.set(pos.x + (rnd() - 0.5) * jit * 2, pos.y + (rnd() - 0.5) * jit * 2, pos.z + (rnd() - 0.5) * jit * 2); put(P, Q, size * (0.7 + rnd() * 0.6), 0.03, life * (0.7 + rnd() * 0.6), kind, tint, (dir ? dir.x * 0.6 : 0) * s + (rnd() - 0.5) * s, (dir ? dir.y * 0.6 : 0) * s + rnd() * up * s, (dir ? dir.z * 0.6 : 0) * s + (rnd() - 0.5) * s, 2.2, 3 + rnd() * 6, 0); } },
    // ends everything still growing on a stem early
    wilt(ids, seconds) { for (const i of ids) if (i >= 0) { const o = i * ST, a = now - data[o + 3]; if (a > 0 && data[o + 15] === 0) { data[o + 10] = a + seconds * (0.3 + rnd() * 0.7); death[i] = data[o + 3] + data[o + 10]; dirty = true; } } },
    update(time) { now = time; let n = 0, top = 0; for (let i = 0; i < cap; i++) if (death[i] > now) { n++; top = i + 1; } api.live = n; g.instanceCount = top; mesh.visible = n > 0; if (dirty) { buf.updateRanges.length = 0; buf.needsUpdate = true; dirty = false; } },
    clear() { death.fill(-1); for (let i = 0; i < cap; i++) data[i * ST + 3] = -99; dirty = true; },
  };
  const UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), P = new THREE.Vector3(), Q2 = new THREE.Quaternion();
  return api;
}
