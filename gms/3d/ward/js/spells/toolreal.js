// The tool as a real thing: a palmful of heavy liquid metal that runs, sets and takes a surface. Better Shaping, better material.
import * as THREE from 'three';
import { RS, COMMON, OUT } from '../fx/real/glsl.js';
const VERT = /* glsl */`
${COMMON}
uniform float uGrow; uniform float uTier; uniform float uLump; uniform float uSlosh; uniform vec4 uCore; uniform float uTip; uniform float uReach;
attribute vec4 aInfo; attribute vec3 aRoot; attribute vec3 aSoft; varying vec3 vN; varying vec3 vW; varying vec3 vO; varying vec4 vI; varying vec3 vL;
void main() {
  float core = aInfo.w, on = smoothstep(aInfo.y - 0.75, aInfo.y - 0.05, uTier + 0.001 + step(aInfo.y, 0.5)), g = uGrow * 1.32, k = smoothstep(aInfo.z, aInfo.z + 0.3, g);
  vec3 fin = core > 0.5 ? uCore.xyz + position : aRoot + (position - aRoot) * on, dir = normalize(position - (core > 0.5 ? vec3(0.0) : aRoot) + 1e-5);
  float gg = smoothstep(0.0, 1.0, uGrow), left = pow(max(1.0 - gg * 0.93, 0.0), 0.3333), R = 0.05 * left; vec3 bead = vec3(0.0, uTip * clamp(gg * 1.05, 0.0, 1.0), 0.0);
  float w = sin(dir.x * 2.4 + uTime * 2.1) * 0.09 + sin(dir.y * 3.1 - uTime * 1.7 + dir.z * 2.0) * 0.08; vec3 b = dir * R * (1.0 + w * (1.0 + 1.6 * uSlosh)); b.y *= 0.92 + 0.6 * sin(3.1416 * gg) + 0.12 * uSlosh * sin(uTime * 12.0); b += bead; if (core < 0.5) { float f = g * uReach; b = mix(mix(bead, b, 0.78), vec3(0.0, clamp(fin.y, -f, f), 0.0) + dir * 0.010, smoothstep(0.0, 0.22, gg)); }
  float s = k * k * (3.0 - 2.0 * k); vec3 n = normalize(mix(dir, mix(normal, aSoft, min(1.0, uLump * 0.9)), smoothstep(0.35, 0.95, k)) + 1e-4), p = mix(b, fin, s);
  p += (core > 0.5 ? n : aSoft) * 0.006 * sin(3.1416 * k) * (0.7 + 0.3 * sin(uTime * 6.0 + p.y * 30.0)); p += aSoft * uLump * k * 0.0024 * (1.0 + sin(p.x * 90.0 + p.y * 37.0) + sin(p.y * 61.0 + p.z * 80.0)) * on; p.x += uSlosh * 0.03 * p.y * sin(uTime * 3.1 + p.y * 5.0);
  vec4 wp = modelMatrix * vec4(p, 1.0); vW = wp.xyz; vN = normalize(mat3(modelMatrix) * n); vO = p; vI = vec4(aInfo.x, k, core, on); vL = lit(vW, vN, 0.25); gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const FRAG = /* glsl */`
${COMMON} ${OUT} uniform sampler2D uCrack; uniform sampler2D uFrost; uniform float uTier; uniform float uFlash; varying vec3 vN; varying vec3 vW; varying vec3 vO; varying vec4 vI; varying vec3 vL;
float nse(vec2 q) { return texture2D(uCrack, q).a; }
float at(float a) { return clamp(1.0 - abs(uTier - a), 0.0, 1.0); }
void main() {
  vec3 v = normalize(cameraPosition - vW), n = normalize(vN); float s = floor(vI.x + 0.5), set = smoothstep(0.7, 1.0, vI.y) * (1.0 - vI.z * 0.0), big = nse(vec2(vO.x + vO.z, vO.y) * 3.0), mid = nse(vec2(vO.x * 1.3 - vO.z, vO.y) * 11.0), fine = nse(vec2(vO.x + vO.z * 1.2, vO.y) * 37.0);
  float grain = nse(vec2((vO.x - vO.z) * 9.0, vO.y * 1.1)), ring = nse(vec2((vO.x + vO.z) * 26.0, vO.y * 2.6)), t0 = at(0.0), t1 = at(1.0), t2 = at(2.0), t3 = at(3.0), t4 = at(4.0);
  vec3 al, f0; float ro, me, glass = 0.0, glow = 0.0;                                   // albedo, reflectance, roughness, metalness
  vec3 lead = vec3(0.36, 0.365, 0.37) * (0.55 + 0.5 * big);
  if (s < 0.5) {        // shaft: cast lead, ash, oiled oak, walnut, ebony
    vec3 ash = mix(vec3(0.36, 0.25, 0.145), vec3(0.52, 0.39, 0.24), grain) * (0.75 + 0.45 * ring), oak = mix(vec3(0.15, 0.075, 0.032), vec3(0.30, 0.165, 0.075), grain) * (0.7 + 0.5 * ring), wal = mix(vec3(0.055, 0.026, 0.014), vec3(0.17, 0.085, 0.045), smoothstep(0.3, 0.7, grain)) * (0.7 + 0.5 * ring), eb = vec3(0.012, 0.010, 0.009) * (0.8 + 0.8 * ring);
    al = lead * t0 + ash * t1 + oak * t2 + wal * t3 + eb * t4; me = 0.9 * t0; ro = 0.52 * t0 + 0.72 * t1 + 0.42 * t2 + 0.30 * t3 + 0.16 * t4; }
  else if (s < 1.5) {   // working metal: cast lead, forged iron with a ground edge, steel, folded steel, living silver
    float fold = smoothstep(0.2, 0.8, abs(fract(big * 3.0 + mid * 0.35 + vO.y * 26.0) * 2.0 - 1.0)), rust = smoothstep(0.55, 0.75, mid) * 0.5; vec3 iron = mix(vec3(0.13, 0.125, 0.125), vec3(0.16, 0.07, 0.035), rust), steel = vec3(0.56, 0.57, 0.58) * (0.9 + 0.14 * nse(vec2(vO.y * 50.0, (vO.x + vO.z) * 3.0))), dam = mix(vec3(0.30, 0.31, 0.33), vec3(0.56, 0.57, 0.59), fold), silver = vec3(0.93, 0.92, 0.90);
    al = lead * t0 + iron * t1 + steel * t2 + dam * t3 + silver * t4; me = 0.95 * t0 + (0.85 - rust) * t1 + t2 + t3 + t4; ro = 0.50 * t0 + (0.55 + 0.25 * fine) * t1 + 0.30 * t2 + (0.24 + 0.10 * (1.0 - fold)) * t3 + 0.035 * t4; }
  else if (s < 2.5) {   // fittings: iron, brass, gilt bronze, gold
    al = vec3(0.17, 0.165, 0.16) * (t0 + t1) + vec3(0.72, 0.50, 0.22) * (0.75 + 0.3 * mid) * t2 + vec3(0.83, 0.57, 0.24) * t3 + vec3(1.0, 0.73, 0.33) * t4; me = 1.0; ro = 0.6 * (t0 + t1) + 0.34 * t2 + 0.24 * t3 + 0.14 * t4; }
  else if (s < 3.5) { glass = 1.0; al = mix(vec3(0.30, 0.52, 0.46), vec3(0.86, 0.60, 0.30), t4 * 0.8); me = 0.0; ro = 0.05; glow = 0.10 + 0.25 * t4; }
  else { float weave = 0.5 + 0.5 * sin(vO.y * 900.0 + (vO.x + vO.z) * 260.0); vec3 hide = vec3(0.105, 0.050, 0.027) * (0.6 + 0.7 * mid), cord = vec3(0.34, 0.27, 0.18) * (0.6 + 0.5 * weave); al = lead * t0 + cord * t1 + hide * (t2 + t3) + vec3(0.028, 0.020, 0.018) * t4; me = 0.9 * t0; ro = 0.8 - 0.25 * t4 - 0.25 * t0; }
  float run = 1.0 - set; al = mix(al, mix(vec3(0.60, 0.605, 0.615), vec3(0.93, 0.92, 0.90), uTier / 4.0), run); me = mix(me, 1.0, run); ro = mix(ro, 0.10 + 0.22 * t0, run); glass *= set; glow *= set;
  float bump = (1.0 - uTier / 4.0) * set; n = normalize(n + (vec3(fine, mid, nse(vec2(vO.z - vO.x, vO.y) * 31.0)) - 0.5) * (0.42 * t0 + 0.26 * t1 + 0.07 * t2) * set + (texture2D(uFrost, vO.xy * 0.0).rgb - texture2D(uFrost, vec2(0.0)).rgb) * bump);
  if (vI.z > 0.5) { glass = smoothstep(2.6, 4.0, uTier) * set; }
  float nv = clamp(dot(n, v), 0.0, 1.0); f0 = mix(vec3(0.045), al, me); vec3 F = f0 + (1.0 - f0) * pow(1.0 - nv, 5.0) * (1.0 - ro * 0.8); vec3 r = reflect(-v, n); float lod = sqrt(ro) * 5.0;
  vec3 spec = (max(envAt(vW, r, lod) * smoothstep(-1.1, 0.4, r.y + 0.5), amb(r) * 0.45) + shine(vW, n, v, mix(180.0, 6.0, sqrt(ro)))) * F, c = al * (1.0 - me) * vL + spec * (0.75 + 0.25 * big);
  if (glass > 0.0) { vec3 rd = refract(-v, n, 0.67); vec3 in1 = envAt(vW, rd, 0.6), in2 = envAt(vW, refract(-v, n, 0.64), 1.5); vec3 body = vec3(in1.r, (in1.g + in2.g) * 0.5, in2.b) * mix(vec3(1.0), al, 0.35 + 0.65 * (1.0 - nv)) + al * glow * (0.6 + 0.4 * sin(uTime * 1.3 + vO.y * 6.0)) * nv * nv; c = mix(c, body * (1.0 - F) + envAt(vW, r, 0.0) * F + shine(vW, n, v, 200.0), glass); }
  c *= 1.0 + uFlash * 1.5; gl_FragColor = vec4(film(c), 1.0);
}`;
export function createRealTool(U) {
  const cache = new Map(), material = new THREE.ShaderMaterial({ uniforms: { ...RS, uGrow: U.uGrow, uTier: U.uTier, uLump: U.uLump, uSlosh: U.uSlosh, uCore: U.uCore, uTip: U.uTip, uReach: U.uReach, uFlash: U.uFlash }, vertexShader: VERT, fragmentShader: FRAG });
  return {
    material,
    // the shared shapes without their outline half
    geometry(f, form) { let g = cache.get(f); if (g) return g; const s = form.geo, h = s.attributes.aHull.array, I = s.index.array, o = []; for (let i = 0; i < I.length; i += 3) if (h[I[i]] < 0.5) o.push(I[i], I[i + 1], I[i + 2]); g = new THREE.BufferGeometry(); for (const k in s.attributes) if (k !== 'aHull') g.setAttribute(k, s.attributes[k]); g.setIndex(o); g.boundingSphere = s.boundingSphere; g.boundingBox = s.boundingBox; cache.set(f, g); return g; },
  };
}
