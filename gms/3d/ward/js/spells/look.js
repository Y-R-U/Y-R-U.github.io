// How the spells of the magical world look: fire that burns, ice that is cold, light that fades. No outlines, no flat colour.
// js/fx keeps its shapes, movement and pools; dress() gives them these surfaces and colours. The realistic set (fx.real) is another matter and not touched.
import * as THREE from 'three';
import { INK, OUT, PAL_FRAG } from '../fx/glsl.js';
import { PAL, PAL_NAMES, PAL_COLORS } from '../fx/palette.js';
import { preset } from '../fx/index.js';
import { LAMPS_GLSL, LAMP_UNIFORMS } from '../mobs/material.js';

// hottest, bright, body, shade; then how much it is light rather than matter, and how much of its inner drawing shows
const P = {
  ember:  ['#ffd9a0', '#f08a30', '#a8380c', '#240a04', 0.86, 0.50],
  flame:  ['#fff0d2', '#ffb458', '#d2641a', '#3c1406', 0.92, 0.40],
  smoke:  ['#5d5955', '#403d3a', '#292725', '#0d0c0c', 0.00, 0.45],
  frost:  ['#dfe9ee', '#8facba', '#3a5a6c', '#0e191f', 0.45, 0.50],
  snow:   ['#d8e2e7', '#a3b3bb', '#6b7c86', '#232d33', 0.15, 0.40],
  strike: ['#f2f3f2', '#b4bcc2', '#5e6a74', '#14181c', 0.75, 0.50],
  dust:   ['#857b6c', '#61584c', '#3f382f', '#171411', 0.00, 0.50],
  ward:   ['#e6eef2', '#94b0c0', '#3d5f74', '#0d1820', 0.75, 0.40],
  thorn:  ['#76814f', '#4a5832', '#29361f', '#0b110a', 0.00, 0.70],
  heal:   ['#fff0cc', '#e6be76', '#9c6c28', '#261706', 0.85, 0.40],
  gold:   ['#fff2d4', '#eebf72', '#a56d22', '#2a1806', 0.80, 0.50],
  will:   ['#dadeea', '#858daf', '#363d5e', '#0c0e18', 0.65, 0.60],
  cyan:   ['#f6f7ff', '#b3c2f2', '#4c62b8', '#0c1430', 0.96, 0.40],
  goo:    ['#93a0a8', '#6d7b84', '#49555e', '#1a2127', 0.00, 0.40],
  petal:  ['#cbb9a2', '#94806a', '#5b4a3a', '#1c1510', 0.00, 0.60],
  rock:   ['#8a8175', '#625b52', '#3d3934', '#131210', 0.00, 0.80],
  bark:   ['#6d5c42', '#473a29', '#291f16', '#0d0906', 0.00, 0.80],
};
const COL = [], META = [], c = new THREE.Color(); for (const k of PAL_NAMES) { const p = P[k]; for (let j = 0; j < 4; j++) { if (p) c.set(p[j]); else { const o = PAL_COLORS[PAL[k] * 4 + j]; c.setRGB(o.x, o.y, o.z, THREE.LinearSRGBColorSpace); } COL.push(new THREE.Vector3(c.r, c.g, c.b)); } META.push(new THREE.Vector4(p ? p[4] : 0.5, p ? p[5] : 0.5, 0, 0)); }
const LIGHT = Object.fromEntries(PAL_NAMES.map((k, i) => [k, COL[i * 4 + 2].clone().lerp(COL[i * 4 + 1], 0.45)]));

// Same call as the inked version in js/fx/glsl.js: height of the shape in, premultiplied colour out. What glows is added to the dark, what is smoke or stone covers it.
const SOFT = /* glsl */`
vec4 inkRamp(float h, float cut, float det, float halo, float op, float inkK) {
  float d = clamp((h - cut) / max(1.0 - cut, 0.08), 0.0, 1.0), m = d + (det - 0.5) * vMeta.y, light = vMeta.x, a = mix(d * (2.0 - d) * 0.85, d * (0.45 + 0.55 * d), light);
  vec3 c = mix(vInkC, vMid, smoothstep(-0.12, 0.34, m)); c = mix(c, vLight, smoothstep(0.26, 0.74, m)); c = mix(c, vCore, smoothstep(0.66, 1.02, m));
  vec3 g = mix(vMid, vLight, clamp(halo * 1.2, 0.0, 1.0)); g = mix(g, vCore, smoothstep(0.62, 1.0, halo));
  a *= op; halo *= halo * (1.6 - 0.6 * halo) * op * light * (1.0 - a);
  return vec4(c * a + g * halo * 0.75, a * (1.0 - 0.92 * light));
}
`;
const LIT = /* glsl */`
${LAMPS_GLSL}
float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`;
const solid = body => /* glsl */`
${PAL_FRAG} varying vec3 vN; varying vec3 vV; varying vec3 vO; varying vec4 vF;
${LIT}
void main() { vec3 n = normalize(vN), v = normalize(vV), p = cameraPosition - vV, to, c; float al = 1.0; ${body} gl_FragColor = vec4(c, al);
  ${OUT} }`;
const BODY = {
  // ice and slabs of stone: palettes that are part light let some of it through
  crystal: `float ice = smoothstep(0.05, 0.3, vMeta.x), t = clamp(vO.y, 0.0, 1.0), f = 1.0 - max(0.0, dot(n, v)); vec3 q = vO * 6.0 + vF.z; float big = n3(q), crack = smoothstep(0.055, 0.0, abs(n3(q * 1.7 + 4.0) - 0.5)) * smoothstep(0.35, 0.7, big);
    vec3 b = normalize(n + (vec3(n3(q * 5.0), n3(q * 5.0 + 7.0), n3(q * 5.0 + 13.0)) - 0.5) * 0.45), L = mbLight(p, b, 0.5, to), k; to = normalize(to + vec3(0.0, 0.05, 0.0)); vec3 S = mbLight(p, normalize(reflect(-v, b) + vec3(0.0, 0.3, 0.0)), 0.4, k);
    vec3 stone = mix(vInkC, vMid, 0.35 + 0.9 * big) * L * 1.2, deep = mix(vInkC, vMid, 0.25 + 0.55 * t + 0.35 * big) * (0.45 + 0.75 * L) + vMid * pow(max(0.0, dot(-n, to) * 0.5 + 0.5), 2.0) * 0.35;
    deep = mix(deep, vLight * (0.35 + 0.5 * L), crack * 0.55 + 0.35 * smoothstep(0.75, 1.0, t)); deep += S * vLight * (0.10 + 0.75 * pow(f, 2.5)) * 0.8 + mbLight(p, to, 0.0, k) * pow(max(0.0, dot(b, normalize(v + to))), 60.0) * 1.3;
    c = mix(stone, deep, ice) + vCore * vF.y * 0.25;`,
  rock: `float a = n3(vO * 7.0 + vF.z), e = n3(vO * 21.0); vec3 b = normalize(n + (vec3(e, a, n3(vO * 19.0 + 5.0)) - 0.5) * 0.6), L = mbLight(p, b, 0.3, to); c = mix(vInkC, vMid, 0.3 + 0.7 * a + 0.35 * e) * L * 1.25 + vMid * vF.y * 0.4;`,
  // a ball of fire has no surface: it thins out towards its rim
  blob: `float f = max(0.0, dot(n, v)); vec3 q = vO * 2.4 + vec3(0.0, 0.0, uTime * (vF.w < 0.5 ? 5.0 : 0.9)) + vF.z; float a = n3(q) * 0.6 + n3(q * 2.3 + 3.0) * 0.28 + n3(q * 5.1) * 0.12, m = a * 1.05 + (f - 0.60) * 0.75;
    c = mix(vInkC, vMid, smoothstep(0.10, 0.42, m)); c = mix(c, vLight, smoothstep(0.38, 0.72, m)); c = mix(c, vCore, smoothstep(0.70, 1.0, m)); al = smoothstep(0.06, 0.62, f * (0.65 + 0.7 * a)); c *= al * 1.1; al *= 0.45;`,
};
const VINE = `float bark = n3(vec3(vO.x * 2.0, vO.y * 46.0, vF.z)), L0 = n3(vec3(vO.x * 7.0, vO.y * 160.0, vF.z)); vec3 b = normalize(n + (vec3(L0, bark, L0) - 0.5) * 0.5), L = mbLight(p, b, 0.35, to); c = mix(vInkC, vMid, 0.35 + 0.8 * bark) * (0.6 + 0.6 * L0); c = mix(c, vec3(0.30, 0.25, 0.17), vF.y * smoothstep(1.0, 2.6, vO.z)); c = c * L * 1.25 + pow(1.0 - max(0.0, dot(n, v)), 3.0) * L * 0.05;`;
// The shield: thickened air. Seen from inside it stays out of the way until something strikes it.
const DOME = /* glsl */`${PAL_FRAG} uniform float uFloor; varying vec3 vB; varying vec3 vN; varying vec3 vV; varying vec4 vS; varying vec4 vH;
${LIT}
void main() {
  if (vS.w < uFloor) discard; vec3 v = normalize(vV), n = normalize(vN); float side = gl_FrontFacing ? 1.0 : 0.0; n *= side * 2.0 - 1.0; float f = 1.0 - max(0.0, dot(n, v));
  float rise = vS.x * 2.3 - 1.15 - vN.y, open = smoothstep(0.0, 0.25, rise), front = open * smoothstep(0.9, 0.05, rise), low = pow(max(0.0, 1.0 - (vS.w - uFloor) / 0.7), 3.0);
  vec3 q = vN * 2.2 + vec3(0.0, -uTime * 0.16, uTime * 0.05); float a = n3(q + n3(q * 1.9) * 1.6), veil = smoothstep(0.50, 0.86, a), vein = smoothstep(0.045, 0.0, abs(n3(q * 2.1 + 5.0) - 0.5));
  float wave = exp(-pow((vH.x - vH.y * 3.2) * 5.5, 2.0)) * exp(-vH.y * 2.0), star = smoothstep(0.075, 0.0, abs(n3(vN * 7.0) - 0.5)) * exp(-vH.x * vH.x * 3.5) * exp(-vH.y * 2.6);
  float rim = pow(f, 2.6), k = rim * mix(0.10, 0.40, side) + veil * mix(0.03, 0.09, side) + vein * mix(0.02, 0.10, side) * (0.4 + rim) + low * 0.16 + front * 0.20 + wave * 0.42 + star * 0.9;
  vec3 to, S = mbLight(cameraPosition - vV, normalize(reflect(-v, n)), 0.3, to); vec3 c = mix(vMid, vLight, clamp(k * 1.3, 0.0, 1.0)); c = mix(c, vCore, clamp(wave * 0.6 + star, 0.0, 1.0)) * (0.55 + 0.35 * S);
  k = clamp(k, 0.0, 1.0) * open * (1.0 - vS.y) * vS.z; if (k < 0.004) discard; gl_FragColor = vec4(c * k * 0.8, k * 0.35);
  ${OUT} }`;

function redo(mesh, fragment, more = {}, uniforms = {}) {
  const o = mesh.material, m = new THREE.ShaderMaterial({ name: mesh.name, uniforms: { ...o.uniforms, uPal: { value: COL }, uMeta: { value: META }, ...uniforms }, defines: { ...o.defines }, vertexShader: o.vertexShader, fragmentShader: fragment, toneMapped: false, transparent: o.transparent, depthWrite: o.depthWrite, side: o.side, blending: o.blending, blendSrc: o.blendSrc, blendDst: o.blendDst, blendSrcAlpha: o.blendSrcAlpha, blendDstAlpha: o.blendDstAlpha, ...more }); mesh.material = m; o.dispose();
}
// the outline half of a shape is never drawn
const bare = g => { const h = g.attributes.aHull.array, I = g.index.array, o = []; for (let i = 0; i < I.length; i += 3) if (h[I[i]] < 0.5) o.push(I[i], I[i + 1], I[i + 2]); g.setIndex(o); };
const done = new WeakMap();
// Returns the kit that art.js draws with: fx itself with its own colours of light.
export function dress(fx) {
  if (done.has(fx)) return done.get(fx); const AIR = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  for (const p of [fx.sprites, fx.decals, fx.ribbons]) redo(p.mesh, p.mesh.material.fragmentShader.replace(INK, SOFT));
  for (const [p, k] of [[fx.crystals, 'crystal'], [fx.rocks, 'rock'], [fx.blobs, 'blob']]) { bare(p.mesh.geometry); p.tris = p.mesh.geometry.index.count / 3; redo(p.mesh, solid(BODY[k]), k === 'blob' ? AIR : {}, LAMP_UNIFORMS); if (k === 'blob') p.mesh.renderOrder = 23; }
  bare(fx.vines.mesh.geometry); fx.vines.tris = fx.vines.mesh.geometry.index.count / 3; redo(fx.vines.mesh, solid(VINE), { side: THREE.DoubleSide }, LAMP_UNIFORMS); redo(fx.bubbles.mesh, DOME, {}, LAMP_UNIFORMS);
  const kit = Object.create(fx); kit.light = (pal, ...a) => { const l = fx.light(pal, ...a); l.c.copy(LIGHT[pal] || LIGHT.flame); return l; }; done.set(fx, kit); return kit;
}

export const SPARK = preset({ cell: 'needle', pal: ['flame', 'ember'], life: [0.16, 0.42], size: [0.010, 0.022], grow: 0.5, speed: [0.6, 2.2], up: [0.2, 0.9], grav: 7, drag: 1.4, stretch: 1.1, glow: 0.5, hold: 0.5 });
export const CHIP = preset({ cell: 'soft', pal: 'ember', life: [0.08, 0.16], size: [0.02, 0.045], glow: 0.55, hold: 0.3 });
