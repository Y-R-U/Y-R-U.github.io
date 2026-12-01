import * as THREE from 'three';
import { shaderCommon, fogUniforms } from './shared.js';
import { mulberry } from './geo.js';

// Dino Plains critters (D24 P4): pure decoration, no sim effect. Little compsognathus-style dinos and small furry
// mammals live in groups on the open grass and bolt from any pack that comes near, then settle and wander home;
// a few dragonflies dart over the swamps. One instanced draw: every instance carries all three shapes and the
// shader collapses the two it is not. Model space: forward +z, metres.
// aK: kind (0 compy, 1 mammal, 2 dragonfly), part (0 body, 1/2 leg L/R, 3 tail, 4 wing), region (0 back, 1 belly, 2 dark, 3 ear/wing, 4 contact shadow)

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

function critterGeometry() {
  const P = [], N = [], K = [];
  const tri = (a, b, c, kind, part, reg, out) => {
    let n = cross(sub(b, a), sub(c, a));
    if (out && n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) { [b, c] = [c, b]; n = mul(n, -1); }
    n = norm(n);
    for (const v of [a, b, c]) { P.push(...v); N.push(...n); K.push(kind, part, reg); }
  };
  // loft along [z, y, wx, wy] stations, S sides from angle off; faces pointing down are belly
  const loft = (st, S, off, kind) => {
    const rings = st.map(([z, y, wx, wy]) => {
      const r = [];
      for (let k = 0; k < S; k++) { const a = k / S * Math.PI * 2 + off; r.push([Math.cos(a) * wx, y + Math.sin(a) * wy, z]); }
      return { r, c: [0, y, z], pt: !wx };
    });
    for (let i = 0; i < rings.length - 1; i++) {
      const A = rings[i], B = rings[i + 1];
      for (let k = 0; k < S; k++) {
        const k1 = (k + 1) % S, a0 = A.r[k], a1 = A.r[k1], b0 = B.r[k], b1 = B.r[k1];
        const o = sub(mul(add(add(a0, a1), add(b0, b1)), 0.25), mul(add(A.c, B.c), 0.5));
        const reg = o[1] < -0.5 * Math.hypot(...o) ? 1 : 0;
        if (A.pt) tri(a0, b1, b0, kind, 0, reg, o);
        else if (B.pt) tri(a0, a1, b0, kind, 0, reg, o);
        else { tri(a0, a1, b1, kind, 0, reg, o); tri(a0, b1, b0, kind, 0, reg, o); }
      }
    }
  };
  // compy: a ridged body, long tail, neck up to a small head, two running legs (~0.6 m)
  loft([[-0.32, 0.15, 0, 0], [-0.15, 0.165, 0.025, 0.025], [0.0, 0.17, 0.055, 0.05], [0.09, 0.18, 0.045, 0.045], [0.16, 0.235, 0.022, 0.022], [0.21, 0.255, 0.036, 0.03], [0.29, 0.235, 0, 0]], 3, Math.PI / 2, 0);
  for (const s of [1, -1]) {
    const hip = [s * 0.04, 0.17, 0], foot = [s * 0.05, 0, 0.03];
    tri(add(hip, [0, 0, 0.04]), add(hip, [0, 0, -0.035]), foot, 0, s > 0 ? 1 : 2, 2, [s, 0.3, 0]);
  }
  const shadow = (kind, l, w, z0) => { const q = [[0, 0.01, z0 + l], [w, 0.01, z0], [0, 0.01, z0 - l], [-w, 0.01, z0]]; tri(q[0], q[1], q[2], kind, 0, 4, [0, 1, 0]); tri(q[0], q[2], q[3], kind, 0, 4, [0, 1, 0]); };
  shadow(0, 0.2, 0.07, 0.0);
  // mammal: a round body, ears, a thin tail (~0.3 m)
  loft([[-0.13, 0.065, 0, 0], [-0.07, 0.08, 0.06, 0.065], [0.04, 0.08, 0.052, 0.058], [0.11, 0.07, 0.034, 0.034], [0.155, 0.062, 0, 0]], 4, Math.PI / 4, 1);
  for (const s of [1, -1]) tri([s * 0.012, 0.1, 0.075], [s * 0.04, 0.1, 0.06], [s * 0.032, 0.145, 0.07], 1, 0, 3, [0, 0.2, 1]);
  shadow(1, 0.15, 0.07, 0.0);
  tri([0.012, 0.07, -0.12], [-0.012, 0.07, -0.12], [0, 0.04, -0.3], 1, 3, 2, [0, 1, 0]);
  // dragonfly: a thin body and two pairs of wings (~0.16 m, drawn larger)
  tri([0, 0, 0.03], [0, 0.012, 0.0], [0, 0, -0.12], 2, 0, 0, [1, 0, 0]);
  tri([0, 0, 0.03], [0, 0.012, 0.0], [0, 0, -0.12], 2, 0, 0, [-1, 0, 0]);
  tri([0.008, 0.006, 0.02], [-0.008, 0.006, 0.02], [0, 0.006, -0.12], 2, 0, 0, [0, 1, 0]);
  for (const s of [1, -1]) {
    tri([0, 0.01, 0.015], [0, 0.01, -0.005], [s * 0.1, 0.012, 0.012], 2, 4, 3, [0, 1, 0]);
    tri([0, 0.01, -0.01], [0, 0.01, -0.03], [s * 0.09, 0.012, -0.03], 2, 4, 3, [0, 1, 0]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('aK', new THREE.Float32BufferAttribute(K, 3));
  return geo;
}

const VERT = /* glsl */`
attribute vec3 aK;
attribute vec4 cA;
attribute vec4 cB;
uniform float uTime;
uniform float uFigScale;
varying vec3 vCol;
${shaderCommon.lightPars}
#include <fog_pars_vertex>
void rotX(inout vec3 p, inout vec3 n, vec3 c, float a) {
  float cs = cos(a), s = sin(a); vec3 q = p - c;
  p = c + vec3(q.x, q.y * cs - q.z * s, q.y * s + q.z * cs);
  n = vec3(n.x, n.y * cs - n.z * s, n.y * s + n.z * cs);
}
void main() {
  if (abs(aK.x - cB.x) > 0.5) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); vCol = vec3(0.0); return; }
  float seed = fract(sin(float(gl_InstanceID) * 12.9898 + 4.1) * 43758.5453);
  float part = aK.y, reg = aK.z, run = cB.z, ph = cB.w, t = uTime + seed * 40.0, idle = 1.0 - run;
  vec3 p = position, n = normal;
  vec3 base;
  if (cB.x < 0.5) {
    if (part > 0.5 && part < 2.5) rotX(p, n, vec3(0.0, 0.17, 0.0), sin(ph + (part < 1.5 ? 0.0 : 3.1416)) * 0.9 * run);
    float tw = smoothstep(-0.05, -0.3, p.z);
    p.x += sin(t * 3.1 + ph) * 0.03 * tw;
    // pecking at rest, head up and alert after a scare
    float peck = smoothstep(0.55, 0.95, sin(t * 1.3 + seed * 6.0)) * idle * 0.8;
    if (p.z > 0.11) rotX(p, n, vec3(0.0, 0.19, 0.1), peck);
    rotX(p, n, vec3(0.0, 0.17, 0.0), 0.18 * run);
    p.y += abs(sin(ph)) * 0.035 * run;
    vec3 back = seed < 0.5 ? mix(vec3(0.27, 0.31, 0.1), vec3(0.34, 0.33, 0.12), seed * 2.0) : mix(vec3(0.46, 0.21, 0.08), vec3(0.4, 0.25, 0.1), seed * 2.0 - 1.0);
    base = reg < 0.5 ? back : reg < 1.5 ? vec3(0.62, 0.55, 0.4) : back * 0.45;
  } else if (cB.x < 1.5) {
    // bounding hop when running; sits up now and then at rest
    float sit = smoothstep(0.75, 1.0, sin(t * 0.47 + seed * 9.0)) * idle;
    rotX(p, n, vec3(0.0, 0.02, -0.1), -0.7 * sit);
    if (part > 2.5) p.y += sin(t * 5.0) * 0.015 * smoothstep(-0.13, -0.3, p.z);
    p.y += abs(sin(ph)) * 0.11 * run;
    rotX(p, n, vec3(0.0, 0.07, 0.0), cos(ph) * 0.25 * run);
    vec3 back = mix(vec3(0.4, 0.33, 0.27), vec3(0.3, 0.22, 0.15), seed);
    base = reg < 0.5 ? back : reg < 1.5 ? vec3(0.52, 0.45, 0.36) : reg < 2.5 ? back * 0.7 : vec3(0.5, 0.32, 0.28);
  } else {
    // wings flicker; dragonflies glint a little
    if (part > 3.5) { float f = sin(uTime * 70.0 + seed * 20.0); p.y += f * abs(p.x) * 0.6; p.x *= 0.75 + 0.25 * abs(f); }
    base = reg > 2.5 ? vec3(0.72, 0.8, 0.84) : (seed > 0.6 ? vec3(0.55, 0.16, 0.06) : vec3(0.06, 0.4, 0.46));
  }
  // contact shadow: stays on the ground, shrinks as the body hops up
  if (reg > 3.5) { p = position * (1.0 - 0.3 * run * abs(sin(ph))); n = vec3(0.0, 1.0, 0.0); base = vec3(0.07, 0.065, 0.025); }
  float s = cB.y * (0.6 + 0.4 * uFigScale);
  float cy = cos(cA.w), sy = sin(cA.w);
  p *= s;
  vec3 w = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy) + cA.xyz;
  vec3 nw = normalize(vec3(n.x * cy + n.z * sy, n.y, -n.x * sy + n.z * cy));
  vec3 col = base * lightAt(nw, sampleInfo(w.xz)) * 0.75;
  if (cB.x > 1.5) col += base * (reg > 2.5 ? 0.25 : 0.12);
  vCol = safeTint(col, w.xz);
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

// kind tuning: size, flee speed, stride (m of travel per gait cycle), group size
const KIND = [
  { s: 1.55, flee: 9, stride: 0.55, n: [5, 9], walk: 1.1 },
  { s: 1.75, flee: 7, stride: 0.42, n: [3, 6], walk: 0.7 },
  { s: 2.3 },
];

// groups on open grass, seeded from the map seed; dragonflies along the swamp shores
function place(life, seed, lite) {
  const rnd = mulberry((seed | 0) * 389 + 17);
  const open = life.open, H = life.half || 140;
  const out = [], groups = [];
  const target = lite ? 110 : 320;
  const clear = (x, z, r) => { for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; if (!open(x + Math.cos(a) * r, z + Math.sin(a) * r)) return false; } return open(x, z); };
  for (let t = 0; t < 900 && out.length < target; t++) {
    const x = (rnd() * 2 - 1) * H, z = (rnd() * 2 - 1) * H;
    if (!clear(x, z, 3.5) || (life.land && Math.hypot(x - life.land.x, z - life.land.z) < 13) || groups.some((g) => Math.hypot(g.x - x, g.z - z) < 11)) continue;
    const kind = rnd() < 0.62 ? 0 : 1, K = KIND[kind], g = { x, z, kind };
    groups.push(g);
    const n = K.n[0] + Math.floor(rnd() * (K.n[1] - K.n[0] + 1));
    for (let j = 0; j < n; j++) {
      const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 2.6, hx = x + Math.cos(a) * r, hz = z + Math.sin(a) * r;
      if (open(hx, hz)) out.push({ kind, hx, hz, s: K.s * (0.85 + rnd() * 0.3), r: rnd() });
    }
  }
  if (!lite) {
    let nf = 0;
    for (const sw of life.swamps) {
      if (sw.side || nf >= 24) continue;
      const m = 2 + Math.floor(rnd() * 3);
      for (let j = 0, t = 0; j < m && t < 20; t++) {
        const x = sw.wx + (rnd() * 2 - 1) * sw.whw, z = sw.wz + (rnd() * 2 - 1) * sw.whd;
        if (!life.inWater(sw, x, z, 0.4) || life.inWater(sw, x, z, 3.5)) continue;
        out.push({ kind: 2, hx: x, hz: z, s: KIND[2].s * (0.85 + rnd() * 0.3), r: rnd() }); j++; nf++;
      }
    }
  }
  return out;
}

export function createCritters(life, seed, shared, { lite = false, puff = null } = {}) {
  const list = place(life, seed, lite), n = list.length;
  const geo = critterGeometry();
  const cA = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * 4), 4), cB = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * 4), 4);
  cA.setUsage(THREE.DynamicDrawUsage); cB.setUsage(THREE.DynamicDrawUsage);
  const g = new THREE.InstancedBufferGeometry();
  for (const k of ['position', 'normal', 'aK']) g.setAttribute(k, geo.getAttribute(k));
  g.setAttribute('cA', cA); g.setAttribute('cB', cB);
  g.instanceCount = n;
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, fog: true, uniforms: { ...fogUniforms(), ...shared } });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  const open = life.open;
  // st: 0 wander, 1 flee, 2 settle (alert, in place), 3 head home
  const C = list.map((c, i) => {
    const r = mulberry(Math.floor(c.r * 1e9) + i);
    const y = c.kind === 2 ? 0.7 + r() * 0.6 : 0;
    return { ...c, x: c.hx, z: c.hz, y, ty: y, yaw: r() * 6.283, v: 0, tx: c.hx, tz: c.hz, st: 0, tm: r() * 3, ph: r() * 6, run: 0, rnd: r, jit: (r() - 0.5) * 1.1 };
  });
  const stats = { n, ms: 0, fleeing: 0 };
  // live packs this frame as flat [x, z, scare radius]
  const TH = new Float32Array(64 * 3);
  let nth = 0;
  const threat = (x, z, pad) => {
    let best = -1, bd = 0;
    for (let k = 0; k < nth; k++) {
      const dx = x - TH[k * 3], dz = z - TH[k * 3 + 1], R = TH[k * 3 + 2] + pad, d2 = dx * dx + dz * dz;
      if (d2 < R * R) { const e = Math.sqrt(d2) - R; if (best < 0 || e < bd) { bd = e; best = k; } }
    }
    return best;
  };
  const turnTo = (c, a, k) => { let d = a - c.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); c.yaw += d * Math.min(1, k); };
  let time = 0;
  const api = {
    mesh, stats, list: C,
    tris: geo.getAttribute('position').count / 3,
    update(dt, crowds) {
      const t0 = performance.now();
      dt = Math.min(dt, 0.05);
      time += dt;
      let fl = 0;
      nth = 0;
      for (const c of crowds) if (c && c.alive && c.count > 0 && nth < 64) { TH[nth * 3] = c.x; TH[nth * 3 + 1] = c.z; TH[nth * 3 + 2] = Math.max(1.2, c.visR) * 1.2; nth++; }
      const A = cA.array, B = cB.array;
      for (let i = 0; i < n; i++) {
        const c = C[i], K = KIND[c.kind];
        if (c.kind === 2) {
          // dragonfly: hover, then dart to a new spot along the shore
          c.tm -= dt;
          if (c.tm <= 0) { c.tm = 0.6 + c.rnd() * 2.2; const a = c.rnd() * 6.283, r = c.rnd() * 2.5; c.tx = c.hx + Math.cos(a) * r; c.tz = c.hz + Math.sin(a) * r; c.ty = 0.5 + c.rnd() * 0.9; }
          const k = 1 - Math.exp(-dt * 6), dx = c.tx - c.x, dz = c.tz - c.z;
          if (Math.hypot(dx, dz) > 0.2) turnTo(c, Math.atan2(dx, dz), dt * 12);
          c.x += dx * k; c.z += dz * k; c.y += (c.ty - c.y) * k;
          A[i * 4] = c.x; A[i * 4 + 1] = c.y + Math.sin(time * 3 + i) * 0.04; A[i * 4 + 2] = c.z; A[i * 4 + 3] = c.yaw;
          B[i * 4] = 2; B[i * 4 + 1] = c.s; B[i * 4 + 2] = 0; B[i * 4 + 3] = 0;
          continue;
        }
        const th = threat(c.x, c.z, c.st === 1 ? 12 : 7);
        if (th >= 0) {
          if (c.st !== 1) {
            c.st = 1;
            if (puff && c.rnd() < 0.35) puff(c.x, c.z);
          }
          // bolt away from the pack, each at its own slant, faster when it is right on top of them
          const a = Math.atan2(c.x - TH[th * 3], c.z - TH[th * 3 + 1]) + c.jit;
          turnTo(c, a, dt * 14);
          c.v += (K.flee * (0.85 + 0.3 * c.r) - c.v) * Math.min(1, dt * 8);
          c.tm = 1.5 + c.rnd() * 3;
        } else if (c.st === 1) {
          c.v *= Math.exp(-dt * 5);
          if (c.v < 0.4) { c.st = 2; c.v = 0; }
        } else {
          c.tm -= dt;
          if (c.tm <= 0) {
            const homeSafe = threat(c.hx, c.hz, 10) < 0;
            const far = Math.hypot(c.hx - c.x, c.hz - c.z) > 3.5;
            if (c.st === 2 || c.st === 3) c.st = homeSafe && far ? 3 : 0;
            if (c.st === 0) {
              // potter about: short hops round home (or round here, if home is busy)
              const cx = homeSafe ? c.hx : c.x, cz = homeSafe ? c.hz : c.z, a = c.rnd() * 6.283, r = c.rnd() * 2.2;
              c.tx = cx + Math.cos(a) * r; c.tz = cz + Math.sin(a) * r;
              c.tm = 1 + c.rnd() * 3.5;
            } else { c.tx = c.hx; c.tz = c.hz; c.tm = 4 + c.rnd() * 3; }
          }
          const dx = c.tx - c.x, dz = c.tz - c.z, d = Math.hypot(dx, dz);
          const want = d < 0.15 ? 0 : c.st === 3 ? Math.min(K.walk * 1.8, d * 2) : Math.min(K.walk, d * 1.5);
          if (d > 0.15) turnTo(c, Math.atan2(dx, dz), dt * 6);
          c.v += (want - c.v) * Math.min(1, dt * 4);
          if (c.st === 3 && d < 0.5) { c.st = 0; c.tm = 1 + c.rnd() * 2; }
        }
        if (c.v > 0.01) {
          const sx = Math.sin(c.yaw) * c.v * dt, sz = Math.cos(c.yaw) * c.v * dt;
          if (open(c.x + sx * 6, c.z + sz * 6)) { c.x += sx; c.z += sz; }
          else {
            // blocked (swamp, pond, rock): slide off to the side that is open
            const a1 = c.yaw + 1.1, a2 = c.yaw - 1.1;
            turnTo(c, open(c.x + Math.sin(a1) * 1.5, c.z + Math.cos(a1) * 1.5) ? a1 : a2, dt * 10);
            if (!open(c.x + sx * 6, c.z + sz * 6)) c.v *= 0.6;
          }
          c.ph += c.v * dt / K.stride * 3.1416;
        }
        c.run += (Math.min(1, c.v / 1.5) - c.run) * Math.min(1, dt * 10);
        if (c.st === 1) fl++;
        A[i * 4] = c.x; A[i * 4 + 1] = 0; A[i * 4 + 2] = c.z; A[i * 4 + 3] = c.yaw;
        B[i * 4] = c.kind; B[i * 4 + 1] = c.s; B[i * 4 + 2] = c.run; B[i * 4 + 3] = c.ph;
      }
      cA.needsUpdate = cB.needsUpdate = true;
      stats.fleeing = fl;
      stats.ms += (performance.now() - t0 - stats.ms) * 0.05;
    },
    dispose() { geo.dispose(); g.dispose(); mat.dispose(); },
  };
  api.update(0, []);
  return api;
}
