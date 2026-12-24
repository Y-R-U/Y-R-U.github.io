// Walls, floors and open ground of a place: one material for everything built in (roughness and metalness in the uv; a negative second value picks a
// painted-on pattern), wall faces with a place in the baked wall map, and the materials for floors, ground and sky.
import * as THREE from 'three';
import { mtx, apply, merge, quad, rbox, box } from '../props/geo.js';
import { noiseTexture } from '../room/textures.js';
import { mat, addMaterial, solidUv } from './kit.js';

export const PAT = { stripe: -1, tiles: -2, brick: -3, roof: -4, plaster: -5, panel: -6, plank: -7 };
let noise = null; const N = () => ({ value: noise ||= noiseTexture() });
const POS = 'vec3 P = cameraPosition - vViewPosition * mat3(viewMatrix);';
addMaterial('shell', () => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, side: THREE.DoubleSide }); m.defines.USE_UV = ''; m.userData = { shell: true, place: { lm: true } }; m.customProgramCacheKey = () => 'p-shell';
  m.onBeforeCompile = s => {
    s.uniforms.uN = N(); solidUv(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uN;').replace('#include <map_fragment>', `
      ${POS} vec3 gN = abs(normalize(vNormal) * mat3(viewMatrix)); float sh = gN.x > 0.6 ? P.z : P.x, kind = -vUv.y; vec2 q = gN.y > 0.6 ? P.xz : vec2(sh, P.y), fw = fwidth(q); float aa = max(fw.x, fw.y) + 1e-4;
      vec4 big = texture2D(uN, q * 0.21), big2 = texture2D(uN, q.yx * 0.09 + 0.3); vec3 c = diffuseColor.rgb;
      if (kind > 0.5) c *= 1.0 + 0.022 * (big2.b - 0.5) + 0.016 * (big.b - 0.5);
      if (kind > 0.5 && kind < 1.5) {       // striped wallpaper with a small sprig
        float t = abs(fract(q.x / 0.18) - 0.5) * 0.18; c = mix(c, c * vec3(0.90, 0.87, 0.80), smoothstep(aa, -aa, t - 0.028) * 0.85); c = mix(c, c * vec3(0.84, 0.78, 0.68), smoothstep(aa, -aa, abs(t - 0.036) - 0.0022) * min(1.0, 0.004 / aa));
        vec2 g = vec2(fract(q.x / 0.18 + 0.5) - 0.5, fract(q.y / 0.24 + floor(q.x / 0.18 + 0.5) * 0.5) - 0.5) * vec2(0.18, 0.24); float r = length(g * vec2(1.0, 0.6)), a = atan(g.y, g.x); c = mix(c, vec3(0.42, 0.47, 0.33), 0.5 * smoothstep(aa, -aa, r - 0.017 * (0.55 + 0.45 * abs(sin(a * 2.5))))); c = mix(c, vec3(0.62, 0.33, 0.28), 0.6 * smoothstep(aa, -aa, r - 0.005));
      } else if (kind > 1.5 && kind < 2.5) { // glazed wall tiles, 10 cm, a few with a drawn sprig
        vec2 id = floor(q / 0.1), g = abs(fract(q / 0.1) - 0.5) * 0.1; float e = 0.05 - max(g.x, g.y), h = fract(sin(dot(id, vec2(12.9, 78.2))) * 43758.5); c *= 0.95 + 0.08 * h; if (h > 0.9) { vec2 z = (fract(q / 0.1) - 0.5) * 0.1; float r = length(z), a = atan(z.y, z.x); c = mix(c, vec3(0.16, 0.30, 0.42), 0.75 * smoothstep(aa, -aa, r - 0.024 * (0.5 + 0.5 * abs(cos(a * 2.0))))); } c = mix(vec3(0.52, 0.50, 0.46), c, smoothstep(0.0012 - aa * 0.5, 0.0012 + aa, e));
      } else if (kind > 2.5 && kind < 3.5) { // brick
        float row = floor(q.y / 0.076); vec2 b = vec2(q.x / 0.23 + 0.5 * mod(row, 2.0), q.y / 0.076), id = floor(b), g = abs(fract(b) - 0.5) * vec2(0.23, 0.076); float h = fract(sin(dot(id, vec2(12.9, 78.2))) * 43758.5), e = min(0.115 - g.x, 0.038 - g.y);
        vec3 br = c * mix(vec3(0.80, 0.74, 0.70), vec3(1.18, 1.10, 1.02), h) * (0.86 + 0.3 * texture2D(uN, q * 3.1).r); if (h > 0.86) br *= 0.72; c = mix(vec3(0.46, 0.42, 0.36) * (0.9 + 0.2 * big.a), br, smoothstep(0.004 - aa * 0.5, 0.0055 + aa * 0.6, e));
      } else if (kind > 3.5 && kind < 4.5) { // concrete roof tiles
        float row = q.y / 0.3, u = q.x / 0.3 + 0.5 * mod(floor(row), 2.0); float h = fract(sin(dot(floor(vec2(u, row)), vec2(12.9, 78.2))) * 43758.5); c *= (0.82 + 0.3 * h) * (0.72 + 0.28 * smoothstep(0.0, 0.2, fract(row))) * (0.8 + 0.2 * smoothstep(0.0, 0.08, abs(fract(u) - 0.5)));
      } else if (kind > 5.5 && kind < 6.5) { // tongue and groove panelling
        float g = abs(fract(q.x / 0.11) - 0.5) * 0.11; c *= 1.0 - 0.30 * smoothstep(0.0024 + aa, 0.0014, abs(g)) * min(1.0, 0.004 / aa);
      } else if (kind > 6.5) { float g = q.y / 0.14; c *= 0.93 + 0.12 * texture2D(uN, vec2(q.x * 0.3, floor(g) * 0.37)).a; c *= 1.0 - 0.45 * smoothstep(0.05, 0.0, fract(g)); }
      diffuseColor.rgb = c;`)
      .replace('#include <normal_fragment_maps>', `if (vUv.y < -4.5 && vUv.y > -5.5 || vUv.y > -1.5 && vUv.y < -0.5) { vec2 t = q * 2.6; float e = 1.0 / 512.0, h = texture2D(uN, t).g; vec2 g = vec2(texture2D(uN, t + vec2(e, 0.0)).g - h, texture2D(uN, t + vec2(0.0, e)).g - h); vec3 up = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz, tx = cross(up, normal); normal = normalize(normal - (tx * g.x + up * g.y) * 0.45 * (1.0 - smoothstep(1.5, 5.0, length(vViewPosition)))); }`);
  };
  return m;
});
// A floor drawn in world space. `paint` is GLSL that turns vec3 c (colour), float rough and vec3 P (world position) into the surface; the helpers rect, n() are there.
export function groundMaterial(key, paint, { head = '', uniforms = {}, noOcclude = true } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }); m.userData = { shell: true, noOcclude, place: { floor: true } }; m.customProgramCacheKey = () => 'p-ground-' + key; m.name = key;
  m.onBeforeCompile = s => {
    s.uniforms.uN = N(); Object.assign(s.uniforms, uniforms);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D uN; float pRough; vec2 pBump;
      float rect(vec2 p, vec4 r) { vec2 q = abs(p - (r.xy + r.zw) * 0.5) - (r.zw - r.xy) * 0.5; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
      float hash1(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\n${head}`)
      .replace('#include <map_fragment>', `${POS} vec2 fw = fwidth(P.xz); float aa = max(fw.x, fw.y) * 0.7 + 4e-4; vec3 c = diffuseColor.rgb; float rough = 0.9; pBump = vec2(0.0);
        vec4 n0 = texture2D(uN, P.xz * 1.55), n1 = texture2D(uN, P.zx * 0.37 + 0.2), n2 = texture2D(uN, P.xz * 0.11 + 0.6); ${paint} diffuseColor.rgb = c; pRough = rough;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = pRough;').replace('#include <normal_fragment_maps>', 'normal = normalize(normal + (viewMatrix * vec4(pBump.x, 0.0, pBump.y, 0.0)).xyz);');
  };
  return m;
}

// Collects shell parts per group. m = matrix every part goes through; set it with at().
export class ShellKit {
  constructor() { this.sets = {}; this.m = new THREE.Matrix4(); }
  face(m) { this.m = m; return this; }
  put(key, g, color, rough, metal, lm = null) {
    const n = g.attributes.position.count, a = new Float32Array(n * 3), c = new THREE.Color(color); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('k');
    if (key === 'shell') { const u = g.attributes.uv.array; for (let i = 0; i < n; i++) { u[i * 2] = rough; u[i * 2 + 1] = metal; } g.setAttribute('uv1', new THREE.BufferAttribute(lm || new Float32Array(n * 2).fill(-1), 2)); }
    (this.sets[key] ||= []).push(g); return this;
  }
  add(g, color = '#fff', { rough = 0.5, metal = 0, p, r, key = 'shell' } = {}) { g = g.clone(); if (p || r) apply(g, mtx(p, r)); apply(g, this.m); return this.put(key, g, color, rough, metal); }
  box(x, y, z, w, h, d, color, o = {}) { return this.add(o.sharp ? box(w, h, d) : rbox(w, h, d, o.b ?? 0.004), color, { ...o, p: [x, y, z] }); }
  // a flat piece of a surface that owns a rectangle of the wall map: light = { px, W, o, u, v } (see lightRects)
  lit(x0, y0, x1, y1, color, { rough = 0.8, metal = PAT.plaster, light, z = 0 } = {}) {
    if (x1 - x0 < 1e-4 || y1 - y0 < 1e-4) return this; const g = quad(x1 - x0, y1 - y0); apply(g, mtx([(x0 + x1) / 2, (y0 + y1) / 2, z])); apply(g, this.m); let lm = null;
    if (light) { const p = g.attributes.position; lm = new Float32Array(8); for (let i = 0; i < 4; i++) { const s = lightUV(light, p.getX(i), p.getY(i), p.getZ(i)); lm.set(s, i * 2); } }
    return this.put('shell', g, color, rough, metal, lm);
  }
  into(group) { for (const [k, l] of Object.entries(this.sets)) { const m = new THREE.Mesh(merge(l), mat(k)); m.name = k; group.add(m); } this.sets = {}; return group; }
}
const uvOf = (r, k, p) => { const i = r[k].findIndex(v => v); return (p[i] - r.o[i]) / r[k][i]; };
const lightUV = (r, x, y, z) => { const a = Math.min(1, Math.max(0, uvOf(r, 'u', [x, y, z]))), b = Math.min(1, Math.max(0, uvOf(r, 'v', [x, y, z]))), m = 0.5; return [(r.px[0] + m + a * (r.px[2] - r.px[0] - 2 * m)) / r.W, (r.px[1] + m + b * (r.px[3] - r.px[1] - 2 * m)) / r.W]; };
// Shares out a square map among surfaces [{ zone, o, u, v, n }] (metres); returns them with px.
export function packLight(list, W) {
  const len = v => Math.hypot(...v); let k = Math.sqrt(W * W / list.reduce((s, r) => s + len(r.u) * len(r.v), 0)) * 0.98, out;
  const go = () => { let x = 2, y = 2, h = 0; out = []; for (const r of [...list].sort((a, b) => len(b.v) - len(a.v))) { const w = Math.floor(len(r.u) * k), d = Math.floor(len(r.v) * k); if (x + w + 2 > W) { x = 2; y += h + 3; h = 0; } if (y + d + 2 > W || w + 4 > W) return false; Object.assign(r, { px: [x, y, x + w, y + d], W }); out.push(r); x += w + 3; h = Math.max(h, d); } return true; };
  while (!go()) k *= 0.97; return out;
}

// Sky as a dome that reads the same numbers as the bake: { top, horizon, glow, dir }. Also used for everything too far away to light properly.
export function skyMaterial({ top, horizon, glow, dir }) {
  const m = new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false, fog: false }), v = a => new THREE.Vector3(...a); m.userData = { sky: true, noOcclude: true }; m.customProgramCacheKey = () => 'p-sky'; m.name = 'sky';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uN: N(), kT: { value: v(top) }, kH: { value: v(horizon) }, kG: { value: v(glow) }, kD: { value: v(dir).normalize() } });
    s.vertexShader = 'varying vec3 vD;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvD = position;');
    s.fragmentShader = 'varying vec3 vD; uniform sampler2D uN; uniform vec3 kT, kH, kG, kD;\n' + s.fragmentShader.replace('#include <color_fragment>', `
      vec3 w = normalize(vD); float y = max(w.y, 0.0), s = max(dot(w, kD), 0.0); vec3 c = mix(kH, kT, pow(y, 0.55)) + kG * (0.35 * pow(s, 3.0) + 0.9 * pow(s, 14.0) + 6.0 * pow(s, 900.0));
      vec2 q = w.xz / (y + 0.16); float n = texture2D(uN, q * 0.045 + 0.1).b * 0.62 + texture2D(uN, q * 0.13 + vec2(0.4, 0.1)).b * 0.26 + texture2D(uN, q * vec2(0.3, 0.42)).a * 0.14, k = smoothstep(0.54, 0.70, n) * smoothstep(0.02, 0.2, y);
      float lit = texture2D(uN, (q + kD.xz * 0.35) * 0.045 + 0.1).b; c = mix(c, mix(vec3(0.70, 0.66, 0.70), vec3(1.7, 1.42, 1.12), smoothstep(0.62, 0.42, lit)) + kG * 0.5 * pow(s, 4.0), k * 0.8); diffuseColor.rgb = c;`);
  };
  return m;
}
export const farMaterial = () => { const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.userData = { sky: true, noOcclude: true }; m.name = 'far'; return m; };
