import * as THREE from 'three';
import { shaderCommon, fogUniforms } from './shared.js';

// Reef figures (D23): one low-poly fish drawn from the people's instance buffer (same STRIDE layout), so a crowd
// swaps people for fish with no new data and the same draw count. Forward is +z, like a person.
// aPR: part (0 body, 1 tail, 2 pectoral L, 3 pectoral R, 4 dorsal), region (0 back, 1 belly, 2 fin, 3 eye).
function fishGeometry(detail) {
  const P = [], N = [], A = [];
  const tri = (a, b, c, part, reg, out) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (out && nx * out[0] + ny * out[1] + nz * out[2] < 0) { [b, c] = [c, b]; nx = -nx; ny = -ny; nz = -nz; }
    const l = Math.hypot(nx, ny, nz) || 1;
    for (const v of [a, b, c]) { P.push(v[0], v[1], v[2]); N.push(nx / l, ny / l, nz / l); A.push(part, reg); }
  };
  const S = detail ? 6 : 4;
  // stations along the body: z, half-width, half-height, y centre
  const ST = [[-0.34, 0.035, 0.05, 0.0], [-0.18, 0.1, 0.15, 0.0], [0.02, 0.15, 0.21, 0.01], [0.22, 0.145, 0.19, 0.0], [0.38, 0.09, 0.12, -0.01]];
  const NOSE = [0, -0.02, 0.5];
  const ring = (st) => {
    const out = [];
    for (let k = 0; k < S; k++) {
      const a = (k / S) * Math.PI * 2 + (detail ? 0 : Math.PI / 4);
      out.push([Math.cos(a) * st[1], st[3] + Math.sin(a) * st[2], st[0]]);
    }
    return out;
  };
  const rings = ST.map(ring);
  for (let i = 0; i < rings.length - 1; i++) {
    const A0 = rings[i], B0 = rings[i + 1];
    for (let k = 0; k < S; k++) {
      const k1 = (k + 1) % S;
      const my = (A0[k][1] + A0[k1][1]) / 2;
      const reg = my > -0.03 ? 0 : 1;
      const o = [(A0[k][0] + A0[k1][0]) / 2, my, 0];
      tri(A0[k], A0[k1], B0[k1], 0, reg, o); tri(A0[k], B0[k1], B0[k], 0, reg, o);
    }
  }
  const last = rings[rings.length - 1];
  for (let k = 0; k < S; k++) {
    const k1 = (k + 1) % S, my = (last[k][1] + last[k1][1]) / 2;
    tri(last[k], last[k1], NOSE, 0, my > -0.03 ? 0 : 1, [(last[k][0] + last[k1][0]) / 2, my, 0.3]);
  }
  const tail0 = rings[0];
  for (let k = 0; k < S; k++) tri(tail0[k], tail0[(k + 1) % S], [0, 0, -0.36], 0, 0, [0, 0, -1]);
  // forked tail, both sides, tilted a little off vertical so it still reads from above
  const tl = [[0, 0.0, -0.32], [0.05, 0.24, -0.62], [0.0, 0.03, -0.5], [-0.05, -0.2, -0.6]];
  for (const s of [1, -1]) {
    tri(tl[0], tl[1], tl[2], 1, 2, [s, 0, 0]);
    tri(tl[0], tl[2], tl[3], 1, 2, [s, 0, 0]);
  }
  // eyes
  for (const s of [1, -1]) {
    const x = s * 0.118, y = 0.045, z = 0.3, r = 0.035;
    tri([x, y - r, z - r], [x, y + r, z - r], [x, y, z + r], 0, 3, [s, 0, 0]);
  }
  if (detail) {
    for (const s of [1, -1]) {
      const p = s > 0 ? 2 : 3;
      const a = [s * 0.13, -0.03, 0.12], b = [s * 0.34, -0.06, -0.02], c = [s * 0.13, -0.04, -0.06];
      tri(a, b, c, p, 2, [0, 1, 0]); tri(a, b, c, p, 2, [0, -1, 0]);
    }
    const d0 = [0, 0.2, 0.12], d1 = [0, 0.36, -0.08], d2 = [0, 0.16, -0.14];
    tri(d0, d1, d2, 4, 2, [1, 0, 0]); tri(d0, d1, d2, 4, 2, [-1, 0, 0]);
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
varying vec3 vCol;
${shaderCommon.lightPars}
#include <fog_pars_vertex>
void main() {
  float part = aPR.x, reg = aPR.y;
  float hz = step(1.5, iB.y);
  float g = clamp(iB.y - 2.0 * hz, 0.0, 1.0), ph = iB.x, look = fract(iB.z), hat = floor(iB.z), flash = iB.w;
  vec3 p = position;
  vec3 n = normal;
  // locker hats: a tall dorsal sail, a bigger tail and wider pectorals carry the hat's colour (readable at phone size)
  bool hf = hat > 0.5;
  float tip = part > 3.5 ? smoothstep(0.26, 0.36, p.y) : part < 1.5 ? smoothstep(-0.48, -0.62, p.z) : smoothstep(0.2, 0.32, abs(p.x));
  float stripe = hf && reg < 0.5 && normal.y > 0.8 ? 1.0 : 0.0;
  if (hf) {
    if (part > 3.5) { p.y = 0.17 + (p.y - 0.17) * 2.1; p.z = p.z * 1.35 - 0.02; }
    else if (part > 0.5 && part < 1.5) { p.y *= 1.3; p.z = -0.32 + (p.z + 0.32) * 1.25; }
    else if (part > 1.5) p.x *= 1.35;
  }
  // swimming: a travelling wave down the body, stronger toward the tail and when moving fast
  float tw = smoothstep(0.3, -0.62, p.z);
  float beat = ph * 1.7 + look * 30.0;
  float amp = 0.035 + 0.075 * g + 0.04 * hz;
  p.x += sin(beat - p.z * 4.5) * amp * tw * (0.35 + tw);
  n.x += cos(beat - p.z * 4.5) * amp * tw * 2.0;
  if (part > 1.5 && part < 3.5) p.y += (abs(p.x) - 0.13) * sin(beat * 0.8 + 1.0) * 0.6;
  float s = iC.w * 1.47 * uFigScale;
  float cy = cos(iA.w), sy = sin(iA.w);
  float bank = sin(beat * 0.25) * 0.06;
  p.y += p.x * bank;
  p *= s;
  float depth = 0.75 + 0.7 * fract(look * 5.73) + 0.14 * sin(uTime * 1.6 + look * 41.0) + iA.y;
  vec3 w = vec3(p.x * cy + p.z * sy, p.y + depth * (0.6 + 0.4 * uFigScale), -p.x * sy + p.z * cy) + vec3(iA.x, 0.0, iA.z);
  n = normalize(n);
  vec3 nw = vec3(n.x * cy + n.z * sy, n.y, -n.x * sy + n.z * cy);

  vec3 team = iC.rgb;
  float sat = clamp((max(team.r, max(team.g, team.b)) - min(team.r, min(team.g, team.b))) * 2.5, 0.0, 1.0);
  // hat → fin colour: cap white, top hat black with white tips, beanie pink, crown gold, party rainbow, cowboy tan,
  // hard hat yellow, headband red, chef white, wizard violet, halo pale gold
  int hi = int(clamp(hat, 1.0, 11.0)) - 1;
  vec3 HC[11] = vec3[11](vec3(1.0), vec3(0.03), vec3(1.0, 0.3, 0.55), vec3(1.0, 0.7, 0.1), vec3(1.0), vec3(0.8, 0.48, 0.2),
    vec3(1.0, 0.86, 0.05), vec3(1.0, 0.12, 0.08), vec3(1.0), vec3(0.62, 0.3, 1.0), vec3(1.0, 0.95, 0.62));
  vec3 accent = HC[hi];
  if (hi == 4) accent = 0.55 + 0.45 * cos(6.283 * (p.z * 1.6 + uTime * 0.4 + look + vec3(0.0, 0.33, 0.67)));
  accent = mix(accent, hi == 1 ? vec3(1.0) : accent * 0.6 + 0.4, tip * (hi == 1 ? 1.0 : 0.35));
  vec3 base;
  if (reg < 0.5) base = mix(team, team * team * 1.4, 0.25) * (sat > 0.4 ? 1.0 : 0.78);
  else if (reg < 1.5) base = mix(team, vec3(0.95, 0.97, 1.0), sat > 0.4 ? 0.5 : 0.25);
  else if (reg < 2.5) base = hf ? accent : team * (sat > 0.4 ? 0.72 : 0.9);
  else base = vec3(0.02);
  if (part > 3.5 && hf) base = accent;
  base = mix(base, accent, stripe * 0.55);
  float hk = hf && (reg > 1.5 && reg < 2.5 || stripe > 0.5) ? 1.0 : 0.0;

  vec3 info = sampleInfo(iA.xz);
  vec3 V = normalize(cameraPosition - w);
  vec3 light = lightAt(nw, vec3(mix(1.0, info.r, 0.6), info.g, info.b));
  float rim = pow(max(1.0 - max(dot(nw, V), 0.0), 0.0), 3.0);
  vec3 col = base * light * 0.7 + rim * uRimCol * 0.35;
  if (reg < 2.5) col += (team * mix(0.06, 0.32, sat) * (1.0 + 0.6 * max(nw.y, 0.0)) * (reg < 1.5 ? 1.0 : 0.6) + rim * team * 0.55 * sat) * (1.0 - hk);
  col += hk * (accent * 0.42 + rim * accent * 0.4);
  // silver sheen on the loose fish
  vec3 H = normalize(uSunDir + V);
  col += (1.0 - sat) * pow(max(dot(nw, H), 0.0), 18.0) * uSunCol * 0.35 * step(reg, 1.5);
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

export function createFish(people, shared, detail = 1) {
  const geo = fishGeometry(detail);
  const g = new THREE.InstancedBufferGeometry();
  for (const k of ['position', 'normal', 'aPR']) g.setAttribute(k, geo.getAttribute(k));
  g.setAttribute('iA', people.attrs.ia); g.setAttribute('iB', people.attrs.ib); g.setAttribute('iC', people.attrs.ic);
  g.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, fog: true, uniforms: { ...fogUniforms(), ...shared } });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false;
  mesh.visible = false;
  return {
    mesh,
    tris: geo.getAttribute('position').count / 3,
    setCount(n) { g.instanceCount = n; },
    dispose() { geo.dispose(); g.dispose(); mat.dispose(); },
  };
}
