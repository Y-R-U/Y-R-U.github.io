import * as THREE from 'three';
export const NL = 4, NF = 8;
const v4 = n => Array.from({ length: n }, () => new THREE.Vector4());
export const RS = {
  uTime: { value: 0 }, uFloor: { value: 0 }, uBox: { value: new THREE.Vector4(-1e3, 1e3, -1e3, 1e3) }, uTop: { value: 1e3 },
  uSheet: { value: null }, uFrost: { value: null }, uCrack: { value: null },
  uEnv: { value: null }, uEnvC: { value: new THREE.Vector3(0, 1.4, 0) }, uSH: { value: Array.from({ length: 4 }, () => new THREE.Vector3()) },
  uGrab: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uGrabOn: { value: 0 },
  rLP: { value: v4(NL) }, rLC: { value: v4(NL) }, rLN: { value: 0 },
  rFP: { value: v4(NF) }, rFA: { value: v4(NF) }, rFN: { value: 0 },
};
export const LIGHTS = /* glsl */`
uniform vec4 rLP[${NL}]; uniform vec4 rLC[${NL}]; uniform int rLN;
vec3 rLight(int i, vec3 p, out vec3 l) { vec3 d = rLP[i].xyz - p; float r2 = dot(d, d), w = max(1.0 - r2 / (rLP[i].w * rLP[i].w), 0.0); l = d / sqrt(r2 + 1e-5); return rLC[i].rgb * w * w / (r2 + 0.09) / (1.0 + 0.32 * rLC[i].r * w / (r2 + 0.09)); }
`;
// Fire is given as heat 0..1 and comes out as light, far brighter than white where it is hot; the film curve then turns it yellow and white by itself.
export const FIRE = /* glsl */`
vec3 fire(float h) { return vec3(1.0, 0.20 + 0.20 * h, 0.018 + 0.075 * h * h) * (0.35 * h + 4.6 * h * h * h); }
`;
export const COMMON = /* glsl */`
uniform float uTime; uniform float uFloor; uniform vec4 uBox; uniform float uTop; uniform samplerCube uEnv; uniform vec3 uEnvC; uniform vec3 uSH[4];
${LIGHTS}
vec3 amb(vec3 n) { return max(uSH[0] + uSH[1] * n.y + uSH[2] * n.z + uSH[3] * n.x, vec3(0.0)); }
vec3 envAt(vec3 p, vec3 d, float lod) {
  if (uTop < 100.0) { vec3 a = (vec3(uBox.y, uTop, uBox.w) - p) / d, b = (vec3(uBox.x, uFloor, uBox.z) - p) / d, m = max(a, b); d = p + d * max(min(m.x, min(m.y, m.z)), 0.01) - uEnvC; }
  return textureLod(uEnv, d, lod).rgb;
}
vec3 lit(vec3 p, vec3 n, float wrap) { vec3 s = amb(n), l; for (int i = 0; i < ${NL}; i++) { if (i >= rLN) break; vec3 c = rLight(i, p, l); s += c * max((dot(n, l) + wrap) / (1.0 + wrap), 0.0); } return s; }
vec3 shine(vec3 p, vec3 n, vec3 v, float gl) { vec3 s = vec3(0.0), l; for (int i = 0; i < ${NL}; i++) { if (i >= rLN) break; vec3 c = rLight(i, p, l); s += c * pow(max(dot(n, normalize(l + v)), 0.0), gl); } return s * gl * 0.02; }
// how far inside the room a point is: lets sprites fade where they would cut the floor or a wall
float inside(vec3 w) { return min(w.y - uFloor, min(min(w.x - uBox.x, uBox.y - w.x), min(w.z - uBox.z, uBox.w - w.z))); }
`;
export const OUT = /* glsl */`
vec3 film(vec3 c) {
#ifdef TONE_MAPPING
  c = toneMapping(c);
#endif
  return linearToOutputTexel(vec4(c, 1.0)).rgb;
}
`;
