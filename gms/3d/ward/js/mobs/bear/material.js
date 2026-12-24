// Wet black fur, old bark, moss, small amber eyes and carvings that fill with light. Lit like every creature (setMobLight in ../material.js); a place may lend its own shadow map with setShade().
import * as THREE from 'three';
import { WORLD, WAVE_GLSL, LAMPS_GLSL, LAMP_UNIFORMS } from '../material.js';
import { T } from '../../twin/look.js';
const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
const SHADE = { bgSun: { value: white }, bgSunM: { value: new THREE.Matrix4() }, bgSunOn: { value: 0 } };
// s = { map: { value }, m: { value } } or null
export function setShade(s) { if (s) { SHADE.src = s; SHADE.bgSunM.value = s.m.value; SHADE.bgSunOn.value = 1; } else { SHADE.src = null; SHADE.bgSun.value = white; SHADE.bgSunOn.value = 0; } }
export const syncShade = () => { if (SHADE.src) SHADE.bgSun.value = SHADE.src.map.value; };
export function bearMaterial() {
  const u = { ...WORLD, ...LAMP_UNIFORMS, bgSun: SHADE.bgSun, bgSunM: SHADE.bgSunM, bgSunOn: SHADE.bgSunOn, twDet: T.twDet, uRune: { value: 0 }, uLid: { value: 0 }, uAnger: { value: 0 }, uHeat: { value: 0 }, uHit: { value: 0 }, uHitD: { value: new THREE.Vector3(0, 0, 1) }, uLook: { value: new THREE.Vector2() }, uEyeA: { value: new THREE.Color('#d9981f') }, uEyeB: { value: new THREE.Color('#8a4208') }, uFade: { value: 0 } };
  return new THREE.ShaderMaterial({ name: 'old-bear', uniforms: u, vertexColors: true, side: THREE.DoubleSide,
    vertexShader: `${WAVE_GLSL}
attribute vec4 fx4; varying vec3 vP, vN, vB, vBN, vC; varying vec4 vF;
#include <common>
#include <skinning_pars_vertex>
void main() { vB = position; vBN = normal; vC = color; vF = fx4; vec3 objectNormal = normal, transformed = position;
  if (fx4.x > 5.5 && fx4.x < 6.5) { float t = twTime * 1.9 + position.x * 9.0 + position.z * 7.0; transformed += vec3(sin(t), 0.25 * sin(t * 1.7), cos(t * 0.8)) * 0.030 * fx4.y; }
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * objectNormal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${WAVE_GLSL}
${LAMPS_GLSL}
uniform sampler2D twDet, bgSun; uniform mat4 bgSunM; uniform float bgSunOn, uRune, uLid, uAnger, uHeat, uHit, uFade; uniform vec3 uHitD, uEyeA, uEyeB; uniform vec2 uLook;
varying vec3 vP, vN, vB, vBN, vC; varying vec4 vF;
float moon(vec3 P, vec3 N) { if (bgSunOn < 0.5) return 1.0; vec3 c = (bgSunM * vec4(P + N * 0.08, 1.0)).xyz; if (any(lessThan(c, vec3(0.0))) || any(greaterThan(c, vec3(1.0)))) return 1.0; float a = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); vec2 r = vec2(cos(a), sin(a)) * 0.0011; return 0.5 * (step(c.z, texture2D(bgSun, c.xy + r).x) + step(c.z, texture2D(bgSun, c.xy - r).x)); }
vec3 lit(vec3 P, vec3 N, float wrap, float sh) { vec3 to; if (mbUse > 0.5) return mbLight(P, N, wrap, to); return mix(mbGround, mbSky, N.y * 0.5 + 0.5) + mbKeyC * sh * min(0.75, max(0.0, (dot(N, mbKeyD) + wrap) / (1.0 + wrap))); }
void main() {
  if (mbGone(vP)) discard; int k = int(vF.x + 0.5); vec3 V = normalize(cameraPosition - vP), N = normalize(vN), c = vC; if (!gl_FrontFacing && k == 6) N = -N; float ndv = clamp(dot(N, V), 0.0, 1.0), sh = moon(vP, N), ao = mix(0.30, 1.0, vF.z);
  if (k == 4) {
    bool left = vF.w > 6.0; vec2 e = vec2(vF.w - (left ? 12.0 : 2.0), vF.y), q = e - uLook * 0.55; float a = length(q), side = left ? 1.0 : -1.0, ray = texture2D(twDet, vec2(atan(q.y, q.x) * 0.5, a * 0.3)).b;
    vec3 hot = mix(uEyeB, uEyeA, smoothstep(0.75, 0.15, a + 0.25 * (ray - 0.5))); c = mix(uEyeB * 0.22, hot * (0.55 + 0.5 * ray) * (1.0 + 0.8 * uHeat), smoothstep(0.92, 0.72, a)); c *= 1.0 - 0.96 * smoothstep(0.34, 0.27, length(q * vec2(1.0, 0.82))); c += smoothstep(0.17, 0.10, length(e - vec2(-0.26, 0.34))) * 1.3;
    float top = 0.88 - 1.55 * uLid - 0.42 * uAnger * (0.75 - e.x * side * 0.9), low = -0.82 + 0.60 * uLid, lid = max(smoothstep(top - 0.06, top, e.y), smoothstep(low + 0.06, low, e.y)); vec3 skin = vec3(0.045, 0.036, 0.030) * lit(vP, N, 0.4, sh) * 1.4; c = mix(c * (1.0 - 0.45 * smoothstep(0.35, 0.0, top - e.y)), skin, lid); gl_FragColor = vec4(c, 1.0);
  } else if (k == 3) { gl_FragColor = vec4(c * (c * 1.9 * vF.y * (0.88 + 0.12 * sin(twTime * 2.3 + vB.x * 20.0)) + (1.0 - vF.y) * lit(vP, N, 0.4, sh)), 1.0); }
  else {
    vec3 A = abs(vBN); bool leg = vB.y < 0.46; vec2 wp = texture2D(twDet, vec2(vB.x * 1.3 + vB.z, vB.y * 1.1) * 0.9).rg - 0.5; vec2 q = leg ? vec2(vB.y * 1.7, (vB.x + vB.z) * 5.0) : A.z > max(A.x, A.y) ? vec2(vB.y * 1.7, vB.x * 5.2) : vec2(vB.z * 1.8, vB.y * 4.6 + vB.x * 1.6); q += wp * vec2(0.5, 1.6); vec3 L; float emit = 0.0, wet = k == 7 ? 0.5 : k == 2 ? 0.35 : 0.0;
    if (k == 0) {
      vec4 g1 = texture2D(twDet, q * vec2(0.55, 0.33)), g2 = texture2D(twDet, q * vec2(1.6, 1.05) + 0.37); float bk = vF.y;
      // fur: locks and strands along the body, clotted where it is wet
      float st = texture2D(twDet, q * vec2(0.9, 3.4)).b * 0.55 + texture2D(twDet, q * vec2(2.3, 9.0) + 0.21).b * 0.45, lock = texture2D(twDet, q * vec2(0.8, 1.5) + 0.6).g; st = clamp((st - 0.5) * 2.3 + 0.5, 0.0, 1.0); st = smoothstep(0.18, 0.86, st); vec3 fur = c * (0.10 + 1.25 * st * st) * (0.40 + 0.95 * lock);
      float ridge = abs(g1.b * 0.65 + g2.b * 0.35 - 0.5) * 2.0, crack = smoothstep(0.14, 0.02, ridge), pl = g1.g * 0.5 + g2.r * 0.5; vec3 bark = c * (0.35 + 1.1 * smoothstep(0.02, 0.45, ridge)) * (0.7 + 0.6 * pl); c = mix(fur, bark, bk); N = normalize(N + (vec3(g1.r, g2.g, g2.r) - 0.5) * mix(0.45, 0.85, bk) + (st - 0.5) * 0.7 * (1.0 - bk));
      float mo = smoothstep(0.52, 0.86, vBN.y * 0.85 + (g1.r - 0.5) * 1.5 + (vB.y - 0.82) * 0.8 + 0.14 * bk) * step(0.40, vB.y) * (1.0 - smoothstep(0.55, 0.72, vB.z)); c = mix(c, mix(vec3(0.020, 0.032, 0.014), vec3(0.085, 0.108, 0.045), g2.b * 1.3 - 0.15), mo * 0.9); crack *= 1.0 - mo; emit = crack * bk * 0.55 * uHeat * smoothstep(0.42, 0.66, g1.g); wet = (1.0 - mo) * mix(1.3 * st * st, 0.35, bk);
    } else if (k == 2) { float g = texture2D(twDet, vec2(vB.x + vB.z, vB.y) * vec2(3.0, 1.4)).b; c *= 0.6 + 0.8 * g; }
    else if (k == 5) c = vec3(0.105, 0.085, 0.070);
    ndv = clamp(dot(N, V), 0.0, 1.0); L = lit(vP, N, k == 6 ? 0.55 : 0.30, sh) * ao; float rim = pow(1.0 - ndv, 3.0); vec3 o = c * L + rim * ao * lit(vP, normalize(N + vec3(0.0, 0.8, 0.0) - V * 0.4), 0.5, sh) * (0.02 + 0.09 * wet + c * 0.8);
    // the moon on wet fur; black against black would be no shape at all
    vec3 H = normalize(V + normalize(mbKeyD)); o += mbKeyC * ao * wet * (0.16 * pow(max(dot(N, H), 0.0), 22.0) * sh + 0.10 * pow(1.0 - ndv, 3.0) * smoothstep(-0.3, 0.6, N.y + 0.5 * dot(N, normalize(mbKeyD))));
    o += emit * vec3(1.5, 0.62, 0.16); if (k == 6) o += c * 0.35 * vF.y; if (k == 5) { float on = smoothstep(vF.y - 0.02, vF.y + 0.05, uRune * 1.02), p = 0.85 + 0.15 * sin(twTime * 2.6 - vB.z * 9.0); o += vec3(0.95, 0.36, 0.07) * p * on; }
    o *= 1.0 + uHit * 0.30 * max(0.0, dot(N, uHitD)); gl_FragColor = vec4(o, 1.0);
  }
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
}
// Breath in cold air: a handful of soft puffs in world space, drawn only where the other world is
export function breathMaterial() {
  return new THREE.ShaderMaterial({ name: 'bear-breath', uniforms: { ...WORLD, ...LAMP_UNIFORMS, twDet: T.twDet }, transparent: true, depthWrite: false,
    vertexShader: `attribute vec2 puff; varying float vK, vS; varying vec3 vP; void main() { vK = puff.x; vS = position.x * 3.0 + position.z; vP = position; vec4 v = viewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = puff.x < 0.004 ? 0.0 : min(260.0, puff.y * projectionMatrix[1][1] * 420.0 / max(0.4, -v.z)); }`,
    fragmentShader: `${WAVE_GLSL}
${LAMPS_GLSL}
uniform sampler2D twDet; varying float vK, vS; varying vec3 vP; void main() { if (vK < 0.004 || mbGone(vP)) discard; vec2 p = gl_PointCoord - 0.5; float n = texture2D(twDet, p * 0.35 + vS + twTime * 0.012).b, a = smoothstep(0.5, 0.05, length(p) + 0.35 * (n - 0.5)) * vK; gl_FragColor = vec4(mbSky * 0.9 + mbKeyC * 0.16, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
}
