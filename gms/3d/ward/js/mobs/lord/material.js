// Sailcloth that has been patched with whatever was there, iron, old red paint, keys, and the dark in a hood. Lit by the moon and the fires of the unfinished keep.
import * as THREE from 'three';
import { WORLD, WAVE_GLSL, LAMPS_GLSL, LAMP_UNIFORMS } from '../material.js';
import { U } from '../../places/light/shading.js';
import { T } from '../../twin/look.js';
import { HOOD } from './model.js';
export const M = { cloth: 0, iron: 1, paint: 2, wood: 3, lamp: 4, brass: 5, empty: 6, light: 7, rope: 8, bar: 9 };
const f = n => n.toFixed(3), v3 = a => `vec3(${a.map(f).join(', ')})`;
// fires: { c, d, min, size } the grid of the place's lamps, or null.
// uWind: which way it blows, in his own space. uBlow: how hard 0..1. uFill: robe full of wind. uSit: he sits. uLag: the robe comes after him. uFall: he has let go of it
export function lordMaterial(fires = null) {
  const u = { ...WORLD, ...LAMP_UNIFORMS, twDet: T.twDet, lSun: U.pSunMap, lSunM: U.pSunM, lSunPx: U.pSunPx, uWind: { value: new THREE.Vector2() }, uBlow: { value: 0 }, uFill: { value: 0 }, uSit: { value: 0 }, uLag: { value: new THREE.Vector2() }, uFall: { value: 0 }, uLamp: { value: 0.5 }, uHit: { value: 0 }, uHitD: { value: new THREE.Vector3(0, 0, 1) }, uCloth: { value: 0 }, ...(fires ? { lVolC: { value: fires.c }, lVolD: { value: fires.d } } : {}) };
  return new THREE.ShaderMaterial({ name: 'mob-lord', uniforms: u, vertexColors: true, side: THREE.DoubleSide,
    vertexShader: `${WAVE_GLSL}
attribute vec4 fx4; varying vec3 vP, vN, vB, vC; varying vec4 vF; uniform vec2 uWind, uLag; uniform float uBlow, uFill, uSit, uCloth, uFall;
#include <common>
#include <skinning_pars_vertex>
vec3 cloth(vec3 p, float h, float a) {
  float hh = h * h, t = twTime * (1.9 + 7.0 * uBlow); vec2 o = normalize(p.xz + vec2(0.0, 0.05) + 1e-4);
  if (uSit > 0.001 && h > 0.42) { float d = (h - 0.42) / 0.58; vec3 s = vec3(p.x * 0.92, 1.56 - 0.10 * d - max(0.0, d - 0.46) * 1.80, p.z * 0.55 + min(d * 2.1, 1.0) * 0.62); p = mix(p, s, uSit); }
  float w = sin(t + a * 3.0 - h * 5.0) * 0.6 + sin(t * 1.7 + a * 7.0 - h * 9.0) * 0.4;
  p.xz += o * w * (0.020 + 0.085 * uBlow + 0.035 * uCloth) * h + uLag * hh * 0.55 + uWind * uBlow * hh * 0.50;
  float b = uFill * sin(min(1.0, h * 1.15) * 2.7); p.xz += o * vec2(0.62, 0.30) * b; p.z -= uFill * (1.05 * hh + 0.25 * h); p.y += uFill * (0.95 * hh + 0.10 * h);
  p.y += uFill * 0.07 * sin(t * 1.9 + a * 5.0) * hh; p.xz *= 1.0 - 0.45 * uFall * h * (1.0 - 0.5 * h); return p;
}
void main() { vB = position; vC = color; vF = fx4; int k = int(fx4.x + 0.5); vec3 objectNormal = normal, transformed = position;
  if (k == 0 && fx4.y > 0.0) { vec3 p0 = cloth(position, fx4.y, fx4.w); transformed = p0;
    if (fx4.y > 0.2) { vec3 tu = normalize(vec3(normal.z, 0.0, -normal.x) + 1e-4), tv = normalize(cross(normal, tu)); float e = 0.05; vec3 pu = cloth(position + tu * e, fx4.y, fx4.w + e * 1.6), pv = cloth(position + tv * e, clamp(fx4.y - tv.y * e / 2.36, 0.0, 1.2), fx4.w); vec3 n = cross(pv - p0, pu - p0); objectNormal = length(n) > 1e-7 ? normalize(n) * (dot(cross(tv, tu), normal) < 0.0 ? -1.0 : 1.0) : normal; } }
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * objectNormal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${WAVE_GLSL}
${LAMPS_GLSL}
uniform sampler2D twDet; uniform highp sampler2D lSun; uniform mat4 lSunM; uniform float lSunPx, uLamp, uHit, uFill; uniform vec3 uHitD; ${fires ? 'uniform highp sampler3D lVolC, lVolD;' : ''}
varying vec3 vP, vN, vB, vC; varying vec4 vF;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float moon(vec3 P, vec3 N) { vec3 c = (lSunM * vec4(P + N * 0.06, 1.0)).xyz; if (any(lessThan(c, vec3(0.001))) || any(greaterThan(c, vec3(0.999)))) return 1.0; float a = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); vec2 r = vec2(cos(a), sin(a)) * lSunPx * 2.2; return 0.5 * (step(c.z, texture2D(lSun, c.xy + r).x) + step(c.z, texture2D(lSun, c.xy - r).x)); }
vec3 lit(vec3 N, float wrap, float sh) { vec3 o = mix(mbGround, mbSky, N.y * 0.5 + 0.5) * 0.62 + mbKeyC * mix(0.14, 1.12, sh) * max(0.0, (dot(N, mbKeyD) + wrap) / (1.0 + wrap));
  ${fires ? `vec3 q = (vP + N * 0.14 - ${v3(fires.min)}) / ${v3(fires.size)}; vec3 c = texture(lVolC, q).rgb, to = texture(lVolD, q).xyz; o += c * max(0.12, 0.5 + 0.9 * dot(N, to)) * (0.93 + 0.07 * sin(twTime * 7.3) * sin(twTime * 4.1));` : ''} return o; }
void main() {
  if (mbGone(vP)) discard; int k = int(vF.x + 0.5); vec3 V = normalize(cameraPosition - vP), N = normalize(vN), c = vC, o; bool in_ = !gl_FrontFacing; if (dot(N, V) < 0.0 && in_) N = -N; else if (in_) N = -N; if (dot(N, V) < -0.2) N = -N; float sh = moon(vP, N), h = vF.y;
  if (k == 6) { float r = length(vec2(vF.w, vF.y)), g = exp(-r * r * 7.0), g2 = exp(-r * 3.0); gl_FragColor = vec4(vec3(0.0025, 0.003, 0.004) + vec3(0.55, 0.36, 0.14) * uLamp * (0.045 * g + 0.007 * g2) * (0.8 + 0.2 * sin(twTime * 6.0) * sin(twTime * 3.7)), 1.0); }
  else if (k == 4) gl_FragColor = vec4(vec3(1.9, 1.15, 0.42) * (0.2 + 0.7 * uLamp), 1.0);
  else if (k == 7) gl_FragColor = vec4(vec3(2.3, 1.15, 0.38), 1.0);
  else {
    vec3 A = abs(normalize(vN)); vec2 q = k == 0 ? vec2(vF.w * 0.62, h * 2.36) : A.y > max(A.x, A.z) ? vB.xz : A.x > A.z ? vB.zy : vB.xy; vec4 g1 = texture2D(twDet, q * 0.95 + 0.11), g2 = texture2D(twDet, q * 3.7 + 0.3); float metal = 0.0, wrap = 0.25, sharp = 24.0, spec = 0.0;
    if (k == 0) {
      // hem and edges have gone where hems go
      float edge = h > 0.9 ? smoothstep(0.90, 1.02, h) : 0.0; if (h > 0.86 && g1.g * 0.6 + g2.r * 0.4 + 0.10 < 0.34 + 0.30 * edge) discard; if (h > 0.35 && texture2D(twDet, q * 0.62 + 0.57).r < 0.17) discard;
      // patches: crooked pieces of other cloth, each with a seam and big stitches
      vec2 p = q * vec2(2.1, 1.55); p.x += 0.35 * mod(floor(p.y), 2.0) + 0.10 * sin(p.y * 5.0); p.y += 0.08 * sin(p.x * 4.0); vec2 id = floor(p), z = fract(p) - 0.5; float n = hash(id + 3.0), ed = 0.5 - max(abs(z.x), abs(z.y)); vec3 dye = n < 0.22 ? vec3(0.050, 0.066, 0.110) : n < 0.38 ? vec3(0.120, 0.088, 0.058) : n < 0.52 ? vec3(0.088, 0.092, 0.092) : n < 0.60 ? vec3(0.110, 0.034, 0.028) : vec3(0.0); c = c * 0.86; if (dye.x > 0.0 && abs(h - 0.03) > 0.002) c = mix(c, dye, 0.80);
      float weave = 0.5 + 0.5 * sin(q.x * 210.0) * sin(q.y * 190.0); c *= (0.55 + 0.85 * g1.b) * (0.75 + 0.45 * g2.b) * (0.94 + 0.12 * weave); float seam = smoothstep(0.035, 0.010, ed), st = smoothstep(0.075, 0.055, ed) * step(0.5, fract((abs(z.x) > abs(z.y) ? z.y : z.x) * 9.0)); c *= 1.0 - 0.60 * seam; c = mix(c, vec3(0.30, 0.27, 0.20), 0.55 * st * (1.0 - seam));
      c *= 1.0 - 0.45 * smoothstep(0.62, 1.0, h) * g1.r; c += vec3(0.060, 0.062, 0.060) * smoothstep(0.60, 0.78, g1.g) * smoothstep(0.5, 1.0, h); N = normalize(N + (vec3(g1.r, g2.g, g2.r) - 0.5) * 0.55); wrap = 0.35;
      vec3 L = lit(N, wrap, sh); float ao = 0.62 + 0.38 * smoothstep(0.0, 0.25, h + 0.1); if (in_) { ao *= 0.20 + 0.30 * uFill; c *= 0.55; } o = c * L * ao; float ndv = clamp(dot(N, V), 0.0, 1.0); if (!in_) { o += (mbSky * vec3(0.60, 0.78, 1.0) * 0.20 + 0.10 * L) * pow(1.0 - ndv, 3.0); o += c * 0.35 * mbKeyC * sh * max(0.0, dot(-N, mbKeyD)); }
      // a little of the light in the hood gets out
      vec3 d = ${v3([HOOD[0], HOOD[1], HOOD[2] + 0.10])} - vB; o += c * vec3(1.0, 0.62, 0.25) * uLamp * 0.022 / (0.035 + dot(d, d)) * (vB.y > 2.45 ? 1.0 : 0.4);
    } else {
      if (k == 1) { float r = smoothstep(0.44, 0.60, g1.b * 0.55 + g2.g * 0.45); c = mix(c * (0.6 + 0.6 * g2.b), vec3(0.120, 0.056, 0.028) * (0.6 + 0.8 * g2.g), r * 0.75); metal = 0.75 * (1.0 - 0.75 * r); }
      else if (k == 2) { float r = smoothstep(0.47, 0.54, g1.b * 0.55 + g2.r * 0.45); c = mix(c * (0.75 + 0.5 * g2.b), vec3(0.095, 0.050, 0.030) * (0.6 + 0.9 * g2.g), r); metal = 0.15; spec = 0.25 * (1.0 - r); }
      else if (k == 9) { float rib = smoothstep(0.2, 0.7, sin((vB.y + 0.35 * vB.x) * 230.0)); c *= (0.55 + 0.8 * g2.b) * (0.72 + 0.5 * rib); metal = 0.35; }
      else if (k == 5) { c *= 0.55 + 0.8 * g2.b; metal = 0.9; sharp = 34.0; }
      else if (k == 8) { float tw = 0.5 + 0.5 * sin((vB.x + vB.z) * 90.0 + vB.y * 160.0); c *= 0.55 + 0.55 * tw; wrap = 0.4; }
      else { vec4 w = texture2D(twDet, vec2(vB.x * 5.0, vB.y * 0.42 + floor((vB.x + 0.45) / 0.18) * 0.37)); c *= 0.42 + 1.0 * w.b; wrap = 0.2; }
      N = normalize(N + (vec3(g1.r, g2.g, g2.r) - 0.5) * 0.45); float ndv = clamp(dot(N, V), 0.0, 1.0); vec3 L = lit(N, wrap, sh), R = reflect(-V, N), H = normalize(V + mbKeyD); o = c * L * (1.0 - 0.45 * metal) + c * metal * mix(mbGround * 0.7, mbSky * 1.8, smoothstep(-0.2, 0.6, R.y)) * 1.3 + (metal * 0.5 + spec) * mbKeyC * sh * pow(max(dot(N, H), 0.0), sharp) * 0.6 + mbKeyC * 0.10 * pow(1.0 - ndv, 3.0);
      vec3 d = ${v3([HOOD[0], HOOD[1], HOOD[2] + 0.10])} - vB; if (k == 9 || k == 1) o += c * vec3(1.0, 0.62, 0.25) * uLamp * 0.04 / (0.04 + dot(d, d));
    }
    o *= 1.0 + uHit * (0.35 + 0.9 * max(0.0, dot(N, uHitD))); gl_FragColor = vec4(o, 1.0);
  }
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
}
