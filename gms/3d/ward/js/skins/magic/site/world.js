// Light and surfaces of the keep, in place of the ward's WORLD_GLSL. One low moon stands where the sun stands and throws the same shadows; fires are added up in a coarse 3D grid (light.js). SIT_* says which part of the building a material belongs to.
// Rooms: 0 open hall, 1 office and store, 2 the finished chamber. Floors: by z
import { WORLD_GLSL } from '../world.js';
import { SUN } from '../../../places/site/plan.js';
const cut = (a, b) => { const i = WORLD_GLSL.indexOf(a), j = WORLD_GLSL.indexOf(b, i + 1); if (i < 0 || j < 0) throw new Error('magic site: the ward shader no longer has ' + (i < 0 ? a : b)); return WORLD_GLSL.slice(i, j); };
const f = n => n.toFixed(3), l = Math.hypot(...SUN.dir), DIR = `vec3(${SUN.dir.map(v => f(v / l)).join(', ')})`;
export const BOX = { min: [-8.6, -0.2, -25.0], size: [17.2, 4.6, 50.0] };

export const KDIR = `const vec3 KDIR = ${DIR};`;
const HELP = /* glsl */`
uniform highp sampler3D hVolC, hVolD; uniform sampler2D twDet, twWallT, twFloorT; uniform highp sampler2D kSun; uniform mat4 kSunM; uniform float kSunPx;
${KDIR} const vec3 KEY = vec3(1.50, 1.86, 2.30);
vec3 hUVW(vec3 p) { return (p - vec3(${BOX.min.map(f).join(', ')})) / vec3(${BOX.size.map(f).join(', ')}); }
#define twVolC hVolC
#define twUVW hUVW
int kFloor(float z) { return z < -8.3 ? 0 : z < 8.3 ? 1 : 2; }
int kRoom(vec3 p) { int i = kFloor(p.z); return i == 2 || p.x < 3.58 || p.x > 7.9 || abs(p.z - (i == 0 ? -16.6 : 0.0)) > 5.7 ? 0 : i == 0 ? 1 : 2; }
float kDet(vec2 q) { return texture2D(twDet, q).b; }
float kDisc(float r, float a) { return smoothstep(a, -a, r); }
vec3 twLamps(vec3 P, vec3 N, out vec3 to) { vec3 q = hUVW(P + N * 0.16); vec3 c = texture(hVolC, q).rgb; to = texture(hVolD, q).xyz; return c * max(0.10, 0.46 + 0.95 * dot(N, to)) * (0.94 + 0.06 * sin(twTime * 7.3 + P.x * 1.7) * sin(twTime * 4.1 + P.z)); }
vec3 kAmb(vec3 N, int r, int fl) { float h = N.y * 0.5 + 0.5, w = 0.5 + 0.5 * dot(N, normalize(vec3(KDIR.x, 0.1, KDIR.z))); if (r == 2) return mix(vec3(0.150, 0.095, 0.070), vec3(0.175, 0.120, 0.095), h); if (r == 1) return mix(vec3(0.090, 0.095, 0.110), vec3(0.120, 0.135, 0.160), h);
  return (fl == 2 ? mix(vec3(0.145, 0.165, 0.200), vec3(0.265, 0.325, 0.400), h) : mix(vec3(0.120, 0.128, 0.145), vec3(0.150, 0.172, 0.205), h)) + vec3(0.085, 0.110, 0.140) * w * w; }
vec3 twAmb(vec3 N) { return kAmb(N, kRoom(vTw), kFloor(vTw.z)); }
float kCmp(vec2 u, float z) { return step(z, texture2D(kSun, u).x); }
float kShade(vec3 P, vec3 G) {
  vec3 c = (kSunM * vec4(P + G * 0.03, 1.0)).xyz; if (any(lessThan(c, vec3(0.001))) || any(greaterThan(c, vec3(0.999)))) return 1.0;
  float th = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); vec2 r = vec2(cos(th), sin(th)) * kSunPx * 1.8, t = vec2(-r.y, r.x); return (kCmp(c.xy + r, c.z) + kCmp(c.xy - r, c.z) + kCmp(c.xy + t, c.z) + kCmp(c.xy - t, c.z)) * 0.25;
}
vec3 kLight(vec3 P, vec3 N, vec3 G, float e, int r, out vec3 to, out float key) {
  vec3 L = twLamps(P, N, to); float nl = max(dot(N, KDIR), 0.0); key = nl > 0.0 && dot(G, KDIR) > -0.05 && r != 2 ? kShade(P, G) : 0.0; float ao = clamp(0.26 + e * 1.35, 0.0, 1.0);
  return L * mix(0.5, 1.0, ao) + kAmb(N, r, kFloor(P.z)) * (0.35 + 0.65 * ao) + KEY * key * nl;
}
vec3 kHaze(vec3 c, vec3 P) { vec3 v = P - cameraPosition; float d = length(v), s = max(0.0, dot(v / max(d, 1e-3), KDIR)); float k = 1.0 - exp(-max(0.0, d - 2.0) * 0.017); return mix(c, vec3(0.030, 0.040, 0.056) + vec3(0.20, 0.25, 0.30) * (0.35 * pow(s, 3.0)), k); }
vec3 kShine(vec3 N, vec3 V, vec3 P, float key, float p) { vec3 R = reflect(-V, N); return KEY * key * pow(max(0.0, dot(R, KDIR)), p) + texture(hVolC, hUVW(P + R * 0.7)).rgb * 0.09; }
`;

export const SKY_GLSL = /* glsl */`
float kRidge(float a, float s, float n) { return kDetL(vec2(a * s, n)) * 0.7 + kDetL(vec2(a * s * 3.1, n + 0.31)) * 0.3; }
vec3 kSky(vec3 d) {
  float y = max(d.y, 0.0), a = atan(d.z, d.x) / 6.28318, s = max(dot(d, KDIR), 0.0); vec2 q = d.xz / (0.22 + y);
  vec3 c = mix(vec3(0.075, 0.098, 0.120), vec3(0.010, 0.016, 0.034), pow(y, 0.45)); c += vec3(0.30, 0.095, 0.030) * exp(-y * 9.0) * smoothstep(-0.2, 1.0, dot(normalize(d.xz + 1e-4), vec2(0.80, 0.60)));
  c += twStars(q * 1.7, 9.0) * smoothstep(0.10, 0.45, y) * vec3(0.8, 0.95, 1.1);
  // the moon has been hit by something, a long time ago
  { vec3 X = normalize(cross(vec3(0.0, 1.0, 0.0), KDIR)), Y = cross(KDIR, X); vec2 m = vec2(dot(d, X), dot(d, Y)) / 0.125; float r = dot(d, KDIR) > 0.0 ? length(m) : 99.0; c += vec3(0.24, 0.33, 0.42) * (exp(-max(0.0, r - 0.9) * 1.1) * 0.75 + 0.30 * exp(-r * 0.25)) * step(r, 60.0);
    if (r < 1.7) { float ch = kDetL(m * 0.21 + 0.3), n = kDetL(m * 0.55); float crack = abs(m.x * 0.80 + m.y * 0.45 - 0.42 + 0.16 * (n - 0.5) + 0.10 * sin(m.y * 7.0)); float side = step(0.42, m.x * 0.80 + m.y * 0.45 + 0.16 * (n - 0.5)); vec2 k = m - side * vec2(0.13, 0.07); float on = kDisc(length(k) - 1.0, 0.012) * smoothstep(0.030, 0.050, crack); c = mix(c, vec3(1.05, 1.22, 1.32) * (0.50 + 0.72 * ch) * (0.72 + 0.4 * n) * (1.0 - 0.35 * dot(k, k) * 0.5), on); } }
  // torn cloud, driven hard
  float w1 = kDetL(q * vec2(0.09, 0.15) + vec2(twTime * 0.010, twTime * 0.004)), w2 = kDetL(q * vec2(0.27, 0.40) + vec2(twTime * 0.017, 0.0)); float cl = smoothstep(0.46, 0.74, w1 * 0.68 + w2 * 0.34) * smoothstep(0.02, 0.16, y);
  c = mix(c, mix(vec3(0.016, 0.022, 0.032), vec3(0.15, 0.19, 0.23), 0.15 + 0.85 * pow(s, 3.0)) + vec3(0.42, 0.52, 0.60) * pow(s, 10.0) * (1.0 - w2), cl * 0.88);
  // hills behind hills; on some of them somebody keeps a fire; other towers that were given up
  for (int i = 0; i < 3; i++) { float fi = float(i), n = 0.13 + 0.27 * fi, h = (0.105 - 0.040 * fi) * (0.45 + 1.1 * kRidge(a, 2.0 + 2.0 * fi, n)) - 0.025 - 0.030 * fi; float ta = a * (17.0 + 6.0 * fi), ti = floor(ta), tf = fract(ta) - 0.5, tr = twH(vec2(ti, 5.0 + fi));
    if (tr > 0.72) { float wd = 0.10 + 0.10 * fract(tr * 13.0), tall = 0.050 + 0.10 * fract(tr * 7.0), br = 0.018 * kDetL(vec2(a * 90.0, n)); if (abs(tf) < wd) h = max(h, h + tall - br * 2.0 - 0.035 * step(0.4, fract(tr * 29.0)) * step(0.0, tf)); if (abs(tf + wd + 0.03) < 0.035) h = max(h, h + tall * 0.55); }
    vec3 hc = mix(vec3(0.040, 0.054, 0.068), vec3(0.012, 0.016, 0.022), fi * 0.5) + vec3(0.10, 0.13, 0.155) * pow(s, 4.0) * (1.0 - 0.3 * fi); float in_ = smoothstep(0.0025, -0.0025, d.y - h); c = mix(c, hc, in_);
    float fa = a * (23.0 + 9.0 * fi), fj = floor(fa); if (twH(vec2(fj, 31.0 + fi)) > 0.66) { vec2 z = vec2((fract(fa) - 0.5) / (23.0 + 9.0 * fi) * 6.283, d.y - (h - 0.016 - 0.012 * fi)); float fl = 0.75 + 0.25 * sin(twTime * (5.0 + fi) + fj) * sin(twTime * 3.1 + fj * 2.0), R = length(z * vec2(1.0, 0.75)); c += (vec3(2.6, 1.05, 0.26) * smoothstep(0.0055, 0.0015, R) + vec3(0.55, 0.17, 0.035) * exp(-R * 85.0)) * fl; float sm = abs(z.x + 0.25 * z.y + 0.006 * sin(z.y * 60.0 - twTime)); c += vec3(0.05, 0.025, 0.015) * smoothstep(0.012, 0.0, sm - z.y * 0.12) * smoothstep(0.0, 0.02, z.y) * smoothstep(0.16, 0.03, z.y); } }
  // down there it is only fog and what glows in it
  if (d.y < 0.0) { vec2 g = d.xz / (0.05 - d.y); float n = kDetL(g * 0.05 + twTime * 0.002) * 0.6 + kDetL(g * 0.16 - twTime * 0.003) * 0.4; vec3 low = mix(vec3(0.013, 0.018, 0.025), vec3(0.085, 0.108, 0.128), smoothstep(0.35, 0.85, n)) + vec3(0.22, 0.075, 0.02) * smoothstep(0.62, 0.90, kDetL(g * 0.028 + 0.4)); c = mix(c, low, smoothstep(-0.03, -0.12, d.y)); }
  return c;
}
`;

const SHELL = /* glsl */`
  float kind = -vUv.y; int r = kRoom(P + G * 0.12), fl = kFloor(P.z); bool flat_ = abs(G.y) > 0.8; vec2 p = flat_ ? P.xz : vec2(abs(G.x) > 0.6 ? P.z : P.x, P.y); vec3 U = abs(G.x) > 0.6 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0), W = flat_ ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0), c, glow = vec3(0.0);
  vec4 g1 = texture2D(twDet, p * 0.62), g2 = texture2D(twDet, p * 2.3 + 0.37); vec2 n = (g1.rg - 0.5) * 0.9 + (g2.rg - 0.5) * 0.7; float big = kDet(p * 0.13 + 0.2), wet = 0.0, L0 = dot(base, vec3(0.3333)), sat = max(base.r, max(base.g, base.b)) - min(base.r, min(base.g, base.b));
  if (L0 > 0.95) return vec3(2.3, 1.25, 0.42) * (0.85 + 0.15 * sin(twTime * 6.0 + P.x * 3.0));
  if (r == 2 && kind > 0.5 && !flat_) {                                           // the chamber somebody did finish: oak below, red damask above, not a thread out of place
    if (p.y < 0.95) { vec2 k = p / vec2(0.62, 0.95), z = (fract(k) - 0.5) * vec2(0.62, 0.95); float ed = min(0.31 - abs(z.x), 0.475 - abs(z.y)), pn = max(abs(z.x) - 0.225, abs(z.y) - 0.36), g = kDet(vec2(p.x * 3.0 + floor(k.x) * 0.3, p.y * 0.35)); c = mix(vec3(0.075, 0.038, 0.022), vec3(0.200, 0.105, 0.056), g) * (0.8 + 0.4 * g2.b); c *= 1.0 - 0.55 * kDisc(abs(pn) - 0.010, 0.005); n = n * 0.2 + normalize(z + 1e-4) * smoothstep(0.03, 0.0, abs(pn)) * 0.8; wet = 0.35; }
    else { vec2 k = p / vec2(0.44, 0.62); k.y += 0.5 * mod(floor(k.x), 2.0); vec2 z = (fract(k) - 0.5) * vec2(0.44, 0.62); float R = length(z * vec2(1.0, 0.72)), an = atan(z.x, z.y); float leaf = kDisc(R - 0.135 * (0.55 + 0.45 * abs(cos(an * 2.0))) , 0.006), ring = kDisc(abs(R - 0.175 - 0.012 * cos(an * 8.0)) - 0.007, 0.004), st = kDisc(abs(z.x + 0.05 * sin(p.y * 10.1)) - 0.006, 0.004); float on = max(max(leaf, ring), st * 0.7); c = mix(vec3(0.150, 0.020, 0.024), vec3(0.330, 0.060, 0.050), on) * (0.72 + 0.5 * g2.b); c = mix(c, vec3(0.46, 0.30, 0.10), kDisc(R - 0.028, 0.004)); n *= 0.3; }
    c = mix(c, vec3(0.42, 0.27, 0.10) * (0.7 + 0.5 * g2.b), kDisc(abs(p.y - 0.95) - 0.030, 0.004)); n *= 0.7;
  } else if (r == 2 && flat_ && G.y < 0.0) {                                       // its ceiling: oak coffers, a gilt boss in each
    vec2 z = (fract(p / 0.9) - 0.5) * 0.9; float ed = max(abs(z.x), abs(z.y)), g = kDet(vec2(p.x * 0.4, p.y * 3.0)); c = mix(vec3(0.060, 0.032, 0.019), vec3(0.150, 0.082, 0.045), g) * (ed > 0.36 ? 1.0 : 0.62) * (1.0 - 0.6 * kDisc(abs(ed - 0.36) - 0.012, 0.006)); c = mix(c, vec3(0.42, 0.27, 0.10), max(kDisc(length(z) - 0.045, 0.006), 0.7 * kDisc(abs(ed - 0.30) - 0.006, 0.004))); n = n * 0.2 + sign(z) * step(vec2(ed - 1e-4), abs(z)) * smoothstep(0.03, 0.0, abs(ed - 0.36)) * 0.8; wet = 0.25;
  } else if (vUv.y > 0.25 && sat < 0.22) {                                          // what holds it all up is bone, lashed where it crosses
    float run = abs(G.y) > 0.4 ? P.x + P.z : P.y, k = kDet(vec2(P.x * 1.9 + P.z * 1.9, P.y * 2.4)); c = mix(vec3(0.150, 0.130, 0.098), vec3(0.480, 0.435, 0.340), k * 0.65 + 0.35 * g2.b) * (0.75 + 0.35 * sin(run * 2.1) * sin(run * 2.1)); c = mix(c, vec3(0.055, 0.038, 0.026), smoothstep(0.62, 0.78, kDet(P.xz * 0.6 + P.y * 0.5)) * 0.75); wet = 0.12;
  } else if (kind < 0.5) {                                                        // iron that has rusted through, black oak
    float g = kDet(vec2(p.x * 1.1, p.y * 1.1)), l = kDet(p.x > p.y ? vec2(p.x * 0.6, p.y * 7.0) : vec2(p.x * 7.0, p.y * 0.6)); bool iron = vUv.y > 0.25 || sat > 0.30; c = iron ? mix(vec3(0.030, 0.026, 0.024), vec3(0.165, 0.070, 0.030), smoothstep(0.40, 0.70, g * 0.6 + g2.b * 0.4)) : mix(vec3(0.030, 0.024, 0.020), vec3(0.120, 0.086, 0.060), l) * (0.6 + 0.7 * g) * (0.75 + 0.7 * min(L0, 0.5)); n *= 1.1; wet = iron ? 0.25 : 0.0;
  } else if (kind > 6.5 && flat_ || kind > 6.5 && P.y > 2.4 && fl < 2) {          // ceilings: tree trunks split once and laid side by side, black with smoke
    float row = floor(p.y / 0.28), v = fract(p.y / 0.28) - 0.5, h = twH(vec2(row, 3.0 + float(fl))); float l = kDet(vec2(p.x * 0.22 + h * 5.0, p.y * 3.0)); c = mix(vec3(0.022, 0.018, 0.016), vec3(0.105, 0.078, 0.056), l) * (0.55 + 0.7 * h) * (1.0 - 0.75 * smoothstep(0.36, 0.5, abs(v))); n = n * 0.6 + vec2(0.0, v * 1.6); float sm = smoothstep(0.55, 0.8, big); c *= 1.0 - 0.4 * sm;
  } else {                                                                        // dressed stone: small courses where there was brick, great blocks where there was concrete
    bool brick = kind > 2.5 && kind < 3.5; float sc = brick ? 1.05 : 0.66; float seam, d, id; vec4 a1, a2; vec3 Ns = G; c = twStone(twWallT, p * sc + (brick ? 0.0 : 1.7), vec2(4.6, 4.2), U, W, Ns, seam, d, a1, a2, id); float lu = dot(c, vec3(0.333)); c = mix(vec3(lu), c, 0.40) * (brick ? vec3(0.92, 0.96, 1.04) : vec3(1.18, 1.17, 1.16)); N = Ns; n = vec2(0.0);
    float run = smoothstep(0.52, 0.74, kDet(vec2(p.x * 0.55, p.y * 0.055)) * 0.75 + 0.25 * g1.b); if (!flat_) { c *= 1.0 - 0.58 * run; wet = run * 0.5; } float fo = flat_ ? 9.0 : p.y; c = mix(c, vec3(0.040, 0.050, 0.030) * (0.6 + 0.8 * g2.b), smoothstep(0.55, 0.05, fo + 0.5 * (big - 0.5)) * smoothstep(0.35, 0.65, g1.b) * 0.8); c = mix(c, vec3(0.27, 0.29, 0.31), smoothstep(0.75, 0.95, G.y) * smoothstep(0.5, 0.75, g1.b) * 0.4);
  }
  if (dot(n, n) > 0.0) N = normalize(N + U * n.x + W * n.y); float key; vec3 E = kLight(P, N, G, e, r, to, key); if (!flat_ && r < 2) E *= 0.70 + 0.30 * smoothstep(0.0, 0.4, P.y);
  return kHaze(c * E + kShine(N, V, P, key, 18.0) * wet * 0.22 + glow, P);
`;
const GROUND = /* glsl */`
  int r = kRoom(P), fl = kFloor(P.z); vec2 p = P.xz; vec4 g1 = texture2D(twDet, p * 0.62), g2 = texture2D(twDet, p * 2.3 + 0.37); vec3 c; N = G; float shine = 0.0, key; vec2 n = vec2(0.0);
  if (r == 2) { float L0 = dot(base, vec3(0.333)); c = base * vec3(0.46, 0.33, 0.28) * (0.7 + 0.5 * g2.b); if (p.y < -1.3) c = mix(vec3(0.075, 0.020, 0.024), vec3(0.170, 0.045, 0.042), g2.b); n = (g2.rg - 0.5) * 0.4; shine = p.y > -1.3 && base.r > base.b * 1.8 ? 0.30 : 0.0; }
  else {
    float seam, d, id; vec4 a1, a2; vec3 Ns = G; c = twStone(twFloorT, p * (fl == 0 ? 0.80 : fl == 1 ? 0.95 : 0.62) + float(fl) * 1.3, vec2(4.6), vec3(1.0, 0.0, 0.0), vec3(0.0, 0.0, 1.0), Ns, seam, d, a1, a2, id); float lu = dot(c, vec3(0.333)); c = mix(vec3(lu), c, 0.45) * (fl == 0 ? vec3(0.86, 0.88, 0.92) : fl == 1 ? vec3(1.02, 0.98, 0.94) : vec3(1.04, 1.10, 1.18)); N = Ns;
    float br = kDet(p * 0.21 + 0.6) * 0.65 + kDet(p * 0.8) * 0.35; vec3 so = fl == 0 ? vec3(0.060, 0.046, 0.034) : fl == 1 ? vec3(0.085, 0.070, 0.052) : vec3(0.050, 0.058, 0.050); float m = smoothstep(0.52, 0.66, br + 0.10 * seam); c = mix(c, so * (0.8 + 0.9 * g2.b) + 0.012, m * 0.62); N = normalize(mix(N, G + vec3(g2.r - 0.5, 0.0, g2.g - 0.5) * 0.9, m));
    // rain stands where the stones have sunk
    float w = smoothstep(0.575, 0.625, kDet(p * 0.13 + 0.31) * 0.72 + kDet(p * 0.47) * 0.28 + (fl == 2 ? 0.035 : fl == 1 ? -0.05 : 0.0)); c *= 1.0 - 0.55 * w; N = normalize(mix(N, G + vec3(sin(p.x * 21.0 + twTime * 1.7), 0.0, cos(p.y * 19.0 - twTime * 1.4)) * 0.008, w)); shine = w;
    // straw and splinters of bone trodden into the joints
    vec2 k = p * 7.0, kd = floor(k), z = fract(k) - 0.5; float ka = twH(kd) * 6.28; z = mat2(cos(ka), sin(ka), -sin(ka), cos(ka)) * z; c = mix(c, vec3(0.30, 0.27, 0.20) * (0.5 + 0.6 * g2.b), step(0.90, twH(kd + 3.0)) * kDisc(max(abs(z.y) - 0.045, abs(z.x) - 0.34), 0.03) * (1.0 - w)); }
  vec3 E = kLight(P, N, G, e, r, to, key), o = c * E; if (shine > 0.0) { vec3 R = reflect(-V, N); float fr = 0.04 + 0.96 * pow(1.0 - max(0.0, dot(G, V)), 4.0); o += (texture(hVolC, hUVW(P + R * 1.1)).rgb * 0.45 + mix(vec3(0.055, 0.070, 0.085), vec3(0.018, 0.026, 0.042), max(0.0, R.y)) + KEY * key * pow(max(0.0, dot(R, KDIR)), 40.0) * 1.3) * fr * shine; }
  return kHaze(o, P);
`;

export const SITE_GLSL = HELP + cut('vec3 twStars', '// sky seen through') + cut('float twEven', 'vec3 twMagic(') + /* glsl */`
vec3 twMagic(vec3 light, vec3 base, vec3 P, vec3 N, vec3 G) {
  vec3 V = normalize(cameraPosition - P), to; float e = twEven(light, base);
#ifdef TW_FLORA
  float md = vK.x, ph = fract(md), g = clamp(1.0 - vColor.a, 0.0, 1.0), rim = pow(max(0.0, 1.0 - abs(dot(N, V))), 3.0), ao = min(1.0, 0.30 + e * 1.25), key; int r = kRoom(P);
${cut('  if (md >= 5.0', '  vec3 b = base; float grain')}
  if (md >= 3.0 && md < 4.0) { float h = clamp(vK.w, 0.0, 1.0); return mix(mix(vec3(0.9, 0.26, 0.05), vec3(1.75, 0.80, 0.17), smoothstep(0.0, 0.3, h)), vec3(1.5, 0.27, 0.03), smoothstep(0.35, 1.0, h)); }
  vec3 b = base; float grain = 0.3, moss = 0.0; if (md < 1.0) { moss = step(2.0, vK.y); grain = vK.y - 2.0 * moss; }
  vec3 A = abs(N); vec2 q = A.y > max(A.x, A.z) ? P.xz : A.x > A.z ? P.zy : P.xy; vec4 g1 = texture2D(twDet, q * 1.15), g2 = texture2D(twDet, q * 3.9 + 0.2);
  b *= mix(1.0, (0.42 + 1.08 * g1.b) * (0.66 + 0.62 * g2.b), grain); vec2 s = ((g1.rg - 0.5) * 1.1 + (g2.rg - 0.5) * 1.2) * grain; vec3 G0 = N; N = normalize(N + (A.y > max(A.x, A.z) ? vec3(s.x, 0.0, s.y) : A.x > A.z ? vec3(0.0, s.y, s.x) : vec3(s.x, s.y, 0.0)));
  b *= 1.0 - 0.45 * smoothstep(0.55, 0.78, kDet(q * 0.7 + 0.13)) * step(0.45, grain);
  float pulse = 0.86 + 0.14 * sin(twTime * 1.7 + P.x * 3.0 + P.z * 2.0); vec3 E = kLight(P, N, G0, e, r, to, key), o = b * E * (1.0 - 0.6 * g);
#ifdef TW_SAP
  o += kShine(N, V, P, key, 34.0) * 0.55 + (0.04 + 0.96 * rim) * (r == 0 ? vec3(0.075, 0.095, 0.115) : vec3(0.09, 0.07, 0.055)) * ao;
#else
  o += rim * ao * (E * 0.10 + vec3(0.020, 0.027, 0.034));
#endif
  return kHaze(o + (pow(max(base, 0.0), vec3(1.5)) * 1.6 + 0.05 * base * g) * g * pulse, P);
#else
#ifdef TW_PLAIN
  { float key; int r = kRoom(P); vec3 E = kLight(P, N, G, e, r, to, key); return base * (E * 0.85 + kAmb(N, r, kFloor(P.z)) * 0.7) + pow(max(0.0, 1.0 - abs(dot(N, V))), 3.0) * (E * 0.14 + vec3(0.075, 0.100, 0.125)); }
#else
${cut('#ifdef TW_SPIRIT', '  float seam, d, id;')}
#ifdef SIT_SHELL
${SHELL}
#else
#ifdef SIT_GROUND
${GROUND}
#else
  { int r = kRoom(P + G * 0.05); vec3 A = abs(G); vec2 q = A.y > max(A.x, A.z) ? P.xz : A.x > A.z ? P.zy : P.xy; vec4 g1 = texture2D(twDet, q * 0.8), g2 = texture2D(twDet, q * 3.0); vec3 c; float key;
#ifdef SIT_NET
    c = vec3(0.035, 0.028, 0.022);
#else
#ifdef SIT_SIGN
    c = mix(vec3(0.17, 0.125, 0.080), vec3(0.34, 0.265, 0.180), g1.b) * (0.6 + 0.6 * g2.b); { vec2 z = fract(q * 9.0) - 0.5; vec2 id = floor(q * 9.0); float h = twH(id), an = floor(h * 4.0) * 0.785; z = mat2(cos(an), sin(an), -sin(an), cos(an)) * z; float ru = min(max(abs(z.x) - 0.035, abs(z.y) - 0.36), max(abs(z.y - 0.16 * h) - 0.035, abs(z.x) - 0.24)); c = mix(c, vec3(0.045, 0.012, 0.010), kDisc(ru, 0.03) * step(0.25, h)); }
#else
    c = mix(vec3(dot(base, vec3(0.3, 0.58, 0.12))), base, 0.45) * vec3(0.50, 0.53, 0.54) * (0.55 + 0.75 * g1.b) * (0.7 + 0.5 * g2.b); N = normalize(N + (vec3(g2.r, g2.g, 0.5) - 0.5) * 0.5);
#endif
#endif
    vec3 E = kLight(P, N, G, e, r, to, key); return kHaze(c * E, P);
  }
#endif
#endif
#endif
#endif
#endif
}
`;
