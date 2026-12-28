import { bakeScene } from '../engine/bake_scene.js';
// Light baking on the GPU. For N directions over the sphere the scene is rendered once as an orthographic depth map; every
// receiver texel (light maps) and voxel (irradiance volume) then gathers the light arriving from that direction: the empty
// room's radiance where the ray gets out, a dim bounce where furniture is in the way. The room's own radiance is a small CPU radiosity solve.
import { kept, has } from '../engine/keep.js';
import { ahead, early } from '../engine/paint.js';
import { G, madeFrom, solveRoom } from './solve.js';
import * as THREE from 'three';
import { turn as coveredTurn } from '../engine/turn.js';
import { W, D, H, PANELS, RAFT, WIN, WIN_SECTIONS } from './spec.js';

const LIGHT = G * G * 24, half = a => Uint16Array.from(a, THREE.DataUtils.toHalfFloat);
export const prepareRadiance = () => has(madeFrom(), LIGHT) ? null : ahead('radiance', '../room/solve.js', 'solveRoom');
function roomRadiance() {
  const { data } = kept(madeFrom(), LIGHT, () => ({ data: half(early('radiance') || solveRoom()) })), t = new THREE.DataTexture(data, G * 3, G * 2, THREE.RGBAFormat, THREE.HalfFloatType);
  t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

const depthMaterial = new THREE.ShaderMaterial({
  side: THREE.DoubleSide,
  vertexShader: `varying vec3 vW; void main() { vec4 p = vec4(position, 1.0);
    #ifdef USE_INSTANCING
    p = instanceMatrix * p;
    #endif
    p = modelMatrix * p; vW = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
  // the shell itself (walls, floor, ceiling, bulkheads, raft) is not an occluder: it is the light source
  // curtain tracks are skipped too: their thin hard shadows read as stray lines on the floor
  fragmentShader: `varying vec3 vW; void main() {
    if (vW.y < 0.012 || vW.y > 3.6 || abs(vW.x) > ${(W - 0.016).toFixed(4)} || abs(vW.z) > ${(D - 0.016).toFixed(4)}) discard;
    if (vW.y > 2.29 && abs(vW.x) < ${(W - 0.3).toFixed(3)} && abs(vW.z) < ${(D - 0.3).toFixed(3)}) discard; gl_FragColor = vec4(1.0); }`,
});

export function fitOrtho(cam, dir, min, max) {
  const c = new THREE.Vector3().addVectors(min, max).multiplyScalar(0.5), v = new THREE.Vector3(), b = new THREE.Box3();
  cam.up.set(Math.abs(dir.y) > 0.95 ? 1 : 0, Math.abs(dir.y) > 0.95 ? 0 : 1, 0);
  cam.position.copy(c).addScaledVector(dir, 12); cam.lookAt(c); cam.updateMatrixWorld();
  for (let i = 0; i < 8; i++) b.expandByPoint(v.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).applyMatrix4(cam.matrixWorldInverse));
  cam.left = b.min.x - 0.03; cam.right = b.max.x + 0.03; cam.bottom = b.min.y - 0.03; cam.top = b.max.y + 0.03; cam.near = -b.max.z - 0.05; cam.far = -b.min.z + 0.05;
  cam.updateProjectionMatrix();
  return cam.far - cam.near;
}
const BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
export const shadowMatrix = (cam, out) => out.multiplyMatrices(BIAS, cam.projectionMatrix).multiply(cam.matrixWorldInverse);
export const BOX = [new THREE.Vector3(-W, 0, -D), new THREE.Vector3(W, 3.62, D)];

export function depthTarget(w, h = w) {
  const rt = new THREE.WebGLRenderTarget(w, h, { format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
  rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
  return rt;
}
export function renderDepth(renderer, scene, cam, layer) {
  cam.layers.set(layer);
  const s = [scene.overrideMaterial, scene.background, scene.environment, scene.fog];
  scene.overrideMaterial = depthMaterial; scene.background = scene.environment = scene.fog = null;
  renderer.render(scene, cam);
  [scene.overrideMaterial, scene.background, scene.environment, scene.fog] = s;
}

const GATHER = (dirs) => /* glsl */`
  precision highp sampler2D;
  uniform sampler2D tDepth, tRad; uniform mat4 uM[${dirs}]; uniform vec3 uDir[${dirs}]; uniform vec4 uK; uniform vec4 uSun; uniform vec3 uBounce; uniform float uTexel;
  const vec3 HB = vec3(${W.toFixed(3)}, ${(H / 2).toFixed(3)}, ${D.toFixed(3)});
  vec2 cell(float i, vec2 uv) { return (vec2(mod(i, 3.0), floor(i / 3.0)) * ${G.toFixed(1)} + clamp(uv * ${G.toFixed(1)}, 0.5, ${(G - 0.5).toFixed(1)})) / vec2(${(G * 3).toFixed(1)}, ${(G * 2).toFixed(1)}); }
  vec3 shell(vec3 p, vec3 w, out vec3 hit) {
    vec3 q = p - vec3(0.0, HB.y, 0.0), t = (sign(w) * HB - q) / (w + sign(w) * 1e-6); float m = min(t.x, min(t.y, t.z)); q += w * m; hit = q;
    vec3 u = q / (2.0 * HB) + 0.5;
    if (m == t.y) return texture2D(tRad, cell(w.y < 0.0 ? 0.0 : 1.0, u.xz)).rgb;
    if (m == t.x) return texture2D(tRad, cell(w.x < 0.0 ? 2.0 : 3.0, u.zy)).rgb;
    return texture2D(tRad, cell(w.z < 0.0 ? 4.0 : 5.0, u.xy)).rgb;
  }
  float vis(int i, vec3 p) {
    vec3 c = (uM[i] * vec4(p, 1.0)).xyz; vec2 q = vec2(float(i - (i / 2) * 2), float(i / 2)) * 0.5, h = vec2(uTexel); float z = c.z - uK.x, s = 0.0;
    if (uSun.w > 0.0) { q = vec2(0.0); c.xy *= 2.0; }
    vec2 b = c.xy * 0.5 + q;
    for (int k = 0; k < 4; k++) s += step(z, texture2D(tDepth, b + h * vec2(k == 0 || k == 3 ? -0.75 : 0.75, k < 2 ? -0.5 : 0.8)).x);
    return s * 0.25;
  }
  // sun through the gaps between and beside the closed slats
  float leaks(vec3 q) {
    float x = q.x / ${(WIN.w / WIN_SECTIONS).toFixed(4)} + ${(WIN_SECTIONS / 2).toFixed(1)}, y = q.y + HB.y; if (abs(q.x) > ${(WIN.w / 2).toFixed(3)} || y < ${WIN.sill} || y > ${WIN.top}) return 0.0;
    float e = abs(fract(x) - 0.5) * 2.0, side = smoothstep(0.80, 0.93, e) * smoothstep(1.02, 0.95, e);
    float s = 0.5 + 0.5 * sin(y * 6.2832 / 0.162); return 0.34 * s * s * smoothstep(0.99, 0.9, e) + side * 1.1;
  }
  vec3 arrive(int i, vec3 p, out float v, out vec3 open) {
    vec3 h, L = shell(p, uDir[i], h); v = vis(i, p);
    if (uSun.w > 0.0) { L = uSun.rgb * (h.z < ${(-D + 0.001).toFixed(4)} ? leaks(h) : 0.0); open = L * v; return L * v; }
    open = L; return mix(uBounce * (0.35 + 0.65 * smoothstep(0.0, 1.0, p.y)), L, v);
  }`;

const quadVS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const LUM = 'vec3(0.2126, 0.7152, 0.0722)';

export async function bake({ renderer, scene, layer, opt, sun, turn = coveredTurn }) {
  scene = bakeScene(scene, [layer]);
  const { N, depth, floorPx, wallPx, voxel } = opt, K = 4;
  const nx = Math.round(2 * W / voxel), nz = Math.round(2 * D / voxel), ny = Math.round(H / voxel), cols = 8, rows = Math.ceil(ny / cols);
  const HF = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
  const NE = { ...HF, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
  const rad = roomRadiance(), dRT = depthTarget(depth * 2);
  const acc = { floor: new THREE.WebGLRenderTarget(floorPx, floorPx, NE), wall: new THREE.WebGLRenderTarget(wallPx, wallPx, NE), a: new THREE.WebGLRenderTarget(nx * cols, nz * rows, NE), b: new THREE.WebGLRenderTarget(nx * cols, nz * rows, NE) };

  const uni = { tDepth: { value: dRT.depthTexture }, tRad: { value: rad }, uM: { value: [0, 1, 2, 3].map(() => new THREE.Matrix4()) }, uDir: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) },
    uK: { value: new THREE.Vector4() }, uSun: { value: new THREE.Vector4(0, 0, 0, 0) }, uBounce: { value: new THREE.Vector3(0.11, 0.105, 0.097) }, uTexel: { value: 0.5 / depth }, uW: { value: 4 * Math.PI / N }, uCount: { value: K } };
  const mk = (head, body) => new THREE.ShaderMaterial({ uniforms: uni, vertexShader: quadVS, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation,
    fragmentShader: GATHER(K) + 'varying vec2 vUv; uniform float uW; uniform int uCount;' + head + `void main() { vec4 o = vec4(0.0); vec3 P, Nn; ${body} gl_FragColor = o; }` });
  // alpha of the planar maps accumulates the unoccluded luminance, so AO can be divided out later
  const planar = `for (int i = 0; i < ${K}; i++) { if (i >= uCount) break; float c = dot(uDir[i], Nn) * uW; if (c <= 0.0) continue; float v; vec3 op, l = arrive(i, P, v, op); o += vec4(l, dot(op, ${LUM})) * c; }`;
  const vox = `vec2 f = floor(gl_FragCoord.xy), t = floor(f / vec2(${nx}.0, ${nz}.0)); vec2 q = f - t * vec2(${nx}.0, ${nz}.0) + 0.5; float ly = t.y * ${cols}.0 + t.x + 0.5;
    P = vec3((q.x / ${nx}.0 - 0.5) * ${(2 * W).toFixed(3)}, ly / ${ny}.0 * ${H.toFixed(3)}, (q.y / ${nz}.0 - 0.5) * ${(2 * D).toFixed(3)}); P = clamp(P, vec3(${-W + 0.03}, 0.03, ${-D + 0.03}), vec3(${W - 0.03}, ${H - 0.03}, ${D - 0.03}));
    for (int i = 0; i < ${K}; i++) { if (i >= uCount) break; float v; vec3 op, l = arrive(i, P, v, op) * uW / 12.56637; `;
  const wallHead = '';
  const I = 0.02;
  const mats = {
    floor: mk('', `P = vec3((vUv.x - 0.5) * ${(2 * W).toFixed(3)}, 0.003, (vUv.y - 0.5) * ${(2 * D).toFixed(3)}); Nn = vec3(0.0, 1.0, 0.0); ${planar}`),
    wall: mk(wallHead, `vec2 c = vUv * vec2(2.0, 4.0), q = fract(c); float col = floor(c.x), row = floor(c.y), s = col * 2.0 - 1.0;
      if (row < 0.5) { P = vec3(s * ${W - I}, q.y * ${H.toFixed(2)}, (q.x - 0.5) * ${(2 * D).toFixed(3)}); Nn = vec3(-s, 0.0, 0.0); }
      else if (row < 1.5) { P = vec3((q.x - 0.5) * ${(2 * W).toFixed(3)}, q.y * ${H.toFixed(2)}, s * ${D - I}); Nn = vec3(0.0, 0.0, -s); }
      else { P = vec3((vUv.x * 2.0 - 0.5) * ${(2 * W).toFixed(3)}, ${H - I}, ((vUv.y - 0.5) * 2.0 - 0.5) * ${(2 * D).toFixed(3)}); Nn = vec3(0.0, -1.0, 0.0); if (col > 0.5) discard; } ${planar}`),
    a: mk('', vox + `o += vec4(l, uSun.w > 0.0 ? 0.0 : v * uW / 12.56637); }`),
    b: mk('', vox + `o += vec4(uDir[i] * dot(l, ${LUM}), dot(op, ${LUM}) * uW / 12.56637); }`),
  };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.Camera(); quad.frustumCulled = false; qs.add(quad);
  const blit = (mat, rt, l) => { quad.material = mat; renderer.setRenderTarget(rt, l); renderer.render(qs, qc); };

  const save = { rt: renderer.getRenderTarget(), ac: renderer.autoClear, col: renderer.getClearColor(new THREE.Color()), al: renderer.getClearAlpha() };
  renderer.autoClear = false; renderer.setClearColor(0, 0);
  for (const k in acc) { renderer.setRenderTarget(acc[k]); renderer.clear(); }

  const cam = new THREE.OrthographicCamera(), dir = new THREE.Vector3(), GA = Math.PI * (3 - Math.sqrt(5));
  const order = [...Array(N).keys()];
  const gather = () => { for (const k of ['floor', 'wall', 'a', 'b']) blit(mats[k], acc[k]); };
  // somebody else may draw while the bake waits, so it leaves the renderer the way it found it
  const pause = async () => { renderer.setRenderTarget(save.rt); renderer.autoClear = save.ac; renderer.setClearColor(save.col, save.al); await turn(); renderer.autoClear = false; renderer.setClearColor(0, 0); };
  for (let b = 0; b < N; b += K) {
    uni.uCount.value = Math.min(K, N - b);
    renderer.setRenderTarget(dRT); renderer.clear();
    let range = 1;
    for (let i = 0; i < K && b + i < N; i++) {
      const k = order[b + i], y = 1 - 2 * (k + 0.5) / N, r = Math.sqrt(1 - y * y), a = GA * k;
      dir.set(Math.cos(a) * r, y, Math.sin(a) * r); uni.uDir.value[i].copy(dir);
      range = fitOrtho(cam, dir, ...BOX);
      dRT.viewport.set((i & 1) * depth, (i >> 1) * depth, depth, depth); renderer.setRenderTarget(dRT);
      renderDepth(renderer, scene, cam, layer); shadowMatrix(cam, uni.uM.value[i]);
    }
    uni.uK.value.x = 0.012 / range;
    gather();
    renderer.getContext().flush(); await pause();
  }
  if (sun) {   // one extra, sharp direction using the whole depth target
    dir.copy(sun.dir).normalize(); const range = fitOrtho(cam, dir, ...BOX);
    dRT.viewport.set(0, 0, depth * 2, depth * 2); renderer.setRenderTarget(dRT); renderer.clear(); renderDepth(renderer, scene, cam, layer);
    shadowMatrix(cam, uni.uM.value[0]); uni.uDir.value[0].copy(dir); uni.uCount.value = 1; uni.uK.value.x = 0.012 / range; uni.uSun.value.set(sun.color.r, sun.color.g, sun.color.b, 1); uni.uW.value = 1;
    gather();
  }

  // resolve: alpha becomes occluded / unoccluded, light smoothing for the wall and floor maps
  const res = (src, blur) => new THREE.ShaderMaterial({ uniforms: { t: { value: src.texture } }, vertexShader: quadVS, depthTest: false, depthWrite: false,
    fragmentShader: `uniform sampler2D t; varying vec2 vUv; void main() { ivec2 p = ivec2(gl_FragCoord.xy), m = textureSize(t, 0) - 1; vec4 s = vec4(0.0); float w = 0.0;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { ivec2 q = p + ivec2(x, y); ${blur ? 'ivec2 c = m + 1; c = ivec2(c.x / 2, c.y / 4); if (q.x / c.x != p.x / c.x || (q.y / c.y != p.y / c.y && p.y < 2 * c.y)) continue;' : ''} q = clamp(q, ivec2(0), m); float k = float((2 - abs(x)) * (2 - abs(y))); s += texelFetch(t, q, 0) * k; w += k; }
      s /= w; gl_FragColor = vec4(s.rgb, clamp(dot(s.rgb, ${LUM}) / max(s.a, 1e-4), 0.0, 1.0)); }` });
  const out = { floor: new THREE.WebGLRenderTarget(floorPx, floorPx, HF), wall: new THREE.WebGLRenderTarget(wallPx, wallPx, HF) };
  out.floor.texture.anisotropy = 4;
  const floorResolve = res(acc.floor, false), wallResolve = res(acc.wall, true);
  blit(floorResolve, out.floor); blit(wallResolve, out.wall);

  // volume resolve: voxels buried in furniture borrow from their open neighbours so surfaces do not pick up black
  const v3 = () => { const t = new THREE.WebGL3DRenderTarget(nx, nz, ny); Object.assign(t.texture, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }); t.depthBuffer = false; return t; };
  out.volA = v3(); out.volB = v3();
  const vr = (pickB) => new THREE.ShaderMaterial({ uniforms: { a: { value: acc.a.texture }, b: { value: acc.b.texture }, uL: { value: 0 } }, vertexShader: quadVS, depthTest: false, depthWrite: false,
    fragmentShader: `uniform sampler2D a, b; uniform int uL; varying vec2 vUv; void main() { ivec3 p = ivec3(ivec2(gl_FragCoord.xy), uL), m = ivec3(${nx - 1}, ${nz - 1}, ${ny - 1}); vec4 A = vec4(0.0), B = vec4(0.0); float w = 0.0, raw = 0.0;
      for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { ivec3 q = clamp(p + ivec3(x, y, z), ivec3(0), m); ivec2 c = ivec2(q.z - (q.z / ${cols}) * ${cols}, q.z / ${cols}) * ivec2(${nx}, ${nz}) + q.xy;
        vec4 s = texelFetch(a, c, 0), r = texelFetch(b, c, 0); bool me = x == 0 && y == 0 && z == 0; if (me) raw = s.a; float k = me ? 1.6 * smoothstep(0.03, 0.12, s.a) + 0.002 : 0.10 * smoothstep(0.06, 0.2, s.a) / float(abs(x) + abs(y) + abs(z)); A += s * k; B += r * k; w += k; }
      A /= w; B /= w; ${pickB ? `gl_FragColor = vec4(B.xyz, clamp(dot(A.rgb, ${LUM}) / max(B.a, 1e-4), 0.0, 1.0));` : 'gl_FragColor = vec4(A.rgb, raw);'} }` });
  const ma = vr(false), mb = vr(true);
  for (let l = 0; l < ny; l++) { ma.uniforms.uL.value = mb.uniforms.uL.value = l; blit(ma, out.volA, l); blit(mb, out.volB, l); }

  renderer.setRenderTarget(save.rt); renderer.autoClear = save.ac; renderer.setClearColor(save.col, save.al);
  for (const k in acc) acc[k].dispose(); dRT.dispose(); rad.dispose(); for (const k in mats) mats[k].dispose(); quad.geometry.dispose();
  for (const m of [floorResolve, wallResolve, ma, mb]) m.dispose();
  out.bytes = (floorPx * floorPx + wallPx * wallPx + 2 * nx * ny * nz) * 8;
  return out;
}
