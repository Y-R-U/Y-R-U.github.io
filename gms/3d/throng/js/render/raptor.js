import * as THREE from 'three';
import { shaderCommon, fogUniforms } from './shared.js';

// Dino Plains figures (D24): a low-poly velociraptor drawn from the people's instance buffer (same STRIDE layout),
// a drop-in for createFish. Forward is +z. All motion is in the vertex shader; the legs are a three-joint chain.
// aPR: part (0 axial: body, tail, neck, head; 1/2 arm L/R; 3-5 leg L thigh/shin/foot; 6-8 leg R),
// region (0 back, 1 belly, 2 feather, 3 pupil, 4 claw/brow, 5 white, 6 mouth, 7 stripe, 8 shin, 9 snout mask, 10 eye).
// near-grey on purpose: the shader turns low-saturation colours into the wild sand/grey-brown look
export const RAPTOR_NEUTRALS = [0x9c958c, 0x8e8984, 0xa39c90, 0x86807a, 0x96928a, 0xa0968a, 0x8a8680, 0x9a9690];

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function raptorGeometry(detail) {
  const P = [], N = [], A = [];
  const tri = (a, b, c, part, reg, out) => {
    let n = cross(sub(b, a), sub(c, a));
    if (out && n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) { [b, c] = [c, b]; n = mul(n, -1); }
    n = norm(n);
    for (const v of [a, b, c]) { P.push(v[0], v[1], v[2]); N.push(n[0], n[1], n[2]); A.push(part, reg); }
  };
  const quad = (a, b, c, d, part, reg, out) => { tri(a, b, c, part, reg, out); tri(a, c, d, part, reg, out); };
  const both = (a, b, c, part, reg) => { const n = cross(sub(b, a), sub(c, a)); tri(a, b, c, part, reg, n); tri(a, b, c, part, reg, mul(n, -1)); };
  // flat leaf (feather): a diamond from a to b, widest at `at`, spread along w
  const leaf = (a, b, w, part, reg, at = 0.45) => {
    const m = lerp3(a, b, at), l = add(m, w), r = sub(m, w);
    both(a, l, b, part, reg); both(a, b, r, part, reg);
  };
  // one-sided leaf facing `up`, for feathers only ever seen from above
  const leaf1 = (a, b, w, part, reg, up, at = 0.45) => {
    const m = lerp3(a, b, at);
    tri(a, add(m, w), b, part, reg, up); tri(a, b, sub(m, w), part, reg, up);
  };

  // loft along stations {c, wx, wy}; a station with wx = 0 is a point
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
      const A0 = rings[i], B0 = rings[i + 1];
      const cm = lerp3(A0.c, B0.c, 0.5);
      for (let k = 0; k < S; k++) {
        const k1 = (k + 1) % S;
        const a0 = A0.r[k], a1 = A0.r[k1], b0 = B0.r[k], b1 = B0.r[k1];
        const mid = mul(add(add(a0, a1), add(b0, b1)), 0.25);
        const o = sub(mid, cm);
        const u = (o[0] * A0.up[0] + o[1] * A0.up[1] + o[2] * A0.up[2]) / (Math.hypot(...o) || 1);
        const reg = regFn(i, u, mid);
        if (A0.pt) tri(a0, b1, b0, part, reg, o);
        else if (B0.pt) tri(a0, a1, b0, part, reg, o);
        else quad(a0, a1, b1, b0, part, reg, o);
      }
    }
    return rings;
  };

  // detail -1 (far LOD): the lite body with fewer stations, no face details, flat shins and feet
  const D = detail > 0 ? 1 : 0, F = detail < 0;
  const S = D ? 5 : 4, OFF = D ? Math.PI / 2 - Math.PI / 5 : Math.PI / 4;
  // tail tip → snout. From above: thin tail, wide hips and shoulders, a narrow neck, then a big head
  const spine = D ? [
    { c: [0, 0.6, -0.78], wx: 0, wy: 0 },
    { c: [0, 0.55, -0.45], wx: 0.06, wy: 0.05 },
    { c: [0, 0.5, -0.18], wx: 0.15, wy: 0.12 },
    { c: [0, 0.49, 0.03], wx: 0.21, wy: 0.15 },
    { c: [0, 0.53, 0.2], wx: 0.18, wy: 0.135 },
    { c: [0, 0.63, 0.3], wx: 0.085, wy: 0.085 },
    { c: [0, 0.73, 0.35], wx: 0.08, wy: 0.08 },
    { c: [0, 0.8, 0.42], wx: 0.14, wy: 0.11 },
    { c: [0, 0.8, 0.56], wx: 0.12, wy: 0.085 },
    { c: [0, 0.77, 0.69], wx: 0.07, wy: 0.055 },
    { c: [0, 0.76, 0.75], wx: 0, wy: 0 },
  ] : F ? [
    { c: [0, 0.6, -0.78], wx: 0, wy: 0 },
    { c: [0, 0.53, -0.4], wx: 0.07, wy: 0.06 },
    { c: [0, 0.49, 0.0], wx: 0.21, wy: 0.15 },
    { c: [0, 0.55, 0.22], wx: 0.17, wy: 0.13 },
    { c: [0, 0.7, 0.33], wx: 0.085, wy: 0.085 },
    { c: [0, 0.8, 0.46], wx: 0.14, wy: 0.11 },
    { c: [0, 0.76, 0.75], wx: 0, wy: 0 },
  ] : [
    { c: [0, 0.6, -0.78], wx: 0, wy: 0 },
    { c: [0, 0.53, -0.4], wx: 0.07, wy: 0.06 },
    { c: [0, 0.49, 0.0], wx: 0.21, wy: 0.15 },
    { c: [0, 0.55, 0.22], wx: 0.17, wy: 0.13 },
    { c: [0, 0.7, 0.33], wx: 0.085, wy: 0.085 },
    { c: [0, 0.8, 0.44], wx: 0.14, wy: 0.11 },
    { c: [0, 0.77, 0.68], wx: 0.07, wy: 0.055 },
    { c: [0, 0.76, 0.75], wx: 0, wy: 0 },
  ];
  loft(spine, S, OFF, 0, (i, u, m) => {
    if (F && u < 0.2) return m[2] > 0.5 ? 9 : 0;
    if (u > 0.2) return m[2] > 0.57 ? 9 : 0;
    if (u < -0.35) return m[2] > 0.5 ? 6 : m[2] < -0.4 ? 8 : 1;
    return m[2] > 0.57 ? 9 : m[2] < -0.3 || m[2] > 0.36 ? 0 : 1;
  });

  // stripes: dark chevrons across the hips and tail
  const backY = (z) => {
    for (let i = 0; i < spine.length - 1; i++) {
      const a = spine[i], b = spine[i + 1];
      if (z >= a.c[2] && z <= b.c[2]) {
        const t = (z - a.c[2]) / (b.c[2] - a.c[2]);
        const wy = a.wy + (b.wy - a.wy) * t, wx = a.wx + (b.wx - a.wx) * t;
        return [a.c[1] + (b.c[1] - a.c[1]) * t + wy * (D ? 0.809 : 0.707) + 0.006, wx * (D ? 0.588 : 0.707)];
      }
    }
    return [0.5, 0.05];
  };
  for (const z of D ? [-0.5, -0.3, -0.1] : F ? [-0.3] : [-0.42, -0.14]) {
    const [y0, hw] = backY(z), [y1] = backY(z - 0.07);
    const w = hw * 1.5;
    tri([-w, y0, z], [w, y0, z], [0, y1, z - 0.08], 0, 7, [0, 1, 0]);
  }

  // a short tuft at the tail tip and a swept-back crest
  leaf1([0, 0.59, -0.66], [0, 0.62, -0.9], [0.05, 0.01, 0], 0, 2, [0, 1, 0]);
  if (F) leaf1([0, 0.9, 0.48], [0, 0.99, 0.3], [0.045, 0, 0], 0, 2, [0, 1, 0]);
  else leaf([0, 0.9, 0.48], [0, 0.99, 0.3], [0.045, 0, 0], 0, 2);

  // eyes set high on the head (bright, with a pupil and a dark brow) so they show from above
  if (!F) for (const s of [1, -1]) {
    const x = s * 0.1, y = 0.875, z = 0.5, o = [s * 0.55, 0.85, 0];
    tri([x, y, z - 0.04], [x + s * 0.035, y - 0.03, z], [x, y + 0.004, z + 0.045], 0, 10, o);
    tri([x + s * 0.012, y - 0.006, z - 0.012], [x + s * 0.03, y - 0.024, z + 0.006], [x + s * 0.01, y - 0.002, z + 0.02], 0, 3, o);
    if (D) tri([x - s * 0.03, y + 0.02, z - 0.06], [x + s * 0.02, y + 0.005, z - 0.03], [x - s * 0.01, y + 0.01, z + 0.05], 0, 9, [s * 0.2, 1, 0]);
  }
  if (!F) {
    const j0 = [0, 0.74, 0.45], jl = [0.075, 0.72, 0.5], jr = [-0.075, 0.72, 0.5], jt = [0, 0.72, 0.71];
    tri(j0, jl, jt, 0, 1, [0.5, -1, 0]); tri(j0, jr, jt, 0, 1, [-0.5, -1, 0]);
    tri(jl, jr, jt, 0, 6, [0, 1, 0]);
    if (D) for (const s of [1, -1]) tri([s * 0.06, 0.755, 0.58], [s * 0.05, 0.755, 0.63], [s * 0.058, 0.725, 0.6], 0, 5, [s, 0, 0]);
  }

  // small arms tucked against the chest
  if (D) for (const s of [1, -1]) tri([s * 0.16, 0.52, 0.22], [s * 0.17, 0.38, 0.32], [s * 0.18, 0.45, 0.14], s > 0 ? 1 : 2, 2, [s, 0, 0]);

  // digitigrade legs set wide: a heavy thigh that bulges past the body from above, a thin shin, a long foot, the sickle claw
  for (const s of [1, -1]) {
    const pb = s > 0 ? 3 : 6, x = s * 0.17;
    const hip = [x, 0.5, -0.03], knee = [x * 1.15, 0.29, 0.09], ankle = [x * 1.18, 0.13, -0.06], ball = [x * 1.22, 0.03, 0.02];
    loft([{ c: hip, wx: 0.11, wy: 0.12 }, { c: knee, wx: 0.05, wy: 0.05 }], D ? 4 : 3, Math.PI / 4, pb, () => 0);
    if (F) {
      quad(add(knee, [0, 0, 0.04]), add(knee, [0, 0, -0.04]), add(ankle, [0, 0, -0.03]), add(ankle, [0, 0, 0.03]), pb + 1, 8, [s, 0.4, 0]);
      tri(add(ankle, [0, 0, -0.03]), add(ankle, [0, 0, 0.03]), ball, pb + 2, 8, [s, 0.4, 0]);
    } else {
      loft([{ c: knee, wx: 0.045, wy: 0.045 }, { c: ankle, wx: 0.03, wy: 0.03 }], 3, Math.PI / 2, pb + 1, () => 8);
      loft([{ c: ankle, wx: 0.03, wy: 0.03 }, { c: ball, wx: 0.022, wy: 0.022 }], 3, Math.PI / 2, pb + 2, () => 8);
    }
    tri([ball[0] - 0.04, 0.005, ball[2]], [ball[0] + 0.04, 0.005, ball[2]], [ball[0] + s * 0.02, 0.0, ball[2] + 0.13], pb + 2, 4, [0, 1, 0]);
    if (D) tri([ball[0], 0.03, ball[2] + 0.01], [ball[0], 0.1, ball[2] + 0.06], [ball[0], 0.05, ball[2] + 0.08], pb + 2, 4, [s, 0, 0]);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('aPR', new THREE.Float32BufferAttribute(A, 2));
  return geo;
}

const VERT = /* glsl */`
attribute vec2 aPR;
attribute vec4 iA;
attribute vec4 iB;
attribute vec4 iC;
uniform float uTime;
uniform float uFigScale;
uniform float uDim;
varying vec3 vCol;
${shaderCommon.lightPars}
#include <fog_pars_vertex>

void rotX(inout vec3 p, inout vec3 n, vec3 c, float a) {
  float cs = cos(a), s = sin(a);
  vec3 q = p - c;
  p = c + vec3(q.x, q.y * cs - q.z * s, q.y * s + q.z * cs);
  n = vec3(n.x, n.y * cs - n.z * s, n.y * s + n.z * cs);
}
void rotY(inout vec3 p, inout vec3 n, vec3 c, float a) {
  float cs = cos(a), s = sin(a);
  vec3 q = p - c;
  p = c + vec3(q.x * cs + q.z * s, q.y, -q.x * s + q.z * cs);
  n = vec3(n.x * cs + n.z * s, n.y, -n.x * s + n.z * cs);
}

void main() {
  float part = aPR.x, reg = aPR.y;
  float hz = step(1.5, iB.y);
  float g = clamp(iB.y - 2.0 * hz, 0.0, 1.0), ph = iB.x * 1.25, look = fract(iB.z), hat = floor(iB.z), flash = iB.w;
  float idle = 1.0 - g;
  vec3 p = position;
  vec3 n = normal;
  bool hf = hat > 0.5;
  bool feather = reg > 1.5 && reg < 2.5;
  // feather tips (crest, ruff, tail fan) shade darker
  float tip = feather && part < 0.5 ? max(smoothstep(0.92, 0.99, p.y) * step(0.2, p.z), smoothstep(-0.72, -0.9, p.z)) : 0.0;
  // locker hats: a taller crest, a bigger tail tuft and the back stripes carry the hat colour
  if (hf && feather && part < 0.5) {
    if (p.z > 0.2 && p.y > 0.8) { p.y = 0.88 + (p.y - 0.88) * 2.2; p.z = 0.45 + (p.z - 0.45) * 1.5; p.x *= 1.6; }
    else if (p.z < -0.6) { p.z = -0.66 + (p.z + 0.66) * 1.4; p.x *= 1.6; }
  }
  float t = uTime + look * 50.0;

  // legs: hip swing, knee flex on the swing phase, foot follows; L and R half a cycle apart
  if (part > 2.5) {
    float side = part < 5.5 ? 1.0 : -1.0, seg = part - (side > 0.0 ? 3.0 : 6.0);
    float pl = ph + (side > 0.0 ? 0.0 : 3.14159);
    float sw = sin(pl), cw = cos(pl);
    float hipA = -sw * 0.85 * g;
    float kneeA = max(0.0, cw) * 0.95 * g + 0.04 * idle;
    float footA = -kneeA * 0.9 + max(0.0, -cw) * 0.35 * g * sw;
    float x = side * 0.12;
    if (seg > 1.5) rotX(p, n, vec3(x, 0.13, -0.06), footA);
    if (seg > 0.5) rotX(p, n, vec3(x, 0.29, 0.09), kneeA);
    rotX(p, n, vec3(x, 0.5, -0.03), hipA);
    // the swinging foot arcs out past the hips, so the stride shows from above
    if (seg > 0.5) p.x += side * 0.09 * g * max(0.0, cw) * smoothstep(0.3, 0.05, position.y);
  }
  // arms tucked, a small pump while running
  if (part > 0.5 && part < 2.5) rotX(p, n, vec3(0.0, 0.52, 0.25), sin(ph + (part < 1.5 ? 0.0 : 3.14)) * 0.25 * g - 0.1 * g);

  float bob = (abs(cos(ph)) - 0.5) * 0.06 * g;
  float breath = sin(uTime * 2.4 + look * 37.0) * idle;
  if (part < 0.5) {
    // tail: stiff, swings opposite the stride and drifts slowly at rest
    float tw = smoothstep(-0.15, -1.0, p.z);
    float swing = sin(ph + 1.2 - p.z * 1.4) * 0.07 * g + sin(t * 1.1) * 0.05 * idle;
    p.x += swing * tw * tw * 1.6;
    n.x -= cos(ph + 1.2 - p.z * 1.4) * 0.1 * g * tw;
    p.y += sin(ph * 2.0 + 0.6) * 0.025 * g * tw;
    // breathing on the chest
    float ch = smoothstep(-0.2, 0.05, p.z) * (1.0 - smoothstep(0.25, 0.32, p.z));
    p.x *= 1.0 + breath * 0.035 * ch;
    p.y += breath * 0.008 * ch;
    // neck and head: quick bird-like head turns at rest, held steady (counter-bob) when running
    float nw = smoothstep(0.24, 0.42, p.z + (p.y - 0.55) * 0.6);
    float turn = idle * (0.6 * clamp(sin(t * 0.45) * 3.0, -1.0, 1.0) + 0.12 * sin(t * 1.9)) + g * 0.05 * sin(ph);
    float nod = idle * 0.08 * clamp(sin(t * 0.31 + 2.0) * 3.0, -1.0, 1.0) - 0.12 * g - 0.22 * hz;
    vec3 n0 = vec3(0.0, 0.56, 0.28);
    vec3 pp = p, nn = n;
    rotX(pp, nn, n0, -nod);
    rotY(pp, nn, n0, turn);
    p = mix(p, pp, nw); n = mix(n, nn, nw);
    p.y -= bob * 0.7 * nw;
    // jaw snaps open now and then; wide open in a horde
    if (reg > 5.5 && reg < 6.5 || (reg > 0.5 && reg < 1.5 && p.z > 0.45 && p.y < 0.76)) {
      float open = max(hz, idle * step(0.93, fract(t * 0.13))) * 0.2;
      p.y -= open * (p.z - 0.45);
    }
  }
  // whole body: forward lean when running, the run bob
  rotX(p, n, vec3(0.0, 0.5, 0.0), 0.08 * g + 0.1 * hz);
  p.y += bob;

  float sc = iC.w * 1.4 * uFigScale;
  float cy = cos(iA.w), sy = sin(iA.w);
  p *= sc;
  vec3 w = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy) + iA.xyz;
  n = normalize(n);
  vec3 nw3 = vec3(n.x * cy + n.z * sy, n.y, -n.x * sy + n.z * cy);

  vec3 team = iC.rgb;
  float lum = dot(team, vec3(0.3, 0.55, 0.15));
  float sat = clamp((max(team.r, max(team.g, team.b)) - min(team.r, min(team.g, team.b))) * 2.5, 0.0, 1.0);
  float wild = 1.0 - smoothstep(0.3, 0.6, sat);
  float h1 = fract(look * 7.13), h2 = fract(look * 13.7);
  // wild raptors: dull sand to grey-brown whatever the theme's neutral palette, keeping the pull toward a crowd's colour
  vec3 wcol = mix(vec3(0.4, 0.29, 0.17), vec3(0.3, 0.27, 0.22), h1) * (0.72 + 0.3 * h2) + (team - lum) * 0.8;
  int hi = int(clamp(hat, 1.0, 11.0)) - 1;
  vec3 HC[11] = vec3[11](vec3(1.0), vec3(0.03), vec3(1.0, 0.3, 0.55), vec3(1.0, 0.7, 0.1), vec3(1.0), vec3(0.8, 0.48, 0.2),
    vec3(1.0, 0.86, 0.05), vec3(1.0, 0.12, 0.08), vec3(1.0), vec3(0.62, 0.3, 1.0), vec3(1.0, 0.95, 0.62));
  vec3 accent = HC[hi];
  if (hi == 4) accent = 0.55 + 0.45 * cos(6.283 * (p.z * 1.2 + uTime * 0.4 + look + vec3(0.0, 0.33, 0.67)));

  vec3 back = mix(mix(team, team * team * 1.4, 0.25), wcol, wild);
  vec3 base;
  if (reg < 0.5) base = back;
  else if (reg < 1.5) base = mix(back, vec3(0.98, 0.94, 0.84), mix(0.55, 0.35, wild));
  else if (reg < 2.5) base = hf ? mix(accent, hi == 1 ? vec3(1.0) : accent * 0.6, tip) : mix(mix(team * 0.9, team * team * 0.5, tip), wcol * mix(0.62, 0.35, tip), wild);
  else if (reg < 3.5) base = vec3(0.015);
  else if (reg < 4.5) base = vec3(0.13, 0.11, 0.1);
  else if (reg < 5.5) base = vec3(0.96, 0.94, 0.86);
  else if (reg < 6.5) base = vec3(0.55, 0.08, 0.1);
  else if (reg < 7.5) base = hf ? accent : mix(team * 0.28 + vec3(0.04, 0.02, 0.03), wcol * 0.4, wild);
  else if (reg < 8.5) base = mix(back * 0.62 + 0.06, wcol * 0.7, wild);
  else if (reg < 9.5) base = mix(team * 0.16 + vec3(0.035, 0.03, 0.03), wcol * 0.38, wild);
  else base = vec3(1.0, 0.82, 0.22);
  float hk = hf && (feather || reg > 6.5 && reg < 7.5) ? 1.0 : 0.0;

  vec3 info = sampleInfo(iA.xz);
  vec3 V = normalize(cameraPosition - w);
  vec3 light = lightAt(nw3, info);
  float rim = pow(max(1.0 - max(dot(nw3, V), 0.0), 0.0), 3.0);
  vec3 col = base * light * 0.7 + rim * uRimCol * 0.3;
  // team glow on the back, feathers and stripes so a pack reads as one colour block from above
  float tg = reg < 0.5 || feather ? 1.0 : reg < 1.5 ? 0.45 : 0.0;
  col += (team * mix(0.06, 0.3, sat) * (1.0 + 0.6 * max(nw3.y, 0.0)) + rim * team * 0.5 * sat) * tg * (1.0 - hk) * (1.0 - wild);
  col += wcol * 0.14 * tg * wild;
  col += hk * (accent * 0.42 + rim * accent * 0.4);
  // the strong sun pushes reds toward orange through the tone curve: lift saturation on team areas only
  float sb = 0.4 * tg * (1.0 - wild) * (1.0 - hk) * sat;
  col = max(mix(vec3(dot(col, vec3(0.2126, 0.7152, 0.0722))), col, 1.0 + sb), 0.0);
  col *= uDim;
  col = mix(col, safeTint(col, iA.xz), 0.18);
  col += flash * vec3(1.0, 0.95, 0.85) * 1.6;
  vCol = col;
  vec4 mvPosition = viewMatrix * vec4(w, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`;

const FRAG = /* glsl */`
varying vec3 vCol;
#include <fog_pars_fragment>
void main() {
  gl_FragColor = vec4(vCol, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`;

// setLod(true) swaps to the far geometry (same shader and instance data), for a pulled-out camera
export function createRaptors(people, shared, detail = 1) {
  const geos = [raptorGeometry(detail), raptorGeometry(-1)];
  const gs = geos.map((geo) => {
    const g = new THREE.InstancedBufferGeometry();
    for (const k of ['position', 'normal', 'aPR']) g.setAttribute(k, geo.getAttribute(k));
    g.setAttribute('iA', people.attrs.ia); g.setAttribute('iB', people.attrs.ib); g.setAttribute('iC', people.attrs.ic);
    g.instanceCount = 0;
    return g;
  });
  // the far body's broad facets catch more sun: a touch dimmer keeps team reds from drifting orange at the swap
  const mats = [1, 0.88].map((k) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, fog: true, uniforms: { ...fogUniforms(), ...shared, uDim: { value: k } } }));
  const mesh = new THREE.Mesh(gs[0], mats[0]);
  mesh.frustumCulled = false;
  mesh.visible = false;
  let lod = 0;
  return {
    mesh,
    tris: geos[0].getAttribute('position').count / 3,
    farTris: geos[1].getAttribute('position').count / 3,
    get far() { return lod === 1; },
    setLod(far) { lod = far ? 1 : 0; mesh.geometry = gs[lod]; mesh.material = mats[lod]; },
    setCount(n) { gs[0].instanceCount = gs[1].instanceCount = n; },
    dispose() { for (const g of [...geos, ...gs]) g.dispose(); for (const m of mats) m.dispose(); },
  };
}
