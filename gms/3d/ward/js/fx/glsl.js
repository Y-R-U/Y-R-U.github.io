import { PAL_COLORS, PAL_META, PAL_NAMES } from './palette.js';
const N = PAL_NAMES.length;
export const SHARED = {
  uTime: { value: 0 }, uAtlas: { value: null }, uBright: { value: 1 }, uFloor: { value: 0 },
  uPal: { value: PAL_COLORS }, uMeta: { value: PAL_META },
};
export const PAL_VERT = /* glsl */`
uniform vec3 uPal[${N * 4}]; uniform vec4 uMeta[${N}]; uniform float uBright;
varying vec3 vCore; varying vec3 vLight; varying vec3 vMid; varying vec3 vInkC; varying vec2 vMeta;
void setPal(float f) { int i = int(f + 0.5); vCore = uPal[i * 4]; vLight = uPal[i * 4 + 1]; vMid = uPal[i * 4 + 2]; vInkC = uPal[i * 4 + 3]; vMeta = uMeta[i].xy; float k = 1.0 - 0.72 * uMeta[i].z * (1.0 - uBright); vCore *= k; vLight *= k; vMid *= k; vInkC *= k; }
`;
export const PAL_FRAG = /* glsl */`
uniform float uBright; uniform float uTime;
varying vec3 vCore; varying vec3 vLight; varying vec3 vMid; varying vec3 vInkC; varying vec2 vMeta;
`;
// Premultiplied output: one blend state gives solid paint, ink and glow. Over bright rooms the halo is a tint
// (it pulls the wall toward the colour), in the dark it adds light.
export const INK = /* glsl */`
vec4 inkRamp(float h, float cut, float det, float halo, float op, float inkK) {
  float aa = clamp(fwidth(h), 0.004, 0.25), span = max(1.0 - cut, 0.08);
  float body = smoothstep(cut - aa * 0.5, cut + aa * 0.8, h);
  float d = clamp((h - cut) / span, 0.0, 1.0), w = vMeta.x * inkK * mix(0.7, 1.0, uBright), ad = aa / span;
  float ink = (1.0 - smoothstep(w - ad * 0.5, w + ad, d)) * step(0.001, w);
  float m = d + (det - 0.5) * vMeta.y;
  vec3 c = mix(vMid, vLight, smoothstep(0.36, 0.43, m));
  c = mix(c, vCore, smoothstep(0.66, 0.74, m));
  c = mix(c, mix(vMid * 0.55, vInkC, mix(0.55, 1.0, uBright)), ink);
  body *= op; halo *= (1.0 - body) * op;
  vec4 tint = vec4(vMid, 1.0) * halo * 0.6, add = vec4(vMid * 0.85, 0.12) * halo;
  return vec4(c * body, body) + mix(add, tint, uBright);
}
`;
export const TOON = /* glsl */`
vec3 toon(vec3 n, vec3 v, float gloss) {
  vec3 l = normalize(vec3(0.35, 1.0, 0.45)); float k = dot(n, l) * 0.5 + 0.5, f = 1.0 - clamp(dot(n, v), 0.0, 1.0);
  vec3 c = mix(mix(vMid, vInkC, 0.5), vMid, smoothstep(0.3, 0.36, k));
  c = mix(c, vLight, smoothstep(0.66, 0.72, k));
  c = mix(c, vCore, smoothstep(0.90, 0.93, k) * gloss);
  return mix(c, vLight, smoothstep(0.62, 0.8, f) * 0.6);
}
`;
export const OUT = /* glsl */`
#include <colorspace_fragment>
`;
