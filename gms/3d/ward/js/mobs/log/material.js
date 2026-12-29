// Bark with something alight a long way in, raw wood, roots. Lit like every creature.
import * as THREE from 'three';
import { WORLD, WAVE_GLSL, LAMPS_GLSL, LAMP_UNIFORMS } from '../material.js';
import { SHADE } from '../ibis/material.js';
import { T } from '../../twin/look.js';
export const M = { bark: 0, wood: 1, gum: 2, tooth: 3, eye: 4, root: 5 };
export function logMaterial() {
  const u = { ...WORLD, ...LAMP_UNIFORMS, bgSun: SHADE.bgSun, bgSunM: SHADE.bgSunM, bgSunOn: SHADE.bgSunOn, twDet: T.twDet, uGlow: { value: 0 }, uHeat: { value: 0 }, uLid: { value: 0 }, uHit: { value: 0 }, uHitD: { value: new THREE.Vector3(0, 0, 1) }, uLie: { value: 0 }, uAir: { value: 0 } };
  return new THREE.ShaderMaterial({ name: 'mob-log', uniforms: u, vertexColors: true, side: THREE.DoubleSide,
    vertexShader: `${WAVE_GLSL}
attribute vec4 fx4; varying vec3 vP, vN, vB, vC; varying vec4 vF; uniform float uLie, uAir;
#include <common>
#include <skinning_pars_vertex>
void main() { vB = position; vC = color; vF = fx4; vec3 objectNormal = normal, transformed = position;
  if (fx4.w > 0.5 && abs(fx4.w - uLie) < 0.5) { float k = 1.0 - smoothstep(0.6, 1.5, abs(position.z)); transformed += vec3(position.x * 0.075, max(0.0, position.y - 0.2) * 0.095, 0.0) * uAir * (0.35 + 0.65 * k); }
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * objectNormal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${WAVE_GLSL}
${LAMPS_GLSL}
uniform sampler2D twDet, bgSun; uniform mat4 bgSunM; uniform float bgSunOn, uGlow, uHeat, uLid, uHit, uLie, uAir; uniform vec3 uHitD;
varying vec3 vP, vN, vB, vC; varying vec4 vF;
float shadow(vec3 P, vec3 N) { if (bgSunOn < 0.5) return 1.0; vec3 c = (bgSunM * vec4(P + N * 0.10, 1.0)).xyz; if (any(lessThan(c, vec3(0.0))) || any(greaterThan(c, vec3(1.0)))) return 1.0; float a = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); vec2 r = vec2(cos(a), sin(a)) * 0.0011; return 0.5 * (step(c.z, texture2D(bgSun, c.xy + r).x) + step(c.z, texture2D(bgSun, c.xy - r).x)); }
vec3 lit(vec3 P, vec3 N, float wrap, float sh) { vec3 to; if (mbUse > 0.5) return mbLight(P, N, wrap, to); return mix(mbGround, mbSky, N.y * 0.5 + 0.5) * 0.62 + mbKeyC * mix(0.12, 1.0, sh) * max(0.0, (dot(N, mbKeyD) + wrap) / (1.0 + wrap)); }
void main() {
  if (mbGone(vP)) discard; int k = int(vF.x + 0.5); vec3 V = normalize(cameraPosition - vP), N = normalize(vN), c = vC, o; if (!gl_FrontFacing) N = -N; float sh = shadow(vP, N), ndv = clamp(dot(N, V), 0.0, 1.0), own = vF.w < 0.5 ? 1.0 : abs(vF.w - uLie) < 0.5 ? 1.0 : 0.0;
  // a light that wanders about in there
  float slow = 0.62 + 0.38 * sin(vB.z * 2.3 - twTime * 1.3 + sin(vB.y * 3.0 + twTime * 0.7)), fire = own * uGlow * slow; vec3 ember = mix(vec3(0.85, 0.16, 0.02), vec3(1.35, 0.62, 0.16), clamp(uHeat + 0.35 * slow, 0.0, 1.0));
  if (k == 0) {
    float y0 = vF.w < 0.5 ? 0.80 : 0.33, a = atan(vB.y - y0, vB.x); vec2 q = vec2(a * 0.62, vB.z * 0.36); vec4 g1 = texture2D(twDet, q), g2 = texture2D(twDet, q * vec2(3.1, 1.7) + 0.31);
    // plates of bark between long furrows; what is under them only shows where it has split right through
    float deep = clamp(vF.y * 0.85 + 0.9 * (0.50 - g1.b) + 0.35 * (0.5 - g2.g), 0.0, 1.0), split = smoothstep(0.62, 0.92, vF.y + 0.55 * (0.5 - g2.b) + 0.25 * (0.5 - g1.r)); c *= mix(1.25, 0.42, deep) * (0.72 + 0.6 * g2.r);
    N = normalize(N + (vec3(g1.r, g2.g, g1.g) - 0.5) * 0.85); vec3 L = lit(vP, N, 0.22, sh) * vF.z * mix(1.0, 0.45, deep); o = c * L + pow(1.0 - ndv, 3.2) * mbSky * 0.10 * (1.0 - deep) * vF.z;
    o += ember * fire * (split * split * 0.95 + 0.10 * smoothstep(0.45, 0.95, deep));
  } else if (k == 1) { vec4 g = texture2D(twDet, vec2(vB.x + vB.y, vB.z) * 1.6), h = texture2D(twDet, vec2(vB.z * 3.0, (vB.x - vB.y) * 5.0)); c *= (0.62 + 0.8 * g.b * (0.6 + 0.8 * h.g)) * (vF.w > 0.5 ? 0.42 : 1.0); N = normalize(N + (g.rgb - 0.5) * 0.55); o = c * lit(vP, N, 0.35, sh) * vF.z + (vF.w < 0.5 ? ember * fire * 0.45 * smoothstep(0.3, 1.0, vF.y) : vec3(0.0)); }
  else if (k == 2) { vec4 g = texture2D(twDet, vec2(vB.x * 1.4, vB.z * 0.9 + vB.y)), h = texture2D(twDet, vec2(vB.x * 3.0 + vB.y * 2.0, vB.z * 5.0)); c *= 0.6 + 0.9 * h.b; N = normalize(N + (h.rgb - 0.5) * 0.7); vec3 H = normalize(V + mbKeyD); float d = vF.y, vein = smoothstep(0.05, 0.0, abs(texture2D(twDet, vec2(atan(vB.x, vB.y - 0.8) * 0.16, vB.z * 0.42)).g - 0.5 + 0.03 * (h.r - 0.5))); o = c * lit(vP, N, 0.4, sh) * (1.0 - 0.85 * d) + 0.35 * pow(max(dot(N, H), 0.0), 24.0) * mbKeyC * sh; o += ember * uGlow * (0.02 + 0.42 * d * d * d * (0.55 + 0.45 * slow) + 0.80 * vein * (0.15 + 0.85 * d)) * (0.45 + 0.5 * uHeat); }
  else if (k == 3) { vec4 g = texture2D(twDet, vec2(vB.x * 6.0 + vB.z * 6.0, vB.y * 0.8)); c *= (0.55 + 0.7 * g.b) * mix(0.30, 1.45, vF.y); o = c * lit(vP, N, 0.55, sh) * 1.2 + ember * uGlow * 0.10 * (1.0 - vF.y) * (0.3 + uHeat); }
  else if (k == 4) { float open = 1.0 - uLid, r = vF.y; vec3 e = mix(vec3(1.6, 1.15, 0.50), vec3(0.95, 0.28, 0.03), smoothstep(0.25, 1.0, r)); e *= 1.0 - 0.97 * smoothstep(0.42, 0.30, r); o = 1.5 * e * open * min(1.0, uGlow * 1.6) + vec3(0.012, 0.007, 0.004); }
  else { vec4 g = texture2D(twDet, vec2(vB.y * 0.8 + vB.x, vB.z * 5.0 + vB.x * 2.0)), h = texture2D(twDet, vec2(vB.y * 3.1, vB.x * 3.0 + vB.z * 4.0)); c *= 0.55 + 0.95 * g.b * (0.6 + 0.8 * h.r); N = normalize(N + (vec3(g.r, h.g, g.g) - 0.5) * 0.7); o = c * lit(vP, N, 0.28, sh) + pow(1.0 - ndv, 3.0) * mbSky * 0.12; o += ember * fire * 0.22 * vF.y * smoothstep(0.52, 0.72, h.b); }
  o *= 1.0 + own * uHit * (0.6 + 1.2 * max(0.0, dot(N, uHitD))); o += own * uHit * vec3(0.10, 0.055, 0.02) * max(0.0, dot(N, uHitD)); gl_FragColor = vec4(o, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
}
