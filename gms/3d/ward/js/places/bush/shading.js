// Forest light for every material: one sun with a shadow map over the whole walk, sky light held back by the canopy, light through leaves, and warm haze.
// Heights and openness of the land travel in one small texture (bLand: height, sky openness, bare ground, damp), so nothing needs a baked light map.
import { shared } from '../../engine/shared.js';
import * as THREE from 'three';
import { GRID, SUN } from './plan.js';
export const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
export const U = shared({
  bLand: { value: white }, bArea: { value: new THREE.Vector4(GRID.x0, GRID.z0, 1 / (GRID.nx * GRID.c), 1 / (GRID.nz * GRID.c)) },
  bSunMap: { value: white }, bSunM: { value: new THREE.Matrix4() }, bSunPx: { value: 1 / 2048 }, bSunDir: { value: new THREE.Vector3(...SUN.dir).normalize() }, bSunCol: { value: new THREE.Color(...SUN.color) },
  bPlMap: { value: white }, bPlM: { value: new THREE.Matrix4() }, bPl: { value: new THREE.Vector4(0, -99, 0, 0) },
  bSet: { value: new THREE.Vector4(1, 1, 2, 0) },       // contact shade, reflections, shadow quality 0..2, third person 0..1
  bEye: { value: new THREE.Vector4(0, 1, 0, 0) },       // the player's chest: what stands between it and a third-person camera is dissolved
  bTime: { value: 0 }, bHaze: { value: new THREE.Vector4(0.0110, 0.62, 0.9, 0) },
});
export const SKY = /* glsl */`
vec3 bSky(vec3 d) {
  float u = max(d.y, 0.0), s = max(dot(d, bSunDir), 0.0);
  vec3 c = mix(vec3(0.66, 0.80, 0.88), vec3(0.09, 0.29, 0.80), pow(u, 0.5));
  return c * 1.15 + vec3(1.0, 0.72, 0.38) * (0.42 * pow(s, 5.0) + 0.9 * pow(s, 32.0));
}
vec3 bHazeCol(vec3 d) { float s = max(dot(normalize(d + vec3(0.0, 0.12, 0.0)), bSunDir), 0.0); return mix(vec3(0.27, 0.38, 0.42), vec3(0.62, 0.60, 0.48), 0.25 + 0.75 * s) + vec3(1.15, 0.80, 0.40) * (0.30 * pow(s, 4.0) + 0.55 * pow(s, 18.0)); }
vec3 bFog(vec3 col, vec3 P) {
  vec3 v = P - cameraPosition; float l = length(v); vec3 d = v / max(l, 1e-4);
  float a = 1.0 - exp(-pow(l * bHaze.x, 1.15) * mix(1.0, 0.45, smoothstep(3.0, 16.0, P.y)));
  return mix(col, bHazeCol(d) * bHaze.z, min(a, 0.94));
}`;
export const COMMON = /* glsl */`
uniform sampler2D bLand; uniform highp sampler2D bSunMap; uniform highp sampler2D bPlMap; uniform mat4 bSunM; uniform mat4 bPlM; uniform vec4 bArea, bPl, bSet, bEye, bHaze; uniform vec3 bSunDir, bSunCol; uniform float bSunPx, bTime;
vec4 bGround(vec3 P) { return texture2D(bLand, (P.xz - bArea.xy) * bArea.zw); }
float bCmp(vec2 uv, float z) { return step(z, texture2D(bSunMap, uv).x); }
float bShadow(vec3 P, vec3 N) {
  if (bSet.z < 0.5) return 0.55;
  vec3 c = (bSunM * vec4(P + N * 0.05, 1.0)).xyz; if (any(lessThan(c, vec3(0.002))) || any(greaterThan(c, vec3(0.998)))) return 1.0;
  c.xy += bSunPx * vec2(sin(bTime * 0.9 + P.x * 0.7), cos(bTime * 0.7 + P.z * 0.8)) * 0.8;      // crowns stir
  float th = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), s = 0.0; vec2 r = vec2(cos(th), sin(th)) * bSunPx * 1.9, t = vec2(-r.y, r.x);
#ifdef B_LEAF
  s = (bCmp(c.xy + r, c.z) + bCmp(c.xy - r, c.z)) * 0.5;
#else
  if (bSet.z < 1.5) s = (bCmp(c.xy + r, c.z) + bCmp(c.xy - r, c.z) + bCmp(c.xy + t, c.z) + bCmp(c.xy - t, c.z)) * 0.25;
  else { vec2 q = r * 0.55, w = t * 0.55; s = (bCmp(c.xy + r, c.z) + bCmp(c.xy - r, c.z) + bCmp(c.xy + t, c.z) + bCmp(c.xy - t, c.z) + bCmp(c.xy + q + w, c.z) + bCmp(c.xy - q - w, c.z) + bCmp(c.xy + q - w, c.z) + bCmp(c.xy - q + w, c.z)) * 0.125; }
#endif
#if !defined(B_PLAYER) && !defined(B_LEAF)
  if (bPl.w > 0.0) { vec3 p = (bPlM * vec4(P, 1.0)).xyz; if (all(greaterThan(p, vec3(0.0))) && all(lessThan(p, vec3(1.0)))) { vec2 o = r / bSunPx * 0.0035, e = vec2(-o.y, o.x); s *= (step(p.z, texture2D(bPlMap, p.xy + o).x) + step(p.z, texture2D(bPlMap, p.xy - o).x) + step(p.z, texture2D(bPlMap, p.xy + e).x) + step(p.z, texture2D(bPlMap, p.xy - e).x)) * 0.25; } }
#endif
  return s;
}
vec3 bAmbient(vec3 N, vec3 P, vec4 g) {      // sky from above through gaps, green-gold bounce from below and from the crowns
  float open = g.y, h = P.y - g.x, up = N.y * 0.5 + 0.5; open = mix(open, 1.0, smoothstep(5.0, 16.0, h));
  vec3 sky = vec3(0.92, 1.10, 1.30) * (0.35 + 0.65 * up) * (0.30 + 0.85 * open), crown = vec3(0.34, 0.36, 0.17) * up * (1.0 - open), low = vec3(0.50, 0.37, 0.22) * (1.0 - up) * (0.35 + 0.65 * open);
  float glow = 0.5 + 0.5 * dot(N, normalize(vec3(bSunDir.x, 0.15, bSunDir.z))); return sky + crown + low + vec3(0.40, 0.31, 0.17) * glow * glow * (0.4 + 0.6 * open);
}
float bContact(vec3 P, float h) { float a = mix(1.0, 0.42 + 0.58 * smoothstep(-0.05, 0.55, h), bSet.x);
#ifndef B_PLAYER
  vec3 d = P - bPl.xyz; a *= 1.0 - bPl.w * bSet.x * 0.55 * exp(-dot(d.xz, d.xz) * 9.0) * (1.0 - smoothstep(0.0, 1.0, abs(d.y)));
#endif
  return a; }
void bCut(vec3 P) {      // third person: a tunnel through leaves and trunks to the player
  if (bSet.w <= 0.0) return; vec3 a = cameraPosition, ab = bEye.xyz - a; float t = dot(P - a, ab) / max(dot(ab, ab), 1e-3); if (t > 0.93) return; t = max(t, 0.0);
  float d = length(P - a - ab * t), r = mix(2.4, 0.75, t) * bSet.w, n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (d < r * (0.72 + 0.28 * n)) discard;
}
${SKY}`;
const LIGHTS = /* glsl */`
{
  vec3 bP = cameraPosition - vViewPosition * mat3(viewMatrix), bN = normalize(geometryNormal * mat3(viewMatrix)), bV = normalize(cameraPosition - bP); vec4 bG = bGround(bP); float bH = bP.y - bG.x;
  float bAO = 1.0;
#ifndef B_LAND
  bAO = bContact(bP, bH);
#else
  bAO = bContact(bP, 9.0) * bLandAO;
#endif
  vec3 bE = bAmbient(bN, bP, bG) * bAO; float nl = dot(bN, bSunDir), sh = (nl > 0.0 ||
#ifdef B_LEAF
  true
#else
  false
#endif
  ) ? bShadow(bP, bN) : 0.0;
#ifdef B_LEAF
  bE = mix(bE, bAmbient(-bN, bP, bG) * bAO, 0.4);
  reflectedLight.directDiffuse += sh * bSunCol * (max(nl, 0.0) * 0.62 + 0.10) * BRDF_Lambert(material.diffuseColor);
  reflectedLight.directDiffuse += sh * bSunCol * (max(-nl, 0.0) * 0.55 + 0.75 * pow(max(dot(-bV, bSunDir), 0.0), 3.0)) * BRDF_Lambert(material.diffuseColor * vec3(1.45, 1.40, 0.42));
#else
  float nk = clamp(nl, 0.0, 1.0);
  #ifdef STANDARD
  if (nk > 0.0 && sh > 0.0) { IncidentLight kl; kl.color = bSunCol * sh; kl.direction = normalize((viewMatrix * vec4(bSunDir, 0.0)).xyz); kl.visible = true; RE_Direct(kl, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); }
  { vec3 R = reflect(-bV, bN); vec3 env = mix(vec3(0.20, 0.19, 0.12), bSky(R) * (0.35 + 0.65 * bG.y), smoothstep(-0.15, 0.35, R.y)); reflectedLight.indirectSpecular += env * bAO * bAO * (bSet.y > 0.5 ? 1.0 : 0.5) * EnvironmentBRDF(geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness); }
  #else
  reflectedLight.directDiffuse += nk * sh * bSunCol * BRDF_Lambert(material.diffuseColor);
  #endif
#endif
  reflectedLight.indirectDiffuse += bE * BRDF_Lambert(material.diffuseColor) * PI * 0.40;
}`;
// Own instancing: iA = x, y, z, size; iB = cos, sin of the heading, lean, tint. After this `transformed` is already in the world, so everything that hooks in later sees true positions.
const INST = `
{ float s = iA.w; vec3 q = transformed * s; q.xz += vec2(q.y * iB.z, q.y * iB.z * 0.4); transformed = vec3(q.x * iB.x + q.z * iB.y, q.y, q.z * iB.x - q.x * iB.y) + iA.xyz; }`;
const SWAY = `
{ vec3 wp = (modelMatrix * vec4(transformed, 1.0)).xyz; float h = max(0.0, wp.y - texture2D(bLand, (wp.xz - bArea.xy) * bArea.zw).x), f = B_SWAY * smoothstep(0.08, 2.2, h), t = bTime, g = 0.6 + 0.4 * sin(t * 0.23 + wp.x * 0.06 + wp.z * 0.05);
  transformed.x += f * g * (sin(t * 1.0 + wp.x * 0.8 + wp.z * 0.5) * 0.05 + sin(t * 2.9 + wp.z * 3.1 + wp.y * 2.3) * 0.018); transformed.z += f * g * (cos(t * 0.8 + wp.z * 0.7) * 0.035 + sin(t * 3.3 + wp.x * 3.7) * 0.016); transformed.y += f * g * sin(t * 2.3 + wp.x * 2.9 + wp.z * 2.1) * 0.012; }`;
// opts: leaf (lit from both sides, thin), sway (how freely), cut (dissolves in front of a third-person camera), player, inst (own instancing), card (alpha from the atlas), pars/map: extra GLSL
export function patch(m, opts = {}) {
  if (!m || m.userData.bushDone || !(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial)) return m;
  m.userData.bushDone = true; opts = { ...m.userData.bush, ...opts }; const lit = m.userData.place; if (lit?.leaf) opts = { leaf: true, sway: lit.sway ? 0.6 : 0, ...opts };
  const prev = m.onBeforeCompile, base = m.customProgramCacheKey.bind(m), defs = `${opts.leaf ? '#define B_LEAF\n' : ''}${opts.player ? '#define B_PLAYER\n' : ''}${opts.land ? '#define B_LAND\n' : ''}${opts.card ? '#undef OPAQUE\n' : ''}`;
  m.onBeforeCompile = (s, r) => {
    prev.call(m, s, r); Object.assign(s.uniforms, U); const vp = (opts.inst ? 'attribute vec4 iA, iB; varying float vTint;\n' : '') + (opts.sway ? `#define B_SWAY ${opts.sway.toFixed(2)}\nuniform sampler2D bLand; uniform vec4 bArea; uniform float bTime;\n` : '');
    s.vertexShader = vp + s.vertexShader.replace('#include <begin_vertex>', x => x + (opts.inst ? INST + ' vTint = iB.w;' : '') + (opts.sway ? SWAY : ''));
    if (opts.inst) s.vertexShader = s.vertexShader.replace('#include <defaultnormal_vertex>', 'objectNormal = vec3(objectNormal.x * iB.x + objectNormal.z * iB.y, objectNormal.y, objectNormal.z * iB.x - objectNormal.x * iB.y);\n#include <defaultnormal_vertex>');
    for (const k of ['physical', 'lambert', 'phong']) s.fragmentShader = s.fragmentShader.replace(`#include <lights_${k}_pars_fragment>`, x => x + '\n' + defs + (opts.inst ? 'varying float vTint;\n' : '') + COMMON + (opts.pars || ''));
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', LIGHTS).replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = bFog(gl_FragColor.rgb, cameraPosition - vViewPosition * mat3(viewMatrix));\n#include <tonemapping_fragment>');
    const first = (opts.cut ? 'bCut(cameraPosition - vViewPosition * mat3(viewMatrix));\n' : '') + (opts.map || '') + (opts.inst ? ' diffuseColor.rgb *= vec3(1.0 + 0.5 * vTint, 1.0 + 0.22 * vTint, 1.0 - 0.25 * vTint);\n' : '');
    if (opts.card) s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', `{ vec2 du = dFdx(vMapUv) * 1024.0, dv = dFdy(vMapUv) * 1024.0; float lod = max(0.0, 0.5 * log2(max(dot(du, du), dot(dv, dv)))); float a = diffuseColor.a * (1.0 + 0.28 * lod); diffuseColor.a = clamp((a - 0.42) / max(fwidth(a) * 0.75, 0.02) + 0.55, 0.0, 1.0); if (diffuseColor.a < 0.12) discard; }`);
    if (opts.card) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', x => x + '\n normal *= faceDirection; nonPerturbedNormal = normal;');      // cards are lit by the crown they belong to, not by which side is seen
    if (first) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', x => x + '\n' + first);
    if (opts.tail) opts.tail(s);
  };
  m.customProgramCacheKey = () => base() + '|bush' + defs + ['sway', 'cut', 'inst', 'card'].map(k => opts[k] || 0).join() + (opts.key || ''); m.needsUpdate = true; return m;
}
// depth pass for the sun: same shapes, same instancing, holes in the leaf cards
export function depthMaterial(map, inst) {
  return new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { map: { value: map || white } }, vertexShader: `${inst ? 'attribute vec4 iA, iB;' : ''} varying vec2 vUv; void main() { vUv = uv; vec3 transformed = position; ${inst ? INST : 'transformed = (modelMatrix * vec4(position, 1.0)).xyz;'} gl_Position = projectionMatrix * viewMatrix * vec4(transformed, 1.0); }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; void main() { ${map ? 'if (texture2D(map, vUv).a < 0.42) discard;' : ''} gl_FragColor = vec4(1.0); }` });
}
