// Shared shading: every lit material in the scene reads the same baked light (see bake.js) instead of three.js lights.
//  - planar light maps for floor, walls and ceiling; an irradiance volume for everything else
//  - box-projected room reflection with occlusion taken from the volume
//  - one analytic key light with a static shadow map plus a small dynamic one for the player
import { shared } from '../engine/shared.js';
import * as THREE from 'three';
import { W, D, H } from './spec.js';

const f = (n) => n.toFixed(4);
const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;

export const U = shared({
  wVolA: { value: null }, wVolB: { value: null }, wFloorLM: { value: null }, wWallLM: { value: null },
  wKeyMap: { value: white }, wKeyM: { value: new THREE.Matrix4() }, wKeyDir: { value: new THREE.Vector3(0, 1, 0) }, wKeyCol: { value: new THREE.Color(0, 0, 0) },
  wKeyPx: { value: 1 / 2048 },
  wPlMap: { value: white }, wPlM: { value: new THREE.Matrix4() }, wPl: { value: new THREE.Vector4(0, -99, 0, 0) },
  wSet: { value: new THREE.Vector4(1, 1, 2, 0) },          // ao, reflections, shadow quality 0..2, planar mirror on
  wThird: { value: 0 },
  wEnvC: { value: new THREE.Vector3(0, 1.9, 0) },
  wMirror: { value: white }, wMirrorM: { value: new THREE.Matrix4() },
});

const PARS = /* glsl */`
uniform highp sampler3D wVolA; uniform highp sampler3D wVolB;
uniform sampler2D wFloorLM; uniform sampler2D wWallLM; uniform highp sampler2D wKeyMap; uniform highp sampler2D wPlMap; uniform sampler2D wMirror;
uniform mat4 wKeyM; uniform mat4 wPlM; uniform mat4 wMirrorM; uniform vec3 wKeyDir; uniform vec3 wKeyCol; uniform float wKeyPx; uniform vec4 wPl; uniform vec4 wSet; uniform vec3 wEnvC; uniform float wThird;
const vec3 W_HALF = vec3(${f(W)}, ${f(H / 2)}, ${f(D)});
vec3 wPos; vec3 wGeoN; float wVis;
vec3 wUVW(vec3 p) { return vec3(p.x / ${f(2 * W)} + 0.5, p.z / ${f(2 * D)} + 0.5, p.y / ${f(H)}); }
vec3 wVolE(vec3 n) {
  vec3 uvw = wUVW(wPos + wGeoN * 0.09);
  vec4 a = texture(wVolA, uvw); vec4 b = texture(wVolB, uvw);
  float l0 = dot(a.rgb, vec3(0.2126, 0.7152, 0.0722)) + 1e-4;
  vec3 d = b.xyz / l0; float m = clamp(length(d), 0.0, 0.98);
  float q = 0.5 + 0.5 * dot(d, n) / max(m, 1e-3), k = (1.0 - m) / (1.0 + m), p = 1.0 + 2.0 * m;
  wVis = a.a;
  return PI * a.rgb * (k + (1.0 - k) * (p + 1.0) * pow(clamp(q, 0.0, 1.0), p)) / mix(clamp(b.a, 0.4, 1.0), 1.0, wSet.x);
}
bool wOut() { return wGeoN.y > 0.9 && (abs(wPos.x) > ${f(W + 0.001)} || abs(wPos.z) > ${f(D + 0.001)}) && (wPos.y < 0.01 || wPos.y > ${f(H - 0.01)}); }
vec2 wCell(vec2 uv, vec4 r) { return r.xy + clamp(uv, vec2(0.006), vec2(0.994)) * r.zw; }
vec3 wIrradiance(vec3 n) {
#ifdef WARD_FLOOR
  vec4 t = texture2D(wFloorLM, vec2(wPos.x / ${f(2 * W)} + 0.5, wPos.z / ${f(2 * D)} + 0.5));
  wVis = t.a; return t.rgb / mix(clamp(t.a, 0.4, 1.0), 1.0, wSet.x);
#else
  vec3 e = wVolE(n);
  #ifdef WARD_SHELL
  if (wOut()) return vec3(2.3);
  vec2 uv; float k = 0.0; vec4 r; vec3 g = wGeoN; float v = wPos.y / ${f(H)};
  if (abs(g.x) > 0.9) { float s = sign(-g.x); k = 1.0 - smoothstep(0.02, 0.04, ${f(W)} - s * wPos.x); r = vec4(s < 0.0 ? 0.0 : 0.5, 0.0, 0.5, 0.25); uv = vec2(wPos.z / ${f(2 * D)} + 0.5, v); }
  else if (abs(g.z) > 0.9) { float s = sign(-g.z); k = 1.0 - smoothstep(0.02, 0.04, ${f(D)} - s * wPos.z); if (abs(wPos.z) > ${f(D + 0.12)}) k = 0.0; r = vec4(s < 0.0 ? 0.0 : 0.5, 0.25, 0.5, 0.25); uv = vec2(wPos.x / ${f(2 * W)} + 0.5, v); }
  else if (g.y < -0.9) { k = 1.0 - smoothstep(0.02, 0.05, ${f(H)} - wPos.y); r = vec4(0.0, 0.5, 0.5, 0.5); uv = vec2(wPos.x / ${f(2 * W)}, wPos.z / ${f(2 * D)}) + 0.5; }
  if (k > 0.0) { vec4 t = texture2D(wWallLM, wCell(uv, r)); e = mix(e, t.rgb * (g.y < -0.9 ? 1.45 : 1.0) / mix(clamp(t.a, 0.4, 1.0), 1.0, wSet.x), k); }
  #endif
  return e;
#endif
}
float wCmp(vec2 uv, float z) { return step(z, texture2D(wKeyMap, uv).x); }
float wKeyShadow() {
#ifdef WARD_SHELL
  if (wOut()) return 0.0;
#endif
  if (wSet.z < 0.5) return 0.35 + 0.6 * clamp(wVis * 1.5, 0.0, 1.0);
  vec4 q = wKeyM * vec4(wPos + wGeoN * 0.012, 1.0); vec3 c = q.xyz; float s = 0.0;
  float th = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); vec2 r = vec2(cos(th), sin(th));
  if (wSet.z < 1.5) { r *= wKeyPx * 1.6; vec2 t = vec2(-r.y, r.x); s = (wCmp(c.xy + r, c.z) + wCmp(c.xy - r, c.z) + wCmp(c.xy + t, c.z) + wCmp(c.xy - t, c.z)) * 0.25; }
  else { r *= wKeyPx * 3.6; mat2 m = mat2(r.x, r.y, -r.y, r.x);
    for (int i = 0; i < 9; i++) { float a = float(i) * 2.39996, d = sqrt((float(i) + 0.5) / 9.0); s += wCmp(c.xy + m * (vec2(cos(a), sin(a)) * d), c.z); } s /= 9.0; }
#ifndef WARD_PLAYER
  if (wPl.w > 0.0) { vec4 p = wPlM * vec4(wPos, 1.0);
    if (all(greaterThan(p.xyz, vec3(0.0))) && all(lessThan(p.xyz, vec3(1.0)))) { float k = 0.0; vec2 o = r * 2.6;
      if (wSet.z < 1.5) o = r * 1.6; o = o / max(length(o), 1e-5) * 0.008; vec2 o2 = vec2(-o.y, o.x);
      k = step(p.z, texture2D(wPlMap, p.xy + o).x) + step(p.z, texture2D(wPlMap, p.xy - o).x) + step(p.z, texture2D(wPlMap, p.xy + o2).x) + step(p.z, texture2D(wPlMap, p.xy - o2).x);
      s *= mix(1.0, k * 0.25, wPl.w); } }
#endif
  return s;
}
float wPlayerAO() {
#ifdef WARD_PLAYER
  return 1.0;
#else
  vec3 d = wPos - wPl.xyz; float r = dot(d.xz, d.xz);
  return 1.0 - wPl.w * wSet.x * 0.62 * exp(-r * 11.0) * (1.0 - smoothstep(0.0, 1.1, d.y));
#endif
}
#ifdef ENVMAP_TYPE_CUBE_UV
vec3 wRadiance(vec3 viewDir, vec3 normal, float rough) {
  vec3 R = reflect(-viewDir, normal); R = normalize(mix(R, normal, rough * rough)) * mat3(viewMatrix);
  vec3 p = clamp(wPos, vec3(-W_HALF.x, 0.0, -W_HALF.z) + 0.01, vec3(W_HALF.x, ${f(H)}, W_HALF.z) - 0.01);
  vec3 lim = (sign(R) * W_HALF - (p - vec3(0.0, W_HALF.y, 0.0))) / (R + sign(R) * 1e-5 + step(abs(R), vec3(0.0)) * 1e-5);
  float t = min(min(lim.x, lim.y), lim.z);
  vec3 c = textureCubeUV(envMap, p + R * t - wEnvC, rough).rgb * envMapIntensity;
#ifdef WARD_FLOOR
  if (wSet.y > 0.5) {
    if (wSet.w > 0.5) {
      vec4 q = wMirrorM * vec4(wPos, 1.0); vec2 uv = q.xy / q.w; float l = 1.2 + 6.0 * rough, s = 0.0011 * exp2(l) ;
      vec3 m = textureLod(wMirror, uv, l).rgb * 0.36 + (textureLod(wMirror, uv + vec2(s, s * 0.7), l).rgb + textureLod(wMirror, uv - vec2(s, s * 0.7), l).rgb + textureLod(wMirror, uv + vec2(-s * 0.6, s * 1.6), l).rgb + textureLod(wMirror, uv + vec2(s * 0.6, -s * 1.6), l).rgb) * 0.16;
      return m * (1.0 - 0.45 * wThird);
    }
    vec3 a = texture(wVolA, wUVW(wPos)).rgb; float o = 1.0;
    o *= smoothstep(0.16, 0.55, texture(wVolA, wUVW(wPos + R * 0.16 + vec3(0.0, 0.05, 0.0))).a);
    o *= smoothstep(0.14, 0.52, texture(wVolA, wUVW(wPos + R * 0.42)).a);
    o *= smoothstep(0.10, 0.50, texture(wVolA, wUVW(wPos + R * 0.85)).a);
    o *= smoothstep(0.05, 0.48, texture(wVolA, wUVW(wPos + R * 1.5)).a);
    c = mix(a * 0.34, c, o) * (1.0 - 0.45 * wThird);
  } else c *= clamp(wVis, 0.0, 1.0);
#else
  c *= mix(1.0, clamp(wVis * 1.9, 0.12, 1.0), wSet.x);
#endif
  return c;
}
#endif
`;

const LIGHTS = /* glsl */`
{
  wPos = cameraPosition - vViewPosition * mat3(viewMatrix);
  wGeoN = normalize(nonPerturbedNormal * mat3(viewMatrix));
  vec3 wn = normalize(geometryNormal * mat3(viewMatrix)); float pao = 1.0;
#if defined( RE_IndirectDiffuse )
  vec3 wE = wIrradiance(wn); pao = wPlayerAO(); wE *= pao;
  #ifdef STANDARD
  iblIrradiance += wE;
  #else
  irradiance += wE;
  #endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular ) && defined( ENVMAP_TYPE_CUBE_UV )
  radiance += wRadiance(geometryViewDir, geometryNormal, material.roughness) * pao;
  #ifdef USE_CLEARCOAT
  clearcoatRadiance += wRadiance(geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness) * pao;
  #endif
#endif
#ifdef RE_Direct
  if (dot(wn, wKeyDir) > 0.0) {
    IncidentLight kl; kl.color = wKeyCol * wKeyShadow() * smoothstep(0.0, 0.25, dot(wGeoN, wKeyDir) + 0.05);
    kl.direction = normalize((viewMatrix * vec4(wKeyDir, 0.0)).xyz); kl.visible = true;
    #ifdef WARD_FLOOR
    reflectedLight.directDiffuse += dot(geometryNormal, kl.direction) * kl.color * BRDF_Lambert(material.diffuseColor);   // no highlight: nothing in the ceiling would explain it
    #else
    RE_Direct( kl, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
    #endif
  }
#endif
}`;

const done = new WeakSet();
export function patch(m, opts = {}) {
  if (!m || done.has(m) || !(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial)) return m;
  done.add(m);
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey.bind(m);
  const defs = (opts.shell ? '#define WARD_SHELL\n' : '') + (opts.floor ? '#define WARD_FLOOR\n' : '') + (opts.player ? '#define WARD_PLAYER\n' : '');
  m.onBeforeCompile = (s, r) => {
    prev.call(m, s, r);
    Object.assign(s.uniforms, U);
    s.fragmentShader = s.fragmentShader
      .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + defs + PARS)
      .replace('#include <lights_lambert_pars_fragment>', '#include <lights_lambert_pars_fragment>\n' + defs + PARS)
      .replace('#include <lights_phong_pars_fragment>', '#include <lights_phong_pars_fragment>\n' + defs + PARS)
      .replace('#include <lights_fragment_maps>', LIGHTS);
  };
  m.customProgramCacheKey = () => prevKey() + '|ward' + defs;
  m.needsUpdate = true;
  return m;
}
