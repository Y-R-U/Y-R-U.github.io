// The daylight is baked with everything in its first place. After something moved, this brings the two parts you would notice up to date:
//   the hard key shadow  is simply drawn again
//   the light maps       get the old contact shadow filled in from around it; the floor also a new one where the thing lies now
// textureLod: some phones cannot link a loop that picks its own detail level.
// The light volume that shades the objects themselves stays as baked.
import * as THREE from 'three';
import { fitOrtho, renderDepth, BOX } from '../room/bake.js';
import { U } from '../room/shading.js';
import { W, D } from '../room/spec.js';
import { footprint, placeRect } from './sim.js';

const MAX = 16, L_OCC = 20;
export function createRelight({ renderer, scene, cutaway, keyTarget }) {
  const cam = new THREE.OrthographicCamera(); let rt = null, floor = null, original = null, mat = null;
  const only = new THREE.Scene(), none = new THREE.Camera(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; only.add(quad);
  function shadows() {
    const depth = U.wKeyMap.value; if (!depth?.isDepthTexture) return;
    fitOrtho(cam, U.wKeyDir.value, ...BOX);
    // Draw into the original shadow target instead of allocating a second colour attachment.
    if (keyTarget) rt = keyTarget();
    if (!rt) { rt = new THREE.WebGLRenderTarget(depth.image.width, depth.image.height, { format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }); rt.depthTexture = depth; }
    const was = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.clear(); cutaway.whole(() => renderDepth(renderer, scene, cam, L_OCC)); renderer.setRenderTarget(was);
  }
  const vec = () => Array.from({ length: MAX }, () => new THREE.Vector4());
  const target = (width, height) => { const r = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }); r.texture.anisotropy = 4; return r; };
  function setup() {
    original = U.wFloorLM.value;
    mat = new THREE.ShaderMaterial({ uniforms: { t: { value: original }, a: { value: vec() }, ar: { value: vec() }, b: { value: vec() }, br: { value: vec() }, n: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `uniform sampler2D t; uniform vec4 a[${MAX}], ar[${MAX}], b[${MAX}], br[${MAX}]; uniform vec2 n; varying vec2 vUv;
        const vec2 S = vec2(${(2 * W).toFixed(3)}, ${(2 * D).toFixed(3)});
        vec4 at(vec2 p) { return textureLod(t, clamp(p / S + 0.5, 0.01, 0.99), 0.0); }
        vec2 inv(vec2 q, vec4 r) { return vec2(q.x * r.y + q.y * r.x, -q.x * r.x + q.y * r.y); }
        float sd(vec2 p, vec4 r, vec4 k) { vec2 d = p - r.xy, q = abs(vec2(d.x * k.y - d.y * k.x, d.x * k.x + d.y * k.y)) - r.zw; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
        void main() { vec2 p = (vUv - 0.5) * S; vec4 c = at(p);
          for (int i = 0; i < ${MAX}; i++) { if (float(i) >= n.x) break; float d = sd(p, a[i], ar[i]); if (d > 0.4) continue;
            vec4 f = vec4(0.0); float w = 1e-4;
            for (int j = 0; j < 12; j++) { float g = float(j) * 0.5236; vec2 o = vec2(cos(g), sin(g)) , q = a[i].xy + inv(o * (a[i].zw + 0.42), ar[i]); if (abs(q.x) > S.x * 0.5 - 0.1 || abs(q.y) > S.y * 0.5 - 0.1) continue; vec4 s = at(q); float k = s.a * s.a / (0.08 + dot(q - p, q - p)); f += s * k; w += k; }
            c = max(c, mix(c, f / w, smoothstep(0.4, 0.05, d))); }
          float o = 1.0;
          for (int i = 0; i < ${MAX}; i++) { if (float(i) >= n.y) break; float d = sd(p, b[i], br[i]); o *= 1.0 - br[i].z * (d < 0.0 ? 1.0 : exp(-d * 7.0)) * (0.86 + 0.14 * smoothstep(0.0, -0.3, d)); }
          gl_FragColor = c * max(o, 0.18); }` });
  }
  function floorMap(entities) {
    const moved = entities.filter(e => (e.step >= 2 && e.footprint !== null) && (e.fall >= 0 || e.spill || e.drop || e.kind === 'curtain'));
    if (!moved.length && !floor) return;
    if (!U.wFloorLM.value) return; if (!mat) setup(); floor ||= target(original.image.width, original.image.height);
    if (!moved.length) { U.wFloorLM.value = original; return; }
    const u = mat.uniforms; let na = 0, nb = 0;
    const put = (list, k, r, dark = 0) => { list[0].value[k].set(r.x, r.z, r.hw, r.hd); list[1].value[k].set(r.s, r.c, dark, 0); };
    for (const e of moved) {
      const home = { ...e, ...e.home }; if (e.kind !== 'bed') for (const r of e.base) if (na < MAX) put([u.a, u.ar], na++, placeRect(r, home));
      const now = e.kind === 'bed' ? footprint(e).slice(1) : e.kind === 'curtain' ? e.step === 3 ? e.base.map(r => ({ ...r, w: 0.5 })) : [] : footprint(e, true).map(r => ({ ...r, w: r.w * 0.82, d: r.d * 0.82 }));
      for (const r of now) if (nb < MAX) put([u.b, u.br], nb++, placeRect(r, e), e.kind === 'ivstand' ? 0.22 : 0.5);
    }
    u.n.value.set(na, nb);
    quad.material = mat; const was = renderer.getRenderTarget(); renderer.setRenderTarget(floor); renderer.render(only, none); renderer.setRenderTarget(was); U.wFloorLM.value = floor.texture;
  }
  let wall = null, wallFrom = null, wallMat = null;
  function setupWall() {
    wallFrom = U.wWallLM.value;
    wallMat = new THREE.ShaderMaterial({ uniforms: { t: { value: wallFrom }, r: { value: vec() }, m: { value: vec() }, n: { value: 0 } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `uniform sampler2D t; uniform vec4 r[${MAX}], m[${MAX}]; uniform float n; varying vec2 vUv;
        void main() { vec4 c = textureLod(t, vUv, 0.0);
          for (int i = 0; i < ${MAX}; i++) { if (float(i) >= n) break; vec2 k = m[i].xy, lo = m[i].zw + 0.004, hi = m[i].zw + vec2(0.496, 0.246); if (any(lessThan(vUv, lo)) || any(greaterThan(vUv, hi))) continue;
            vec2 q = abs(vUv - r[i].xy) / k - r[i].zw; float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); if (d > 0.35) continue; vec4 f = vec4(0.0); float w = 1e-4;
            for (int j = 0; j < 12; j++) { float g = float(j) * 0.5236; vec2 o = r[i].xy + vec2(cos(g), sin(g)) * (r[i].zw + 0.4) * k; if (any(lessThan(o, lo)) || any(greaterThan(o, hi))) continue; vec4 s = textureLod(t, o, 0.0); vec2 e = (o - vUv) / k; float v = s.a * s.a / (0.06 + dot(e, e)); f += s * v; w += v; }
            c = max(c, mix(c, f / w, smoothstep(0.35, 0.05, d))); }
          gl_FragColor = c; }` });
  }
  // patches: [{ side: 'n' | 's' | 'e' | 'w', a0, a1, y0, y1 }] in metres along the wall and up it
  function wallMap(patches) {
    if (!U.wWallLM.value || !patches.length && !wall) return;
    if (!wallMat) setupWall(); wall ||= target(wallFrom.image.width, wallFrom.image.height);
    if (!patches.length) { U.wWallLM.value = wallFrom; return; }
    const u = wallMat.uniforms, H = 4.2; u.n.value = Math.min(MAX, patches.length);
    patches.slice(0, MAX).forEach((p, i) => { const ew = p.side === 'e' || p.side === 'w', len = ew ? 2 * D : 2 * W, cx = p.side === 'e' || p.side === 's' ? 0.5 : 0, cy = ew ? 0 : 0.25, k = [0.5 / len, 0.25 / H]; u.r.value[i].set(cx + ((p.a0 + p.a1) / 2 / len + 0.5) * 0.5, cy + (p.y0 + p.y1) / 2 / H * 0.25, (p.a1 - p.a0) / 2, (p.y1 - p.y0) / 2); u.m.value[i].set(...k, cx, cy); });
    quad.material = wallMat; const was = renderer.getRenderTarget(); renderer.setRenderTarget(wall); renderer.render(only, none); renderer.setRenderTarget(was); U.wWallLM.value = wall.texture;
  }
  // compiles both correction shaders in advance (a throw-away draw); their targets are only made once something breaks
  function warm() { if (!U.wFloorLM.value || !U.wWallLM.value) return; if (!mat) setup(); if (!wallMat) setupWall(); const t = target(4, 4), was = renderer.getRenderTarget(); for (const m of [mat, wallMat]) { quad.material = m; renderer.setRenderTarget(t); renderer.render(only, none); } renderer.setRenderTarget(was); t.dispose(); }
  // Keep the expensive bake. resume() redraws any damage patches from the simulation.
  function sleep() {
    if (floor) { U.wFloorLM.value = original; floor.dispose(); }
    if (wall) { U.wWallLM.value = wallFrom; wall.dispose(); }
  }
  return { shadows, floorMap, wallMap, warm, sleep };
}
