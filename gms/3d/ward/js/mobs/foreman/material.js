// Concrete dry and wet, iron, old paint, wax and lamp in one shader. Lit like every creature (setMobLight in ../material.js), in the shadow map of the street.
import * as THREE from 'three';
import { WORLD, WAVE_GLSL, LAMPS_GLSL, LAMP_UNIFORMS } from '../material.js';
import { T } from '../../twin/look.js';
import { LAMP, PIECES, WAX } from './model.js';
const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
const f = n => n.toFixed(3);
// set: how far up he has gone hard, 0..1. state: one number for each piece of the yard (puddle and wall: 0 wet .. 1 set; wax: what is left; flame: 0 warm .. 1 blue)
export function foremanMaterial(shade = null) {
  const sun = { value: white }, m = { value: shade ? shade.m.value : new THREE.Matrix4() }, u = { ...WORLD, ...LAMP_UNIFORMS, twDet: T.twDet, fSun: sun, fSunM: m, fSunOn: { value: shade ? 1 : 0 }, uLamp: { value: 0.5 }, uSet: { value: 0 }, uHit: { value: 0 }, uHitD: { value: new THREE.Vector3(0, 0, 1) }, uKit: { value: 0 }, uState: { value: new Float32Array(PIECES.length) } };
  const mat = new THREE.ShaderMaterial({ name: 'mob-foreman', uniforms: u, vertexColors: true, side: THREE.DoubleSide,
    vertexShader: `${WAVE_GLSL}
attribute vec4 fx4; uniform float uState[${PIECES.length}], uKit; varying vec3 vP, vN, vB, vBN, vC; varying vec4 vF;
#include <common>
#include <skinning_pars_vertex>
void main() {
  vB = position; vBN = normal; vC = color; vF = fx4; vec3 objectNormal = normal, transformed = position; int k = int(fx4.x + 0.5); float st = uKit > 0.5 ? uState[int(fx4.w + 0.5)] : 0.0; vF.w = st;
  if (k == 6) { float top = st * ${f(WAX.h)}; if (fx4.y > 0.999) transformed.y -= ${f(WAX.h)} - top; transformed.y = max(transformed.y, 0.004); if (fx4.y <= 0.999) transformed.y = min(transformed.y, top); }
  if (k == 7) { float h = fx4.y; transformed.xz += vec2(sin(twTime * 9.0), cos(twTime * 7.3)) * 0.012 * h * h; transformed.y *= 1.0 + 0.10 * sin(twTime * 13.0) * h; }
  if (k == 4 && uKit < 0.5) { float h = max(0.0, 1.0 - fx4.z) * 4.0; transformed.z += 0.02 * h * sin(twTime * 1.7 + position.x * 5.0 + position.y * 3.0); }
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * objectNormal); gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: `${WAVE_GLSL}
${LAMPS_GLSL}
uniform sampler2D twDet, fSun; uniform mat4 fSunM; uniform float fSunOn, uLamp, uSet, uHit, uKit; uniform vec3 uHitD; varying vec3 vP, vN, vB, vBN, vC; varying vec4 vF;
float shadow(vec3 P, vec3 N) { if (fSunOn < 0.5) return 1.0; vec3 c = (fSunM * vec4(P + N * 0.10, 1.0)).xyz; if (any(lessThan(c, vec3(0.0))) || any(greaterThan(c, vec3(1.0)))) return 1.0; float a = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); vec2 r = vec2(cos(a), sin(a)) * 0.0011; return 0.5 * (step(c.z, textureLod(fSun, c.xy + r, 0.0).x) + step(c.z, textureLod(fSun, c.xy - r, 0.0).x)); }
void main() {
  int k = int(vF.x + 0.5); vec3 A = abs(vBN); vec2 q = A.x > max(A.y, A.z) ? vB.zy : A.y > A.z ? vB.xz : vB.xy; vec4 g1 = texture2D(twDet, q * 1.1), g2 = texture2D(twDet, q * 3.9 + 0.31), g3 = texture2D(twDet, q * 0.47 + 0.6);
  if (mbGone(vP)) discard;
  vec3 V = normalize(cameraPosition - vP), N = normalize(vN), c = vC, glow = vec3(0.0); if (!gl_FrontFacing) N = -N; float ao = vF.z, wet = 0.0, metal = 0.0, bump = 0.5, dry = 0.0, sh = shadow(vP, N);
  if (k == 0 || k == 1) {
    dry = uKit > 0.5 ? (k == 1 ? vF.w : 1.0) : smoothstep(0.0, 0.05, uSet * 2.7 - vB.y + 0.10 * (g3.r - 0.5)); wet = k == 1 ? 1.0 - dry : smoothstep(0.52, 0.66, g3.g) * 0.55 * (1.0 - dry);
    float up = step(max(A.x, A.z), A.y); float crack = (1.0 - smoothstep(0.0, 0.030, abs(g1.g - 0.52))) * smoothstep(0.46, 0.60, g3.b), stone = smoothstep(0.66, 0.76, g2.r), board = uKit < 0.5 ? smoothstep(0.035, 0.0, abs(fract(vB.y * 4.6 + 0.12 * (g3.r - 0.5)) - 0.5) - 0.0) : 0.0; board *= 1.0 - up; float run = (1.0 - up) * smoothstep(0.50, 0.70, texture2D(twDet, vec2(q.x * 2.6, q.y * 0.32) + 0.17).b);
    c *= (0.82 + 0.34 * (g2.b - 0.3)) * (0.62 + 0.80 * g3.b) * (0.86 + 0.30 * g1.r); c *= 1.0 - 0.40 * run * (1.0 - dry); c = mix(c, vec3(0.175, 0.165, 0.150), stone * 0.40 * (1.0 - wet)); c = mix(c, vec3(0.250, 0.243, 0.225) * (0.72 + 0.45 * g2.b) * (0.8 + 0.4 * g3.r), dry * (uKit > 0.5 ? 0.8 : 1.0)); c *= 1.0 - 0.65 * crack * (1.0 - wet); c *= 1.0 - 0.35 * board * (1.0 - wet); c *= 1.0 - 0.45 * wet; wet *= 0.62; bump = mix(0.52, 0.34, wet);
  } else if (k == 2) { metal = 0.7; float r = smoothstep(0.46, 0.60, g1.b * 0.6 + g3.r * 0.4); c = mix(c * (0.6 + 0.7 * g2.b), vec3(0.105, 0.052, 0.026) * (0.6 + 0.9 * g2.g), r * 0.8); metal *= 1.0 - 0.8 * r; bump = 0.4; }
  else if (k == 3) { float r = smoothstep(0.43, 0.52, g1.b * 0.55 + g3.r * 0.45), grime = smoothstep(0.42, 0.62, g3.g); c = mix(c * (0.72 + 0.45 * g2.b), vec3(0.110, 0.052, 0.024) * (0.6 + 0.9 * g2.g), r); c *= 1.0 - 0.45 * grime; metal = 0.25 * (1.0 - r); wet = 0.25 * (1.0 - r); bump = 0.35 + 0.3 * r; }
  else if (k == 4) { c = vF.y > 0.5 ? mix(vec3(0.24, 0.25, 0.22), c, 0.25) : c; c *= (0.42 + 0.6 * g2.b) * (1.0 - 0.78 * smoothstep(0.38, 0.60, g3.g)); if (uKit < 0.5 && g1.b * 0.6 + g3.r * 0.4 > 0.66) discard; }
  else if (k == 5) { float rib = 0.72 + 0.28 * sin(vF.y * 26.0), core = pow(max(0.0, dot(N, V)), 2.0); glow = mix(vec3(0.34, 0.12, 0.02), vec3(2.5, 1.10, 0.22) * (0.42 + 0.9 * core), clamp(uLamp, 0.0, 1.6)) * rib * max(0.06, uLamp); c *= 0.25; wet = 0.8; bump = 0.0; }
  else if (k == 6) { float y = vB.y / ${f(WAX.h)}, near = smoothstep(0.30, 0.0, vF.w - min(y, vF.w)); c *= 0.75 + 0.4 * g2.b; glow = c * near * 0.9 * vec3(1.0, 0.62, 0.30); wet = 0.35; bump = 0.2; }
  else if (k == 7) { float h = vF.y; vec3 warm = mix(vec3(0.5, 0.45, 1.0) * 0.5, mix(vec3(2.6, 1.5, 0.55), vec3(1.9, 0.62, 0.12), h), smoothstep(0.0, 0.30, h)), blue = mix(vec3(0.75, 1.25, 2.6), vec3(0.14, 0.34, 1.9), smoothstep(0.05, 0.75, h)); gl_FragColor = vec4(mix(warm, blue, vF.w) * (0.75 + 0.35 * max(0.0, dot(N, V))), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    return; }
  else { c *= 0.6 + 0.8 * g2.b; wet = 0.3; bump = 0.4; }
  N = normalize(N + (vec3(g1.r, g2.g, g2.r) - 0.5) * bump); float ndv = clamp(dot(N, V), 0.0, 1.0), rim = pow(1.0 - ndv, 3.0); vec3 amb = mix(mbGround, mbSky, N.y * 0.5 + 0.5) * 0.66, key = mbKeyC * mix(0.10, 1.05, sh), H = normalize(V + mbKeyD), R = reflect(-V, N);
  vec3 L = (amb + 0.13 * ndv) * ao + key * max(0.0, (dot(N, mbKeyD) + 0.15) / 1.15) * mix(ao, 1.0, 0.5); vec3 o = c * L * (1.0 - 0.45 * metal);
  o += c * metal * mix(mbGround * 0.7, mbSky * 1.7, smoothstep(-0.2, 0.6, R.y)) * ao * 1.3 + metal * key * pow(max(dot(N, H), 0.0), 26.0) * 0.45;
  o += wet * ao * (mix(mbGround * 0.4, mbSky, smoothstep(-0.1, 0.5, R.y)) * (0.045 + 0.42 * rim) + key * pow(max(dot(N, H), 0.0), 60.0) * 0.75); o += rim * ao * mbKeyC * 0.115;
  if (uKit < 0.5) { vec3 d = vec3(${LAMP.map(f)}) - vB + vec3(0.0, 0.0, 0.10); float r2 = dot(d, d); if (k != 5) o += c * vec3(1.0, 0.45, 0.10) * uLamp * 0.075 / (0.03 + r2) * max(0.0, 0.25 + dot(normalize(vBN), normalize(d))) * ao; }
  o += glow; o *= 1.0 + uHit * (0.25 + 0.7 * max(0.0, dot(N, uHitD))); gl_FragColor = vec4(o, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  // the moon's map is made after us, and made anew when something moves
  mat.userData.sync = () => { if (shade) { sun.value = shade.map.value || white; m.value = shade.m.value; } }; return mat;
}
