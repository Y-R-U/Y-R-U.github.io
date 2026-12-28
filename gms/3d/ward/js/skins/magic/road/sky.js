// What is out of reach: night sky, mist in the pit, grass by moonlight.
import { THREE, sin, cos, PI, TAU } from './kit.js';
import { LIGHT_GLSL, UNIFORMS } from './world.js';
import { T } from '../../../twin/look.js';
import { TRENCH, PIT } from '../../../places/road/plan.js';
import { GROUND, GU } from '../../../places/road/ground.js';
import { U } from '../../../places/road/shading.js';
const base = { ...T, ...UNIFORMS }, f = n => n.toFixed(3);
// which world a point belongs to; for materials that are not hooked
const WAVE = `uniform float twTime; uniform vec4 twWave, twMix; uniform sampler2D twDet, zLand, zGlow; uniform highp sampler2D zSun; uniform mat4 zSunM; uniform vec4 zArea; uniform vec3 zSunDir;
float twH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } float zD(vec2 q) { return texture2D(twDet, q).b; }
float zHere(vec3 P) { return distance(P, twWave.xyz) < twWave.w ? twMix.x : twMix.y; }
float zLit(vec3 P) { vec3 c = (zSunM * vec4(P, 1.0)).xyz; return step(c.z, texture2D(zSun, c.xy).x); }
float zSoft(vec3 P) { vec3 c = (zSunM * vec4(P, 1.0)).xyz; float a = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), s = 0.0; vec2 r = vec2(cos(a), sin(a)) * 0.0013; for (int i = 0; i < 4; i++) { s += step(c.z, texture2D(zSun, c.xy + r * (0.35 + 0.25 * float(i))).x); r = vec2(-r.y, r.x); } return s * 0.25; }
${LIGHT_GLSL}`, OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const mat = (vs, fs, o = {}, u = {}) => new THREE.ShaderMaterial({ uniforms: { ...base, ...u }, vertexShader: vs, fragmentShader: `${WAVE}\n${fs}`, ...o });

const SKY = `vec3 stars(vec2 q, float n) { vec2 k = floor(q * n), f = fract(q * n) - 0.5; float h = twH(k + 1.3), r = length(f + (vec2(twH(k + 4.0), twH(k + 9.0)) - 0.5) * 0.6); return mix(vec3(0.75, 0.88, 1.0), vec3(1.0, 0.88, 0.74), twH(k + 2.0)) * step(0.84, h) * (0.25 + 0.75 * twH(k + 5.0)) * smoothstep(0.10, 0.0, r) * (0.75 + 0.25 * sin(twTime * (1.0 + h * 2.0) + h * 50.0)); }
float ridge(float a, float k, float o) { return textureLod(twDet, vec2(a * k, o), 0.0).b * 0.62 + textureLod(twDet, vec2(a * k * 3.1, o + 0.31), 0.0).b * 0.38; }
vec3 sky(vec3 d) {
  float y = max(d.y, 0.0), s = max(dot(d, zSunDir), 0.0), a = atan(d.z, d.x) / 6.28318, e = d.y; vec2 q = d.xz / (0.34 + y), m; vec3 M = zSunDir, X = normalize(cross(vec3(0.0, 1.0, 0.0), M)), Y = cross(M, X);
  vec3 c = mix(vec3(0.046, 0.076, 0.096), vec3(0.008, 0.014, 0.028), pow(y, 0.55)); c += (stars(q * 2.1, 15.0) * 0.5 + stars(q * 2.4 + 7.7, 34.0) * 0.4) * smoothstep(0.06, 0.40, y);
  // the same moon as over the garden
  m = vec2(dot(d, X), dot(d, Y)) / 0.115; float r = dot(d, M) > 0.0 ? length(m) : 99.0; if (r < 9.0) { float on = smoothstep(1.014, 0.986, r), sea = smoothstep(0.42, 0.66, zD(m * 0.16 + 0.13) * 0.72 + zD(m * 0.47 + 0.6) * 0.28); vec3 k = mix(vec3(1.20, 1.17, 1.05), vec3(0.38, 0.43, 0.46), sea * 0.9) * (0.74 + 0.42 * zD(m * 1.1 + 0.2)) * (0.55 + 0.45 * sqrt(max(0.0, 1.0 - r * r)));
    c += (vec3(0.22, 0.27, 0.29) * exp(-max(0.0, r - 1.0) * 1.5) + vec3(0.070, 0.095, 0.110) * exp(-r * 0.40)) * smoothstep(9.0, 3.0, r); c = mix(c, k, on); }
  float cn = zD(vec2(q.x * 0.060 + twTime * 0.0016, q.y * 0.115 + 0.1)) * 0.58 + zD(q * vec2(0.17, 0.33) + vec2(twTime * 0.0030, 0.3)) * 0.29 + zD(q * 0.72 + twTime * 0.0036) * 0.13, near = pow(s, 5.0), cl = smoothstep(0.42, 0.66, cn) * smoothstep(0.02, 0.14, y) * smoothstep(1.0, 0.45, y), lip = cl * (1.0 - cl) * 4.0;
  c = mix(c, vec3(0.026, 0.045, 0.062) + vec3(0.050, 0.062, 0.066) * near, cl * 0.84 * (1.0 - 0.75 * smoothstep(1.5, 0.9, r))) + lip * vec3(0.20, 0.235, 0.245) * near * near * smoothstep(0.7, 1.6, r);
  // behind the houses the trees go on
  float az = atan(d.z, d.x); vec3 mist = vec3(0.050, 0.082, 0.098) + vec3(0.075, 0.092, 0.098) * pow(max(dot(normalize(vec3(d.x, 0.35, d.z)), zSunDir), 0.0), 3.0);
  float t0 = 0.105 + 0.10 * ridge(a, 6.1, 0.7), t1 = 0.085 + 0.15 * ridge(a, 4.3, 0.4); c = mix(c, mix(mist, vec3(0.020, 0.034, 0.042), 0.45 + 0.4 * smoothstep(0.0, 0.12, e)), smoothstep(0.004, -0.004, e - t0)); c = mix(c, mix(mist * 0.85, vec3(0.010, 0.017, 0.021), smoothstep(-0.01, 0.10, e)), smoothstep(0.003, -0.003, e - t1)); return c;
}`;

export function dome() {
  const o = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), mat('varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); gl_Position = vec4(p.xy, p.w * 0.999995, p.w); }', `varying vec3 vD; ${SKY} void main() { gl_FragColor = vec4(sky(normalize(vD)), mix(twMix.y, twMix.x, twMix.z > 0.0 ? smoothstep(6.0, 40.0, twWave.w) : 1.0)); ${OUT} }`, { side: THREE.BackSide, transparent: true, depthWrite: false }));
  o.name = 'magic-sky'; o.frustumCulled = false; o.renderOrder = 4; return o;
}

// two thin sheets of mist over the pit and the trench. They part round whoever looks straight down
export function mist() {
  const P = [], I = [], R = [[TRENCH.x0, TRENCH.z0, TRENCH.x1, TRENCH.z1, -1.22, -0.78], [PIT.x0, PIT.z0, PIT.x1, PIT.z1, -0.92, -0.62]]; for (const [x0, z0, x1, z1, ...ys] of R) for (const y of ys) { const o = P.length / 3; P.push(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1); I.push(o, o + 2, o + 1, o, o + 3, o + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const m = new THREE.Mesh(g, mat('varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }', `varying vec3 vP; void main() { if (zHere(vP) < 0.5) discard; vec3 v = vP - cameraPosition; float l = length(v), t = twTime, k = zD(vP.xz * 0.055 + vec2(t * 0.0045, t * 0.002) + vP.y) * 0.62 + zD(vP.xz * 0.16 - vec2(t * 0.007, 0.0)) * 0.38, tr = step(vP.x, ${f(TRENCH.x1)});
    float a = smoothstep(0.30, 0.66, k) * smoothstep(1.2, 5.0, l) * (1.0 - 0.75 * smoothstep(0.30, 0.85, -v.y / l)) * mix(0.42, 0.62, tr); float side = min(min(vP.x - ${f(PIT.x0)}, ${f(PIT.x1)} - vP.x), min(vP.z - ${f(PIT.z0)}, ${f(PIT.z1)} - vP.z)); a *= mix(smoothstep(0.0, 1.2, side), 1.0, tr); gl_FragColor = vec4(zMist(v / l) * 1.30 + vec3(0.030, 0.044, 0.050) * (0.6 + 0.6 * zSoft(vP)) + texture2D(zGlow, (vP.xz - zArea.xy) * zArea.zw).rgb * 0.06, a); ${OUT} }`, { transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.name = 'magic-mist'; m.renderOrder = 3; return m;
}
// the real blades (js/places/road/flora.js), longer, bent, silver at the tips
export function grass(real) {
  const m = new THREE.Mesh(real.geometry, mat(`attribute vec2 aSeed; attribute vec4 aB; uniform sampler2D bLand, pMask, twDet; uniform vec4 bArea, bEye, bSet, pMaskArea, twWave, twMix; uniform float twTime; varying vec3 vP, vC; varying float vT; ${GROUND}
    void main() { float L = floor(aB.w / 10.0), h = aB.w - L * 10.0, t = floor(aB.y) / 10.0; vec2 c = mix(cameraPosition.xz, bEye.xz, step(0.5, bSet.w)), p = mod(aSeed * L - c, L) - L * 0.5 + c; vec4 k = texture2D(pMask, (p - pMaskArea.xy) * pMaskArea.zw); float d = length(p - c), grow = pGrass(p, k) * (1.0 - smoothstep(L * 0.30, L * 0.5, d)); if (L > 10.0) grow *= smoothstep(1.4, 3.6, d); else grow *= 1.0 - 0.5 * smoothstep(0.7, 2.6, d);
      float bald = texture2D(twDet, p * 0.13 + 0.2).b * 0.6 + texture2D(twDet, p * 0.9).b * 0.4, wild = 0.75 + 0.9 * smoothstep(0.35, 0.62, texture2D(twDet, p * 0.071 + 0.5).b); grow *= 1.0 - 0.8 * smoothstep(0.56, 0.70, bald);
      float y = texture2D(bLand, (p - bArea.xy) * bArea.zw).x, tip = step(1.5, position.y), s = position.y < 0.5 ? -1.0 : 1.0, lean = fract(aB.y) * 2.0; h *= grow * wild * pTall(p); vec2 q = vec2(cos(aB.x), sin(aB.x)), w = vec2(-q.y, q.x), o = tip > 0.5 ? q * h * lean * 0.8 + vec2(sin(twTime * 0.8 + p.x * 0.9 + p.y * 0.6), cos(twTime * 0.6 + p.y)) * h * 0.10 : w * s * aB.z; vP = vec3(p.x + o.x, y - 0.004 + tip * h, p.y + o.y); vT = tip; vC = mix(vec3(0.030, 0.037, 0.030), vec3(0.078, 0.082, 0.062), t) * (0.75 + 0.5 * bald);
      float here = distance(vP, twWave.xyz) < twWave.w ? twMix.x : twMix.y; gl_Position = grow < 0.04 || here < 0.5 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
    `varying vec3 vP, vC; varying float vT; void main() { vec3 v = normalize(vP - cameraPosition); float sh = zLit(vP + vec3(0.0, 0.03, 0.0)); vec3 e = vec3(0.23, 0.285, 0.31) + texture2D(zGlow, (vP.xz - zArea.xy) * zArea.zw).rgb * 0.8 + zKey * sh * (zSunDir.y * 0.75 + 0.10); vec3 c = vC * mix(0.62, 1.55, vT) * e + vC * zKey * sh * vT * (0.30 + 1.1 * pow(max(dot(v, zSunDir), 0.0), 3.0)); gl_FragColor = vec4(zHaze(c, vP), 1.0); ${OUT} }`, { side: THREE.DoubleSide }, { ...U, ...GU })); m.frustumCulled = false; m.name = 'magic-grass'; return m;
}
void sin; void cos; void PI;
