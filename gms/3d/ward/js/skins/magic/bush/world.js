// The magical bush's light and surfaces: takes the place of WORLD_GLSL (../world.js) in every material of the walk. Same entry point twMagic(light, base, P, N, G).
// It is the real forest: `base` is the real bark, leaf, litter or plank, here wet, old and at night. One moon stands where the sun stands and throws the same shadows
// (the real map, js/places/bush/shading.js); every lamp is added up in one texture (glow.js).
import { WORLD_GLSL } from '../world.js';
import { U } from '../../../places/bush/shading.js';
import { CLEARING, DEN, WATER, BRIDGE, landAt } from '../../../places/bush/plan.js';
import { TEX } from '../texture.js';
import { GLOW } from './glow.js';
import { MOON } from './moon.js';

export const WAKE = { value: 0 };        // 0 asleep .. 1 the stone ring is awake
export const BREATH = { value: 0 };      // the bridge: 0..1 through its one breath
export const UNIFORMS = { zLand: U.bLand, zArea: U.bArea, zSun: MOON.map, zSunM: MOON.m, zSunPx: MOON.px, zSunDir: U.bSunDir, zPlMap: U.bPlMap, zPlM: U.bPlM, zPl: U.bPl, zSet: U.bSet, zEye: U.bEye, zGlow: GLOW, zWake: WAKE, twDet: { get value() { return TEX.det; } } };
const f = n => n.toFixed(3), cut = (a, b) => { const i = WORLD_GLSL.indexOf(a), j = WORLD_GLSL.indexOf(b, i + 1); if (i < 0 || j < 0) throw new Error('magic bush: the ward shader no longer has ' + (i < 0 ? a : b)); return WORLD_GLSL.slice(i, j); };

// light and mist, also used by the materials that are not hooked (water, air, valley)
export const LIGHT_GLSL = /* glsl */`
const vec3 zKey = vec3(1.30, 1.58, 1.80);
vec3 zMist(vec3 d) { float s = max(dot(normalize(d + vec3(0.0, 0.10, 0.0)), zSunDir), 0.0); return mix(vec3(0.020, 0.034, 0.042), vec3(0.040, 0.066, 0.080), 0.20 + 0.80 * s) + vec3(0.16, 0.20, 0.215) * (0.30 * pow(s, 4.0) + 0.55 * pow(s, 18.0)); }
// far: the wood closes behind its own dark. low: mist about the knees, deepest over the creek, never quite still
vec3 zHaze(vec3 c, vec3 P) {
  vec3 v = P - cameraPosition; float l = length(v); vec3 d = v / max(l, 1e-4), m = zMist(d); float h = P.y - texture2D(zLand, (P.xz - zArea.xy) * zArea.zw).x, a = 1.0 - exp(-pow(l * 0.026, 1.5) * mix(1.0, 0.55, smoothstep(3.0, 16.0, P.y)));
  c = mix(c, m, min(a, 0.93)); float hollow = smoothstep(1.3, -0.5, P.y), low = exp(-max(0.0, h) * mix(2.6, 1.5, hollow)) * (1.0 - exp(-max(0.0, l - 3.0) * mix(0.07, 0.13, hollow)));
  low *= smoothstep(0.22, 0.78, texture2D(twDet, P.xz * 0.042 + vec2(twTime * 0.0035, twTime * 0.0014)).b) * (1.0 - 0.85 * smoothstep(0.30, 0.75, -d.y)) * mix(0.45, 0.80, hollow); return mix(c, m * 1.35 + vec3(0.030, 0.046, 0.053), low);
}
`;
const HELP = /* glsl */`
uniform sampler2D zLand, zGlow, twDet; uniform highp sampler2D zSun, zPlMap; uniform mat4 zSunM, zPlM; uniform vec4 zArea, zPl, zSet, zEye; uniform vec3 zSunDir; uniform float zSunPx, zWake;
bool zMagic = false;
#define bFog(c, p) (zMagic ? (c) : bFog(c, p))
${LIGHT_GLSL}
${cut('vec3 twStars', '// sky seen')}
vec4 zAt(vec3 P) { return texture2D(zLand, (P.xz - zArea.xy) * zArea.zw); }
float zCmp(vec2 u, float z) { return step(z, texture2D(zSun, u).x); }
float zShade(vec3 P, vec3 N) {
  if (zSet.z < 0.5) return 0.55; vec3 c = (zSunM * vec4(P + N * 0.05, 1.0)).xyz; if (any(lessThan(c, vec3(0.002))) || any(greaterThan(c, vec3(0.998)))) return 1.0;
  c.xy += zSunPx * vec2(sin(twTime * 0.9 + P.x * 0.7), cos(twTime * 0.7 + P.z * 0.8)) * 0.8;
  float th = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); vec2 r = vec2(cos(th), sin(th)) * zSunPx * 2.0, t = vec2(-r.y, r.x); float s = zCmp(c.xy + r, c.z) + zCmp(c.xy - r, c.z);
#ifdef B_LEAF
  s *= 0.5;
#else
  s = (s + zCmp(c.xy + t, c.z) + zCmp(c.xy - t, c.z)) * 0.25;
#endif
#ifndef TW_PLAIN
  if (zPl.w > 0.0) { vec3 p = (zPlM * vec4(P, 1.0)).xyz; if (all(greaterThan(p, vec3(0.0))) && all(lessThan(p, vec3(1.0)))) { vec2 o = r / zSunPx * 0.004; s *= (step(p.z, texture2D(zPlMap, p.xy + o).x) + step(p.z, texture2D(zPlMap, p.xy - o).x)) * 0.5; } }
#endif
  return s;
}
vec3 zAmb(vec3 N, float open, float h) {
  float up = N.y * 0.5 + 0.5, w = 0.5 + 0.5 * dot(N, normalize(vec3(zSunDir.x, 0.2, zSunDir.z))); open = mix(open, 1.0, smoothstep(5.0, 16.0, h));
  return mix(vec3(0.185, 0.200, 0.195), vec3(0.345, 0.440, 0.490), up) * (0.95 + 0.50 * open) + vec3(0.130, 0.155, 0.165) * w * w * (0.5 + 0.5 * open);
}
vec3 zLamps(vec3 P, vec3 N, float h) { vec3 c = texture2D(zGlow, (P.xz - zArea.xy) * zArea.zw).rgb; return c * (0.62 + 0.38 * N.y) * exp(-max(0.0, h - 0.7) * 0.55) * (0.93 + 0.07 * sin(twTime * 7.0 + P.x * 0.6) * sin(twTime * 4.3 + P.z * 0.5)); }
// what lights a spot; key = how much of the moon reaches it
vec3 zLight(vec3 P, vec3 N, out float key, out vec4 g) {
  g = zAt(P); float h = P.y - g.x, nl = max(dot(N, zSunDir), 0.0); key = nl > 0.0 ? zShade(P, N) : 0.0; float ao = mix(1.0, 0.45 + 0.55 * smoothstep(-0.05, 0.55, h), zSet.x);
#ifndef TW_PLAIN
  vec3 d = P - zPl.xyz; ao *= 1.0 - zPl.w * zSet.x * 0.5 * exp(-dot(d.xz, d.xz) * 9.0) * (1.0 - smoothstep(0.0, 1.0, abs(d.y)));
#endif
#ifdef Z_GROUND
  ao = 1.0 - zPl.w * zSet.x * 0.5 * exp(-dot(d.xz, d.xz) * 9.0);
#endif
  return zAmb(N, g.y, h) * ao + zLamps(P, N, h) + zKey * key * nl;
}
vec3 twLamps(vec3 P, vec3 N, out vec3 to) { float k; vec4 g; to = zSunDir; return zLight(P, N, k, g); }
vec3 twAmb(vec3 N) { return vec3(0.0); }
void zCut(vec3 P) {
  if (zSet.w <= 0.0) return; vec3 a = cameraPosition, ab = zEye.xyz - a; float t = dot(P - a, ab) / max(dot(ab, ab), 1e-3); if (t > 0.93) return; t = max(t, 0.0);
  float d = length(P - a - ab * t), r = mix(2.4, 0.75, t) * zSet.w, n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (d < r * (0.72 + 0.28 * n)) discard;
}
float zD(vec2 q) { return texture2D(twDet, q).b; }
float zDisc(float r, float a) { return smoothstep(a, -a, r); }
vec3 zGrey(vec3 c, float k) { return mix(vec3(dot(c, vec3(0.30, 0.58, 0.12))), c, k); }
vec3 zMoss(float t, float b) { return mix(vec3(0.018, 0.027, 0.018), mix(vec3(0.050, 0.078, 0.042), vec3(0.092, 0.108, 0.058), t), b * b * 1.25); }
// the shine of wet things: moon and a little sky
vec3 zWet(vec3 N, vec3 V, float key, float p) { vec3 R = reflect(-V, N); return zKey * key * pow(max(0.0, dot(R, zSunDir)), p) + vec3(0.050, 0.072, 0.086) * pow(1.0 - max(0.0, dot(N, V)), 4.0) * smoothstep(-0.1, 0.6, R.y); }
`;

// grain of a vertex says what it is made of: 0..1 anything, 2 with moss, 6 old bark. Modes as in js/twin/look.js. Only for what exists in this world alone
const FLORA = /* glsl */`
  zCut(P); float md = vK.x, ph = fract(md), g = clamp(1.0 - vColor.a, 0.0, 1.0), key; vec4 G4; vec3 b = base;
  if (md >= 1.0 && md < 2.0) { vec3 E = zLight(P, N, key, G4); float o = abs(vK.y); return zHaze(mix(base * (1.5 - o), vec3(0.03) * E, smoothstep(vK.z * 0.9, vK.z, o)), P); }
  if (md >= 3.0 && md < 4.0) { float h = clamp(vK.w, 0.0, 1.0); return mix(mix(vec3(0.9, 0.35, 0.10), vec3(2.1, 1.10, 0.32), smoothstep(0.0, 0.3, h)), vec3(1.5, 0.34, 0.05), smoothstep(0.35, 1.0, h)); }
  float grain = 0.3, what = 0.0; if (md < 1.0) { what = floor(vK.y * 0.5) * 2.0; grain = vK.y - what; }
  vec3 A = abs(N); vec2 q = A.y > max(A.x, A.z) ? P.xz : A.x > A.z ? P.zy : P.xy; vec4 g1 = texture2D(twDet, what == 6.0 ? q * vec2(1.5, 0.33) : q * 1.15), g2 = texture2D(twDet, what == 6.0 ? q * vec2(5.0, 0.9) + 0.2 : q * 3.9 + 0.2);
  b *= mix(1.0, (0.40 + 1.10 * g1.b) * (0.66 + 0.62 * g2.b), grain); vec2 s2 = ((g1.rg - 0.5) * 1.1 + (g2.rg - 0.5) * 1.2) * grain; N = normalize(N + (A.y > max(A.x, A.z) ? vec3(s2.x, 0.0, s2.y) : A.x > A.z ? vec3(0.0, s2.y, s2.x) : vec3(s2.x, s2.y, 0.0)));
  if (what == 2.0 || what == 6.0) { float h = P.y - zAt(P).x, m = smoothstep(0.50, 0.66, 0.46 * smoothstep(-0.1, 0.9, N.y) + 0.34 * g1.b + 0.30 * zD(q * 0.35) + 0.22 * exp(-max(h, 0.0) * 2.0) - 0.03); b = mix(b * (1.0 - 0.4 * smoothstep(0.0, 0.25, m) * (1.0 - m)), zMoss(zD(q * 0.2), g2.b), m); }
  vec3 E = zLight(P, N, key, G4); float rim = pow(max(0.0, 1.0 - abs(dot(N, V))), 3.0), pulse = 0.88 + 0.12 * sin(twTime * 1.1 + P.x * 3.0 + P.z * 2.0); vec3 o = b * E * (1.0 - 0.6 * g) + rim * E * 0.05;
#ifdef TW_SAP
  o += zWet(N, V, key, 40.0) * 0.55;
#endif
  return zHaze(o + pow(max(base, 0.0), vec3(1.4)) * 1.5 * g * pulse, P);
`;

// leaves of the real wood: black against the sky, silver where the moon gets at them, lit through from behind
const LEAF = /* glsl */`
  vec4 g = zAt(P); float h = P.y - g.x, nl = dot(N, zSunDir), s = zShade(P, vec3(0.0)), ao = mix(1.0, 0.40 + 0.60 * smoothstep(-0.05, 0.6, h), zSet.x); vec3 b = zGrey(base, 0.48) * vec3(0.52, 0.62, 0.58);
  vec3 o = b * ((zAmb(N, g.y, h) * 0.75 + zAmb(-N, g.y, h) * 0.30) * ao + zLamps(P, vec3(0.0, 0.6, 0.0), h) + zKey * s * (max(nl, 0.0) * 0.80 + 0.10)) + b * vec3(0.95, 1.10, 0.80) * zKey * s * (max(-nl, 0.0) * 0.45 + 0.85 * pow(max(dot(-V, zSunDir), 0.0), 4.0));
  float w = pow(max(0.0, dot(normalize(V + zSunDir), N)), 14.0); o += zKey * s * w * (0.05 + 0.16 * dot(base, vec3(0.33))) ; return zHaze(o, P);
`;
const GROUND = /* glsl */`
  vec2 p = P.xz; vec4 g = zAt(P), g2 = texture2D(twDet, p * 2.3 + 0.37), g3 = texture2D(twDet, p * 6.1); float mid = zD(p * 0.21 + 0.6), so = zD(p * 0.9); vec3 glow = vec3(0.0);
  float c0 = length(p - vec2(${f(CLEARING.x)}, ${f(CLEARING.z)})), way = smoothstep(0.30, 0.70, g.z + (g3.b - 0.5) * 0.25);
  vec3 c = zGrey(base, 0.55) * mix(vec3(0.50, 0.52, 0.47), vec3(0.50, 0.52, 0.51), way); float ms = (1.0 - way) * smoothstep(0.46, 0.66, mid * 0.7 + so * 0.3); c = mix(c, zMoss(mid, g2.b) * 1.1, ms * 0.75);
  // worn deeper than any walkers could: wet hollows that hold the moon
  float wet = smoothstep(0.50, 0.64, zD(p * 0.16 + 0.31) * 0.65 + zD(p * 0.62) * 0.35) * way * smoothstep(0.80, 0.97, G.y); c *= 1.0 - 0.45 * wet; N = normalize(mix(N, G + vec3(g2.r - 0.5, 0.0, g2.g - 0.5) * 0.06, wet));
  if (c0 < 8.3) {      // the ring in the clearing: laid long ago, half gone under, and it can wake up
    vec2 z = p - vec2(${f(CLEARING.x)}, ${f(CLEARING.z)}); float a = atan(z.y, z.x), wear = smoothstep(0.36, 0.58, mid * 0.6 + so * 0.4), band = smoothstep(0.62, 0.50, abs(c0 - 6.4)), sect = abs(fract(a / 6.2832 * 24.0) - 0.5) * 6.2832 * c0 / 24.0, joint = min(sect, 0.55 - abs(c0 - 6.4)), on = band * (1.0 - 0.80 * wear), hs = twH(vec2(floor(a / 6.2832 * 24.0 + 0.5), 3.0));
    vec3 sl = vec3(0.150, 0.155, 0.150) * (0.55 + 0.75 * g2.b) * (0.70 + 0.55 * g3.b) * (0.75 + 0.5 * hs); c = mix(c, sl * (1.0 - 0.72 * zDisc(joint - 0.028, 0.016)), on); N = normalize(mix(N, G + vec3(g2.r - 0.5, 0.0, g2.g - 0.5) * 0.5, on));
    float si = floor(a / 6.2832 * 24.0), ax = (fract(a / 6.2832 * 24.0) - 0.5) * 6.2832 * 6.4 / 24.0; vec2 q = vec2(ax, c0 - 6.4); float h1 = twH(vec2(si, 1.0)), h2 = twH(vec2(si, 2.0)), ln = abs(q.x) + 9.0 * step(0.36, abs(q.y)); vec2 s1 = vec2(abs(q.x), q.y - 0.25 + 0.4 * h1); ln = min(ln, abs(s1.y - s1.x * (h2 > 0.5 ? 0.8 : -0.8)) * 0.8 + 9.0 * step(0.26, s1.x));
    float cv = zDisc(ln - 0.024, 0.012) * on; c *= 1.0 - 0.6 * cv; float run = 0.5 + 0.5 * sin(a * 3.0 - twTime * 1.6 + c0); glow += (cv + 0.35 * zDisc(abs(joint) - 0.020, 0.02) * band * (1.0 - 0.6 * wear) + 0.10 * smoothstep(0.30, 0.0, ln) * on) * zWake * (0.55 + 0.45 * run) * vec3(1.15, 0.50, 0.14);
  }
  { float w = smoothstep(${f(WATER + 0.42)}, ${f(WATER - 0.05)}, P.y); c = mix(c, c * vec3(0.42, 0.50, 0.52), w); }
  // foxfire: a cold thread here and there in the rotting leaves
  { vec2 k = p * 1.7, id = floor(k); float hh = twH(id + 8.0), r = length(fract(k) - 0.3 - 0.4 * vec2(twH(id + 2.0), twH(id + 4.0))); glow += step(0.955, hh) * (1.0 - way) * smoothstep(0.13, 0.0, r) * smoothstep(0.45, 0.75, g3.b) * (0.6 + 0.4 * sin(twTime * 0.7 + hh * 300.0)) * vec3(0.05, 0.42, 0.30); }
  float key; vec4 g4; vec3 E = zLight(P, N, key, g4), o = c * E * (1.0 + 0.55 * way) + min(zWet(N, V, key, 90.0) * 0.34, vec3(0.42)) * wet + zWet(N, V, key, 14.0) * 0.03; o *= 1.0 - 0.55 * smoothstep(${f(DEN.x - 1.2)}, ${f(DEN.x + 1.4)}, p.x) * smoothstep(3.0, 2.2, abs(p.y - ${f(DEN.z)})); return zHaze(o + glow, P);
`;
// stone, trunks, planks and every real thing: what it is by day, two hundred wet winters later
const SOLID = /* glsl */`
  zCut(P); vec4 g = zAt(P); float h = P.y - g.x; vec3 A = abs(G); vec2 q = A.y > max(A.x, A.z) ? P.xz : A.x > A.z ? P.zy : P.xy; float n1 = zD(q * 0.45), n2 = zD(q * 1.9 + 0.2);
#ifdef Z_BARK
  float run = zD(vec2((P.x + P.z) * 0.9, P.y * 0.07)), wet = smoothstep(0.42, 0.62, run * 0.7 + n1 * 0.3); vec3 c = zGrey(base, 0.45) * vec3(0.54, 0.57, 0.56) * mix(1.0, 0.38, wet); float m = smoothstep(0.52, 0.72, 0.55 * exp(-max(h, 0.0) * 0.55) + 0.42 * n2 + 0.20 * dot(N, normalize(vec3(-zSunDir.x, 0.4, -zSunDir.z))));
#else
  float wet = smoothstep(0.35, 0.65, n1); vec3 c = zGrey(base, 0.50) * vec3(0.52, 0.56, 0.55) * (0.55 + 0.75 * n1) * (0.72 + 0.5 * n2); float m = smoothstep(0.52, 0.68, 0.44 * smoothstep(0.0, 0.9, G.y) + 0.34 * n2 + 0.22 * n1 + 0.20 * exp(-max(h, 0.0) * 3.0));
#endif
#if defined(Z_THING) || defined(Z_BRIDGE)
  m *= 0.45 * smoothstep(0.45, 0.60, n1);
#endif
  c = mix(c, zMoss(n1, n2), m * 0.85); float key; vec4 g4; vec3 E = zLight(P, N, key, g4); float den = P.x > ${f(DEN.x - 0.2)} && abs(P.z - ${f(DEN.z)}) < 2.6 && P.y < g.x + 2.3 ? 1.0 - 0.65 * smoothstep(${f(DEN.x - 0.2)}, ${f(DEN.x + 1.4)}, P.x) : 1.0;
  return zHaze((c * E + zWet(N, V, key, 22.0) * (0.03 + 0.16 * wet * (1.0 - m))) * den, P);
`;
const spirit = cut('// people: figures', '#else').replace('h = P.y,', 'h = P.y - zAt(P).x,');
export const BUSH_GLSL = `${HELP}
vec3 twMoss(float k, vec4 g2, float broad) { return zMoss(broad, g2.b); }
float twEven(vec3 light, vec3 base) { return 1.0; }
${cut('// p metres on the surface', 'vec3 twMoss')}
vec3 twMagic(vec3 light, vec3 base, vec3 P, vec3 N, vec3 G) {
  zMagic = true; vec3 V = normalize(cameraPosition - P), to;
#ifdef TW_FLORA
${FLORA}
#else
#ifdef TW_PLAIN
  float key; vec4 g; vec3 E = zLight(P, N, key, g); return zGrey(base, 0.85) * (E * 0.80 + vec3(0.055, 0.060, 0.062)) + pow(max(0.0, 1.0 - abs(dot(N, V))), 3.0) * (E * 0.10 + vec3(0.085, 0.110, 0.125));
#else
#ifdef TW_SPIRIT
${spirit}
#else
#ifdef Z_GROUND
${GROUND}
#else
#ifdef B_LEAF
${LEAF}
#else
${SOLID}
#endif
#endif
#endif
#endif
#endif
}
`;
// the bridge takes one breath: added to the planks' vertex shader (dress.js)
export const BREATH_GLSL = `{ vec3 q = transformed - vec3(${f(BRIDGE.x)}, 0.0, ${f(BRIDGE.z)}); float k = smoothstep(${f(BRIDGE.hd + 0.6)}, ${f(BRIDGE.hd - 1.4)}, abs(q.z)) * smoothstep(1.2, 0.8, abs(q.x)); transformed.y += k * 0.085 * sin(6.2832 * zBreath) * smoothstep(0.0, 0.12, zBreath) * smoothstep(1.0, 0.8, zBreath); }`;
void landAt;
