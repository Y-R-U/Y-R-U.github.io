// Evening light for every material: the bush walk's patch (one sun map, heights in a small texture, light through leaves, haze) with another sky, another ambient
// and another sun. The uniforms are shared with the bush, so enter() puts the park's numbers in and leave() puts the old ones back.
import * as THREE from 'three';
import { U, COMMON as BUSH, SKY as MORNING, patch as bushPatch, depthMaterial } from '../bush/shading.js';
import { GRID, SUN } from './plan.js';
export { U, depthMaterial };
export const SKY = /* glsl */`
vec3 bSky(vec3 d) {
  float u = max(d.y, 0.0), s = max(dot(d, bSunDir), 0.0), w = 0.5 + 0.5 * dot(normalize(d.xz + 1e-4), normalize(bSunDir.xz));
  vec3 low = mix(vec3(0.62, 0.60, 0.72), vec3(1.10, 0.78, 0.46), w * w), c = mix(low, vec3(0.13, 0.29, 0.62), pow(smoothstep(0.0, 0.85, u), 0.62));
  return c * 1.08 + vec3(1.0, 0.60, 0.26) * (0.34 * pow(s, 4.0) + 0.9 * pow(s, 28.0));
}
vec3 bHazeCol(vec3 d) { float s = max(dot(normalize(d + vec3(0.0, 0.15, 0.0)), bSunDir), 0.0); return mix(vec3(0.36, 0.39, 0.48), vec3(0.80, 0.62, 0.40), 0.2 + 0.8 * s) + vec3(1.10, 0.62, 0.26) * (0.28 * pow(s, 4.0) + 0.5 * pow(s, 16.0)); }
vec3 bFog(vec3 col, vec3 P) {
  vec3 v = P - cameraPosition; float l = length(v); vec3 d = v / max(l, 1e-4);
  float a = 1.0 - exp(-pow(l * bHaze.x, 1.3) * mix(1.0, 0.5, smoothstep(3.0, 16.0, P.y)));
  return mix(col, bHazeCol(d) * bHaze.z, min(a, 0.9));
}`;
const AMBIENT = /* glsl */`vec3 bAmbient(vec3 N, vec3 P, vec4 g) {      // blue from above, warm glow from the west, green-gold bounce from the lawn
  float h = P.y - g.x, up = N.y * 0.5 + 0.5, open = mix(g.y, 1.0, smoothstep(4.0, 12.0, h));
  vec3 sky = vec3(0.72, 0.92, 1.36) * (0.30 + 0.70 * up) * (0.28 + 0.80 * open), low = vec3(0.52, 0.42, 0.20) * (1.0 - up) * (0.4 + 0.6 * open), crown = vec3(0.30, 0.30, 0.16) * up * (1.0 - open);
  float glow = 0.5 + 0.5 * dot(N, normalize(vec3(bSunDir.x, 0.12, bSunDir.z))); return sky + low + crown + vec3(0.72, 0.44, 0.20) * glow * glow * (0.35 + 0.65 * open);
}
`;
// cuts the morning's functions out and puts the evening's in
function evening(s) { const a = s.indexOf('vec3 bAmbient('), b = s.indexOf('float bContact('); let o = a >= 0 && b > a ? s.slice(0, a) + AMBIENT + s.slice(b) : s; const p = o.replace(MORNING, SKY); if (p === o && s.includes('bSky(') || a < 0 && s.includes('bAmbient(')) console.error('park: bush/shading.js has changed, the evening light no longer fits in'); return p; }
export const COMMON = evening(BUSH);
export function patch(m, opts = {}) {
  if (!m || m.userData.bushDone) return m; bushPatch(m, opts); if (!m.userData.bushDone) return m;
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey; m.onBeforeCompile = (s, r) => { prev.call(m, s, r); s.fragmentShader = evening(s.fragmentShader); }; m.customProgramCacheKey = () => key.call(m) + '|park'; return m;
}
let kept = null;
export function enter() {
  kept ||= { area: U.bArea.value.clone(), dir: U.bSunDir.value.clone(), col: U.bSunCol.value.clone(), haze: U.bHaze.value.clone() };
  U.bArea.value.set(GRID.x0, GRID.z0, 1 / (GRID.nx * GRID.c), 1 / (GRID.nz * GRID.c)); U.bSunDir.value.set(...SUN.dir).normalize(); U.bSunCol.value.setRGB(...SUN.color); U.bHaze.value.set(0.0085, 0.62, 0.85, 0);
}
export function leave() { if (!kept) return; U.bArea.value.copy(kept.area); U.bSunDir.value.copy(kept.dir); U.bSunCol.value.copy(kept.col); U.bHaze.value.copy(kept.haze); kept = null; }
void THREE;
