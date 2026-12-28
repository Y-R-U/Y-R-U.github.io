// Added to every material in the scene: which world a pixel belongs to, and how the other world colours it.
// During a switch a ragged ring runs out from the player (or back in); outside switches the whole thing is one uniform branch.
import * as THREE from 'three';
import { WORLD_GLSL, LANTERN_GLSL } from '../skins/magic/world.js';
import { TEX } from '../skins/magic/texture.js';
import { volC, volD, LANTERNS } from '../skins/magic/light.js';

export const GLOWS = 6;
export const T = {
  twTime: { value: 0 },
  twWave: { value: new THREE.Vector4(0, 0, 0, 0) },       // centre, radius
  twMix: { value: new THREE.Vector4(0, 0, 0, 0) },        // world inside, world outside (1 = magic), ring strength, unease 0..1
  twThin: { value: new THREE.Vector4(0, -99, 0, 0) },     // a thin place: where, and how strongly it shows; see js/game/thin.js
  twThinS: { value: new THREE.Vector4(1, 0, 1, 0) },      // towards the sun (x, z), radius, how far the hero is on the way over
  twGlowP: { value: Array.from({ length: GLOWS }, () => new THREE.Vector4(0, -9, 0, 1)) },
  twGlowC: { value: Array.from({ length: GLOWS }, () => new THREE.Vector3()) },
  twVolC: { value: volC }, twVolD: { value: volD }, twDet: { get value() { return TEX.det; } }, twWallT: { get value() { return TEX.wall; } }, twFloorT: { get value() { return TEX.floor; } }, twLan: { value: LANTERNS.map(p => new THREE.Vector3(...p)) },
};
const VERT = '\n vTw = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#ifdef TW_FLORA\n vK = vec4(uv1, uv); twFlora(vTw, normalize(mat3(modelMatrix) * normal), uv, uv1);\n gl_Position = projectionMatrix * viewMatrix * vec4(vTw, 1.0);\n#endif\n#ifdef TW_SHELL\n vGone = twGone;\n#endif\n';
// uv1.x says what a vertex of a magical form does: 0 sways in the wind (uv = how far, phase), 1 eye, 2 breathes (uv1.y = metres),
// 3 flame (uv1.y = metres above the wick), 4 glow that flows along (uv1.y), 5 far-seeing pool, 6 view outside, 7 floats (uv1.y = metres). The fraction is a phase.
const VPARS = `varying vec3 vTw; uniform float twTime;
#ifdef TW_SHELL
attribute float twGone; varying float vGone;
#endif
#ifdef TW_FLORA
#ifndef USE_UV1
attribute vec2 uv1;
#endif
varying vec4 vK;
void twFlora(inout vec3 p, vec3 n, vec2 k, vec2 m) {
  if (m.x < 1.0) { if (k.x > 0.0) { float t = twTime * 1.3 + k.y * 6.2832 + p.x * 1.7 + p.z * 1.3; p.x += k.x * (sin(t) * 0.035 + sin(t * 2.3) * 0.012); p.z += k.x * cos(t * 0.83) * 0.03; } }
  else if (m.x >= 2.0 && m.x < 3.0) { float t = twTime * 1.15 + fract(m.x) * 6.2832; p += n * m.y * (sin(t) + 0.25 * sin(t * 2.0 + 0.6)); }
  else if (m.x >= 3.0 && m.x < 4.0) { float t = twTime * 8.0 + fract(m.x) * 60.0; p.x += m.y * 0.35 * sin(t + m.y * 40.0) * 0.6; p.z += m.y * 0.3 * cos(t * 0.8 + m.y * 40.0) * 0.6; p.y += m.y * 0.22 * sin(t * 1.7); }
  else if (m.x >= 7.0) { float t = twTime * 0.7 + fract(m.x) * 6.2832; p.y += m.y * sin(t); p.x += m.y * 0.6 * sin(t * 0.7 + 1.0); }
}
#endif
`;
const FPARS = `${LANTERN_GLSL} varying vec3 vTw; uniform float twTime; uniform vec4 twWave, twMix, twThin, twThinS; uniform vec4 twGlowP[${GLOWS}]; uniform vec3 twGlowC[${GLOWS}];
float twH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float twN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(twH(i), twH(i + vec2(1, 0)), f.x), mix(twH(i + vec2(0, 1)), twH(i + vec2(1, 1)), f.x), f.y); }
float twEdge() { return distance(vTw, twWave.xyz) - twWave.w + (twMix.z > 0.0 ? 0.45 * (twN(vTw.xz * 2.6 + vTw.y * 1.9) - 0.5) + 0.16 * (twN(vTw.xz * 11.0 + vTw.yy * 9.0) - 0.5) : 0.0); }
float twIs(float d) { return d < 0.0 ? twMix.x : twMix.y; }
#ifdef TW_FLORA
varying vec4 vK;
#endif
#ifdef TW_SHELL
varying float vGone;
#endif
`;
const BODY = `
{ float twD = twEdge(), twM = twIs(twD);
#ifdef TW_SHELL
  if (twMix.z > 0.0 && twM > 0.5 && vGone > 0.5) discard;
#endif
#if defined(STANDARD) || defined(LAMBERT)
  vec3 twNn = normalize(normal * mat3(viewMatrix)), twGn = normalize(nonPerturbedNormal * mat3(viewMatrix));
#else
  vec3 twNn = normalize(cross(dFdx(vTw), dFdy(vTw))), twGn = twNn;
#endif
  float twTh = 0.0; vec3 twTq = vTw - twThin.xyz;
  if (twThin.w > 0.0 && dot(twTq.xz, twTq.xz) < 12.0 && abs(twTq.y) < 3.2) { float r = length(twTq.xz), R = twThinS.z; twTh = twThin.w * (1.0 - smoothstep(R * 0.45, R * 1.9, r + 0.55 * (twN(vTw.xz * 1.9 + twTime * 0.25) - 0.5))) * (1.0 - smoothstep(0.7, 2.6, twTq.y)); }
  vec3 twPlain = outgoingLight;
  if (twM > 0.5) { outgoingLight = twMagic(outgoingLight, diffuseColor.rgb, vTw, twNn, twGn); if (!(dot(outgoingLight, vec3(1.0)) < 1e4)) outgoingLight = vec3(0.05); }
  if (twTh > 0.002) {
    if (twM > 0.5) outgoingLight = mix(outgoingLight, min(twPlain, vec3(1.6)) * vec3(1.08, 1.02, 0.92), min(1.0, twTh * 1.15));      // over there: a piece of plain day
    else {
      float up = smoothstep(0.25, 0.75, twGn.y), l = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722)); vec2 p = vTw.xz * 3.2; float w1 = abs(twN(p + vec2(twTime * 0.42, -twTime * 0.31)) - 0.5), w2 = abs(twN(p * 1.27 + vec2(-twTime * 0.36, twTime * 0.40) + 5.0) - 0.5), web = pow(max(0.0, 1.0 - (w1 + w2) * 2.3), 4.0);
      outgoingLight = mix(outgoingLight, vec3(l) * vec3(0.80, 0.98, 1.17), 0.66 * twTh); outgoingLight += (l + 0.05) * vec3(0.72, 0.95, 1.10) * web * twTh * (0.25 + 0.75 * up) * (0.48 + 0.9 * twThinS.w);
      // somebody's shadow, from nobody, on the side where the sun is
      vec2 d = twThinS.xy; float u = dot(twTq.xz, d), v = abs(dot(twTq.xz, vec2(-d.y, d.x)) + 0.03 * sin(u * 3.5 - twTime * 1.1)), g = clamp((u - 1.22) / 0.24, 0.0, 1.0), w = u < 1.46 ? (mix(0.06, 0.13, smoothstep(0.0, 0.7, u)) + 0.085 * smoothstep(0.7, 1.15, u)) * sqrt(1.0 - g * g * 0.93) : 0.055;
      float b = (1.0 - smoothstep(w - 0.045, w + 0.05, v)) * smoothstep(-0.03, 0.06, u) * (1.0 - smoothstep(1.58, 1.64, u)); b = max(b, 1.0 - smoothstep(0.085, 0.165, length(vec2((u - 1.73) * 0.85, v)))); outgoingLight *= 1.0 - 0.60 * b * up * min(1.0, twThin.w) * step(abs(twTq.y), 0.6);
    }
  }
  if (twMix.w > 0.0) {
    float l = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722)), a = twMix.w, s = 0.5 + 0.5 * sin(vTw.x * 0.9 + twTime * 0.7 + sin(vTw.z * 0.8 - twTime * 0.45) * 1.6 + vTw.y * 1.3);
    vec3 drift = mix(vec3(0.72, 1.10, 1.06), vec3(1.14, 0.80, 1.16), s);
    outgoingLight = mix(outgoingLight, mix(vec3(l), outgoingLight, 1.0 + 0.55 * a) * drift, 0.62 * a);
  }
  if (twMix.z > 0.0) { float r = exp(-abs(twD) * 9.0) + 0.35 * exp(-abs(twD) * 2.2); outgoingLight += twMix.z * r * mix(vec3(0.15, 1.5, 1.25), vec3(1.5, 0.75, 1.9), twN(vTw.xz * 3.0 + twTime)); } }
`;

// How the magical world looks may differ from place to place. js/places/stage.js calls this with the place's skin (or null for the ward's own look)
// before anything is hooked; a material keeps the look it was hooked with, so shared materials need a copy per place.
//   { key: 'home', glsl: replaces WORLD_GLSL (same entry point twMagic), uniforms: { name: { value } } }
export const WARD_LOOK = { key: '', glsl: WORLD_GLSL, uniforms: {} }; let LOOK = WARD_LOOK;
export const newLook = () => { LOOK = { ...WARD_LOOK }; };          // a new place; what its other world looks like may be told later
export const useLook = s => { Object.assign(LOOK, { key: s?.key ? '|' + s.key : '', glsl: s?.glsl || WORLD_GLSL, uniforms: s?.uniforms || {} }); };
const hooked = new WeakMap(), waves = new WeakMap(), raw = new WeakMap();
// A place opens with plain shaders that know nothing of the other world; they are quicker to build. The complete ones are built behind the scenes (js/engine/forge.js)
// and each material goes over with complete(m).
let plain = false, building = false, whole = new WeakSet();
export const startPlain = on => { plain = on; whole = new WeakSet(); };
export const isPlain = m => plain && !building && !whole.has(m);
export const asWhole = f => { const was = building; building = true; try { return f(); } finally { building = was; } };
export const complete = m => { whole.add(m); m.needsUpdate = true; };
export const allComplete = () => { plain = false; };
// a copy of a material as it was before any place put its light and looks into it
export function fresh(m) { const r = raw.get(m) || m, c = m.clone(); c.userData = { ...m.userData }; c.defines = m.defines && { ...m.defines }; c.onBeforeCompile = r.onBeforeCompile; c.customProgramCacheKey = r.customProgramCacheKey; return c; }
// what belongs to the place on the screen, for a place that is kept
export const packLook = () => ({ LOOK, plain, whole });
export const unpackLook = k => { ({ LOOK, plain, whole } = k); };
// kind: '' ordinary, 'flora' = made for the magical world, 'sap' = the same but wet, 'spirit' = people, 'plain' = keep readable (the player),
// 'shell' = parts of the building; vertices with twGone = 1 exist only in reality
export function hook(m, kind = '', look = LOOK) {
  if (hooked.has(m)) { const h = hooked.get(m); if (kind && !h.kind) h.kind = kind; return m; }
  if (!m || m.isShaderMaterial || !(m.isMeshStandardMaterial || m.isMeshBasicMaterial || m.isMeshLambertMaterial)) return m;
  const L = look, h = { kind, wave: false }; hooked.set(m, h); raw.set(m, { onBeforeCompile: m.onBeforeCompile, customProgramCacheKey: m.customProgramCacheKey });
  const prev = m.onBeforeCompile, base = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s, r) => {
    prev.call(m, s, r); if (isPlain(m)) return; const kind = h.kind, def = kind ? `#define TW_${kind.toUpperCase()}\n${kind === 'sap' ? '#define TW_FLORA\n' : ''}` : ''; Object.assign(s.uniforms, T, L.uniforms);
    // Only batches crossing the ring need the discard path. The regular material
    // and its transition copies can then use the very same linked program.
    if (h.wave) s.uniforms.twSide = { value: 0 };
    const clip = h.wave ? ' if (twSide != 0.0 && (twIs(twEdge()) - 0.5) * twSide > 0.0) discard;\n' : '';
    s.vertexShader = def + VPARS + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>' + VERT);
    s.fragmentShader = def + s.fragmentShader.replace(/void\s+main\s*\(\s*\)\s*\{/, x => (h.wave ? 'uniform float twSide;\n' : '') + FPARS + L.glsl + x + clip).replace('#include <opaque_fragment>', BODY + '#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => base() + (isPlain(m) ? '' : '|tw' + h.kind + L.key + (h.wave ? '|ring' : ''));
  m.needsUpdate = true; return m;
}
// Skins may change the building, once it stands and before its complete shaders are built: f(scene, turn), may be async and call `await turn()` between pieces.
const dressers = []; export const onPaint = f => dressers.push(f);
const SHELL = /^room-(?!wall|floor|tile)|^gone-/;
// Props of every place share their materials, and light and looks are built into a material for good: so each place gets copies, taken before either. The ward shell (room-*) is made afresh anyway.
function ownCopies(scene) {
  const made = new Map(), own = m => { if (!m || hooked.has(m) || /^room-/.test(m.name) || !(m.isMeshStandardMaterial || m.isMeshBasicMaterial || m.isMeshLambertMaterial)) return m; let c = made.get(m); if (!c) { c = m.clone(); c.userData = { ...m.userData }; c.defines = m.defines && { ...m.defines }; c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; made.set(m, c).set(c, c); } return c; };
  scene.traverse(o => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(own) : own(o.material); });
}
// the skins' turn: puts on and takes off what the other world does not share with this one
export async function dressAll(scene, turn) { for (const f of dressers) await f(scene, turn); }
export const hookAll = (root, kind) => { if (root.isScene) ownCopies(root); root.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) hook(m, SHELL.test(m.name) ? 'shell' : kind); }); return root; };
// true while the whole room is in the magical world and nothing is changing
export const allMagic = () => T.twMix.value.x > 0.5 && T.twMix.value.y > 0.5 && !(T.twMix.value.z > 0);

const sharedRing = new URLSearchParams(globalThis.location?.search).get('ring') !== 'separate';
export function markRing(src) {
  const h = hooked.get(src);
  if (sharedRing && h?.wave === false) h.wave = true;
}

// A copy that cuts itself off at the ring: side 1 exists only in reality, side 2 only in the magical world. Used only during a switch.
export function waveMaterial(src, side) {
  let set = waves.get(src); if (!set) waves.set(src, set = {});
  if (set[side]) return set[side];
  const m = src.clone(), prev = src.onBeforeCompile, key = src.customProgramCacheKey; m.defines = { ...src.defines };
  if (hooked.get(src)?.wave) {
    m.onBeforeCompile = (s, r) => {
      prev.call(m, s, r);
      if (s.uniforms.twSide) s.uniforms.twSide.value = side === 1 ? 1 : -1;
    };
    m.customProgramCacheKey = () => key.call(src);
    hooked.set(m, { kind: '' });
    return set[side] = m;
  }
  m.onBeforeCompile = (s, r) => { prev.call(m, s, r); s.fragmentShader = s.fragmentShader.replace(/void\s+main\s*\(\s*\)\s*\{/, x => x + ` if (twIs(twEdge()) ${side === 1 ? '>' : '<'} 0.5) discard;`); };
  m.customProgramCacheKey = () => key.call(src) + '|wave' + side; hooked.set(m, { kind: '' });
  return set[side] = m;
}
