// Black feathers that are never quite black: a cold sheen, pale worn edges, wax on the bill, and a wing that has been mended with whatever was there. Lit like every creature
import * as THREE from 'three';
import { WORLD, WAVE_GLSL, LAMPS_GLSL, LAMP_UNIFORMS } from '../material.js';
import { SHADE } from '../ibis/material.js';
import { T } from '../../twin/look.js';
export const M = { feather: 0, skin: 1, sail: 2, reed: 3, eye: 4, wax: 5, vane: 7 };
export function swanMaterial() {
  const u = { ...WORLD, ...LAMP_UNIFORMS, bgSun: SHADE.bgSun, bgSunM: SHADE.bgSunM, bgSunOn: SHADE.bgSunOn, twDet: T.twDet, uLid: { value: 0 }, uAnger: { value: 0 }, uHit: { value: 0 }, uHitD: { value: new THREE.Vector3(0, 0, 1) }, uLook: { value: new THREE.Vector2() }, uGust: { value: 0 } };
  return new THREE.ShaderMaterial({ name: 'mob-swan', uniforms: u, vertexColors: true, side: THREE.DoubleSide,
    vertexShader: `${WAVE_GLSL}
attribute vec4 fx4; varying vec3 vP, vN, vB, vC; varying vec4 vF; uniform float uGust;
#include <common>
#include <skinning_pars_vertex>
void main() { vB = position; vC = color; vF = fx4; vec3 objectNormal = normal, transformed = position;
  if (fx4.y > 0.0 && abs(fx4.x - 4.0) > 0.5) { float t = twTime * (1.7 + 8.0 * uGust) + position.x * 5.0 + position.z * 4.0; transformed += vec3(0.5 * sin(t * 0.7), sin(t), 0.6 * cos(t * 0.8)) * (0.016 + 0.045 * uGust) * fx4.y; }
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * objectNormal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${WAVE_GLSL}
${LAMPS_GLSL}
uniform sampler2D twDet, bgSun; uniform mat4 bgSunM; uniform float bgSunOn, uLid, uAnger, uHit; uniform vec3 uHitD; uniform vec2 uLook;
varying vec3 vP, vN, vB, vC; varying vec4 vF;
float shadow(vec3 P, vec3 N) { if (bgSunOn < 0.5) return 1.0; vec3 c = (bgSunM * vec4(P + N * 0.10, 1.0)).xyz; if (any(lessThan(c, vec3(0.0))) || any(greaterThan(c, vec3(1.0)))) return 1.0; float a = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); vec2 r = vec2(cos(a), sin(a)) * 0.0011; return 0.5 * (step(c.z, texture2D(bgSun, c.xy + r).x) + step(c.z, texture2D(bgSun, c.xy - r).x)); }
vec3 lit(vec3 P, vec3 N, float wrap, float sh) { vec3 to; if (mbUse > 0.5) return mbLight(P, N, wrap, to); return mix(mbGround, mbSky, N.y * 0.5 + 0.5) * 0.62 + mbKeyC * mix(0.12, 1.0, sh) * max(0.0, (dot(N, mbKeyD) + wrap) / (1.0 + wrap)); }
void main() {
  if (mbGone(vP)) discard; int k = int(vF.x + 0.5); vec3 V = normalize(cameraPosition - vP), N = normalize(vN), c = vC; if (!gl_FrontFacing) N = -N; float sh = shadow(vP, N);
  if (k == 4) {
    bool left = vF.w > 6.0; vec2 e = vec2(vF.w - (left ? 12.0 : 2.0), vF.y), q = e - uLook * 0.5; float a = length(q), side = left ? 1.0 : -1.0;
    c = mix(vec3(0.05, 0.04, 0.04), vec3(0.62, 0.66, 0.56), smoothstep(0.62, 0.50, a)); c = mix(c, vec3(0.95, 0.98, 0.84), smoothstep(0.40, 0.24, a)); c *= 1.0 - 0.98 * smoothstep(0.21, 0.15, a); c *= 0.55 + 0.5 * lit(vP, N, 0.6, sh); c += 0.6 * smoothstep(0.12, 0.06, length(q - vec2(-0.16, 0.22)));
    float top = 0.86 - 1.70 * uLid - 0.62 * uAnger * (0.75 + e.x * side), low = -0.90 + 0.55 * uLid, lid = max(smoothstep(top - 0.06, top, e.y), smoothstep(low + 0.06, low, e.y)); c = mix(c, vec3(0.05, 0.045, 0.05) * lit(vP, N, 0.4, sh), lid); gl_FragColor = vec4(c, 1.0);
  } else {
    vec3 L, o, H = normalize(V + mbKeyD); float ao = k == 7 ? 1.0 : mix(0.35, 1.0, vF.z), ndv = clamp(dot(N, V), 0.0, 1.0);
    if (k == 0) {
      vec4 g1 = texture2D(twDet, vec2(vB.z * 1.3 + vB.x * 0.8, vB.y * 1.9 + abs(vB.x))), g2 = texture2D(twDet, vec2(vB.z * 1.7 + vB.x, vB.y * 4.0) + 0.3); bool neck = vB.z > 0.25 && vB.y > 1.30;
      vec2 s = neck ? vec2(atan(vB.x, vB.z - 0.45) * 5.0, vB.y * 34.0) : vec2(vB.z * 11.0, vB.y * 10.0 + abs(vB.x) * 9.0); s.x += 0.5 * mod(floor(s.y), 2.0); vec2 f = fract(s) - vec2(0.5, 0.0); float edge = smoothstep(0.34, 0.60, length(f * vec2(1.0, 0.72)));
      c *= 0.70 + 0.55 * g2.b; c += vec3(0.050, 0.052, 0.058) * edge * smoothstep(0.35, 0.65, g1.g) * (neck ? 0.0 : 1.0); N = normalize(N + (vec3(g1.r, g2.g, g2.r) - 0.5) * 0.50 + vec3(0.0, neck ? 0.0 : f.y * 0.5 - 0.15, 0.0)); L = lit(vP, N, 0.35, sh) * ao; o = c * L;
      float sheen = pow(1.0 - ndv, neck ? 3.6 : 2.6); o += (mbSky * vec3(0.55, 0.75, 1.0) * 0.30 + 0.10 * L) * sheen * (0.5 + g2.b) * ao + mbKeyC * sh * pow(max(dot(N, H), 0.0), 14.0) * 0.08;
    } else if (k == 7) {
      float t = vF.z, q = vF.w, aq = abs(q), wear = (vF.x - 7.0) * 2.4, id = fract(vC.b * 731.7 + vB.x * 0.6); vec4 g = texture2D(twDet, vec2(t * 1.1 + id, q * 0.30 + id * 3.0));
      // barbs that have come apart, and a tip that has seen things
      float comb = texture2D(twDet, vec2(t * 2.3 - aq * 0.45 + id * 5.0, 0.37 + id)).r; if (aq > 0.30 && comb < 0.22 + 0.32 * wear * aq || aq > 1.0 - 1.1 * smoothstep(0.86 - 0.3 * wear, 1.02, t + 0.10 * (g.g - 0.5))) discard;
      float barb = 0.5 + 0.5 * sin((t * 60.0 - aq * 16.0) * 1.5), shaft = smoothstep(0.09, 0.03, aq) * (1.0 - 0.6 * t); c *= 0.72 + 0.35 * barb + 0.4 * (g.b - 0.4); c += vec3(0.060, 0.062, 0.068) * smoothstep(0.72, 0.98, aq + 0.25 * (g.r - 0.5)) + vec3(0.055, 0.048, 0.040) * shaft; c *= 1.0 - 0.35 * (1.0 - smoothstep(0.0, 0.25, t));
      N = normalize(N + (g.rgb - 0.5) * 0.30); L = lit(vP, normalize(N + vec3(0.0, 0.25, 0.0)), 0.7, sh); o = c * L; float sheen = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.2); o += (mbSky * vec3(0.50, 0.72, 1.0) * 0.26 + 0.09 * L) * sheen * (0.45 + 0.75 * barb) + mbKeyC * sh * pow(max(dot(N, H), 0.0), 18.0) * 0.12 * barb;
    } else if (k == 2) {
      vec4 g = texture2D(twDet, vB.xz * vec2(0.9, 0.7) + 0.13), g2 = texture2D(twDet, vB.xz * vec2(3.1, 1.3)); float t = vF.y; if (g.b + 0.35 * (g2.r - 0.5) < 0.16 + 0.34 * t * t) discard;
      float seam = smoothstep(0.035, 0.012, abs(fract(vB.x * 2.6 + 0.12 * sin(vB.z * 9.0)) - 0.5)); c *= 0.60 + 0.75 * g2.b; c *= 1.0 - 0.45 * seam; N = normalize(N + (vec3(g.r, g2.g, g.g) - 0.5) * 0.8); L = lit(vP, N, 0.9, sh); o = c * L + mbSky * pow(1.0 - ndv, 3.0) * 0.10 + 0.9 * c * lit(vP, -N, 0.8, sh);
    } else if (k == 1) { vec4 g = texture2D(twDet, vec2(vB.y * 5.0 + vB.x * 2.0, vB.z * 3.4 + vB.x)); c *= 0.7 + 0.7 * g.b; N = normalize(N + (g.rgb - 0.5) * 0.5); L = lit(vP, N, 0.2, sh) * ao; o = c * L + pow(max(dot(N, H), 0.0), 30.0) * 0.25 * mbKeyC * sh + pow(1.0 - ndv, 3.0) * mbSky * 0.20; }
    else if (k == 5) { vec4 g = texture2D(twDet, vec2(vB.y * 3.0 + vB.x * 2.0, vB.z * 2.0)); c *= 0.62 + 0.65 * g.b; L = lit(vP, N, 0.25, sh) * ao; o = c * L + (pow(max(dot(N, H), 0.0), 40.0) * 0.35 * mbKeyC * sh + mix(mbGround, mbSky, 0.5 + 0.5 * reflect(-V, N).y) * (0.03 + 0.25 * pow(1.0 - ndv, 4.0))); }
    else { vec4 g = texture2D(twDet, vec2(vB.x * 5.0 + vB.z * 5.0, vB.y * 0.9)); c *= 0.65 + 0.7 * g.b; L = lit(vP, N, 0.5, sh) * ao; o = c * L; }
    o *= 1.0 + uHit * (0.6 + 1.2 * max(0.0, dot(N, uHitD))); o += uHit * vec3(0.05, 0.06, 0.07) * max(0.0, dot(N, uHitD)); gl_FragColor = vec4(o, 1.0);
  }
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
}
