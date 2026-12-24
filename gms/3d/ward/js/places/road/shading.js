// Morning light for every material of the street: the bush walk's patch (one sun map, heights in a small texture, haze) with a clear sky over open ground.
// The uniforms are shared with the bush and the park, and so are the materials of the building kit: enter() and leave() swap both ways.
import * as THREE from 'three';
import { U, COMMON as BUSH, patch as bushPatch, depthMaterial } from '../bush/shading.js';
import { GRID, SUN } from './plan.js';
export { U, depthMaterial };
export const SKY = /* glsl */`
vec3 bSky(vec3 d) {
  float u = max(d.y, 0.0), s = max(dot(d, bSunDir), 0.0); vec3 c = mix(vec3(0.70, 0.80, 0.90), vec3(0.13, 0.33, 0.76), pow(smoothstep(0.0, 0.9, u), 0.6));
  return c * 1.10 + vec3(1.0, 0.84, 0.58) * (0.20 * pow(s, 5.0) + 0.7 * pow(s, 40.0));
}
vec3 bHazeCol(vec3 d) { float s = max(dot(normalize(d + vec3(0.0, 0.12, 0.0)), bSunDir), 0.0); return mix(vec3(0.44, 0.53, 0.62), vec3(0.74, 0.72, 0.66), 0.2 + 0.8 * s) + vec3(0.9, 0.72, 0.46) * 0.22 * pow(s, 6.0); }
vec3 bFog(vec3 col, vec3 P) {
  vec3 v = P - cameraPosition; float l = length(v); vec3 d = v / max(l, 1e-4);
  float a = 1.0 - exp(-pow(l * bHaze.x, 1.4) * mix(1.0, 0.5, smoothstep(3.0, 16.0, P.y))); return mix(col, bHazeCol(d) * bHaze.z, min(a, 0.9));
}`;
const AMBIENT = /* glsl */`vec3 bAmbient(vec3 N, vec3 P, vec4 g) {      // blue from above, warm grey from asphalt and brick
  float h = P.y - g.x, up = N.y * 0.5 + 0.5, open = mix(g.y, 1.0, smoothstep(4.0, 12.0, h)); vec3 sky = vec3(0.80, 0.98, 1.28) * (0.32 + 0.68 * up) * (0.24 + 0.80 * open), low = vec3(0.50, 0.42, 0.33) * (1.0 - up) * (0.35 + 0.65 * open);
  float glow = 0.5 + 0.5 * dot(N, normalize(vec3(bSunDir.x, 0.12, bSunDir.z))); return sky + low + vec3(0.42, 0.35, 0.25) * glow * glow * (0.3 + 0.7 * open);
}
`;
const OLD_SKY = /vec3 bSky\(vec3 d\) \{[\s\S]*?vec3 bFog\(vec3 col, vec3 P\) \{[\s\S]*?\n\}/, OLD_AMB = /vec3 bAmbient\([\s\S]*?(?=float bContact\()/;
function day(s) { if (s.includes('bSky(') && !OLD_SKY.test(s) || s.includes('bAmbient(') && !OLD_AMB.test(s)) console.error('road: bush/shading.js has changed, the morning light no longer fits in'); return s.replace(OLD_SKY, () => SKY.trim()).replace(OLD_AMB, () => AMBIENT); }
export const COMMON = day(BUSH);
const mine = new Set();
export function patch(m, opts = {}) {
  if (!m || m.userData.roadDone) return m; const borrowed = m.userData.bushDone; bushPatch(m, opts); if (!m.userData.bushDone || !(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial)) return m;
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey; m.userData.roadDone = true; m.onBeforeCompile = (s, r) => { prev.call(m, s, r); s.fragmentShader = day(s.fragmentShader); }; m.customProgramCacheKey = () => key.call(m) + '|road'; m.needsUpdate = true;
  if (borrowed) mine.add([m, prev, key]); return m;
}
let kept = null;
export function enter() {
  kept ||= { area: U.bArea.value.clone(), dir: U.bSunDir.value.clone(), col: U.bSunCol.value.clone(), haze: U.bHaze.value.clone() };
  U.bArea.value.set(GRID.x0, GRID.z0, 1 / (GRID.nx * GRID.c), 1 / (GRID.nz * GRID.c)); U.bSunDir.value.set(...SUN.dir).normalize(); U.bSunCol.value.setRGB(...SUN.color); U.bHaze.value.set(0.0075, 0.62, 0.9, 0);
}
export function leave() {
  if (!kept) return; U.bArea.value.copy(kept.area); U.bSunDir.value.copy(kept.dir); U.bSunCol.value.copy(kept.col); U.bHaze.value.copy(kept.haze); kept = null;
  for (const [m, prev, key] of mine) { m.onBeforeCompile = prev; m.customProgramCacheKey = key; m.userData.roadDone = false; m.needsUpdate = true; } mine.clear();
}
void THREE;
