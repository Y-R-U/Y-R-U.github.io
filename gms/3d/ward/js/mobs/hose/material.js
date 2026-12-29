// Wet hide, old brass, iron, eyes and water. Lit like every creature.
import * as THREE from 'three';
import { WORLD, WAVE_GLSL, LAMPS_GLSL, LAMP_UNIFORMS } from '../material.js';
import { T } from '../../twin/look.js';
export const M = { hide: 0, brass: 1, iron: 2, eye: 3, gum: 4, horn: 5, fin: 6, patch: 7, water: 8 };
export function hoseMaterial() {
  // uGulp: where along the body the water is, how thick, how long a stretch.   uFlat: nothing left inside.   uWet: how far the jet has come, how strong
  const u = { ...WORLD, ...LAMP_UNIFORMS, twDet: T.twDet, uGulp: { value: new THREE.Vector3(0, 0, 0.3) }, uFlat: { value: 0 }, uWet: { value: new THREE.Vector2() }, uLid: { value: 0 }, uAnger: { value: 0 }, uHit: { value: 0 }, uHitD: { value: new THREE.Vector3(0, 0, 1) } };
  return new THREE.ShaderMaterial({ name: 'mob-hose', uniforms: u, vertexColors: true, side: THREE.DoubleSide,
    vertexShader: `${WAVE_GLSL}
attribute vec4 fx4; varying vec3 vP, vN, vB, vC, vAx; varying vec4 vF; uniform vec3 uGulp; uniform float uFlat; uniform vec2 uWet;
#include <common>
#include <skinning_pars_vertex>
void main() { vB = position; vC = color; vF = fx4; vec3 objectNormal = normal, transformed = position; int k = int(fx4.x + 0.5);
  if (position.z > -0.5 && position.z < 8.78 && (k == 0 || k == 7)) { float g = (position.z - uGulp.x) / uGulp.z, b = uGulp.y * exp(-g * g); transformed.xy *= 1.0 + b; objectNormal = normalize(objectNormal + vec3(0.0, 0.0, 0.35 * b * g)); transformed.y *= 1.0 - 0.72 * uFlat; transformed.x *= 1.0 + 0.40 * uFlat; }
  if (k == 6) transformed += vec3(0.0, sin(twTime * 5.0 + position.y * 20.0), cos(twTime * 4.0 + position.y * 14.0)) * 0.012 * fx4.y;
  if (k == 8) { float t = twTime * 26.0; transformed.xy *= (0.72 + 0.28 * sin(position.z * 9.0 - t)) * (0.5 + 0.5 * uWet.y); transformed.xy += 0.035 * fx4.y * vec2(sin(t * 0.7 + position.z * 5.0), cos(t * 0.9 + position.z * 4.0)); }
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vAx = normalize(mat3(modelMatrix) * mat3(boneMatX) * vec3(0.0, 0.0, 1.0)); vec4 w = modelMatrix * vec4(transformed, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * objectNormal); gl_Position = projectionMatrix * viewMatrix * w; if (k == 8 && uWet.y < 0.02) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: `${WAVE_GLSL}
${LAMPS_GLSL}
uniform sampler2D twDet; uniform float uFlat, uLid, uAnger, uHit; uniform vec2 uWet; uniform vec3 uHitD, uGulp;
varying vec3 vP, vN, vB, vC, vAx; varying vec4 vF;
void main() {
  if (mbGone(vP)) discard; int k = int(vF.x + 0.5); vec3 V = normalize(cameraPosition - vP), N = normalize(vN), c = vC, to, o; if (!gl_FrontFacing) N = -N; float wet = 0.0, metal = 0.0, own = 0.0;
  if (k == 8) {
    float a = atan(vB.y, vB.x), z = vF.y, n = mbN(vec2(a * 3.0, z * 9.0 - twTime * 13.0)) * 0.45 + mbN(vec2(a * 9.0 + 3.0, z * 34.0 - twTime * 41.0)) * 0.55, hole = 0.26 + 0.36 * z + 0.30 * smoothstep(0.55, 1.0, abs(vB.x) / (0.045 + 0.20 * pow(z, 1.2))); if (z > uWet.x || n < hole) discard;
    vec3 L = mbLight(vP, N, 0.9, to); float r = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.0); o = mix(vec3(0.10, 0.20, 0.24), vec3(0.62, 0.74, 0.80), smoothstep(hole + 0.05, hole + 0.42, n)) * (L * 0.9 + 0.08) + r * vec3(0.10, 0.16, 0.18); gl_FragColor = vec4(o, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    return;
  }
  if (k == 0) {
    float a = atan(vB.y, vB.x), z = vB.z; vec4 g1 = texture2D(twDet, vec2(a * 0.15915, z * 1.3)), g2 = texture2D(twDet, vec2(a * 0.47746 + 0.3, z * 4.6)), g3 = texture2D(twDet, vec2(z * 0.31, a * 0.15915 + 0.5));
    // folds across it, finer where it is thinner; sores of lighter hide; a belly that has been dragged over a lot of patio
    float fold = sin(z * (96.0 - 34.0 * smoothstep(2.0, 7.0, z)) + 3.4 * g1.r + 4.0 * g3.r + 1.6 * sin(a * 2.0)), deep = smoothstep(-0.30, -1.0, fold) * smoothstep(0.20, 0.60, g1.g), belly = smoothstep(0.35, 0.85, vF.y + 0.35 * (g1.g - 0.5)); c *= (0.55 + 0.9 * g2.b) * (0.75 + 0.6 * g3.g); c = mix(c, vec3(0.110, 0.084, 0.046) * (0.45 + 0.8 * g2.g), belly * 0.75); c = mix(c, vec3(0.050, 0.062, 0.030), smoothstep(0.58, 0.72, g3.r) * 0.7); c *= 1.0 - 0.45 * deep;
    float g = (z - uGulp.x) / uGulp.z; c *= 1.0 + 1.1 * uGulp.y * exp(-g * g); N = normalize(N + (vec3(g2.r, g1.b, g2.g) - 0.5) * 0.42); N = normalize(N - 0.32 * vAx * cos(z * (96.0 - 34.0 * smoothstep(2.0, 7.0, z)) + 3.4 * g1.r + 4.0 * g3.r + 1.6 * sin(a * 2.0)) * smoothstep(0.15, 0.5, g1.g)); wet = (0.35 + 1.0 * smoothstep(0.35, 0.65, g1.b)) * (1.0 - 0.5 * deep) * (1.0 - 0.35 * uFlat);
  } else if (k == 1) { vec4 g = texture2D(twDet, vB.xy * 3.1 + vB.zx * 2.3), h = texture2D(twDet, vB.zy * 1.1 + vB.xz * 0.7 + 0.2); float green = smoothstep(0.50, 0.66, h.g + 0.25 * (g.b - 0.5)); c *= 0.60 + 0.75 * g.b; c = mix(c, vec3(0.032, 0.088, 0.066) * (0.6 + 0.8 * g.g), green * 0.7); c *= 1.0 - 0.45 * smoothstep(0.55, 0.35, h.r); metal = 0.85 - 0.75 * green; wet = 0.35; N = normalize(N + (g.rgb - 0.5) * 0.30); }
  else if (k == 2) { vec4 g = texture2D(twDet, vB.zy * 2.6 + vB.x), h = texture2D(twDet, vB.yz * 0.9 + 0.4); float rust = smoothstep(0.42, 0.62, h.b * 0.6 + g.r * 0.4); c = mix(c * (0.6 + 0.7 * g.b), vec3(0.120, 0.050, 0.022) * (0.5 + 1.0 * g.g), rust * 0.85); metal = 0.7 * (1.0 - rust); wet = 0.18; N = normalize(N + (g.rgb - 0.5) * 0.45); }
  else if (k == 3) { float r = vF.y, top = 0.78 - 1.5 * uLid - 0.30 * uAnger; c = mix(vec3(0.62, 0.42, 0.10), vec3(0.95, 0.72, 0.22), smoothstep(0.70, 0.30, r)); c = mix(c, vec3(0.30, 0.10, 0.02), smoothstep(0.62, 0.82, r)); float ray = mbN(vec2(atan(vB.y - 0.062, vB.x) * 6.0, r * 4.0)); c *= 0.65 + 0.6 * ray; float slit = abs(vB.z - 8.912) * 26.0 + pow(abs(vB.y - 0.062) * 22.0, 2.0); c *= 1.0 - 0.96 * smoothstep(0.42, 0.30, slit) * step(r, 0.8); float e = (vB.y - 0.062) / 0.034, lid = smoothstep(top - 0.06, top, e); own = 1.0; vec3 L = mbLight(vP, N, 0.6, to); o = c * (0.55 + 0.9 * L) * (1.0 + 0.7 * uAnger); o += smoothstep(0.93, 0.98, dot(reflect(-V, N), normalize(vec3(-0.3, 0.8, 0.2) + 0.4 * V))) * 0.9; o = mix(o, vec3(0.030, 0.034, 0.028) * L * 1.6, max(lid, smoothstep(0.92, 1.0, r))); }
  else if (k == 4) { vec4 g = texture2D(twDet, vec2(vB.x * 5.0, vB.z * 4.0 + vB.y)); c *= (0.5 + 0.9 * g.b) * mix(1.0, 0.10, clamp(vF.y, 0.0, 1.0)); wet = 1.1 * (1.0 - 0.7 * clamp(vF.y, 0.0, 1.0)); N = normalize(N + (g.rgb - 0.5) * 0.5); }
  else if (k == 5) { vec4 g = texture2D(twDet, vec2(vB.x * 6.0 + vB.z * 6.0, vB.y * 2.0)); c *= (0.55 + 0.7 * g.b) * mix(0.40, 1.15, vF.y); wet = 0.45; }
  else if (k == 6) { vec4 g = texture2D(twDet, vB.yz * 4.0); if (vF.y > 0.55 && g.b < 0.30 * vF.y) discard; c *= (0.6 + 0.8 * g.b) * (1.15 - 0.5 * vF.y); wet = 0.5; float thin = pow(max(0.0, dot(-N, mbKeyD)), 1.0); c += vec3(0.10, 0.025, 0.015) * thin; }
  else { vec4 g = texture2D(twDet, vB.zx * 3.0 + vB.y); c *= 0.5 + 0.9 * g.b; wet = 0.25; N = normalize(N + (g.rgb - 0.5) * 0.4); }
  float ndv = clamp(dot(N, V), 0.0, 1.0), rim = pow(1.0 - ndv, 3.0);
  if (own < 0.5) { vec3 L = mbLight(vP, N, 0.30, to), H = normalize(V + normalize(to + vec3(0.0, 0.02, 0.0))), R = reflect(-V, N), up = mbLight(vP, normalize(R + vec3(0.0, 0.35, 0.0)), 0.6, to); float s = max(dot(N, H), 0.0);
    o = c * L * (1.0 - 0.55 * metal) * vF.z; o += c * metal * up * 0.95 + metal * L * pow(s, 30.0) * 0.45; o += wet * vF.z * (up * (0.018 + 0.16 * rim) + L * (0.95 * pow(s, 90.0) + 0.030 * pow(s, 12.0))); o += rim * 0.035 * up; }
  o *= 1.0 + uHit * (0.35 + 0.9 * max(0.0, dot(N, uHitD))); o += uHit * vec3(0.05, 0.06, 0.06) * rim; gl_FragColor = vec4(o, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
}
