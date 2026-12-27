// Feathers, bald skin, bin bags, tin and eyes in one shader. Lit like every creature (setMobLight in ../material.js); a place may lend its own shadow map with setShade().
import * as THREE from 'three';
import { WORLD, WAVE_GLSL, LAMPS_GLSL, LAMP_UNIFORMS } from '../material.js';
import { T } from '../../twin/look.js';
const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
export const SHADE = { bgSun: { value: white }, bgSunM: { value: new THREE.Matrix4() }, bgSunOn: { value: 0 } };
// s = { map: { value }, m: { value } } or null
export function setShade(s) { SHADE.src = s; if (s) { SHADE.bgSunM.value = s.m.value; SHADE.bgSunOn.value = 1; } else { SHADE.bgSun.value = white; SHADE.bgSunOn.value = 0; } }
export const syncShade = () => { if (SHADE.src) { SHADE.bgSun.value = SHADE.src.map.value || white; SHADE.bgSunM.value = SHADE.src.m.value; } };
export const M = { feather: 0, skin: 1, bag: 2, glow: 3, eye: 4, tin: 5, cloth: 6 };
let first = null;
export function ibisMaterial() {
  const u = { ...WORLD, ...LAMP_UNIFORMS, bgSun: SHADE.bgSun, bgSunM: SHADE.bgSunM, bgSunOn: SHADE.bgSunOn, twDet: T.twDet, uLid: { value: 0 }, uAnger: { value: 0 }, uHit: { value: 0 }, uHitD: { value: new THREE.Vector3(0, 0, 1) }, uLook: { value: new THREE.Vector2() }, uGust: { value: 0 } };
  if (first) { const m = first.clone(); m.uniforms = u; return m; }
  return first = new THREE.ShaderMaterial({ name: 'mob-ibis', uniforms: u, vertexColors: true, side: THREE.DoubleSide,
    vertexShader: `${WAVE_GLSL}
attribute vec4 fx4; varying vec3 vP, vN, vB, vBN, vC; varying vec4 vF; uniform float uGust;
#include <common>
#include <skinning_pars_vertex>
void main() { vB = position; vBN = normal; vC = color; vF = fx4; vec3 objectNormal = normal, transformed = position;
  if (fx4.y > 0.0 && fx4.x < 6.5 && abs(fx4.x - 4.0) > 0.5) { float t = twTime * (2.1 + 9.0 * uGust) + position.x * 7.0 + position.y * 5.0; transformed += vec3(sin(t), 0.35 * sin(t * 1.7), 0.8 * cos(t * 0.8)) * (0.022 + 0.05 * uGust) * fx4.y; }
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * objectNormal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${WAVE_GLSL}
${LAMPS_GLSL}
uniform sampler2D twDet, bgSun; uniform mat4 bgSunM; uniform float bgSunOn, uLid, uAnger, uHit; uniform vec3 uHitD; uniform vec2 uLook;
varying vec3 vP, vN, vB, vBN, vC; varying vec4 vF;
float shadow(vec3 P, vec3 N) { if (bgSunOn < 0.5) return 1.0; vec3 c = (bgSunM * vec4(P + N * 0.10, 1.0)).xyz; if (any(lessThan(c, vec3(0.0))) || any(greaterThan(c, vec3(1.0)))) return 1.0; float a = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); vec2 r = vec2(cos(a), sin(a)) * 0.0011; return 0.5 * (step(c.z, texture2D(bgSun, c.xy + r).x) + step(c.z, texture2D(bgSun, c.xy - r).x)); }
vec3 lit(vec3 P, vec3 N, float wrap, float sh) { vec3 to; if (mbUse > 0.5) return mbLight(P, N, wrap, to); return mix(mbGround, mbSky, N.y * 0.5 + 0.5) * 0.62 + mbKeyC * mix(0.12, 1.0, sh) * max(0.0, (dot(N, mbKeyD) + wrap) / (1.0 + wrap)); }
void main() {
  if (mbGone(vP)) discard; int k = int(vF.x + 0.5); vec3 V = normalize(cameraPosition - vP), N = normalize(vN), c = vC; if (!gl_FrontFacing) N = -N; float sh = shadow(vP, N), ao = mix(0.35, 1.0, vF.z);
  if (k == 4) {
    bool left = vF.w > 6.0; vec2 e = vec2(vF.w - (left ? 12.0 : 2.0), vF.y), q = e - uLook * 0.6; float a = length(q), side = left ? 1.0 : -1.0;
    c = vec3(0.34, 0.27, 0.20); c = mix(c, vec3(0.30, 0.10, 0.03), smoothstep(0.62, 0.52, a)); c = mix(c, vec3(1.05, 0.62, 0.17), smoothstep(0.50, 0.24, a)); c *= 1.0 - 0.98 * smoothstep(0.21, 0.15, a); c *= 0.62 + 0.45 * lit(vP, N, 0.6, sh); c += 0.7 * smoothstep(0.12, 0.06, length(e - uLook * 0.6 - vec2(-0.16, 0.20)));
    float top = 0.80 - 1.60 * uLid - 0.55 * uAnger * (0.80 + e.x * side * 0.9), low = -0.85 + 0.55 * uLid, lid = max(smoothstep(top - 0.06, top, e.y), smoothstep(low + 0.06, low, e.y)); c = mix(c * (1.0 - 0.4 * smoothstep(0.3, 0.0, top - e.y)), vec3(0.16, 0.10, 0.12) * lit(vP, N, 0.4, sh) * 1.5, lid); gl_FragColor = vec4(c, 1.0);
  } else if (k == 3) gl_FragColor = vec4(c * 1.3, 1.0);
  else {
    vec3 L, o; float ndv = clamp(dot(N, V), 0.0, 1.0); vec3 H = normalize(V + mbKeyD);
    if (k == 0) {
      vec2 q = vec2(vB.z * 1.7 + vB.x * 0.8, vB.y * 2.6 + abs(vB.x) * 1.4); vec4 g1 = texture2D(twDet, q * 0.9), g2 = texture2D(twDet, q * vec2(1.4, 3.2) + 0.3); float barb = g2.b * 0.6 + g1.r * 0.4;
      vec2 s = vec2((atan(vB.x, vB.z + 0.05)) * 5.0, vB.y * 15.0 - vB.z * 5.0); s.x += 0.5 * mod(floor(s.y), 2.0); vec2 f = fract(s) - vec2(0.5, 0.0); float scale = smoothstep(0.30, 0.62, length(f * vec2(1.0, 0.75))); float flat_ = vF.w;
      if (vF.y > 0.0 || flat_ > 0.5) { float torn = texture2D(twDet, vB.xy * 3.1 + vB.zx * 2.3).b + 0.25 * (g2.r - 0.5); if (torn < 0.05 + 0.36 * vF.y) discard; } c *= mix(1.0, 0.34, smoothstep(0.50, 0.68, g1.b * 0.6 + 0.45 * smoothstep(1.0, 0.45, vB.y))); c *= (0.74 + 0.42 * barb) * mix(1.0 - 0.30 * scale * (0.5 + g1.g), 1.0, flat_); N = normalize(N + (vec3(g1.r, g2.g, g2.r) - 0.5) * 0.55); c *= mix(1.0, 0.66, flat_); L = lit(vP, normalize(N + vec3(0.0, 0.45 * flat_, 0.0)), mix(0.45, 1.3, flat_), sh) * ao; o = c * L; o += c * pow(1.0 - ndv, 2.5) * lit(vP, -N, 0.8, sh) * 0.22 * ao;
    } else if (k == 1) { vec4 g = texture2D(twDet, vec2(vB.y * 6.0 + vB.x * 2.0, vB.z * 2.4 + vB.x)); c *= 0.7 + 0.7 * g.b; N = normalize(N + (g.rgb - 0.5) * 0.35); L = lit(vP, N, 0.2, sh) * ao; o = c * L + pow(max(dot(N, H), 0.0), 26.0) * 0.30 * mbKeyC * sh + pow(1.0 - ndv, 3.0) * mbSky * 0.16; }
    else if (k == 2) { if (vF.y > 0.25 && texture2D(twDet, vB.xy * vec2(2.7, 1.1) + 0.6).b < 0.24 + 0.24 * vF.y) discard; vec4 g = texture2D(twDet, vec2(vB.x * 1.6 + vB.z, vB.y * 1.3)), g2 = texture2D(twDet, vec2(vB.x * 4.3, vB.y * 2.2 + vB.z * 3.0) + 0.4); N = normalize(N + (vec3(g.r, g2.g, g.b) - 0.5) * 1.9 + (g2.rgb - 0.5) * 0.7); ndv = clamp(dot(N, V), 0.0, 1.0); L = lit(vP, N, 0.1, sh) * ao; vec3 R = reflect(-V, N); o = c * L + mix(mbGround, mbSky * 1.25, smoothstep(-0.15, 0.5, R.y)) * (0.05 + 0.42 * pow(1.0 - ndv, 3.0)) * ao + mbKeyC * sh * (pow(max(dot(N, H), 0.0), 48.0) * 0.85 + pow(max(dot(N, H), 0.0), 9.0) * 0.07); }
    else if (k == 5) { vec4 g = texture2D(twDet, vP.xz * 0.0 + vB.xy * 3.0 + vB.z); c *= 0.75 + 0.5 * g.b; L = lit(vP, N, 0.1, sh) * ao; vec3 R = reflect(-V, N); o = c * L * 0.65 + c * mix(mbGround * 0.7, mbSky * 1.5, smoothstep(-0.2, 0.6, R.y + 0.4 * (g.r - 0.5))) * 0.75 * ao + mbKeyC * sh * pow(max(dot(N, H), 0.0), 30.0) * 0.8; }
    else { vec4 g = texture2D(twDet, vB.xy * 2.5 + vB.z); c *= 0.85 + 0.3 * g.b; L = lit(vP, N, 0.35, sh) * ao; o = c * L; }
    o *= 1.0 + uHit * (0.25 + 0.6 * max(0.0, dot(N, uHitD))); gl_FragColor = vec4(o, 1.0);
  }
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
}
