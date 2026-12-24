// One shader for every creature. In the magical ward it is lit by the same lamp volume as the room; anywhere else by a few plain numbers (setMobLight).
import * as THREE from 'three';
import { T } from '../twin/look.js';
import { ROOM } from '../layout.js';
const f = n => n.toFixed(3), v3 = (x, y, z) => ({ value: new THREE.Vector3(x, y, z) });
// mbNight: 1 = the home: the plain numbers count indoors, past its back wall (z > -1) the moon takes over. 2 = under the moon everywhere, in the place's own numbers. Without `night` a cold key light means 2
// use: 1 = lamp volume of the ward, 0 = sky / ground / key below
export const LIGHT = { mbUse: { value: 1 }, mbSky: v3(0.5, 0.55, 0.6), mbGround: v3(0.25, 0.22, 0.2), mbKeyD: v3(0.4, 0.8, 0.4), mbKeyC: v3(0.9, 0.8, 0.65), mbWorld: { value: 1 }, mbTime: { value: 0 }, mbNight: { value: 0 } };
export const LIGHTS = {
  ward: { use: 1 },
  dark: { use: 0, sky: [0.055, 0.068, 0.125], ground: [0.022, 0.022, 0.036], key: [0.17, 0.21, 0.36], dir: [-0.5, 0.7, -0.5] },
  bright: { use: 0, sky: [0.46, 0.49, 0.53], ground: [0.29, 0.26, 0.23], key: [0.66, 0.61, 0.52], dir: [0.45, 0.8, 0.5] },
  home: { use: 0, sky: [0.24, 0.25, 0.38], ground: [0.13, 0.10, 0.10], key: [0.52, 0.40, 0.29], dir: [-0.70, 0.56, 0.44] },      // what every place gets that asks for nothing
  keeper: { use: 0, sky: [0.23, 0.20, 0.19], ground: [0.12, 0.085, 0.065], key: [0.60, 0.42, 0.26], dir: [-0.70, 0.56, 0.44], night: 1 },
  bush: { use: 0, sky: [0.25, 0.32, 0.38], ground: [0.11, 0.125, 0.13], key: [0.66, 0.77, 0.86], dir: [0.70, 0.60, -0.42] },      // for contact sheets only
};
export function setMobLight(l) { const o = typeof l === 'string' ? LIGHTS[l] : l; if (!o) throw new Error('no such light: ' + l); LIGHT.mbUse.value = o.use ? 1 : 0; LIGHT.mbNight.value = o.night ?? (!o.use && o.key && o.key[2] > o.key[0] ? 2 : 0); if (o.sky) LIGHT.mbSky.value.fromArray(o.sky); if (o.ground) LIGHT.mbGround.value.fromArray(o.ground); if (o.key) LIGHT.mbKeyC.value.fromArray(o.key); if (o.dir) LIGHT.mbKeyD.value.fromArray(o.dir).normalize(); }

const WAVE = `uniform vec4 twWave, twMix; uniform float mbWorld, twTime, mbTime;
float mbH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float mbN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mbH(i), mbH(i + vec2(1, 0)), f.x), mix(mbH(i + vec2(0, 1)), mbH(i + vec2(1, 1)), f.x), f.y); }
bool mbGone(vec3 P) { if (mbWorld < 0.5) return false; float d = distance(P, twWave.xyz) - twWave.w + (twMix.z > 0.0 ? 0.45 * (mbN(P.xz * 2.6 + P.y * 1.9) - 0.5) : 0.0); return (d < 0.0 ? twMix.x : twMix.y) < 0.5; }`;
export const WORLD = { twWave: T.twWave, twMix: T.twMix, twTime: T.twTime, mbWorld: LIGHT.mbWorld, mbTime: LIGHT.mbTime }, WAVE_GLSL = WAVE;
export const LAMPS_GLSL = `uniform highp sampler3D twVolC, twVolD; uniform float mbUse, mbNight; uniform vec3 mbSky, mbGround, mbKeyD, mbKeyC;
bool mbMoon(float z) { return mbNight > 1.5 || mbNight > 0.5 && z > -1.0; }
vec3 mbLight(vec3 P, vec3 N, float wrap, out vec3 to) {
  if (mbUse > 0.5) { vec3 q = vec3(P.x / ${f(ROOM.w)} + 0.5, P.y / ${f(ROOM.h)}, P.z / ${f(ROOM.d)} + 0.5) + N * 0.015, c = texture(twVolC, q).rgb; to = texture(twVolD, q).xyz; // brighter than the furniture and never without a little light from where you stand: what bites has to be readable
    float face = max(0.0, dot(N, normalize(cameraPosition - P))); return c * (0.95 * max(0.16, 0.58 + 0.92 * dot(N, to)) + 0.16 * face) + mix(vec3(0.10, 0.075, 0.105), vec3(0.13, 0.18, 0.29), N.y * 0.5 + 0.5) + vec3(0.21, 0.19, 0.165) * face; }
  if (mbMoon(P.z)) { to = mbKeyD; vec3 V = normalize(cameraPosition - P); bool own = mbNight > 1.5; float back = pow(1.0 - max(0.0, dot(N, V)), 2.5);   // moonlight, a little from where you stand, and an edge of silver whichever way it faces
    return mix(own ? mbGround * 0.75 : vec3(0.070, 0.082, 0.088), own ? mbSky * 0.8 : vec3(0.165, 0.220, 0.270), N.y * 0.5 + 0.5) + (own ? mbKeyC * 0.95 : vec3(0.62, 0.74, 0.86)) * max(0.0, (dot(N, mbKeyD) + wrap) / (1.0 + wrap)) + vec3(0.21, 0.205, 0.19) * max(0.0, dot(N, V)) + vec3(0.50, 0.63, 0.74) * back; }
  to = mbKeyD; return mix(mbGround, mbSky, N.y * 0.5 + 0.5) + mbKeyC * max(0.0, (dot(N, mbKeyD) + wrap) / (1.0 + wrap)); }`;
export const LAMP_UNIFORMS = { twVolC: T.twVolC, twVolD: T.twVolD, mbUse: LIGHT.mbUse, mbSky: LIGHT.mbSky, mbGround: LIGHT.mbGround, mbKeyD: LIGHT.mbKeyD, mbKeyC: LIGHT.mbKeyC, mbNight: LIGHT.mbNight };

const VERT = `${WAVE}
attribute vec4 mix4, col4, fx4; varying vec3 vP, vN, vB, vBN; varying vec4 vMix, vCol, vFx; uniform float mbShed, mbSwell, mbWind;
#include <common>
#include <skinning_pars_vertex>
void main() {
  vMix = mix4; vCol = col4; vFx = fx4; vB = position; vBN = normal;
  vec3 objectNormal = normal, transformed = position + normal * mbSwell * fx4.y;
  float leaf = fx4.w > 0.004 && fx4.x < 0.99 ? fx4.w : 0.0;
  if (leaf > 0.0) { float t = twTime * 2.1 + position.x * 9.0 + position.y * 7.0; transformed += normal.zxy * sin(t) * 0.007 * mbWind; }
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * objectNormal);
  gl_Position = projectionMatrix * viewMatrix * w; if (leaf > 0.0 && leaf < mbShed) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;
const FRAG = `${WAVE}
${LAMPS_GLSL}
uniform sampler2D twDet; uniform vec3 mbPal[4]; uniform vec3 mbSkin, mbEye, mbLook, mbHitD, mbEyeA, mbEyeB; uniform float mbLid, mbAnger, mbHit, mbFade, mbGlow, mbChill, mbEyePow, mbOut, mbHeat;
varying vec3 vP, vN, vB, vBN; varying vec4 vMix, vCol, vFx;
void main() {
  if (mbGone(vP)) discard;
  float edge = 0.0; if (mbFade > 0.0) { float n = mbN(vB.xy * 17.0 + vB.z * 11.0) * 0.6 + mbN(vB.zy * 41.0) * 0.4; if (n < mbFade * 1.02) discard; edge = smoothstep(0.12, 0.0, n - mbFade); }
  vec3 V = normalize(cameraPosition - vP), N = normalize(vN), to, c; if (!gl_FrontFacing && vFx.w > 0.004) N = -N;
  float ao = vFx.z, ndv = clamp(dot(N, V), 0.0, 1.0);
  if (vFx.x > 0.99) {                                       // an eye: it burns, and it looks at you
    vec3 e = normalize(vMix.xyz * 2.0 - 1.0), l = normalize(mbLook); float a = acos(clamp(dot(e, l), -1.0, 1.0)), side = vMix.w > 0.5 ? 1.0 : -1.0;
    vec3 X = normalize(cross(vec3(0.0, 1.0, 0.0), l)); float px = dot(e, X), py = e.y - l.y, slit = length(vec2(px * mbEye.x, py * mbEye.y));
    float ray = mbN(vec2(atan(py, px) * 5.0, a * 3.0)), iris = smoothstep(0.98, 0.80, a);
    vec3 eA = mbEyeA, eB = mbEyeB; float lidK = mbLid, ang = mbAnger; if (vCol.g > vCol.r * 0.12 && vCol.r > 0.9 && vCol.b < 0.05 && mbHeat != 1.0) { eA = vec3(1.0, 0.75, 0.25); eB = vec3(1.0, 0.25, 0.01) * (0.4 + 0.8 * mbHeat); lidK = 0.25 * (1.0 - min(1.0, mbHeat)); ang = 0.9; }
    vec3 hot = mix(eB, eA, smoothstep(0.85, 0.22, a + 0.22 * (ray - 0.5))); c = mix(eB * 0.35, hot * (0.75 + 0.5 * ray), iris) * mbEyePow;
    c *= 1.0 - 0.985 * smoothstep(mbEye.z, mbEye.z - 0.07, slit); c += smoothstep(0.955, 0.985, dot(reflect(-V, N), normalize(vec3(-0.3, 0.8, 0.25) + V * 0.5))) * vec3(1.0, 0.92, 0.85) * 1.2;
    float top = 1.08 - 1.95 * lidK - (0.62 * ang) * (0.62 - e.x * side) , low = -0.92 + 0.75 * lidK + 0.12 * ang, lid = max(smoothstep(top - 0.05, top, e.y), smoothstep(low + 0.05, low, e.y));
    vec3 L = mbLight(vP, N, 0.4, to); vec3 skin = mbSkin * L * (0.90 + 0.10 * sin(e.y * 15.0)); skin += mbEyeA * 0.10 * mbEyePow * (1.0 - mbLid) * smoothstep(0.30, 0.0, abs(e.y - (e.y > 0.0 ? top : low))); c = mix(c * (1.0 - 0.45 * smoothstep(0.30, 0.0, top - e.y)), skin, lid);
  } else {
    vec3 A = abs(vBN); vec2 q = A.x > max(A.y, A.z) ? vB.zy : A.y > A.z ? vB.xz : vB.xy; bool leg = vB.y < 0.42; vec2 k = leg || A.z > max(A.x, A.y) ? vec2(6.5, 1.5) : A.y > max(A.x, A.z) ? vec2(6.5, 1.7) : vec2(1.7, 6.5);
    vec4 g1 = texture2D(twDet, q * k), g2 = texture2D(twDet, q * k * 2.7 + 0.31), g3 = texture2D(twDet, q * 1.3 + 0.6); float fur = vFx.y, st = g1.b * 0.6 + g2.b * 0.4;
    float s = vMix.x + vMix.y + vMix.z + vMix.w; vec3 pal = mbPal[0] * vMix.x + mbPal[1] * vMix.y + mbPal[2] * vMix.z + mbPal[3] * vMix.w; c = s > 0.05 ? pal / s * vCol.rgb * 2.0 : vCol.rgb;
    if (mbNight > 0.5) c = mix(vec3(dot(c, vec3(0.30, 0.58, 0.12))), c, mbMoon(vP.z) ? 0.72 : 0.82);
    float clot = smoothstep(0.26, 0.76, st), dirt = smoothstep(0.44, 0.62, g3.g); c *= mix((0.55 + 0.75 * g2.b) * (0.80 + 0.40 * g3.b), (0.30 + 1.02 * clot * clot) * (0.70 + 0.60 * g3.b), fur); c = mix(c, c * vec3(0.62, 0.52, 0.40), dirt * 0.7); c = mix(c, c * vec3(1.13, 0.99, 0.86), (g3.r - 0.42) * 1.6 * fur);
    vec3 b = (vec3(g1.r, g1.g, g2.r) - 0.5) * (0.85 * fur + 0.18); N = normalize(N + b); ndv = clamp(dot(N, V), 0.0, 1.0);
    vec3 L = mbLight(vP, N, 0.35, to); float deep = mix(0.22, 1.0, ao); L *= mix(vec3(deep), vec3(1.0), deep * vec3(0.55, 0.38, 0.34));   // shade stays warm instead of going grey
    float rim = pow(1.0 - ndv, 3.0); vec3 up = mbLight(vP, normalize(N + vec3(0.0, 0.9, 0.0) - V * 0.35), 0.5, to);
    vec3 o = c * L + rim * ao * up * mix(0.10, 0.34, fur) * (0.35 + c * 1.6);
    { vec3 H = normalize(V + normalize(to + vec3(0.0, 0.02, 0.0))); o += up * ao * fur * clot * clot * (0.22 * pow(max(0.0, dot(N, H)), 20.0) + 0.07 * rim); }      // wet
    if (!mbMoon(vP.z)) o += pow(1.0 - ndv, 2.6) * ao * (vFx.w > 0.004 ? 0.45 : 1.0) * (mbUse > 0.5 ? vec3(0.115, 0.135, 0.165) : mbSky * 0.42 + mbKeyC * 0.12);                 // indoors too an edge of light, so that dark stands out from dark
    if (vFx.x > 0.02) { vec3 R = reflect(-V, N); float l = length(to); o += vFx.x * (pow(max(0.0, dot(R, to / max(l, 0.05))), 22.0) * up * 1.3 + (0.04 + 0.5 * rim) * mix(vec3(0.10, 0.13, 0.18), up, 0.4) * (0.4 + 0.6 * smoothstep(-0.2, 0.7, R.y)) + smoothstep(0.86, 0.95, dot(R, normalize(vec3(-0.25, 0.8, 0.35)))) * up * 0.5); }
    float g = vCol.a; if (g > 0.01) { vec3 gl = vCol.rgb; float p = 0.80 + 0.20 * sin(twTime * 3.0 + vB.z * 14.0 + vB.x * 9.0); o = mix(o, gl * gl * 2.6 * p * (0.6 + 0.6 * (1.0 - rim)), g * mbHeat); }
    if (mbOut > 0.0) { float e = 1.0 - clamp(dot(normalize(vN), V), 0.0, 1.0), w = fwidth(e); o = mix(o, o * vec3(0.30, 0.24, 0.26), mbOut); o += mbOut * smoothstep(0.62 - w, 0.92 + w, e) * (0.4 + 0.6 * ao) * vec3(0.27, 0.018, 0.022); }      // far too strong for the hero: near black, in a heavy dark red edge
    c = o;
  }
  c = mix(c, vec3(dot(c, vec3(0.3, 0.55, 0.15))) * vec3(0.62, 0.95, 1.35) + rimless(ndv) * vec3(0.10, 0.22, 0.34), mbChill);
  float struck = max(0.0, dot(N, mbHitD)); c = c * (1.0 + mbHit * (0.10 + 0.32 * struck)) + mbHit * (0.42 * pow(1.0 - ndv, 3.0) + 0.05 * struck * struck) * vec3(1.0, 0.72, 0.38) + edge * mbEyeA * 1.6;
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`.replace('void main() {', 'float rimless(float n) { return pow(1.0 - n, 2.0); }\nvoid main() {');

export function mobMaterial() {
  const u = { ...WORLD, ...LAMP_UNIFORMS, twDet: T.twDet, mbPal: { value: Array.from({ length: 4 }, () => new THREE.Color()) }, mbEye: v3(1, 1, 0.3), mbLook: v3(0, 0, 1), mbSkin: { value: new THREE.Color() }, mbHitD: v3(0, 0, 1), mbEyeA: { value: new THREE.Color() }, mbEyeB: { value: new THREE.Color() } };
  for (const k of ['mbShed', 'mbSwell', 'mbLid', 'mbAnger', 'mbHit', 'mbFade', 'mbGlow', 'mbChill', 'mbOut']) u[k] = { value: 0 }; u.mbWind = { value: 1 }; u.mbEyePow = { value: 1.6 }; u.mbHeat = { value: 1 };
  const m = new THREE.ShaderMaterial({ name: 'mob', uniforms: u, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide }); return m;
}
