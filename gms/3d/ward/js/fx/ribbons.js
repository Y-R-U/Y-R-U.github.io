import * as THREE from 'three';
import { CELLS, CELL_RECTS } from './atlas.js';
import { PAL } from './palette.js';
import { SHARED, PAL_VERT, PAL_FRAG, INK, OUT } from './glsl.js';
import { rnd } from './rand.js';
export const STYLE = { flame: 0, slash: 1, bolt: 2, silk: 3 };
const PTS = 28, ST = 16;

const VERT = /* glsl */`
${PAL_VERT}
uniform float uTime;
attribute vec4 aP; attribute vec4 aS; attribute vec4 aI; attribute vec4 aJ;   // pos,u | side or tangent, faces camera | v, palette, style, seed | fade, glow, width, length
varying vec4 vI; varying vec4 vJ;
void main() {
  setPal(aI.y); vec3 p = aP.xyz, side = aS.xyz; float u = aP.w, w = aJ.z;
  if (aS.w > 0.5) { side = cross(side, cameraPosition - p); side /= max(length(side), 1e-4); }
  if (aI.z < 0.5) w *= smoothstep(0.0, 0.06, u) * mix(1.0, 0.45, u);
  else if (aI.z < 1.5) w *= pow(max(sin(3.1416 * clamp(u * 0.94 + 0.03, 0.0, 1.0)), 0.0), 0.7);
  else if (aI.z > 2.5) w *= sqrt(max(sin(3.1416 * clamp(u, 0.0, 1.0)), 0.0));
  p += side * aI.x * w;
  vI = vec4(u, aI.x, aI.z, aI.w); vJ = aJ;
  vec4 mv = viewMatrix * vec4(p, 1.0); if (aS.w > 0.5) mv.xyz *= 1.0 - min(w * 0.5 / max(-mv.z, 0.1), 0.4);
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = () => /* glsl */`
uniform sampler2D uAtlas; ${PAL_FRAG}
varying vec4 vI; varying vec4 vJ;
${INK}
float nz(vec2 p) { p = abs(fract(p * 0.5) * 2.0 - 1.0); vec4 r = uRect; return textureLod(uAtlas, r.xy + (p * 0.8 + 0.1) * r.zw, 0.0).b; }
void main() {
  float u = vI.x, v = vI.y, a = abs(v), h, det = 0.5, fade = vJ.x, ink = 1.0, cut = 0.15, halo = 0.0;
  if (vI.z < 0.5) {
    float n = nz(vec2(u * vJ.w * 1.6 - uTime * 2.6 + vI.w, v * 0.55 + vI.w));
    h = (1.0 - a * a) * 1.1 - u * 0.75 - (n - 0.25) * (0.25 + u * 1.1) - fade; det = 0.75 - u * 0.5; halo = (1.0 - a) * (1.0 - u) * 0.6;
  } else if (vI.z < 1.5) {
    float s = nz(vec2(u * 0.22 + vI.w, v * 1.6 + vI.w)), o = 0.5 + 0.5 * v;
    h = smoothstep(1.0, 0.86, v) * (0.12 + 0.95 * pow(o, 1.35)) - (1.0 - o) * (s - 0.15) * 1.1 - fade * (1.35 - o * 0.45) - s * fade * 0.6; det = 0.3 + 0.5 * o; ink = 0.45; halo = o * (1.0 - o) * 0.28 * (1.0 - fade) * (1.0 - fade);
  } else if (vI.z < 2.5) {
    h = 1.0 - a - fade * (0.4 + nz(vec2(u * 6.0, vI.w))) ; halo = (1.0 - a) * 0.5; det = 0.6;
  } else {
    float n = nz(vec2(u * vJ.w * 0.9 - uTime * 0.8 + vI.w, v * 0.4));
    h = (1.0 - a) - (n - 0.4) * 0.45 - fade * 1.2; det = 0.35 + 0.4 * n; halo = (1.0 - a) * 0.5;
  }
  vec4 c = inkRamp(h, cut, det, halo * vJ.y, 1.0, ink);
  if (c.a + c.r + c.g + c.b < 0.004) discard;
  gl_FragColor = c;
  ${OUT}
}`;

export function createRibbons(cap, own = {}) {
  const data = new Float32Array(cap * PTS * 2 * ST), buf = new THREE.InterleavedBuffer(data, ST); buf.setUsage(THREE.DynamicDrawUsage);
  const g = new THREE.BufferGeometry(), idx = [];
  ['aP', 'aS', 'aI', 'aJ'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(buf, 4, i * 4)));
  for (let r = 0; r < cap; r++) for (let i = 0; i < PTS - 1; i++) { const a = (r * PTS + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  g.setIndex(idx);
  const mat = own.material || new THREE.ShaderMaterial({ uniforms: { ...SHARED, uRect: { value: CELL_RECTS[CELLS.scorch] } }, vertexShader: VERT, fragmentShader: FRAG().replace('uniform sampler2D uAtlas;', 'uniform sampler2D uAtlas; uniform vec4 uRect;'),
    transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = own.order || 24; mesh.name = own.name || 'fx:ribbons';
  class Ribbon {
    constructor() { this.p = new Float32Array(PTS * 7); this.on = false; }
    // trail: newest point first; older points drop off after `life` seconds
    push(x, y, z) {
      const p = this.p; let n = this.n;
      if (n > 1) { const dx = x - p[7], dy = y - p[8], dz = z - p[9]; if (dx * dx + dy * dy + dz * dz < this.gap * this.gap) { p[0] = x; p[1] = y; p[2] = z; p[6] = this.age; return; } }
      if (n < PTS) this.n = ++n; p.copyWithin(7, 0, (n - 1) * 7);
      p[0] = x; p[1] = y; p[2] = z; p[6] = this.age;
      if (n === 1) { p.copyWithin(7, 0, 7); this.n = 2; }
    }
    // shape: free placement; give a side vector for a fixed plane, or none to face the camera
    set(i, x, y, z, sx, sy, sz) { const p = this.p, o = i * 7; p[o] = x; p[o + 1] = y; p[o + 2] = z; if (sx !== undefined) { p[o + 3] = sx; p[o + 4] = sy; p[o + 5] = sz; this.fixed = true; } if (i >= this.n) this.n = i + 1; }
    release(seconds) { this.dying = true; if (seconds) { this.life = seconds; this.age0 = this.age; } }
  }
  const all = Array.from({ length: cap }, () => new Ribbon()), spare = new Ribbon();
  const api = {
    mesh, live: 0, PTS,
    get(style, pal, width, life, { trail = false, gap = 0.05, glow = 0.5, hold = 0 } = {}) {
      const r = all.find(q => !q.on) || spare;
      Object.assign(r, { on: true, style: STYLE[style], pal: PAL[pal] ?? pal, width, life, trail, gap, glow, hold, n: 0, age: 0, age0: 0, fade: 0, dying: false, fixed: false, seed: rnd() * 9, manual: false, from: 0 });
      return r;
    },
    update(dt) {
      let k = 0;
      for (const r of all) {
        if (!r.on) continue;
        r.age += dt; const p = r.p;
        if (r.trail) { while (r.n > 0 && r.age - p[(r.n - 1) * 7 + 6] > r.life) r.n--; if (r.dying && r.n < 2) { r.on = false; continue; } }
        else if (!r.manual || r.dying) { const a = (r.age - r.age0) / r.life; r.fade = Math.max(0, (a - r.hold) / (1 - r.hold)); if (a >= 1) { r.on = false; continue; } }
        if (r.n < 2) continue;
        let len = 0; for (let i = 1; i < r.n; i++) len += Math.hypot(p[i * 7] - p[i * 7 - 7], p[i * 7 + 1] - p[i * 7 - 6], p[i * 7 + 2] - p[i * 7 - 5]);
        let run = 0;
        for (let i = 0; i < PTS; i++) {
          const j = Math.min(i, r.n - 1), o = j * 7, b = Math.max(0, j - 1) * 7, f = Math.min(r.n - 1, j + 1) * 7;
          if (i > 0 && i < r.n) run += Math.hypot(p[o] - p[o - 7], p[o + 1] - p[o - 6], p[o + 2] - p[o - 5]);
          const u = r.trail ? Math.max((r.age - p[o + 6]) / r.life, run / Math.max(len, 1e-3)) : j / (r.n - 1);
          for (let s = 0; s < 2; s++) {
            const q = ((k * PTS + i) * 2 + s) * ST;
            data[q] = p[o]; data[q + 1] = p[o + 1]; data[q + 2] = p[o + 2]; data[q + 3] = Math.min(u, 1);
            if (r.fixed) { data[q + 4] = p[o + 3]; data[q + 5] = p[o + 4]; data[q + 6] = p[o + 5]; data[q + 7] = 0; }
            else { data[q + 4] = p[f] - p[b]; data[q + 5] = p[f + 1] - p[b + 1]; data[q + 6] = p[f + 2] - p[b + 2]; data[q + 7] = 1; }
            data[q + 8] = s ? 1 : -1; data[q + 9] = r.pal; data[q + 10] = r.style; data[q + 11] = r.seed;
            data[q + 12] = r.fade; data[q + 13] = r.glow; data[q + 14] = r.width; data[q + 15] = len;
          }
        }
        k++;
      }
      api.live = k; mesh.visible = k > 0; g.setDrawRange(0, k * (PTS - 1) * 6);
      if (k) { R.count = k * PTS * 2 * ST; buf.updateRanges.length = 0; buf.updateRanges.push(R); buf.needsUpdate = true; }
    },
    each(f) { for (const r of all) if (r.on) f(r); },
    clear() { for (const r of all) r.on = false; },
  };
  const R = { start: 0, count: 0 };
  return api;
}
