// The magical home's light and surfaces: takes the place of the ward's WORLD_GLSL (../world.js) in every material of the house and yard.
// Same entry point twMagic(light, base, P, N, G). HOME_* says which part of the building a material belongs to. Rooms: 0 yard 1 living 2 kitchen 3 bedroom 4 hall
import { WORLD_GLSL } from '../world.js';
import { PATIO, BEDS, ROUNDS, STONES } from '../../../places/home/plan.js';

const cut = (a, b) => { const i = WORLD_GLSL.indexOf(a), j = WORLD_GLSL.indexOf(b, i + 1); if (i < 0 || j < 0) throw new Error('magic home: the ward shader no longer has ' + (i < 0 ? a : b)); return WORLD_GLSL.slice(i, j); };
const f = n => n.toFixed(3), v4 = r => `vec4(${r.map(f).join(', ')})`;
export const TRAIL = { x: -7.3, z: -1.0, w: 14.6, d: 12.5 };
export const BOX = { min: [-7.7, 0, -11.9], size: [15.4, 4.4, 23.8] };

const HELP = /* glsl */`
uniform highp sampler3D hVolC, hVolD; uniform sampler2D twDet, twWallT, twFloorT, hTrail;
vec3 hUVW(vec3 p) { return (p - vec3(${BOX.min.map(f).join(', ')})) / vec3(${BOX.size.map(f).join(', ')}); }
#define twVolC hVolC
#define twUVW hUVW
int hRoom(vec2 p) { return p.y > -1.08 || p.y < -11.52 || abs(p.x) > 7.32 || (p.x > 1.32 && p.y < -6.3) ? 0 : p.y > -6.28 ? (p.x < -0.02 ? 1 : 2) : p.x < -1.92 ? 3 : 4; }
vec3 twLamps(vec3 P, vec3 N, out vec3 to) {
  vec3 q = hUVW(P + N * 0.15); vec3 c = texture(hVolC, q).rgb; to = texture(hVolD, q).xyz;
  return c * 0.80 * max(0.10, 0.50 + 0.92 * dot(N, to)) * (0.97 + 0.03 * sin(twTime * 7.0 + P.x * 2.0) * sin(twTime * 4.3 + P.z));
}
vec3 hAmb(vec3 N, int r) { float h = N.y * 0.5 + 0.5;
  return r == 0 ? mix(vec3(0.066, 0.088, 0.100), vec3(0.128, 0.182, 0.240), h) : r == 3 ? mix(vec3(0.058, 0.062, 0.088), vec3(0.082, 0.105, 0.160), h) : r == 4 ? mix(vec3(0.066, 0.052, 0.042), vec3(0.070, 0.066, 0.062), h) : mix(vec3(0.092, 0.064, 0.044), vec3(0.090, 0.078, 0.068), h); }
vec3 twAmb(vec3 N) { return hAmb(N, hRoom(vTw.xz)); }
const vec3 MOONLIGHT = vec3(0.70, 0.88, 1.10);
#define MOONDIR vec3(-0.7313, 0.4388, 0.5223)
// colours of things as they are after two hundred wet winters
#define hMoss(a, b) hMossy(twMoss(1.0, a, b))
vec3 hMossy(vec3 c) { return mix(vec3(dot(c, vec3(0.30, 0.58, 0.12))), c, 0.73) * vec3(0.88, 0.82, 0.84); }
vec3 hOld(vec3 c) { return mix(vec3(dot(c, vec3(0.30, 0.58, 0.12))), c, 0.50) * vec3(0.84, 0.83, 0.80); }
// everything that lights a spot. e = how much daylight reaches it in reality: the same shadows, thrown by the moon
vec3 hLight(vec3 P, vec3 N, float e, int r, out vec3 to) {
  vec3 L = twLamps(P, N, to); float ao = clamp(0.15 + e * 1.3, 0.0, 1.0), s = clamp((e - 0.42) * 1.15, 0.0, 1.0);
  return r == 0 ? L * mix(0.45, 1.0, ao) + 1.75 * hAmb(N, 0) * (0.66 + 0.42 * ao) + 1.70 * MOONLIGHT * s * (0.42 + 1.05 * max(0.0, 0.35 + 0.65 * dot(N, MOONDIR))) : 1.30 * L * mix(0.35, 1.0, ao) + 1.7 * hAmb(N, r) * (0.4 + 0.6 * ao) + MOONLIGHT * s * 0.40;
}
// the air of the garden: thicker with distance, thickest at the knees, and never quite still
vec3 hHaze(vec3 c, vec3 P, int r) { if (r != 0) return c; float d = distance(P, cameraPosition), far = (1.0 - exp(-max(0.0, d - 6.0) * 0.040)) * 0.70, low = exp(-max(0.0, P.y) * 1.5) * (1.0 - exp(-max(0.0, d - 2.2) * 0.13));
  low *= 1.0 - 0.85 * smoothstep(0.35, 0.80, (cameraPosition.y - P.y) / d); low *= smoothstep(0.20, 0.80, texture2D(twDet, P.xz * 0.045 + vec2(twTime * 0.0035, twTime * 0.0015)).b) * 0.72; vec3 D = normalize(P - cameraPosition); float m = pow(max(0.0, dot(D, MOONDIR)), 3.0); return mix(mix(c, vec3(0.042, 0.078, 0.102), far), vec3(0.085, 0.130, 0.155) + vec3(0.12, 0.13, 0.12) * m, low); }
float hDet(vec2 q) { return texture2D(twDet, q).b; }
float hDisc(float r, float a) { return smoothstep(a, -a, r); }
vec4 hWalk(vec2 p) { vec2 q = (p - vec2(${f(TRAIL.x)}, ${f(TRAIL.z)})) / vec2(${f(TRAIL.w)}, ${f(TRAIL.d)}); return texture2D(hTrail, q); }
`;

export const SKY_GLSL = /* glsl */`
#define MOONDIR vec3(-0.7313, 0.4388, 0.5223)
vec3 hMoonLook(vec3 d, vec3 at, float size, out vec2 m, out float r) { vec3 X = normalize(cross(vec3(0.0, 1.0, 0.0), at)), Y = cross(at, X); m = vec2(dot(d, X), dot(d, Y)) / size; r = dot(d, at) > 0.0 ? length(m) : 99.0; return X; }
float hRidge(float a, float k, float o) { return textureLod(twDet, vec2(a * k, o), 0.0).b * 0.65 + textureLod(twDet, vec2(a * k * 3.0, o + 0.31), 0.0).b * 0.35; }
float hFir(float x, float s) { float i = floor(x), h = twH(vec2(i, s)), t = abs(fract(x) - 0.5 + 0.22 * (h - 0.5)) * 2.0, y = 1.0 - t * (1.9 + h); y -= 0.16 * abs(fract(y * 5.0 + h * 3.0) - 0.3); return max(0.0, y) * (0.40 + 0.60 * h); }
float hFirs(float a, float n, float s) { return max(hFir(a * n, s), 0.8 * hFir(a * n * 1.37 + 0.4, s + 5.0)) * (0.55 + 0.9 * hRidge(a, 2.0, s * 0.13)) + 0.25 * hRidge(a, 3.0, s * 0.13); }
vec3 hSky(vec3 d) {
  float y = max(d.y, 0.0), a = atan(d.z, d.x) / 6.28318; vec2 q = d.xz / (0.34 + y), m; float r;
  vec3 c = mix(vec3(0.052, 0.098, 0.128), vec3(0.010, 0.019, 0.045), pow(y, 0.55));
  float b = dot(d, normalize(vec3(0.62, -0.50, 0.38))), band = exp(-b * b * 9.0), dust = hDet(q * 0.21) * 0.6 + hDet(q * 0.55 + 0.4) * 0.4; c += band * dust * dust * vec3(0.055, 0.075, 0.110);
  c += (twStars(q * 2.1, 15.0) * 0.42 * step(0.5, twH(floor(q * 31.5) + 2.0)) + twStars(q * 2.4 + 7.7, 34.0) * 0.40) * smoothstep(0.06, 0.40, y);
  // one moon, old and near
  hMoonLook(d, MOONDIR, 0.128, m, r); if (r < 9.0) { float on = hDisc(r - 1.0, 0.014), sea = smoothstep(0.42, 0.66, hDet(m * 0.16 + 0.13) * 0.72 + hDet(m * 0.47 + 0.6) * 0.28), pit = hDet(m * 1.1 + 0.2), limb = sqrt(max(0.0, 1.0 - r * r));
    vec3 k = mix(vec3(1.16, 1.13, 1.00), vec3(0.36, 0.41, 0.44), sea * 0.9) * (0.74 + 0.42 * pit) * (0.55 + 0.45 * limb) * (0.80 + 0.28 * clamp(0.5 - m.x * 0.5 + m.y * 0.3, 0.0, 1.0));
    c += (vec3(0.20, 0.25, 0.27) * exp(-max(0.0, r - 1.0) * 1.7) + vec3(0.060, 0.085, 0.100) * exp(-r * 0.42)) * smoothstep(9.0, 3.0, r); c = mix(c, k, on); }
  // torn cloud, silver where the moon stands behind it
  float cn = hDet(vec2(q.x * 0.060 + twTime * 0.0016, q.y * 0.115 + 0.1)) * 0.58 + hDet(q * vec2(0.17, 0.33) + vec2(twTime * 0.0030, 0.3)) * 0.29 + hDet(q * 0.72 + twTime * 0.0036) * 0.13, near = pow(max(0.0, dot(d, MOONDIR)), 5.0), cl = smoothstep(0.42, 0.66, cn) * smoothstep(0.02, 0.14, y) * smoothstep(1.0, 0.45, y), lip = cl * (1.0 - cl) * 4.0;
  c = mix(c, vec3(0.026, 0.045, 0.062) + vec3(0.045, 0.056, 0.060) * near, cl * 0.84 * (1.0 - 0.75 * smoothstep(1.5, 0.9, r))) + lip * vec3(0.20, 0.235, 0.245) * near * near * smoothstep(0.7, 1.6, r);
  // ridges, a dead keep, and firs close behind the wall
  float e = d.y, h1 = 0.070 + 0.17 * hRidge(a, 1.0, 0.13), ka = (a - 0.075) * 40.0, keep = 0.0; { float x = abs(ka); keep = x < 0.42 ? 0.155 + 0.012 * step(0.5, fract(ka * 4.0)) - 0.035 * step(0.18, ka) : x < 1.0 && ka < 0.0 ? 0.088 + 0.010 * step(0.5, fract(ka * 4.0)) : 0.0; } h1 = max(h1, keep > 0.0 ? 0.075 + keep : 0.0);
  c = mix(c, mix(vec3(0.024, 0.045, 0.062), vec3(0.060, 0.100, 0.122), smoothstep(0.20, 0.0, e)), smoothstep(0.003, -0.003, e - h1)); c += vec3(1.1, 0.55, 0.16) * hDisc(length(vec2((ka - 0.05) * 0.157, e - 0.172)) - 0.0052, 0.0020) * (0.8 + 0.2 * sin(twTime * 3.1));
  float h2 = 0.030 + 0.135 * hFirs(a, 97.0, 3.0), h3 = 0.005 + 0.145 * hFirs(a + 0.013, 61.0, 8.0); c = mix(c, mix(vec3(0.019, 0.037, 0.047), vec3(0.052, 0.086, 0.100), smoothstep(0.10, -0.02, e)), smoothstep(0.004, -0.004, e - h2)); c = mix(c, mix(vec3(0.009, 0.019, 0.025), vec3(0.036, 0.062, 0.074), smoothstep(0.07, -0.02, e)), smoothstep(0.004, -0.004, e - h3));
  c = mix(c, vec3(0.070, 0.112, 0.132), smoothstep(0.15, -0.02, e) * smoothstep(0.25, 0.8, hDet(vec2(a * 2.0 + twTime * 0.0015, e * 1.4))) * 0.75);
  if (d.y < 0.0) c = mix(c, vec3(0.040, 0.070, 0.086), smoothstep(0.0, -0.2, d.y));
  return c;
}
`;

const SHELL = /* glsl */`
  // the building: patterned faces are walls, floors and roof; everything else is joinery
  float kind = -vUv.y; int r = hRoom(P.xz + G.xz * 0.12); float ao = clamp(0.15 + e * 1.3, 0.0, 1.0);
  bool flat_ = abs(G.y) > 0.8; vec2 p = flat_ ? P.xz : vec2(abs(G.x) > 0.6 ? P.z : P.x, P.y); vec3 U = abs(G.x) > 0.6 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0), W = flat_ ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0), c, glow = vec3(0.0);
  vec4 g1 = texture2D(twDet, p * 0.62), g2 = texture2D(twDet, p * 2.3 + 0.37); vec2 n = (g1.rg - 0.5) * 0.9 + (g2.rg - 0.5) * 0.7; float big = texture2D(twDet, p * 0.13 + 0.2).b;
  if (kind > 3.5 && kind < 4.5) {                                                 // thatch, combed downhill, with company
    float x = P.x, s = length(vec2(P.y, P.z)); float st = texture2D(twDet, vec2(x * 2.6, P.z * 0.16)).b, st2 = texture2D(twDet, vec2(x * 7.0, P.z * 0.4)).b, lay = fract((P.y - 2.6) / 0.42 + 0.10 * sin(x * 3.0) + 0.25 * hDet(vec2(x * 0.3, 0.2)));
    c = mix(vec3(0.075, 0.062, 0.046), vec3(0.205, 0.172, 0.120), st * 0.6 + st2 * 0.5) * (0.40 + 0.70 * smoothstep(0.0, 0.5, lay)); float m = smoothstep(0.46, 0.64, texture2D(twDet, P.xz * 0.23).b * 0.8 + 0.25 * g2.b); c = mix(c, hMoss( g2, big) * 0.75, m);
    N = normalize(N + vec3((st2 - 0.5) * 1.1, 0.0, (lay - 0.5) * 0.5)); r = 0; ao = 1.0;
  } else if (kind < 0.0) {                                                        // joinery: old honey wood indoors, bark and moss outside
    float L = dot(base, vec3(0.3333)); if (L > 1.05) return vec3(1.35, 0.72, 0.26);
    float g = texture2D(twDet, vec2(p.x * 1.1 + p.y * 0.12, p.y * 1.1 + p.x * 0.12)).b, l = texture2D(twDet, vec2(p.x * 6.0, p.y * 0.7)).b; c = (r == 0 ? mix(vec3(0.080, 0.066, 0.052), vec3(0.185, 0.155, 0.120), g) : mix(vec3(0.088, 0.058, 0.036), vec3(0.200, 0.138, 0.088), g)) * (0.55 + 0.70 * l); n *= 1.3;
    if (r == 0) { float m = smoothstep(0.50, 0.66, 0.5 * max(0.0, N.y) + 0.55 * g1.b + 0.2 * g2.b); c = mix(c, hMoss( g2, big), m); }
  } else if (r == 0) {                                                            // outside: river stones, then crooked timber and whitewash
    float seam, d, id; vec4 a1, a2; vec3 Ns = G; c = twStone(twWallT, vec2(p.x * 1.25, p.y * 1.25), vec2(4.6, 4.2), U, W, Ns, seam, d, a1, a2, id) * vec3(1.12, 1.10, 1.04); float top = 0.92 + 0.10 * sin(p.x * 1.7) + 0.12 * (big - 0.5), pl = smoothstep(top - 0.012, top + 0.012, p.y);
    vec3 cob = mix(vec3(0.200, 0.186, 0.160), vec3(0.335, 0.310, 0.260), g1.b) * (0.80 + 0.35 * big) * (0.86 + 0.25 * g2.b); cob = mix(cob, vec3(0.115, 0.095, 0.075), smoothstep(0.55, 1.0, g1.a) * 0.8); cob *= 1.0 - 0.55 * smoothstep(0.45, 0.80, hDet(vec2(p.x * 1.9, p.y * 0.16))) * smoothstep(0.9, 2.6, p.y); float u = p.x + 0.05 * sin(p.y * 2.3 + p.x), post = abs(fract(u / 1.62) - 0.5) * 1.62, dg = abs(fract((u + (mod(floor(u / 1.62), 2.0) < 0.5 ? 1.0 : -1.0) * p.y * 0.62) / 1.62) - 0.5) * 1.62; float tim = min(min(post - 0.065, abs(p.y - 1.78 - 0.03 * sin(p.x)) - 0.055), min(dg - 0.045, abs(p.y - top - 0.07) - 0.075));
    float tw_ = hDisc(tim, 0.006); vec3 wood = mix(vec3(0.040, 0.032, 0.026), vec3(0.105, 0.083, 0.064), hDet(vec2(p.x * 1.2, p.y * 1.2))); cob *= 1.0 - 0.45 * smoothstep(0.05, 0.0, tim); cob = mix(cob, wood, tw_); c = mix(c * (1.0 - 0.5 * smoothstep(0.03, 0.0, abs(p.y - top))), cob, pl);
    N = normalize(mix(Ns, G + (U * n.x + W * n.y) * 0.5, pl)); n = vec2(0.0); float m = smoothstep(0.56, 0.68, 0.60 * hDet(p * 0.45) + 0.28 * g2.b + 0.42 * exp(-p.y * 2.2) + 0.25 * smoothstep(2.0, 2.7, p.y)); c = mix(c, hMoss( g2, big) * 1.0, m);
  } else if (flat_) {                                                             // ceilings: smoke-black boards, with the roots that lifted them
    float w = 0.27, bi = floor(p.y / w), z = abs(fract(p.y / w) - 0.5), st = hDet(vec2(p.x * 0.35 + bi * 0.37, p.y * 3.4)); c = mix(vec3(0.050, 0.038, 0.029), vec3(0.140, 0.104, 0.072), st) * (0.70 + 0.5 * g2.b) * (0.75 + 0.45 * twH(vec2(bi, 2.0))); c *= 1.0 - 0.85 * smoothstep(0.455, 0.49, z); if (r == 3) c *= vec3(0.80, 0.90, 1.12); ao = 0.85;
    float ro = abs(hDet(p * 0.11 + 0.1) - 0.5), rt = smoothstep(0.016, 0.004, ro); c = mix(c * (1.0 - 0.45 * smoothstep(0.045, 0.012, ro)), vec3(0.135, 0.100, 0.070) * (0.6 + 0.7 * g2.b), rt * step(0.5, big));
  } else {                                                                        // rooms: limewash over lath, a wainscot below, and the ways in that something has made for itself
    float dado = r == 4 ? 1.02 : r == 2 ? 0.0 : 0.92, x = p.x; bool tile = kind > 1.5 && kind < 2.5; vec3 lime = r == 1 ? vec3(0.400, 0.330, 0.245) : r == 2 ? vec3(0.385, 0.335, 0.255) : r == 3 ? vec3(0.215, 0.250, 0.310) : vec3(0.310, 0.265, 0.205);
    if (tile) {                                                                   // the hearth side of the kitchen: brick-sized stones, black with fat
      vec2 k = p / vec2(0.30, 0.15); k.x += 0.5 * mod(floor(k.y), 2.0); vec2 id = floor(k), z = (0.5 - abs(fract(k) - 0.5)) * vec2(0.30, 0.15); float ed = min(z.x, z.y) + (g2.b - 0.5) * 0.010, h = twH(id); c = mix(vec3(0.125, 0.108, 0.092), vec3(0.235, 0.205, 0.172), h * 0.6 + g1.b * 0.5) * (0.62 + 0.62 * g2.b); c *= 1.0 - 0.72 * smoothstep(0.011, 0.004, ed); n += vec2(h - 0.5, fract(h * 7.0) - 0.5) * 0.35; }
    else if (p.y < dado) {                                                        // boards, chewed along the foot
      float w = 0.17, bi = floor(x / w), z = abs(fract(x / w) - 0.5), st = hDet(vec2(x * 3.2, p.y * 0.30 + bi * 0.37)); c = mix(vec3(0.052, 0.036, 0.025), vec3(0.165, 0.112, 0.070), st) * (0.68 + 0.55 * g2.b) * (0.70 + 0.55 * twH(vec2(bi, 5.0))); c *= 1.0 - 0.80 * smoothstep(0.45, 0.49, z); float rail = hDisc(abs(p.y - dado + 0.045) - 0.045, 0.003); c = mix(c, vec3(0.120, 0.082, 0.052) * (0.65 + 0.7 * hDet(vec2(x * 0.5, p.y * 5.0))), rail); c *= 1.0 - 0.6 * hDisc(abs(p.y - dado + 0.098) - 0.007, 0.004); if (r == 3) c *= vec3(0.78, 0.88, 1.08);
      float bite = 0.055 + 0.17 * smoothstep(0.55, 0.9, hDet(vec2(x * 0.42, 0.3))) + 0.03 * hDet(vec2(x * 4.0, 0.6)); c = mix(vec3(0.012, 0.010, 0.009), c * (1.0 - 0.3 * smoothstep(0.05, 0.0, p.y - bite)), smoothstep(-0.004, 0.004, p.y - bite)); }
    else {
      float wear = hDet(p * 0.17 + float(r) * 0.21) * 0.66 + g1.b * 0.34; c = lime * (0.62 + 0.55 * big) * (0.78 + 0.34 * g2.b); c *= 1.0 - 0.30 * smoothstep(0.42, 0.80, hDet(vec2(x * 0.55, p.y * 0.10 + 0.3)) * 0.7 + 0.3 * hDet(vec2(x * 1.6, p.y * 0.07))); c *= 0.60 + 0.40 * smoothstep(dado, dado + 0.35, p.y); c *= 1.0 - 0.60 * smoothstep(2.1, 3.0, p.y + 0.5 * (big - 0.5)); c *= 1.0 - 0.45 * smoothstep(0.35, 1.0, g1.a);
      float bare = smoothstep(0.652, 0.664, wear), lath = smoothstep(0.30, 0.42, abs(fract(p.y / 0.052) - 0.5)); vec3 lc = mix(vec3(0.135, 0.095, 0.062) * (0.6 + 0.7 * hDet(vec2(x * 0.8, p.y * 5.0))), vec3(0.018, 0.014, 0.011), lath); c = mix(c * (1.0 - 0.40 * smoothstep(0.590, 0.652, wear)), lc, bare); n = mix(n * 0.8, vec2(0.0), bare); n += vec2(0.0, 0.9) * smoothstep(0.644, 0.655, wear) * (1.0 - bare);
      vec2 k = p / vec2(1.35, 1.05) + float(r) * 3.7, id = floor(k); float h = twH(id + 11.0); vec2 z = (fract(k) - 0.5 - 0.30 * (vec2(twH(id + 1.0), twH(id + 6.0)) - 0.5)) * vec2(1.35, 1.05); float R = r == 2 ? 0.09 + 0.09 * fract(h * 5.0) : 0.06 + 0.07 * fract(h * 5.0), ho = length(z * vec2(1.0, 1.0 + 0.35 * twH(id + 8.0))) - R + (g2.b - 0.5) * 0.030 + (g1.b - 0.5) * 0.06; float keep = step(r == 2 ? 0.52 : 0.72, h);
      ho = mix(9.0, ho, keep); c *= 1.0 - 0.45 * smoothstep(0.10, 0.0, ho); c = mix(c, vec3(0.115, 0.082, 0.056) * (0.5 + 0.8 * g2.b), hDisc(ho - 0.018, 0.005)); c = mix(c, vec3(0.010, 0.008, 0.007), hDisc(ho, 0.012)); n = mix(n, z / R * 0.8, hDisc(ho - 0.018, 0.01) * step(0.0, ho));
      float wa = step(0.90, twH(id + 31.0)) * keep * hDisc(abs(length((z - vec2(0.0, 0.008)) * vec2(1.0, 1.25)) - 0.026) - 0.006, 0.004); wa *= step(0.10, fract(twTime * 0.11 + h * 7.0)); glow = hDisc(ho, 0.012) * hDisc(min(length(z - vec2(-0.022, 0.0)), length(z - vec2(0.022, 0.0))) - 0.0065, 0.003) * step(0.93, h) * smoothstep(0.0, 0.06, fract(twTime * 0.09 + h * 7.0) - 0.12) * vec3(1.5, 0.62, 0.12); }
  }
  if (dot(n, n) > 0.0) N = normalize(N + U * n.x + W * n.y);
  vec3 E = hLight(P, N, e, r, to); if (r != 0 && !flat_) E *= 0.72 + 0.28 * smoothstep(0.0, 0.35, P.y);
  return hHaze(c * E + glow, P, r);
`;

const INDOOR = /* glsl */`
  int r = hRoom(P.xz); vec2 p = P.xz; vec4 g1 = texture2D(twDet, p * 0.62), g2 = texture2D(twDet, p * 2.3 + 0.37), g3 = texture2D(twDet, p * 7.0); vec3 c, glow = vec3(0.0); vec2 n = (g2.rg - 0.5) * 0.6; N = G; float shine = 0.0;
  if (P.z > -1.12) { c = vec3(0.105, 0.080, 0.058) * (0.6 + 0.7 * hDet(p * vec2(0.4, 3.0))); }
  else if (r == 2) {                                                              // flags, hollowed by feet
    float seam, d, id; vec4 a1, a2; c = twStone(twFloorT, p * 1.15 + 0.7, vec2(4.6), vec3(1.0, 0.0, 0.0), vec3(0.0, 0.0, 1.0), N, seam, d, a1, a2, id) * vec3(0.98, 0.94, 0.88); n = vec2(0.0); float worn = hDet(p * 0.12 + 0.4); c *= 0.75 + 0.6 * worn; shine = 0.30 * smoothstep(0.35, 0.65, worn) * (1.0 - seam); }
  else {                                                                          // boards as wide as two hands
    bool along = r == 1; vec2 t = along ? p.yx : p; float w = 0.235, row = floor(t.x / w), x = fract(t.x / w) - 0.5, len = 2.3, u = t.y / len + twH(vec2(row, 3.0)), id = floor(u), y = fract(u) * len, h = twH(vec2(row, id)); float st = hDet(vec2(t.x * 3.1 + h, t.y * 0.22 + h * 3.0)), fine = hDet(vec2(t.x * 9.0, t.y * 0.6));
    c = mix(vec3(0.060, 0.041, 0.027), vec3(0.215, 0.150, 0.096), st * 0.75 + 0.25 * fine) * (0.62 + 0.60 * h) * (0.80 + 0.35 * g2.b); if (r == 3) c *= vec3(0.78, 0.90, 1.10); float ed = min((0.5 - abs(x)) * w, min(y, len - y)); c *= 1.0 - 0.85 * smoothstep(0.009, 0.003, ed); float nail = min(length(vec2((abs(x) - 0.33) * w, y - 0.06)), length(vec2((abs(x) - 0.33) * w, len - 0.06 - y))); c *= 1.0 - 0.8 * hDisc(nail - 0.006, 0.003);
    float dirt = smoothstep(0.50, 0.72, hDet(p * 0.21 + float(r) * 0.3) * 0.75 + g1.b * 0.25); c = mix(c, vec3(0.072, 0.056, 0.042) * (0.5 + g2.b), dirt * 0.75); float m = smoothstep(0.60, 0.70, hDet(p * 0.27 + 0.7) * 0.72 + g2.b * 0.30) * (r == 4 ? 0.0 : 1.0); c = mix(c, hMoss( g2, 0.4) * (r == 3 ? vec3(0.8, 1.0, 1.25) : vec3(1.0)) * 0.9, m); n = n * (0.4 + dirt + m); shine = 0.22 * (1.0 - max(dirt, m)); }
  N = normalize(N + vec3(n.x, 0.0, n.y)); vec3 E = hLight(P, N, e, r, to); vec3 o = c * E; if (shine > 0.0) { vec3 R = reflect(-V, normalize(mix(G, N, 0.25))); float fr = pow(1.0 - max(0.0, dot(G, V)), 3.0); o += texture(hVolC, hUVW(P + R * 0.9)).rgb * (0.05 + 0.6 * fr) * shine; }
  return o + glow;
`;

const GROUND = /* glsl */`
  vec2 p = P.xz; vec4 g1 = texture2D(twDet, p * 0.62), g2 = texture2D(twDet, p * 2.3 + 0.37), wk = hWalk(p); float big = hDet(p * 0.13 + 0.2), so = 0.09 * (hDet(p * 0.45) - 0.5); N = G; vec3 c, glow = vec3(0.0);
  float patio = hRect(p, ${v4(PATIO)}), bed = 9.0; ${BEDS.map(b => `bed = min(bed, hRect(p, ${v4(b)}));`).join(' ')} ${ROUNDS.map(r => `bed = min(bed, length(p - vec2(${f(r[0])}, ${f(r[1])})) - ${f(r[2])});`).join(' ')}
  float st = 9.0; vec2 sc = vec2(0.0); float si = 0.0; vec2 S[${STONES.length}]; ${STONES.map((s, i) => `S[${i}] = vec2(${f(s[0])}, ${f(s[1])});`).join(' ')} for (int i = 0; i < ${STONES.length}; i++) { float d = length(p - S[i]) - 0.29; if (d < st) { st = d; sc = p - S[i]; si = float(i); } }
  if (P.z < -0.96) { c = vec3(0.24, 0.15, 0.085) * (0.6 + 0.7 * hDet(p * vec2(0.4, 3.0))); }
  else if (patio + so * 0.6 < 0.0) {                                              // old flags; the joints wake where someone walks
    float seam, d, id; vec4 a1, a2; c = twStone(twFloorT, p, vec2(4.6), vec3(1.0, 0.0, 0.0), vec3(0.0, 0.0, 1.0), N, seam, d, a1, a2, id) * vec3(1.12, 1.14, 1.12); float m = smoothstep(0.58, 0.70, 0.62 * hDet(p * 0.33 + 0.6) + 0.20 * g2.b + 0.30 * seam + 0.30 * exp(patio * 2.2)); c = mix(c, hMoss( g2, big) * 1.05, m);
    float v = seam * (1.0 - 0.7 * m); glow = v * vec3(0.16, 0.30, 0.34) * wk.a * 0.7;
    vec2 q = p - vec2(3.9, 0.95); float R = length(q), an = atan(q.y, q.x); float ring = max(hDisc(abs(R - 1.42) - 0.014, 0.006), hDisc(abs(R - 1.66) - 0.010, 0.006)); float tick = hDisc(abs(R - 1.54) - 0.075, 0.006) * step(abs(fract(an * 3.8197) - 0.5), 0.05 + 0.10 * step(0.5, twH(vec2(floor(an * 3.8197), 2.0)))); glow += (ring + tick) * (1.0 - m) * smoothstep(0.35, 0.62, g1.b) * vec3(0.80, 0.34, 0.09) * (0.20 + 0.10 * sin(twTime * 1.1 + an * 2.0)); }
  else if (st + so * 0.25 < 0.0) { float R = length(sc), an = atan(sc.y, sc.x); c = mix(vec3(0.165, 0.172, 0.175), vec3(0.300, 0.300, 0.285), g1.b) * (0.6 + 0.6 * g2.b) * (0.75 + 0.25 * smoothstep(0.0, -0.05, st)); float sp = abs(fract(R / 0.075 - an / 6.28318 * (mod(si, 2.0) < 0.5 ? 1.0 : -1.0) + 0.5) - 0.5) * 0.075, gl = hDisc(sp - 0.008, 0.004) * step(R, 0.21); c = mix(c, vec3(0.045, 0.052, 0.055), gl); glow = gl * vec3(0.30, 0.55, 0.62) * wk.a * 0.9; c = mix(c, hMoss( g2, big), smoothstep(-0.10, 0.0, st + 0.08 * (g1.b - 0.5))); N = normalize(N + vec3(g2.r - 0.5, 0.0, g2.g - 0.5) * 0.8); }
  else { float b = smoothstep(0.03, -0.03, bed + so); vec3 turf = mix(vec3(0.024, 0.044, 0.022), vec3(0.066, 0.094, 0.036), big) * (0.45 + 0.9 * g2.b) * (0.45 + 1.1 * hDet(p * vec2(7.0, 3.1))); vec3 soil = mix(vec3(0.034, 0.028, 0.023), vec3(0.094, 0.074, 0.056), g1.b) * (0.6 + 0.7 * g2.b); float mud = smoothstep(0.55, 0.68, hDet(p * 0.19 + 0.35) * 0.75 + 0.25 * g1.b); turf = mix(turf, soil * 0.85, mud * 0.8); c = mix(turf, soil, b); c *= 1.0 - 0.4 * smoothstep(0.06, 0.0, st);
    glow = (1.0 - b) * wk.a * vec3(0.05, 0.085, 0.095) * (0.3 + g2.b); N = normalize(N + vec3(g2.r - 0.5, 0.0, g2.g - 0.5) * 1.5); }
  vec3 E = hLight(P, N, e, 0, to); return hHaze(c * E + glow, P, 0);
`;

export const HOME_GLSL = HELP + cut('vec3 twStars', '// sky seen through') + SKY_GLSL + cut('float twEven', 'vec3 twMagic(') + /* glsl */`
float hRect(vec2 p, vec4 r) { vec2 q = abs(p - (r.xy + r.zw) * 0.5) - (r.zw - r.xy) * 0.5; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
// what the black glass shows: fog, and now and then somebody in a hood who has noticed you. uv -1..1, w = width / height
vec3 hGossip(vec2 q, float w) {
  float f1 = hDet(q * vec2(0.16, 0.22) + vec2(twTime * 0.008, 0.0)), f2 = hDet(q * 0.38 + vec2(-twTime * 0.011, 0.3)); vec3 c = mix(vec3(0.012, 0.022, 0.026), vec3(0.115, 0.190, 0.190), smoothstep(0.25, 0.85, f1 * 0.6 + f2 * 0.5));
  float come = smoothstep(0.45, 0.75, sin(twTime * 0.23)); vec2 z = q - vec2(0.12 * sin(twTime * 0.31), -0.20 + 0.10 * come); float hood = length(z * vec2(1.0, 0.72)) - 0.40, sh = length((z - vec2(0.0, -1.05)) * vec2(0.62, 1.0)) - 0.66, body = min(hood, sh); c = mix(c, vec3(0.006, 0.010, 0.012), hDisc(body, 0.10) * come);
  c += come * step(0.05, fract(twTime * 0.19)) * smoothstep(0.034, 0.010, min(length(z - vec2(-0.085, 0.03)), length(z - vec2(0.085, 0.03)))) * vec3(1.05, 0.46, 0.12); return c * 1.5 * smoothstep(1.02, 0.80, max(abs(q.x) / w, abs(q.y)));
}
vec3 twMagic(vec3 light, vec3 base, vec3 P, vec3 N, vec3 G) {
  vec3 V = normalize(cameraPosition - P), to; float e = twEven(light, base);
#ifdef HOME_SKY
  return hSky(-V);
#endif
#ifdef HOME_GRASS
  { int r = 0; float h = vK.z; vec4 wk = hWalk(P.xz); vec3 E = hLight(P, vec3(0.0, 1.0, 0.0), e, 0, to); float back = pow(max(0.0, dot(-V, normalize(vec3(-0.70, 0.42, 0.50)))), 4.0); vec3 c = base * (0.30 + 1.0 * h) * E; c += base * back * h * vec3(1.0, 1.1, 1.05) * clamp(e - 0.3, 0.0, 1.0) * 1.9; c += (0.12 + h) * wk.a * vec3(0.055, 0.095, 0.105) * 0.9; float g = 1.0 - vColor.a; return hHaze(c + base * g * 1.7 * (0.8 + 0.2 * sin(twTime * 1.3 + P.x * 5.0)), P, 0); }
#endif
#ifdef TW_FLORA
  float md = vK.x, ph = fract(md), g = clamp(1.0 - vColor.a, 0.0, 1.0), rim = pow(max(0.0, 1.0 - abs(dot(N, V))), 3.0), ao = min(1.0, 0.18 + e * 1.25); int r = hRoom(P.xz); if (r == 0) ao = max(ao, 0.42);
  if (md >= 8.0 && md < 9.0) return hGossip(vK.zw, 1.7) * 0.95 + rim * 0.05;
  if (md >= 9.0 && md < 10.0) { vec2 q = vK.zw; float R = length(q), w = hDet(q * 0.22 + twTime * 0.006) + hDet(q * 0.37 - twTime * 0.009); vec3 RR = reflect(-V, normalize(vec3((w - 1.0) * 0.10, 1.0, (w - 1.0) * 0.08))); vec3 c = vec3(0.006, 0.012, 0.016) + vec3(0.050, 0.085, 0.105) * pow(1.0 - max(0.0, V.y), 2.0) + smoothstep(0.93, 0.992, dot(RR, MOONDIR)) * vec3(1.0, 1.05, 1.0); c += smoothstep(0.55, 0.0, R) * vec3(0.010, 0.060, 0.062) * (0.6 + 0.4 * sin(twTime * 0.7)); return c; }      // the well: a moon in black water, and something very far down
  if (md >= 1.0 && md < 2.0 && base.b < base.r * 1.9) {                          // eyes (blue ones belong to people): a coal in a dark socket, as wide as it dares
    vec3 t = normalize(V + 0.16 * vec3(sin(twTime * 0.7 + ph * 40.0), 0.5 * sin(twTime * 1.1 + ph * 9.0), 0.0)), X = normalize(cross(vec3(0.0, 1.0, 0.0), t)), Y = cross(t, X); float k1 = fract(twTime * 0.13 + ph * 7.0), open = clamp(vK.z, 0.1, 0.9) * (1.0 - smoothstep(0.0, 0.018, k1) * smoothstep(0.060, 0.030, k1));
    float x = dot(N, X), y = dot(N, Y) + 0.16 * abs(x), f0 = step(0.0, dot(N, t)), al = 1.0 - smoothstep(0.75, 1.0, length(vec2(x / 0.62, y / (0.07 + 0.36 * open)))), pu = smoothstep(0.03, 0.075, abs(x) + 0.05 * abs(y)); vec3 hot = mix(base, vec3(1.0, 0.55, 0.16), 0.45 * smoothstep(1.2, 2.0, base.r / max(0.02, base.b)));
    vec3 E = hLight(P, N, e, r, to); return vec3(0.050, 0.042, 0.036) * E * ao + f0 * al * pu * hot * (0.95 + 0.35 * (1.0 - length(vec2(x, y)))); }
${cut('  if (md >= 5.0', '  vec3 b = base; float grain')}
  vec3 b = hOld(base); float grain = 0.3, moss = 0.0; if (md < 1.0) { moss = step(2.0, vK.y); grain = vK.y - 2.0 * moss; }
  vec3 A = abs(N); vec2 q = A.y > max(A.x, A.z) ? P.xz : A.x > A.z ? P.zy : P.xy; vec4 g1 = texture2D(twDet, q * 1.15), g2 = texture2D(twDet, q * 3.9 + 0.2);
  b *= mix(1.0, (0.45 + 1.05 * g1.b) * (0.68 + 0.60 * g2.b), grain); vec2 s = ((g1.rg - 0.5) * 1.1 + (g2.rg - 0.5) * 1.2) * grain; N = normalize(N + (A.y > max(A.x, A.z) ? vec3(s.x, 0.0, s.y) : A.x > A.z ? vec3(0.0, s.y, s.x) : vec3(s.x, s.y, 0.0)));
  if (moss > 0.5) { float m = smoothstep(0.47, 0.61, 0.42 * smoothstep(-0.1, 0.9, N.y) + 0.34 * g1.b + 0.34 * twN(q * 3.1) + (r == 0 ? 0.20 * exp(-P.y * 3.0) : -0.05) - 0.02); b = mix(b * (1.0 - 0.4 * smoothstep(0.0, 0.25, m) * (1.0 - m)), hMoss( g2, twN(q * 1.3)) * 0.95, m); }
  float pulse = 0.86 + 0.14 * sin(twTime * 1.7 + P.x * 3.0 + P.z * 2.0); vec3 col = mix(vec3(dot(base, vec3(0.30, 0.58, 0.12))), base, 0.72 + 0.28 * step(base.b * 2.0, base.r)) * 0.86;
  if (md >= 4.0 && md < 5.0) { float w = fract(vK.y * 1.6 - twTime * 0.35 + ph); pulse = 0.35 + 1.3 * smoothstep(0.0, 0.75, w) * smoothstep(1.0, 0.85, w); }
  if (md >= 3.0 && md < 4.0) { float h = clamp(vK.w, 0.0, 1.0); return mix(mix(vec3(0.15, 0.35, 1.3), vec3(2.0, 1.10, 0.34), smoothstep(0.0, 0.3, h)), vec3(2.0, 0.55, 0.10), smoothstep(0.45, 1.0, h)) * mix(1.0, 1.25, 1.0 - rim); }
  vec3 E = hLight(P, N, e, r, to), o = b * E * (1.0 - 0.6 * g); if (md >= 10.0) o += b * MOONLIGHT * (0.16 + 0.24 * clamp(e, 0.0, 1.0));
#ifdef TW_SAP
  vec3 R = reflect(-V, N); vec3 lc = texture(hVolC, hUVW(P + N * 0.1)).rgb; float l = length(to); o += lc * pow(max(0.0, dot(R, to / max(l, 0.05))), 26.0) * l * 0.85 + (0.05 + 0.95 * rim) * (r == 0 ? vec3(0.085, 0.125, 0.165) : vec3(0.100, 0.072, 0.048)) * (0.4 + 0.6 * smoothstep(-0.2, 0.7, R.y)) + smoothstep(0.90, 0.96, dot(R, normalize(vec3(-0.70, 0.56, 0.44)))) * (r == 0 ? vec3(0.62, 0.70, 0.75) : vec3(0.42, 0.30, 0.16)) * 0.8;
#else
  o += rim * ao * (E * 0.12 + (r == 0 ? vec3(0.060, 0.092, 0.112) * (0.35 + 1.5 * max(0.0, dot(N, MOONDIR))) : vec3(0.026, 0.020, 0.014)));
#endif
  return hHaze(o + (pow(max(col, 0.0), vec3(1.55)) * 1.35 + 0.05 * col * g) * g * pulse, P, r);
#else
#ifdef TW_PLAIN
  { int r = hRoom(P.xz); vec3 E = hLight(P, N, e, r, to); return base * (E * 0.95 + hAmb(N, r) * 0.6) + pow(max(0.0, 1.0 - abs(dot(N, V))), 3.0) * (E * 0.14 + vec3(0.06, 0.13, 0.16)); }
#else
${cut('#ifdef TW_SPIRIT', '  float seam, d, id;').replace('#ifdef TW_SPIRIT', '#ifdef TW_SPIRIT\n')}
#ifdef HOME_SHELL
${SHELL}
#else
#ifdef HOME_INDOOR
${INDOOR}
#else
#ifdef HOME_GROUND
${GROUND}
#else
  // the rest: fence boards, panes, rugs, and anything without a form of its own
  { int r = hRoom(P.xz + G.xz * 0.05); vec3 A = abs(G); vec2 q = A.y > max(A.x, A.z) ? P.xz : A.x > A.z ? P.zy : P.xy; vec4 g1 = texture2D(twDet, q * 0.8), g2 = texture2D(twDet, q * 3.0); vec3 c;
#ifdef HOME_RUG
    float l = dot(base, vec3(0.3333)); c = mix(vec3(l), base, 0.62) * 0.62 * (0.70 + 0.55 * g2.b) * (r == 3 ? vec3(0.75, 0.85, 1.3) : vec3(1.10, 0.96, 0.86)); float th = smoothstep(0.22, 0.40, l) * smoothstep(0.55, 0.95, sin(twTime * 0.8 + P.x * 3.0 + P.z * 2.0) * 0.5 + 0.5); vec3 E = hLight(P, N, e, r, to); c = mix(c, vec3(0.050, 0.040, 0.030), smoothstep(0.52, 0.66, hDet(P.xz * 0.31) * 0.7 + 0.3 * g1.b) * 0.8); return c * E;
#else
#ifdef HOME_CLEAR
    return (r == 0 ? vec3(0.50, 0.27, 0.10) : vec3(0.085, 0.135, 0.170)) * (0.35 + 0.5 * g1.b) + smoothstep(0.92, 0.97, dot(reflect(-V, N), MOONDIR)) * 0.8;
#else
    c = mix(vec3(0.040, 0.036, 0.032), vec3(0.130, 0.115, 0.098), hDet(vec2(q.x * 1.6, q.y * 0.35))) * (0.6 + 0.7 * g2.b); float m = smoothstep(0.50, 0.64, 0.55 * g1.b + 0.25 * g2.b + 0.3 * exp(-P.y * 2.5) + 0.25 * max(0.0, G.y)); c = mix(c, hMoss( g2, 0.5) * 0.85, m); N = normalize(N + (vec3(g2.r, g2.g, 0.5) - 0.5) * 0.8); vec3 E = hLight(P, N, e, r, to); return hHaze(c * E, P, r);
#endif
#endif
  }
#endif
#endif
#endif
#endif
#endif
#endif
}
`;

