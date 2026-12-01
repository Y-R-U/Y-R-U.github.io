import * as THREE from 'three';
import { shaderCommon, fogUniforms } from './shared.js';
import { mulberry } from './geo.js';

// Dino Plains scenery (D24 P3): the odd diplodocus wading in a big swamp. Pure decoration, no sim effect.
// Model space: forward +z, metres at scale 1 (~15.5 m snout to tail), legs run 0.8 m below the water (y = 0), which the
// opaque ground hides. All diplodocuses are one instanced draw; their ripple rings and sun shadows are a second.
// Per-vertex weights aW = (neck, tail, head, torso) drive the vertex-shader pose; per-instance pose comes from JS.
// aPR: part (0 axial; 1/2 FL upper/lower, 3/4 FR, 5/6 HL, 7/8 HR), region, per-face dapple.

// the whole animal stands SINK below its model origin, in deep water
const SINK = 0.5;
const NECKB = [0, 3.45, 2.3], HEADJ = [0, 5.45, 6.15], SNOUT = [0, 5.3, 7.45];
const LEGS = [
  { hip: [0.72, 2.75, 1.45], knee: [0.74, 1.3, 1.52], foot: [0.74, -0.8, 1.42], off: 0.25, kb: -1 },
  { hip: [-0.72, 2.75, 1.45], knee: [-0.74, 1.3, 1.52], foot: [-0.74, -0.8, 1.42], off: 0.75, kb: -1 },
  { hip: [0.8, 2.9, -1.35], knee: [0.82, 1.4, -1.12], foot: [0.82, -0.8, -1.3], off: 0, kb: 1 },
  { hip: [-0.8, 2.9, -1.35], knee: [-0.82, 1.4, -1.12], foot: [-0.82, -0.8, -1.3], off: 0.5, kb: 1 },
];
// tail tip → snout: [z, y, half width, half height]
const SPINE = [
  [-8.0, 1.45, 0, 0], [-7.2, 1.62, 0.06, 0.06], [-6.2, 1.92, 0.12, 0.12], [-5.0, 2.36, 0.22, 0.22], [-3.8, 2.8, 0.38, 0.4],
  [-2.7, 3.12, 0.66, 0.68], [-1.5, 3.18, 0.98, 0.88], [-0.2, 3.02, 1.18, 1.08], [1.0, 2.98, 1.12, 1.02], [1.95, 3.15, 0.8, 0.78],
  [2.65, 3.55, 0.48, 0.52], [3.4, 4.05, 0.34, 0.38], [4.3, 4.6, 0.26, 0.28], [5.2, 5.08, 0.2, 0.22], [5.95, 5.38, 0.17, 0.18],
  [6.35, 5.52, 0.22, 0.21], [6.8, 5.48, 0.2, 0.16], [7.25, 5.36, 0.13, 0.1], [7.45, 5.3, 0, 0],
];
const SPINE_LITE = [0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 18].map((i) => SPINE[i]);
export const DIPLO_TOP = 5.8 - SINK;

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// (neck, tail, head, torso) weight of a rest-pose point; the shader has the same function for the shadow ribbon
function wOf(p) {
  const s = Math.min(1, Math.max(0, (p[2] - NECKB[2] + (p[1] - NECKB[1]) * 0.3) / (HEADJ[2] - NECKB[2])));
  const neck = s * s * (3 - 2 * s) * 0.6 + s * 0.4;
  const tail = Math.min(1, Math.max(0, (-1.6 - p[2]) / 6.4));
  return [neck, tail, sm(5.95, 6.25, p[2]), 1 - sm(1.2, 2.8, Math.abs(p[2] + 0.2))];
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function diploGeometry(detail) {
  const P = [], N = [], A = [], W = [];
  const rnd = mulberry(4242);
  const tri = (a, b, c, part, reg, out, ws) => {
    let n = cross(sub(b, a), sub(c, a));
    if (out && n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) { [b, c] = [c, b]; n = mul(n, -1); }
    n = norm(n);
    const j = rnd();
    for (const v of [a, b, c]) {
      P.push(v[0], v[1], v[2]); N.push(n[0], n[1], n[2]); A.push(part, reg, j);
      W.push(...(part ? [0, 0, 0, 0] : wOf(ws || v)));
    }
  };
  const quad = (a, b, c, d, part, reg, out) => { tri(a, b, c, part, reg, out); tri(a, c, d, part, reg, out); };
  const loft = (st, S, off, part, regFn) => {
    const rings = st.map((s, i) => {
      const t = norm(sub(st[Math.min(st.length - 1, i + 1)].c, st[Math.max(0, i - 1)].c));
      const up = norm(cross(t, [1, 0, 0])), side = norm(cross(up, t));
      const r = [];
      for (let k = 0; k < S; k++) {
        const a = (k / S) * Math.PI * 2 + off;
        r.push(add(s.c, add(mul(side, Math.cos(a) * s.wx), mul(up, Math.sin(a) * s.wy))));
      }
      return { r, up, c: s.c, pt: !s.wx };
    });
    for (let i = 0; i < rings.length - 1; i++) {
      const A0 = rings[i], B0 = rings[i + 1], cm = lerp3(A0.c, B0.c, 0.5);
      for (let k = 0; k < S; k++) {
        const k1 = (k + 1) % S, a0 = A0.r[k], a1 = A0.r[k1], b0 = B0.r[k], b1 = B0.r[k1];
        const mid = mul(add(add(a0, a1), add(b0, b1)), 0.25), o = sub(mid, cm);
        const u = (o[0] * A0.up[0] + o[1] * A0.up[1] + o[2] * A0.up[2]) / (Math.hypot(...o) || 1);
        const reg = regFn(u, mid);
        if (A0.pt) tri(a0, b1, b0, part, reg, o);
        else if (B0.pt) tri(a0, a1, b0, part, reg, o);
        else quad(a0, a1, b1, b0, part, reg, o);
      }
    }
  };

  const D = detail ? 1 : 0, S = D ? 8 : 6;
  const spine = (D ? SPINE : SPINE_LITE).map(([z, y, wx, wy]) => ({ c: [0, y, z], wx, wy }));
  // regions: 0 back, 1 flank, 2 belly, 3 stripe, 4 leg, 6 eye, 7 spines, 8 mouth/nostril
  loft(spine, S, D ? Math.PI / 8 : Math.PI / 6, 0, (u, m) => {
    if (u > 0.5) return 0;
    if (u < -0.3) return 2;
    if (m[2] > 7.0 && u < 0.1) return 8;
    return 1;
  });

  // back spines: a row of small keratin points along the neck, back and tail
  const topAt = (z) => {
    for (let i = 0; i < SPINE.length - 1; i++) {
      const a = SPINE[i], b = SPINE[i + 1];
      if (z >= a[0] && z <= b[0]) { const t = (z - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t + (a[3] + (b[3] - a[3]) * t) * 0.96; }
    }
    return 3;
  };
  for (let z = -6.6; z < 5.6; z += D ? 0.42 : 0.84) {
    const y = topAt(z) - 0.02, h = 0.1 + 0.16 * Math.max(0, 1 - Math.abs(z + 1.0) / 6.5), l = D ? 0.2 : 0.38;
    const a = [0, y, z + l * 0.5], b = [0, y, z - l * 0.5], c = [0, y + h, z - l * 0.6];
    tri(a, b, c, 0, 7, [1, 0, 0], [0, y, z]); tri(a, b, c, 0, 7, [-1, 0, 0], [0, y, z]);
  }
  // eyes set high and back on the small head, a dark nostril bump on top
  for (const s of [1, -1]) {
    const x = s * 0.2, y = 5.6, z = 6.55, o = [s, 0.3, 0];
    tri([x, y + 0.06, z - 0.08], [x, y - 0.05, z - 0.06], [x + s * 0.01, y + 0.01, z + 0.08], 0, 6, o);
  }
  if (D) tri([0.07, 5.63, 6.75], [-0.07, 5.63, 6.75], [0, 5.66, 6.98], 0, 8, [0, 1, 0]);

  // pillar legs: a heavy thigh/upper arm and a straight column into the water
  LEGS.forEach((L, i) => {
    const hind = i > 1, top = add(L.hip, [0, hind ? 0.35 : 0.3, 0]);
    const ankle = lerp3(L.knee, L.foot, 0.62);
    const ls = D ? 6 : 4, off = D ? Math.PI / 6 : Math.PI / 4;
    loft([{ c: top, wx: hind ? 0.3 : 0.26, wy: hind ? 0.4 : 0.32 }, { c: L.hip, wx: hind ? 0.46 : 0.38, wy: hind ? 0.56 : 0.44 }, { c: lerp3(L.hip, L.knee, 0.5), wx: hind ? 0.42 : 0.34, wy: hind ? 0.46 : 0.36 }, { c: L.knee, wx: 0.32, wy: 0.32 }],
      ls, off, 1 + i * 2, () => 4);
    loft([{ c: L.knee, wx: 0.33, wy: 0.33 }, { c: ankle, wx: 0.28, wy: 0.28 }, { c: L.foot, wx: 0.36, wy: 0.36 }], ls, off, 2 + i * 2, () => 4);
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('aPR', new THREE.Float32BufferAttribute(A, 3));
  geo.setAttribute('aW', new THREE.Float32BufferAttribute(W, 4));
  return geo;
}

// water layer: a sun-shadow ribbon along the spine (projected in the shader), a ripple ring at each leg, one at the snout
function waterGeometry(detail) {
  const Q = [], P0 = [], P1 = [], P2 = [];
  const push = (q, a, b, c) => { Q.push(...q); P0.push(...a); P1.push(...b); P2.push(...c); };
  const sp = (detail ? SPINE : SPINE_LITE).map(([z, y, wx]) => [[0, y, z], wx]);
  for (let i = 0; i < sp.length - 1; i++) {
    for (const [j, s] of [[i, -1], [i, 1], [i + 1, 1], [i, -1], [i + 1, 1], [i + 1, -1]]) {
      push([0, s, sp[j][1], 0], sp[Math.max(0, j - 1)][0], sp[j][0], sp[Math.min(sp.length - 1, j + 1)][0]);
    }
  }
  const ring = (kind, idx, c) => {
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) push([kind, idx, u, v], c, c, c);
  };
  LEGS.forEach((L, i) => ring(1, i, [L.foot[0], SINK, (L.hip[2] + L.foot[2]) * 0.5]));
  ring(2, 0, SNOUT);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P1, 3));
  geo.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 4));
  geo.setAttribute('aP0', new THREE.Float32BufferAttribute(P0, 3));
  geo.setAttribute('aP2', new THREE.Float32BufferAttribute(P2, 3));
  return geo;
}

const v3 = (a) => `vec3(${a.map((x) => x.toFixed(3)).join(', ')})`;
const POSE = /* glsl */`
attribute vec4 dA;
attribute vec4 dB;
attribute vec4 dC;
uniform float uTime;
const vec3 NECKB = ${v3(NECKB)};
const vec3 HEADJ = ${v3(HEADJ)};
void rotX(inout vec3 p, inout vec3 n, vec3 c, float a) {
  float cs = cos(a), s = sin(a); vec3 q = p - c;
  p = c + vec3(q.x, q.y * cs - q.z * s, q.y * s + q.z * cs);
  n = vec3(n.x, n.y * cs - n.z * s, n.y * s + n.z * cs);
}
void rotY(inout vec3 p, inout vec3 n, vec3 c, float a) {
  float cs = cos(a), s = sin(a); vec3 q = p - c;
  p = c + vec3(q.x * cs + q.z * s, q.y, -q.x * s + q.z * cs);
  n = vec3(n.x * cs + n.z * s, n.y, -n.x * s + n.z * cs);
}
void rotZ(inout vec3 p, inout vec3 n, vec3 c, float a) {
  float cs = cos(a), s = sin(a); vec3 q = p - c;
  p = c + vec3(q.x * cs - q.y * s, q.x * s + q.y * cs, q.z);
  n = vec3(n.x * cs - n.y * s, n.x * s + n.y * cs, n.z);
}
vec4 wOf(vec3 p) {
  float s = clamp((p.z - NECKB.z + (p.y - NECKB.y) * 0.3) / (HEADJ.z - NECKB.z), 0.0, 1.0);
  return vec4(s * s * (3.0 - 2.0 * s) * 0.6 + s * 0.4, clamp((-1.6 - p.z) / 6.4, 0.0, 1.0), smoothstep(5.95, 6.25, p.z), 1.0 - smoothstep(1.2, 2.8, abs(p.z + 0.2)));
}
// dB: neck yaw, neck dip, head dip, cut; dC: gait phase (cycles), gait amount, tail phase, seed
void pose(inout vec3 p, inout vec3 n, float part, vec4 wt) {
  float t = uTime + dC.w * 40.0, amt = dC.y;
  if (part > 0.5) {
    float leg = floor((part - 0.5) * 0.5), seg = part - 1.0 - leg * 2.0;
    float sx = mod(leg, 2.0) < 0.5 ? 1.0 : -1.0;
    vec3 hip = leg < 1.5 ? vec3(0.72 * sx, 2.75, 1.45) : vec3(0.8 * sx, 2.9, -1.35);
    vec3 knee = leg < 1.5 ? vec3(0.74 * sx, 1.3, 1.52) : vec3(0.82 * sx, 1.4, -1.12);
    float off = leg < 0.5 ? 0.25 : leg < 1.5 ? 0.75 : leg < 2.5 ? 0.0 : 0.5, kb = leg < 1.5 ? -1.0 : 1.0;
    float a = 6.2832 * (dC.x + off);
    if (seg > 0.5) rotX(p, n, knee, max(0.0, cos(a)) * amt * 0.45 * kb);
    rotX(p, n, hip, -0.2 * sin(a) * amt);
  } else {
    rotX(p, n, HEADJ, dB.z * wt.z);
    // the whip tail: a slow travelling wave, a little wider while wading
    float tw = wt.y, tp = dC.z - tw * 2.6;
    p.x += sin(tp) * tw * tw * (1.0 + 0.4 * amt);
    p.y += tw * tw * 0.3 * sin(dC.z * 0.37 + 1.0);
    n.x -= cos(tp) * tw * 0.35;
    float br = sin(t * 0.85) * wt.w;
    p.x *= 1.0 + 0.03 * br;
    p.y += 0.035 * br * (p.y - 2.2);
    rotX(p, n, NECKB, dB.y * wt.x);
    rotY(p, n, NECKB, dB.x * wt.x);
  }
  // weight rolls from side to side while wading, a slow shift at rest
  rotZ(p, n, vec3(0.0, 1.0, 0.0), 0.022 * sin(6.2832 * dC.x) * amt + 0.006 * sin(t * 0.23));
  p.y += 0.05 * amt * cos(12.566 * dC.x);
}
vec3 toWorld(vec3 p) {
  float cy = cos(dA.z), sy = sin(dA.z);
  p *= dA.w;
  return vec3(p.x * cy + p.z * sy, p.y - ${SINK.toFixed(2)} * dA.w, -p.x * sy + p.z * cy) + vec3(dA.x, 0.0, dA.y);
}
`;

const VERT = /* glsl */`
attribute vec3 aPR;
attribute vec4 aW;
varying vec3 vCol;
varying float vCut;
varying vec3 vRest;
${shaderCommon.lightPars}
${POSE}
#include <fog_pars_vertex>
void main() {
  vec3 p = position, n = normal;
  float reg = aPR.y;
  pose(p, n, aPR.x, aW);
  vec3 w = toWorld(p);
  float cy = cos(dA.z), sy = sin(dA.z);
  n = normalize(n);
  vec3 nw = vec3(n.x * cy + n.z * sy, n.y, -n.x * sy + n.z * cy);
  float h1 = fract(dC.w * 7.31);
  vec3 back = mix(vec3(0.11, 0.124, 0.098), vec3(0.135, 0.115, 0.088), h1);
  vec3 belly = mix(vec3(0.3, 0.3, 0.22), vec3(0.34, 0.29, 0.21), h1);
  vec3 base;
  if (reg < 0.5) base = back;
  else if (reg < 1.5) base = mix(back, belly, 0.3);
  else if (reg < 2.5) base = belly;
  else if (reg < 3.5) base = back * 0.5;
  else if (reg < 4.5) base = mix(back, belly, 0.2);
  else if (reg < 6.5) base = vec3(0.03, 0.025, 0.02);
  else if (reg < 7.5) base = mix(back, vec3(0.36, 0.15, 0.08), 0.6);
  else base = back * 0.45;
  // soft dapple, darker toward the spine, mud-wet near the water
  base *= 0.9 + 0.2 * aPR.z;
  base = mix(base, vec3(0.13, 0.11, 0.08), smoothstep(1.0 * dA.w, 0.05, w.y) * 0.8);
  vec3 info = sampleInfo(w.xz);
  vec3 V = normalize(cameraPosition - w);
  float rim = pow(max(1.0 - max(dot(nw, V), 0.0), 0.0), 3.0);
  vCol = base * lightAt(nw, info) * 0.72 + rim * uRimCol * 0.3;
  vCut = dB.w * smoothstep(0.0, 1.2, w.y);
  vRest = vec3(position.z + abs(position.x) * 0.6, reg < 1.5 && aPR.x < 0.5 ? smoothstep(0.15, 0.75, normal.y) : 0.0, dC.w);
  vec4 mvPosition = viewMatrix * vec4(w, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`;

const FRAG = /* glsl */`
varying vec3 vCol;
varying float vCut;
varying vec3 vRest;
#include <fog_pars_fragment>
void main() {
  // soft dark chevron bands across the back and tail, fading down the flanks
  float z = vRest.x, band = smoothstep(0.35, 0.85, sin(z * 8.4 + vRest.z * 6.0)) * smoothstep(-6.8, -5.8, z) * (1.0 - smoothstep(2.6, 3.6, z));
  vec3 col = vCol * (1.0 - 0.32 * band * vRest.y);
  if (vCut > 0.0 && vCut * 0.9 > fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))) discard;
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`;

const WVERT = /* glsl */`
attribute vec4 aQ;
attribute vec3 aP0;
attribute vec3 aP2;
varying vec4 vQ;
varying vec3 vC;
${shaderCommon.lightPars}
${POSE}
#include <fog_pars_vertex>
vec3 posed(vec3 p) { vec3 n = vec3(0.0, 1.0, 0.0); pose(p, n, 0.0, wOf(p)); return toWorld(p); }
vec2 ground(vec3 p) {
  vec3 L = normalize(vec3(uSunDir.x, max(uSunDir.y, 0.25), uSunDir.z));
  return p.xz - L.xz * p.y / L.y;
}
// vQ: kind (0 shadow, 1 ring), u, v, strength
void main() {
  vec3 w;
  vC = vec3(0.0);
  if (aQ.x < 0.5) {
    vec2 g0 = ground(posed(aP0)), g1 = ground(posed(position)), g2 = ground(posed(aP2));
    vec2 d = normalize(g2 - g0 + vec2(1e-4, 0.0));
    vec2 g = g1 + vec2(-d.y, d.x) * aQ.y * aQ.z * dA.w * 1.15;
    w = vec3(g.x, 0.03, g.y);
    vQ = vec4(0.0, aQ.y, 0.0, smoothstep(0.15, 0.6, uSunDir.y + 0.2) * (1.0 - dB.w));
  } else {
    vec3 c = position, n = vec3(0.0, 1.0, 0.0);
    float R = 1.7, k = 1.0;
    if (aQ.x < 1.5) { pose(c, n, 1.0 + aQ.y * 2.0, vec4(0.0)); c = toWorld(c); }
    else { c = posed(c); R = 1.3; k = smoothstep(0.9, 0.15, c.y); }
    w = vec3(c.x + aQ.z * R * dA.w, 0.045 + aQ.y * 0.004, c.z + aQ.w * R * dA.w);
    vC = (uSkyCol * 1.1 + uSunCol * max(uSunDir.y, 0.0) * 0.5) * vec3(0.85, 0.92, 0.8);
    vQ = vec4(1.0 + fract(aQ.y * 0.37 + dC.w), aQ.z, aQ.w, k);
  }
  vec4 mvPosition = viewMatrix * vec4(w, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`;

const WFRAG = /* glsl */`
uniform float uTime;
varying vec4 vQ;
varying vec3 vC;
#include <fog_pars_fragment>
void main() {
  float a;
  vec3 col;
  if (vQ.x < 0.5) {
    a = (1.0 - smoothstep(0.35, 1.0, abs(vQ.y))) * 0.32 * vQ.w;
    col = vec3(0.02, 0.03, 0.02);
  } else {
    float r = length(vQ.yz);
    if (r > 1.0) discard;
    float f = fract(r * 3.2 - uTime * 0.32 + vQ.x * 7.0);
    float ringL = smoothstep(0.0, 0.12, f) * (1.0 - smoothstep(0.18, 0.42, f));
    a = (ringL * pow(1.0 - r, 1.3) * 0.32 + (1.0 - smoothstep(0.17, 0.27, r)) * 0.22) * vQ.w;
    col = vC;
  }
  if (a < 0.004) discard;
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`;

// ---------------- pose in JS (the snout, for the drinking ripple and the browse aim) ----------------
function rx(p, c, a) { const cs = Math.cos(a), s = Math.sin(a), y = p[1] - c[1], z = p[2] - c[2]; return [p[0], c[1] + y * cs - z * s, c[2] + y * s + z * cs]; }
function ry(p, c, a) { const cs = Math.cos(a), s = Math.sin(a), x = p[0] - c[0], z = p[2] - c[2]; return [c[0] + x * cs + z * s, p[1], c[2] - x * s + z * cs]; }
const snoutAt = (yaw, dip, head) => ry(rx(rx(SNOUT, HEADJ, head), NECKB, dip), NECKB, yaw);
// neck dip that puts the snout at the water while the head points down
const HEAD_DRINK = 0.75;
const DIP_DRINK = (() => { let lo = 0, hi = 1.6; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (snoutAt(0, m, HEAD_DRINK)[1] > SINK + 0.05) lo = m; else hi = m; } return lo; })();
const E0 = Math.atan2(HEADJ[1] - NECKB[1], HEADJ[2] - NECKB[2]);

// ---------------- placement: 2-4 per map, seeded from the map seed, fully inside the larger swamps ----------------
const BODY = [], TAIL = [], NECK = [], FEET = LEGS.map((L) => [L.foot[0], L.foot[2]]);
for (let z = -2.6; z <= 2.5; z += 0.85) for (const x of [-1.25, 0, 1.25]) BODY.push([x, z]);
for (const L of LEGS) BODY.push([L.foot[0] * 1.5, L.foot[2]]);
for (let z = -3.2; z >= -8.0; z -= 0.8) { const s = Math.min(1, (-1.6 - z) / 6.4), sw = s * s * 1.4; TAIL.push([sw, z], [-sw, z]); }
for (let k = 1; k <= 5; k++) { const t = k / 5; NECK.push([0, NECKB[2] + (SNOUT[2] - NECKB[2]) * t, NECKB[1] + (SNOUT[1] - NECKB[1]) * t]); }

export function placeDiplos(life, seed, lite) {
  const rnd = mulberry((seed | 0) * 131 + 71);
  const inW = life.inWater, CAMD = [Math.sin(0.55), Math.cos(0.55)];
  const cands = [];
  for (let si = 0; si < life.swamps.length; si++) {
    const sw = life.swamps[si];
    if (sw.side || Math.min(sw.whw, sw.whd) < 9.5) continue;
    const spot = life.wading.find((w) => w.sw === si) || { x: sw.wx, z: sw.wz };
    const s = 0.88 + rnd() * 0.12;
    const trees = (life.trees || []).filter((t) => Math.abs(t.x - sw.x) < sw.hw + 9 && Math.abs(t.z - sw.z) < sw.hd + 9);
    let best = null;
    for (let oi = 0; oi < 25; oi++) {
      const ox = ((oi % 5) - 2) * 1.6, oz = (Math.floor(oi / 5) - 2) * 1.6;
      for (let yi = 0; yi < 24; yi++) {
        const yaw = yi / 24 * Math.PI * 2, cy = Math.cos(yaw), sy = Math.sin(yaw);
        const X = (x, z, o) => [spot.x + ox + (x * cy + (z + o) * sy) * s, spot.z + oz + (-x * sy + (z + o) * cy) * s];
        // no trunk or low crown through the body or tail; a tall crown overhead only costs score
        const clear = (p, k, r) => trees.every((t) => t.h < 1.5 || Math.hypot(t.x - p[0], t.z - p[1]) > (t.h < 6 ? t.cr * k : 0) + r);
        const fits = (o) => BODY.every(([x, z]) => { const p = X(x, z, o); return inW(sw, p[0], p[1], 0.5) && clear(p, 0.75, 1.0); })
          && TAIL.every(([x, z]) => { const p = X(x, z, o); return inW(sw, p[0], p[1], 0.1) && clear(p, 0.5, 0.7); })
          && NECK.every(([x, z, y]) => { const p = X(x, z, o); return trees.every((t) => t.h < y * s || t.kind === 'treefern' || Math.hypot(t.x - p[0], t.z - p[1]) > t.cr * 0.55 + 0.4); });
        if (!fits(0)) continue;
        let wade = 0;
        for (const A of [3.5, 2.5, 1.5]) if (fits(A / s)) { wade = A; break; }
        // a tree fern within reach of the head is something to browse
        let fern = null;
        const nb = X(0, NECKB[2], 0);
        for (const t of trees) {
          if (t.kind !== 'treefern' && t.kind !== 'cycad') continue;
          const dx = t.x - nb[0], dz = t.z - nb[1], d = Math.hypot(dx, dz), la = Math.atan2(dx * cy - dz * sy, dx * sy + dz * cy);
          if (d > 3.2 * s && d < 6.5 * s && Math.abs(la) < 0.85) { fern = t; break; }
        }
        let shade = 0;
        for (const [x, z] of BODY.concat(TAIL)) { const p = X(x, z, 0); for (const t of trees) if (t.h > 2 && Math.hypot(t.x - p[0], t.z - p[1]) < t.cr + 0.4) shade++; }
        const score = -shade * 0.25 + 2 * (1 - Math.abs(CAMD[0] * sy + CAMD[1] * cy)) + wade * 0.5 + (fern ? 1.5 : 0) - Math.hypot(ox, oz) * 0.15 + rnd() * 0.3;
        if (!best || score > best.score) best = { x: spot.x + ox, z: spot.z + oz, yaw, s, wade, fern, score, sw: si };
      }
    }
    if (best) cands.push(best);
  }
  // the swamp nearest the plaza first (the menu backdrop orbits the middle), the rest in seeded random order
  cands.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
  for (let i = cands.length - 1; i > 1; i--) { const j = 1 + Math.floor(rnd() * i); [cands[i], cands[j]] = [cands[j], cands[i]]; }
  let n = 2 + (rnd() < 0.55 ? 1 : 0) + (rnd() < 0.3 ? 1 : 0);
  if (lite) n = Math.min(n, 2);
  const out = cands.slice(0, n);
  for (const d of out) {
    d.seed = rnd();
    const sw = life.swamps[d.sw];
    d.blds = (life.blds || []).map((b, i) => (b.x1 > sw.x - sw.hw && b.x0 < sw.x + sw.hw && b.z1 > sw.z - sw.hd && b.z0 < sw.z + sw.hd ? i : -1)).filter((i) => i >= 0);
    for (const i of d.blds) life.blds[i].top = Math.max(life.blds[i].top, DIPLO_TOP * d.s);
    // no leg through a lily pad, rock or log anywhere along the wade: those props are dropped (plains hideProps)
    const cy = Math.cos(d.yaw), sy = Math.sin(d.yaw);
    for (let f = 0; f <= 1; f += 0.125) for (const [x, z] of FEET) {
      const px = d.x + (x * cy + (z + d.wade * f / d.s) * sy) * d.s, pz = d.z + (-x * sy + (z + d.wade * f / d.s) * cy) * d.s;
      for (const q of sw.props || []) if (Math.hypot(q.x - px, q.z - pz) < q.r + 0.55) q.hide = true;
    }
  }
  return out;
}

// ---------------- the meshes ----------------
const ACTS = ['look', 'drink', 'browse', 'wade'];
export function createDiplos(list, shared, detail = 1, opts = {}) {
  const n = Math.max(1, list.length);
  const body = diploGeometry(detail), wgeo = waterGeometry(detail);
  const dA = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), dB = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), dC = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
  for (const a of [dA, dB, dC]) a.setUsage(THREE.DynamicDrawUsage);
  const inst = (src) => {
    const g = new THREE.InstancedBufferGeometry();
    for (const k of Object.keys(src.attributes)) g.setAttribute(k, src.getAttribute(k));
    g.setAttribute('dA', dA); g.setAttribute('dB', dB); g.setAttribute('dC', dC);
    g.instanceCount = list.length;
    return g;
  };
  const g = inst(body), wg = inst(wgeo);
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, fog: true, uniforms: { ...fogUniforms(), ...shared } });
  const wmat = new THREE.ShaderMaterial({ vertexShader: WVERT, fragmentShader: WFRAG, fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...fogUniforms(), ...shared } });
  const mesh = new THREE.Mesh(g, mat), water = new THREE.Mesh(wg, wmat);
  mesh.frustumCulled = water.frustumCulled = false;
  water.renderOrder = 2;
  const S = list.map((d, i) => {
    const r = mulberry(Math.floor(d.seed * 1e9) + 7);
    const act = opts.act || ACTS[Math.floor(r() * 3)];
    return { d, r, act, t: 0, dur: 4 + r() * 8, off: d.wade * r(), goal: 0, ph: 0, amt: 0, yaw: 0, dip: 0, head: 0, tail: r() * 6, i };
  });
  const ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  let time = 0;
  const api = {
    mesh, water, list,
    tris: body.getAttribute('position').count / 3,
    waterTris: wgeo.getAttribute('position').count / 3,
    update(dt, blds) {
      time += dt;
      for (const s of S) {
        const d = s.d;
        s.t = opts.act ? Math.min(s.t + dt, 1) : s.t + dt;
        if (s.t > s.dur && !opts.act) {
          const opts2 = d.wade > 0 ? ['look', 'drink', 'browse', 'wade', 'wade'] : ['look', 'drink', 'browse'];
          let a = opts2[Math.floor(s.r() * opts2.length)];
          if (a === 'browse' && !d.fern) a = 'drink';
          if (a === s.act && a !== 'wade') a = 'look';
          s.act = a; s.t = 0; s.dur = a === 'look' ? 6 + s.r() * 6 : 9 + s.r() * 7;
          if (a === 'wade') s.goal = s.off > d.wade * 0.5 ? 0 : d.wade;
        }
        if (opts.act === 'wade' && Math.abs(s.goal - s.off) < 0.05) s.goal = s.goal > 0 ? 0 : d.wade || 2;
        // wading: a slow walk along the body axis toward the goal, legs stepping with the distance covered
        let v = 0;
        if (s.act === 'wade') {
          const gap = s.goal - s.off;
          v = Math.sign(gap) * Math.min(0.42, Math.abs(gap) * 0.5);
          if (Math.abs(gap) < 0.02) { v = 0; if (!opts.act) s.t = Math.max(s.t, s.dur - 1); }
        }
        const step = v * dt;
        s.off += step;
        s.ph += step / (4 * 2.9 * Math.sin(0.2) * d.s);
        s.amt = ease(s.amt, Math.min(1, Math.abs(v) / 0.25), 3, dt);
        s.tail += dt * (0.55 + 0.6 * s.amt);
        const cy = Math.cos(d.yaw), sy = Math.sin(d.yaw), x = d.x + sy * s.off, z = d.z + cy * s.off;
        let ty = 0.3 * Math.sin(time * 0.11 + d.seed * 9) + 0.12 * Math.sin(time * 0.37 + d.seed * 3), td = -0.08 + 0.06 * Math.sin(time * 0.2 + d.seed * 5), th = 0.05;
        if (s.act === 'drink' && s.t > 0.5 && s.t < s.dur - 2.5) { ty = 0.12 * Math.sin(d.seed * 20); td = DIP_DRINK + 0.04 * Math.max(0, Math.sin(time * 1.3)); th = HEAD_DRINK; }
        if (s.act === 'browse' && d.fern && s.t < s.dur - 2) {
          const bx = x + sy * NECKB[2] * d.s, bz = z + cy * NECKB[2] * d.s, dx = d.fern.x - bx, dz = d.fern.z - bz;
          ty = Math.max(-0.8, Math.min(0.8, Math.atan2(dx * cy - dz * sy, dx * sy + dz * cy)));
          const want = Math.atan2(Math.max(1.2, d.fern.h * 0.9) - (NECKB[1] - SINK) * d.s, Math.max(1, Math.hypot(dx, dz) - 0.8));
          td = Math.max(-0.35, Math.min(1.1, E0 - want)) + 0.06 * Math.sin(time * 2.6);
          th = 0.25 + 0.15 * Math.sin(time * 2.6 + 1);
        }
        if (s.act === 'wade') { td = 0.05; th = 0.1; ty *= 0.4; }
        s.yaw = ease(s.yaw, ty, 0.45, dt); s.dip = ease(s.dip, td, 0.4, dt); s.head = ease(s.head, th, 0.6, dt);
        let cut = 0;
        if (blds) for (const i of d.blds) { const c = blds[i].cut; cut = Math.max(cut, c * c * (3 - 2 * c)); }
        const o = s.i * 4;
        dA.array.set([x, z, d.yaw, d.s], o);
        dB.array.set([s.yaw, s.dip, s.head, cut], o);
        dC.array.set([s.ph, s.amt, s.tail, d.seed], o);
        s.snout = snoutAt(s.yaw, s.dip, s.head);
      }
      dA.needsUpdate = dB.needsUpdate = dC.needsUpdate = true;
    },
    dispose() { body.dispose(); wgeo.dispose(); g.dispose(); wg.dispose(); mat.dispose(); wmat.dispose(); },
  };
  api.update(0);
  return api;
}
