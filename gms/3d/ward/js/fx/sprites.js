// Stateless particles: a spawn writes one row, the vertex shader does the motion, so a frame with no spawns uploads nothing.
import * as THREE from 'three';
import { CELLS, CELL_RECTS } from './atlas.js';
import { PAL } from './palette.js';
import { SHARED, PAL_VERT, PAL_FRAG, INK, OUT } from './glsl.js';
import { rnd, range } from './rand.js';
const STRIDE = 28;

// ranges are [min, max]; every field has a default so a recipe only says what is special about it
const pair = (v, d) => v === undefined ? d : Array.isArray(v) ? v : [v, v];
export function preset(d) {
  return {
    cells: [].concat(d.cell), pal: [].concat(d.pal).map(k => PAL[k]), ids: null,
    life: pair(d.life, [0.4, 0.7]), size: pair(d.size, [0.1, 0.2]), grow: d.grow ?? 1, speed: pair(d.speed, [0, 0]), spread: d.spread ?? 0.5, up: pair(d.up, [0, 0]),
    grav: d.grav ?? 0, drag: d.drag ?? 0, rot: pair(d.rot, [0, 6.283]), spin: pair(d.spin, [0, 0]), cut: d.cut ?? 0.15, hold: d.hold ?? 0.35, glow: d.glow ?? 0.5, op: d.op ?? 1,
    swirl: pair(d.swirl, [0, 0]), stretch: d.stretch ?? 0, anchor: d.anchor ?? 0, flip: pair(d.flip, [0, 0]), pull: d.pull ?? 0,
    jit: d.jit ?? 0, disc: pair(d.disc, [0, 0]), flat: d.flat ?? 0, delay: pair(d.delay, [0, 0]), pri: d.pri ?? 0, reveal: d.reveal ?? 0,
  };
}

const VERT = (decal) => /* glsl */`
${PAL_VERT}
uniform float uTime; uniform vec4 uRect[${CELL_RECTS.length}]; uniform float uFloor;
attribute vec4 aA; attribute vec4 aB; attribute vec4 aC; attribute vec4 aD; attribute vec4 aE; attribute vec4 aF; attribute vec4 aG;
varying vec2 vUv; varying vec2 vQ; varying vec4 vP;
vec3 qrot(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main() {
  float age = uTime - aA.w, t = age / aB.w;
  if (age < 0.0 || t >= 1.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  setPal(aD.y);
  float e = 1.0 - pow(1.0 - t, 2.4), size = mix(aC.x, aC.y, e) * smoothstep(-0.02, min(0.07, aB.w * 0.3), age);
  float dr = aD.w, m = dr > 0.01 ? (1.0 - exp(-dr * age)) / dr : age;
  vec3 p = aA.xyz + aB.xyz * m; p.y -= 0.5 * aD.z * age * age;
  vec2 q = position.xy; float r = aC.z + aC.w * m, c = cos(r), s = sin(r);
  float hide = 0.0;
#ifdef DECAL
  vQ = q; q = mat2(c, s, -s, c) * q * size;
  vec3 w = p + qrot(aF, vec3(q, 0.0)); hide = aG.y > 0.0 ? smoothstep(0.0, 1.0, age / aG.y) * 1.5 : 9.0;
  vec4 mv = viewMatrix * vec4(w, 1.0); mv.xyz *= 1.0 - min(0.004 / max(-mv.z * 0.12, 0.05), 0.02); float soft = 1.0;
#else
  vQ = q;
  if (aG.x != 0.0 || aF.w != 0.0) {
    vec3 h = p - aF.xyz; float a = aG.x * m, ca = cos(a), sa = sin(a);
    h.xz = mat2(ca, sa, -sa, ca) * h.xz; float k = t * t * (3.0 - 2.0 * t); h.xz *= 1.0 - max(aF.w, 0.0) * k; h.y *= 1.0 - max(aF.w, 0.0) * k; p = aF.xyz + h;
  }
  vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), Up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  q.y += aG.z; q.x *= aG.w != 0.0 ? cos(aG.w * age + aC.z * 3.0) : 1.0;
  if (aG.y > 0.0) {
    vec3 v = aB.xyz * exp(-dr * age); v.y -= aD.z * age; vec2 sv = (viewMatrix * vec4(v, 0.0)).xy; float l = length(sv); sv = l > 1e-3 ? sv / l : vec2(0.0, 1.0);
    q = vec2(q.x * size, q.y * size * (1.0 + aG.y * l)); q = vec2(q.x * sv.y + q.y * sv.x, -q.x * sv.x + q.y * sv.y);
  } else q = mat2(c, s, -s, c) * q * size;
  vec3 w = p + R * q.x + Up * q.y;
  vec4 mv = viewMatrix * vec4(w, 1.0); float dist = -(viewMatrix * vec4(p, 1.0)).z;
  float soft = smoothstep(0.12, 0.45, dist - size * 0.3);
  mv.xyz *= 1.0 - min(size * 0.55 / max(dist, 0.1), 0.5);   // nearer in depth, same place on screen: keeps billboards from cutting into things
#endif
  vec4 re = uRect[int(aD.x + 0.5)]; vUv = re.xy + (position.xy * 0.5 + 0.5) * re.zw;
  float ho = aE.y; vP = vec4(mix(aE.x, 1.02, t > ho ? pow((t - ho) / (1.0 - ho), 1.4) : 0.0), aE.z * (1.0 - smoothstep(0.5, 1.0, t)), aE.w * soft, hide);
  gl_Position = projectionMatrix * mv;
#ifndef DECAL
  vQ.x = w.y - uFloor;
#endif
}`;
const FRAG = /* glsl */`
uniform sampler2D uAtlas; ${PAL_FRAG}
varying vec2 vUv; varying vec2 vQ; varying vec4 vP;
${INK}
void main() {
  vec4 t = texture2D(uAtlas, vUv); float op = vP.z;
#ifdef DECAL
  float h = t.r * smoothstep(0.0, 0.12, vP.w - length(vQ));
#else
  float h = t.r; op *= smoothstep(-0.015, 0.035, vQ.x);
#endif
  float gone = clamp((vP.x - 0.15) / 0.85, 0.0, 1.0);
  h *= 1.0 - (1.0 - t.b) * smoothstep(0.0, 0.4, gone) * 0.75;
  vec4 c = inkRamp(h, vP.x, t.g, t.a * vP.y, op, 1.0);
  if (c.a + c.r + c.g + c.b < 0.004) discard;
  gl_FragColor = c;
  ${OUT}
}`;

const Z = new THREE.Vector3(0, 0, 1), Q = new THREE.Quaternion(), V = new THREE.Vector3();
export function createSprites(cap, decal = false) {
  const data = new Float32Array(cap * STRIDE), death = new Float32Array(cap).fill(-1), birth = new Float32Array(cap);
  for (let i = 0; i < cap; i++) { data[i * STRIDE + 3] = -99; data[i * STRIDE + 7] = 0.001; }
  const buf = new THREE.InstancedInterleavedBuffer(data, STRIDE, 1); buf.setUsage(THREE.DynamicDrawUsage);
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  ['aA', 'aB', 'aC', 'aD', 'aE', 'aF', 'aG'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(buf, 4, i * 4)));
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...SHARED, uRect: { value: CELL_RECTS } }, defines: decal ? { DECAL: 1 } : {}, vertexShader: VERT(decal), fragmentShader: FRAG,
    transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = decal ? 20 : 26; mesh.name = decal ? 'fx:decals' : 'fx:sprites';
  let cur = 0, lo = cap, hi = -1, now = 0; const range1 = { start: 0, count: 0 };
  function slot(pri) {
    for (let k = 0; k < cap; k++) { const i = (cur + k) % cap; if (death[i] <= now) { cur = i + 1; return i; } if (k > 48 && !pri && api.full) return -1; }
    api.full = true; if (!pri) return -1;
    return cur++ % cap;
  }
  function row(P, i, x, y, z, vx, vy, vz, k, home, quat, life, delay) {
    const o = i * STRIDE, s = range(P.size) * k;
    P.ids ||= P.cells.map(c => CELLS[c]);
    birth[i] = now + delay; death[i] = now + delay + life;
    data[o] = x; data[o + 1] = y; data[o + 2] = z; data[o + 3] = birth[i];
    data[o + 4] = vx; data[o + 5] = vy; data[o + 6] = vz; data[o + 7] = life;
    data[o + 8] = s; data[o + 9] = s * P.grow; data[o + 10] = range(P.rot); data[o + 11] = range(P.spin) * (rnd() < 0.5 && !decal ? -1 : 1);
    data[o + 12] = P.ids[rnd() * P.ids.length | 0]; data[o + 13] = P.pal[rnd() * P.pal.length | 0]; data[o + 14] = P.grav; data[o + 15] = P.drag;
    data[o + 16] = P.cut; data[o + 17] = P.hold; data[o + 18] = P.glow; data[o + 19] = P.op;
    if (quat) { data[o + 20] = quat.x; data[o + 21] = quat.y; data[o + 22] = quat.z; data[o + 23] = quat.w; }
    else { data[o + 20] = home ? home.x : x; data[o + 21] = home ? home.y : y; data[o + 22] = home ? home.z : z; data[o + 23] = home ? P.pull : 0; }
    data[o + 24] = home ? range(P.swirl) : 0; data[o + 25] = decal ? P.reveal : P.stretch; data[o + 26] = P.anchor; data[o + 27] = range(P.flip);
    if (i < lo) lo = i; if (i > hi) hi = i;
  }
  const api = {
    mesh, cap, live: 0, full: false,
    emit(P, n, pos, dir, k = 1, home = null, delay = 0, speedK = 1) {
      for (let j = 0; j < n; j++) {
        const i = slot(P.pri); if (i < 0) return;
        let x = rnd() * 2 - 1, y = rnd() * 2 - 1, z = rnd() * 2 - 1; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; y *= 1 - P.flat;
        const jit = P.jit * k * rnd(), a = rnd() * 6.283, d = range(P.disc) * k, sp = range(P.speed) * speedK, s = dir ? P.spread : 1, u = 1 - s;
        const vx = (dir ? dir.x * u : 0) + x * s, vy = (dir ? dir.y * u : 0) + y * s, vz = (dir ? dir.z * u : 0) + z * s;
        row(P, i, pos.x + x * jit + Math.cos(a) * d, pos.y + y * jit, pos.z + z * jit + Math.sin(a) * d, vx * sp, vy * sp + range(P.up), vz * sp, k, home, null, range(P.life), delay + range(P.delay));
      }
    },
    decal(P, pos, normal, size = 1, delay = 0, lifeK = 1) {
      const i = slot(1); Q.setFromUnitVectors(Z, normal);
      V.copy(normal).multiplyScalar(0.006 + rnd() * 0.006).add(pos);
      row(P, i, V.x, V.y, V.z, normal.x * range(P.speed), normal.y * range(P.speed), normal.z * range(P.speed), size, null, Q, range(P.life) * lifeK, delay);
    },
    update(time) {
      now = time; let n = 0, top = 0;
      for (let i = 0; i < cap; i++) if (death[i] > now) { n++; top = i + 1; }
      api.live = n; api.full = n >= cap; g.instanceCount = top; mesh.visible = n > 0;
      if (hi >= lo) { range1.start = lo * STRIDE; range1.count = (hi - lo + 1) * STRIDE; buf.updateRanges.length = 0; buf.updateRanges.push(range1); buf.needsUpdate = true; }
    },
    clear() { death.fill(-1); for (let i = 0; i < cap; i++) data[i * STRIDE + 3] = -99; lo = 0; hi = cap - 1; },
  };
  // several updates may pass between two draws, so the changed range is only forgotten once it has been drawn
  mesh.onBeforeRender = () => { lo = cap; hi = -1; };
  g.instanceCount = 0;
  return api;
}
