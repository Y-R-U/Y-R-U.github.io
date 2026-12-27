// The ward's shading idea for a place of any plan: baked planar maps for floors and walls, one irradiance volume for the rest, one real key light
// (the sun) with a shadow map over the whole place, box-projected reflections indoors and the sky outdoors.
import { shared } from '../../engine/shared.js';
import * as THREE from 'three';

const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
const V4 = () => ({ value: new THREE.Vector4() }), V3 = (...a) => ({ value: new THREE.Vector3(...a) });
export const U = shared({
  pVolA: { value: null }, pVolB: { value: null }, pFloorLM: { value: null }, pWallLM: { value: null },
  pMin: V3(), pSize: V3(1, 1, 1),
  pSunMap: { value: white }, pSunM: { value: new THREE.Matrix4() }, pSunDir: V3(0, 1, 0), pSunCol: { value: new THREE.Color(0, 0, 0) }, pSunPx: { value: 1 / 2048 },
  pPlMap: { value: white }, pPlM: { value: new THREE.Matrix4() }, pPl: { value: new THREE.Vector4(0, -99, 0, 0) },
  pSet: { value: new THREE.Vector4(1, 1, 2, 0) },          // ao, reflections, shadow quality 0..2, third person
  pIn: V4(), pBoxA: V3(), pBoxB: V3(), pEnvC: V3(),         // indoors = inside this rectangle; box and centre of the indoor reflection
  pEnvOut: { value: null }, pTime: { value: 0 },
});

const PARS = /* glsl */`
uniform highp sampler3D pVolA; uniform highp sampler3D pVolB; uniform sampler2D pFloorLM; uniform sampler2D pWallLM; uniform highp sampler2D pSunMap; uniform highp sampler2D pPlMap; uniform sampler2D pEnvOut;
uniform mat4 pSunM; uniform mat4 pPlM; uniform vec3 pMin; uniform vec3 pSize; uniform vec3 pSunDir; uniform vec3 pSunCol; uniform float pSunPx; uniform vec4 pPl; uniform vec4 pSet; uniform vec4 pIn; uniform vec3 pBoxA; uniform vec3 pBoxB; uniform vec3 pEnvC;
#ifdef PLACE_LM
varying vec2 vLm;
#endif
vec3 pPos; vec3 pGeoN; float pVis;
bool pIndoor() { return pPos.x > pIn.x && pPos.z > pIn.y && pPos.x < pIn.z && pPos.z < pIn.w; }
vec3 pUVW(vec3 p) { vec3 q = (p - pMin) / pSize; return q.xzy; }
vec3 pVolE(vec3 n) {
  vec3 uvw = pUVW(pPos + pGeoN * 0.09);
  vec4 a = texture(pVolA, uvw); vec4 b = texture(pVolB, uvw);
  float l0 = dot(a.rgb, vec3(0.2126, 0.7152, 0.0722)) + 1e-4;
  vec3 d = b.xyz / l0; float m = clamp(length(d), 0.0, 0.98);
  float q = 0.5 + 0.5 * dot(d, n) / max(m, 1e-3), k = (1.0 - m) / (1.0 + m), p = 1.0 + 2.0 * m;
  pVis = a.a;
  return PI * a.rgb * (k + (1.0 - k) * (p + 1.0) * pow(clamp(q, 0.0, 1.0), p)) / mix(clamp(b.a, 0.4, 1.0), 1.0, pSet.x);
}
vec3 pIrradiance(vec3 n) {
#ifdef PLACE_FLOOR
  vec4 t = texture2D(pFloorLM, (pPos.xz - pMin.xz) / pSize.xz);
  pVis = t.a; return t.rgb / mix(clamp(t.a, 0.4, 1.0), 1.0, pSet.x);
#else
  vec3 e = pVolE(n);
  #ifdef PLACE_LM
  if (vLm.x > 0.0) { vec4 t = texture2D(pWallLM, vLm); e = t.rgb / mix(clamp(t.a, 0.4, 1.0), 1.0, pSet.x); }
  #endif
  return e;
#endif
}
float pCmp(vec2 uv, float z) { return step(z, texture2D(pSunMap, uv).x); }
float pSunShadow() {
  vec4 q = pSunM * vec4(pPos + pGeoN * 0.02, 1.0); vec3 c = q.xyz; float s = 0.0;
  if (any(lessThan(c, vec3(0.0))) || any(greaterThan(c, vec3(1.0)))) return 1.0;
  if (pSet.z < 0.5) return pCmp(c.xy, c.z);
  float th = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); vec2 r = vec2(cos(th), sin(th));
  if (pSet.z < 1.5) { r *= pSunPx * 1.3; vec2 t = vec2(-r.y, r.x); s = (pCmp(c.xy + r, c.z) + pCmp(c.xy - r, c.z) + pCmp(c.xy + t, c.z) + pCmp(c.xy - t, c.z)) * 0.25; }
  else { r *= pSunPx * 2.1; mat2 m = mat2(r.x, r.y, -r.y, r.x);
    for (int i = 0; i < 8; i++) { float a = float(i) * 2.39996, d = sqrt((float(i) + 0.5) / 8.0); s += pCmp(c.xy + m * (vec2(cos(a), sin(a)) * d), c.z); } s *= 0.125; }
#ifndef PLACE_PLAYER
  if (pPl.w > 0.0) { vec4 p = pPlM * vec4(pPos, 1.0);
    if (all(greaterThan(p.xyz, vec3(0.0))) && all(lessThan(p.xyz, vec3(1.0)))) { vec2 o = r / max(length(r), 1e-6) * 0.007, o2 = vec2(-o.y, o.x);
      float k = step(p.z, texture2D(pPlMap, p.xy + o).x) + step(p.z, texture2D(pPlMap, p.xy - o).x) + step(p.z, texture2D(pPlMap, p.xy + o2).x) + step(p.z, texture2D(pPlMap, p.xy - o2).x); s *= k * 0.25; } }
#endif
  return s;
}
float pPlayerAO() {
#ifdef PLACE_PLAYER
  return 1.0;
#else
  vec3 d = pPos - pPl.xyz; float r = dot(d.xz, d.xz);
  return 1.0 - pPl.w * pSet.x * 0.6 * exp(-r * 10.0) * (1.0 - smoothstep(0.0, 1.1, d.y));
#endif
}
#ifdef ENVMAP_TYPE_CUBE_UV
vec3 pRadiance(vec3 viewDir, vec3 normal, float rough) {
  vec3 R = reflect(-viewDir, normal); R = normalize(mix(R, normal, rough * rough)) * mat3(viewMatrix); vec3 c;
  if (pIndoor()) {
    vec3 p = clamp(pPos, pBoxA + 0.01, pBoxB - 0.01), t3 = mix((pBoxA - p) / (R + step(abs(R), vec3(0.0)) * 1e-5), (pBoxB - p) / (R + step(abs(R), vec3(0.0)) * 1e-5), step(0.0, R));
    c = textureCubeUV(envMap, p + R * min(min(t3.x, t3.y), t3.z) - pEnvC, rough).rgb;
  } else c = textureCubeUV(pEnvOut, R, rough).rgb;
#ifdef PLACE_FLOOR
  if (pSet.y > 0.5 && pIndoor()) {
    vec3 a = texture(pVolA, pUVW(pPos)).rgb; float o = 1.0;
    o *= smoothstep(0.16, 0.55, texture(pVolA, pUVW(pPos + R * 0.18 + vec3(0.0, 0.05, 0.0))).a);
    o *= smoothstep(0.12, 0.5, texture(pVolA, pUVW(pPos + R * 0.55)).a);
    c = mix(a * 0.34, c, o) * (1.0 - 0.45 * pSet.w);
  } else c *= clamp(pVis, 0.0, 1.0) * 0.6;
#else
  c *= mix(1.0, clamp(pVis * 1.9, 0.12, 1.0), pSet.x);
#endif
  return c * envMapIntensity;
}
#endif
`;
const LIGHTS = /* glsl */`
{
  pPos = cameraPosition - vViewPosition * mat3(viewMatrix);
  pGeoN = normalize(nonPerturbedNormal * mat3(viewMatrix));
  vec3 wn = normalize(geometryNormal * mat3(viewMatrix)); float pao = 1.0;
#if defined( RE_IndirectDiffuse )
  vec3 wE = pIrradiance(wn); pao = pPlayerAO(); wE *= pao;
  #ifdef PLACE_LEAF
  wE = mix(wE, pVolE(-wn), 0.35);
  #endif
  #ifdef STANDARD
  iblIrradiance += wE;
  #else
  irradiance += wE;
  #endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular ) && defined( ENVMAP_TYPE_CUBE_UV )
  radiance += pRadiance(geometryViewDir, geometryNormal, material.roughness) * pao;
#endif
#ifdef RE_Direct
  float nl = dot(wn, pSunDir);
  #ifdef PLACE_LEAF
  float sh = pSunShadow(); vec3 kd = (viewMatrix * vec4(pSunDir, 0.0)).xyz;
  reflectedLight.directDiffuse += sh * pSunCol * (max(nl, 0.0) * 0.85 + 0.12) * BRDF_Lambert(material.diffuseColor);
  reflectedLight.directDiffuse += sh * pSunCol * max(-nl, 0.0) * 0.95 * BRDF_Lambert(material.diffuseColor * vec3(1.5, 1.45, 0.5));    // light coming through
  #else
  if (nl > 0.0) {
    float sh = pSunShadow();
    if (sh > 0.0) {
      IncidentLight kl; kl.color = pSunCol * sh * smoothstep(0.0, 0.12, dot(pGeoN, pSunDir));
      kl.direction = normalize((viewMatrix * vec4(pSunDir, 0.0)).xyz); kl.visible = true;
      #ifdef PLACE_FLOOR
      reflectedLight.directDiffuse += nl * kl.color * BRDF_Lambert(material.diffuseColor);
      #else
      RE_Direct( kl, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
      #endif
    }
  }
  #endif
#endif
}`;
// Leaves and blades: uv.x = how freely it moves. Whatever lies on the ground keeps still.
const SWAY = /* glsl */`#include <begin_vertex>
{ vec3 wp = (modelMatrix * vec4(position, 1.0)).xyz; float f = uv.x * smoothstep(0.02, 0.35, wp.y + uv.y), t = pTime;
  transformed.x += f * (sin(t * 1.1 + wp.x * 0.9 + wp.z * 0.6) * 0.022 + sin(t * 2.7 + wp.z * 4.0 + wp.y * 3.0) * 0.007); transformed.z += f * (cos(t * 0.9 + wp.z * 0.8) * 0.014 + sin(t * 3.1 + wp.x * 5.0) * 0.006); }`;

const done = new WeakSet();
// opts: floor = lit by the floor map, lm = has uv1 into the wall map, player, leaf, sway
export function patch(m, opts = {}) {
  if (!m || done.has(m) || !(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial)) return m;
  done.add(m); opts = { ...m.userData.place, ...opts }; if (opts.lm) m.defines.USE_UV1 = '';
  const prev = m.onBeforeCompile, base = m.customProgramCacheKey.bind(m), defs = ['floor', 'lm', 'player', 'leaf'].filter(k => opts[k]).map(k => `#define PLACE_${k.toUpperCase()}\n`).join('');
  m.onBeforeCompile = (s, r) => {
    prev.call(m, s, r); Object.assign(s.uniforms, U);
    if (opts.sway) s.vertexShader = 'uniform float pTime;\n' + s.vertexShader.replace('#include <begin_vertex>', SWAY);
    if (opts.lm) s.vertexShader = 'varying vec2 vLm;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLm = uv1;');
    for (const k of ['physical', 'lambert', 'phong']) s.fragmentShader = s.fragmentShader.replace(`#include <lights_${k}_pars_fragment>`, x => x + '\n' + defs + PARS);
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', LIGHTS);
  };
  m.customProgramCacheKey = () => base() + '|place' + defs + (opts.sway ? 's' : '');
  m.needsUpdate = true; return m;
}
