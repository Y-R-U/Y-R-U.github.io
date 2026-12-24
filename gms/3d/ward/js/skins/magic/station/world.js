// The magical station's light and surfaces, in place of the ward's WORLD_GLSL. STN_* says which part of the building a material belongs to.
// Rooms: 0 yard 1 lobby 2 office 3 corridor 4 interview 5 cell1 6 cell2
import { WORLD_GLSL } from '../world.js';
const cut = (a, b) => { const i = WORLD_GLSL.indexOf(a), j = WORLD_GLSL.indexOf(b, i + 1); if (i < 0 || j < 0) throw new Error('magic station: the ward shader no longer has ' + (i < 0 ? a : b)); return WORLD_GLSL.slice(i, j); };
const f = n => n.toFixed(3);
export const BOX = { min: [-6.8, 0, -11.0], size: [13.6, 4.4, 22.0] }, MOON_AT = [0.80, 0.40, 0.36];

const HELP = /* glsl */`
uniform highp sampler3D hVolC, hVolD; uniform sampler2D twDet, twWallT, twFloorT;
vec3 hUVW(vec3 p) { return (p - vec3(${BOX.min.map(f).join(', ')})) / vec3(${BOX.size.map(f).join(', ')}); }
#define twVolC hVolC
#define twUVW hUVW
int hRoom(vec2 p) { return p.y < -2.72 || p.y > 10.62 || abs(p.x) > 6.32 ? 0 : p.y > 5.42 ? 1 : p.x > 2.58 ? (p.y > 2.52 ? 5 : p.y > -0.38 ? 6 : 3) : p.y > 0.52 ? (p.x < 0.68 ? 2 : 3) : p.x < 0.68 ? 4 : 3; }
vec3 twLamps(vec3 P, vec3 N, out vec3 to) { vec3 q = hUVW(P + N * 0.15); vec3 c = texture(hVolC, q).rgb; to = texture(hVolD, q).xyz; return c * 0.80 * max(0.10, 0.50 + 0.92 * dot(N, to)) * (0.97 + 0.03 * sin(twTime * 7.0 + P.x * 2.0) * sin(twTime * 4.3 + P.z)); }
vec3 hAmb(vec3 N, int r) { float h = N.y * 0.5 + 0.5; return r == 0 || r > 4 ? mix(vec3(0.125, 0.150, 0.260), vec3(0.300, 0.370, 0.600), h) : r == 3 ? mix(vec3(0.090, 0.095, 0.170), vec3(0.140, 0.150, 0.260), h) : r == 4 ? mix(vec3(0.150, 0.070, 0.075), vec3(0.160, 0.100, 0.115), h) : mix(vec3(0.150, 0.110, 0.095), vec3(0.150, 0.140, 0.190), h); }
vec3 twAmb(vec3 N) { return hAmb(N, hRoom(vTw.xz)); }
const vec3 MOONDIR = vec3(0.830, 0.415, 0.373);
vec3 hLight(vec3 P, vec3 N, float e, int r, out vec3 to) {
  vec3 L = twLamps(P, N, to); float ao = clamp(0.22 + e * 1.4, 0.0, 1.0); bool open = r == 0 || r > 4;
  return L * mix(0.45, 1.0, ao) + hAmb(N, r) * (open ? 0.45 + 0.55 * ao : 0.25 + 0.75 * ao) + (open ? vec3(1.05, 0.80, 0.56) * max(0.0, dot(N, MOONDIR) * 0.75 + 0.25) * 0.55 * (0.5 + 0.5 * ao) : vec3(0.0));
}
float hDet(vec2 q) { return texture2D(twDet, q).b; }
float hDisc(float r, float a) { return smoothstep(a, -a, r); }
// a hand that never learnt to write smaller
float hScript(vec2 p, float s) { p /= s; float row = floor(p.y), y = fract(p.y) - 0.5, w = p.x * 7.0 + row * 3.7, gap = step(0.24, twH(vec2(floor(p.x * 1.6 + row * 0.37), row))) * step(0.10, twH(vec2(row, 8.0))); float k = 0.16 * sin(w) * (0.5 + twH(vec2(floor(w / 6.2832), row))) + 0.05 * sin(w * 2.7); return hDisc(abs(y - k) - 0.055, 0.05) * gap; }
// rows of ledgers. n = bend of the normal
vec3 hBooks(vec2 p, float row, out vec2 n, out float gold) {
  float y = p.y / row, r = floor(y), v = fract(y), x = p.x / 0.074 + r * 3.3, id = floor(x), u = fract(x); float h = twH(vec2(id, r)); float top = 0.70 + 0.20 * twH(vec2(id, r + 9.0));
  vec3 c = h < 0.30 ? vec3(0.060, 0.085, 0.210) : h < 0.50 ? vec3(0.330, 0.045, 0.045) : h < 0.68 ? vec3(0.420, 0.320, 0.190) : h < 0.84 ? vec3(0.075, 0.150, 0.190) : vec3(0.200, 0.085, 0.140);
  n = vec2((u - 0.5) * 1.5, 0.0); c *= 0.72 + 0.5 * hDet(p * vec2(3.0, 1.4)); c *= 1.0 - 0.75 * smoothstep(0.38, 0.5, abs(u - 0.5)); gold = max(hDisc(abs(v - 0.20) - 0.016, 0.012), hDisc(abs(v - top + 0.11) - 0.016, 0.012)) + step(0.6, h) * hDisc(length(vec2((u - 0.5) * 0.074, (v - 0.44) * row)) - 0.013, 0.003); gold *= step(v, top); c = mix(c, vec3(0.62, 0.42, 0.13), clamp(gold, 0.0, 1.0));
  if (v > top) { c = vec3(0.022, 0.020, 0.040); n = vec2(0.0); } if (v > 0.93 || v < 0.035) { c = mix(vec3(0.130, 0.070, 0.045), vec3(0.250, 0.145, 0.085), hDet(vec2(p.x * 0.6, p.y * 4.0))); n = vec2(0.0, 0.3); gold = 0.0; } return c;
}
`;

export const SKY_GLSL = /* glsl */`
vec3 hMoonLook(vec3 d, vec3 at, float size, out vec2 m, out float r) { vec3 X = normalize(cross(vec3(0.0, 1.0, 0.0), at)), Y = cross(at, X); m = vec2(dot(d, X), dot(d, Y)) / size; r = dot(d, at) > 0.0 ? length(m) : 99.0; return X; }
vec3 hSky(vec3 d) {
  float y = max(d.y, 0.0), a = atan(d.z, d.x) / 6.28318; vec2 q = d.xz / (0.34 + y), m; float r;
  vec3 c = mix(vec3(0.075, 0.098, 0.245), vec3(0.010, 0.015, 0.070), pow(y, 0.50)); c += vec3(0.62, 0.24, 0.13) * exp(-y * 5.5) * smoothstep(-0.3, 1.0, dot(d, normalize(vec3(0.80, 0.0, 0.36)))) * 0.42;
  float b = dot(d, normalize(vec3(-0.35, 0.62, 0.70))), band = exp(-b * b * 11.0), dust = hDet(q * 0.21) * 0.6 + hDet(q * 0.55 + 0.4) * 0.4; c += band * dust * dust * vec3(0.34, 0.32, 0.78) * 0.62;
  c += (twStars(q * 2.1, 5.0) + twStars(q * 2.4 + 7.7, 14.0) * 0.8) * smoothstep(0.04, 0.30, y) * 1.2;
  // the moon is a wax seal, pressed on while still warm
  hMoonLook(d, normalize(vec3(${MOON_AT.map(f).join(', ')})), 0.17, m, r); if (r < 6.0) {
    float an = atan(m.y, m.x), ed = 1.0 + 0.045 * sin(an * 5.0 + 1.0) + 0.035 * sin(an * 9.0) + 0.02 * sin(an * 17.0), on = hDisc(r - ed, 0.014), ring = smoothstep(0.05, 0.0, abs(r - 0.76)); vec3 k = mix(vec3(0.62, 0.115, 0.050), vec3(1.05, 0.30, 0.095), smoothstep(-0.9, 0.9, m.y * 0.8 - m.x * 0.5) * 0.8 + 0.3 * hDet(m * 0.3)); k *= 0.82 + 0.35 * ring;
    float cr = 9.0; for (int i = 0; i < 5; i++) { float w = (float(i) - 2.0) * 0.46 + 1.5708; vec2 t = vec2(cos(w), sin(w)); float al = dot(m - vec2(0.0, -0.16), t), ac = abs(dot(m - vec2(0.0, -0.16), vec2(-t.y, t.x))); cr = min(cr, max(ac - 0.085 * (1.0 - al / 0.62), max(-al, al - 0.62))); } cr = min(cr, max(abs(m.y + 0.20) - 0.07, abs(m.x) - 0.36)); cr = min(cr, max(abs(m.y + 0.36) - 0.035, abs(m.x) - 0.36));
    k = mix(k, k * vec3(0.55, 0.36, 0.30), hDisc(cr, 0.02)); k += smoothstep(0.045, 0.0, abs(cr)) * step(r, 0.7) * vec3(0.45, 0.24, 0.10); c += (vec3(0.34, 0.12, 0.06) * exp(-max(0.0, r - 0.9) * 1.5) + vec3(0.07, 0.05, 0.08) * exp(-r * 0.45)) * smoothstep(6.0, 2.0, r); c = mix(c, k, on); }
  hMoonLook(d, normalize(vec3(-0.62, 0.42, -0.55)), 0.075, m, r); if (r < 6.0) { c += vec3(0.10, 0.14, 0.26) * exp(-r * 0.8) * smoothstep(6.0, 2.0, r); c = mix(c, vec3(0.85, 1.0, 1.5), hDisc(r - 1.0, 0.03) * smoothstep(-0.03, 0.03, length(m - vec2(0.42, 0.22)) - 0.86)); }
  // it never rains here: it posts
  for (int i = 0; i < 4; i++) { float fi = float(i), T0 = twTime * (0.16 + 0.03 * fi) + fi * 0.37, sh = fract(T0), sa = floor(T0) + fi * 17.0; vec2 s0 = vec2(twH(vec2(sa, 1.0)) * 2.6 - 1.3, twH(vec2(sa, 2.0)) * 2.4 - 1.2), sd = normalize(vec2(0.75, 0.5 + 0.2 * fi)), sp = q - s0 - sd * sh * 3.6; float al = dot(sp, sd); c += smoothstep(0.0, 0.05, sh) * step(sh, 0.34) * smoothstep(0.014, 0.0, abs(dot(sp, vec2(-sd.y, sd.x)))) * smoothstep(-0.7, 0.0, al) * step(al, 0.0) * vec3(1.5, 1.05, 0.55); }
  // pages adrift on the way to be signed
  vec2 u = vec2(a * 20.0 + twTime * 0.012, d.y * 12.0), ui = floor(u); vec2 uz = fract(u) - 0.5 - 0.22 * (vec2(twH(ui), twH(ui + 7.0)) - 0.5); float ua = twH(ui + 3.0) * 6.28 + 0.3 * sin(twTime * 0.4 + ui.x); uz = mat2(cos(ua), sin(ua), -sin(ua), cos(ua)) * uz; float pg = max(abs(uz.x) - 0.10, abs(uz.y) - 0.14 * (0.5 + 0.5 * abs(sin(twTime * 0.3 + ui.x * 2.0)))); if (d.y > 0.09 && d.y < 0.62) c = mix(c, vec3(0.62, 0.55, 0.46) * (0.75 + 0.4 * uz.y), hDisc(pg, 0.012) * step(0.80, twH(ui + 11.0)));
  // the cloud ocean, with towers of files standing out of it
  float tw = fract(a * 34.0), ti = floor(a * 34.0), th = twH(vec2(ti, 3.0)), hi = step(0.62, th) * (0.05 + 0.13 * fract(th * 7.0)) * step(abs(tw - 0.5), 0.17), roof = step(0.62, th) * max(0.0, 0.05 - abs(tw - 0.5) * 0.22), H = hi > 0.0 ? hi + roof : 0.0;
  if (d.y < H) { c = mix(vec3(0.120, 0.120, 0.250), vec3(0.055, 0.060, 0.160), clamp(d.y / 0.16, 0.0, 1.0)); vec2 w = vec2(tw * 14.0, d.y * 85.0); if (d.y < hi) c += vec3(1.5, 0.80, 0.24) * step(0.66, twH(floor(w) + ti)) * step(0.25, fract(w.x)) * step(fract(w.x), 0.75) * step(0.3, fract(w.y)); }
  float s1 = 0.035 + 0.075 * (textureLod(twDet, vec2(a * 2.0 + twTime * 0.0010, 0.3), 0.0).b - 0.2), s2 = -0.015 + 0.075 * (textureLod(twDet, vec2(a * 3.0 - twTime * 0.0016, 0.7), 0.0).b - 0.2); float glow = pow(max(0.0, dot(d, normalize(vec3(${MOON_AT.map(f).join(', ')})))), 3.0);
  c = mix(c, mix(vec3(0.080, 0.095, 0.230), vec3(0.200, 0.205, 0.380), smoothstep(-0.05, 0.0, d.y - s1)) + vec3(0.62, 0.28, 0.12) * glow * 0.7, smoothstep(0.006, -0.006, d.y - s1)); c = mix(c, mix(vec3(0.035, 0.045, 0.130), vec3(0.150, 0.160, 0.320), smoothstep(-0.07, 0.0, d.y - s2)) + vec3(0.50, 0.22, 0.10) * glow * 0.6, smoothstep(0.006, -0.006, d.y - s2));
  if (d.y < -0.04) { float n = hDet(d.xz / (0.3 - d.y) * 0.35 + twTime * 0.003); c = mix(c, mix(vec3(0.030, 0.040, 0.120), vec3(0.120, 0.130, 0.280), smoothstep(0.3, 0.9, n)), smoothstep(-0.04, -0.25, d.y)); }
  return c;
}
`;

const SHELL = /* glsl */`
  float kind = -vUv.y; int r = hRoom(P.xz + G.xz * 0.12); bool cell = r > 4, flat_ = abs(G.y) > 0.8; vec2 p = flat_ ? P.xz : vec2(abs(G.x) > 0.6 ? P.z : P.x, P.y); vec3 U = abs(G.x) > 0.6 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0), W = flat_ ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0), c, glow = vec3(0.0);
  vec4 g1 = texture2D(twDet, p * 0.62), g2 = texture2D(twDet, p * 2.3 + 0.37); vec2 n = (g1.rg - 0.5) * 0.9 + (g2.rg - 0.5) * 0.7; float big = hDet(p * 0.13 + 0.2);
  // a round tower room has no lid: from here up it is all weather
  float rim = 1.12 + 0.40 * step(0.42, fract(p.x / 0.62)); bool front = P.x < 2.75;
  if (r == 0 && P.y > 2.96 && kind < 0.5) return hSky(-V);
  bool win = kind < 0.5 && P.x > 5.9 && P.z > -0.3 && P.z < 5.34 && P.y > rim;
  if (win || cell && (flat_ && P.y > 2.6 || !front && P.y > rim || front && P.y > 2.52 || kind < 0.5 && P.y > 1.8 && !front)) return hSky(-V);
  if (kind < 0.5) {                                                               // joinery: old brass and ink-dark wood
    float L = dot(base, vec3(0.3333)); if (P.y > 2.78 && r > 0) return mix(vec3(0.030, 0.040, 0.115), vec3(0.070, 0.085, 0.200), g1.b) * hLight(P, vec3(0.0, -1.0, 0.0), 0.6, r, to); if (L > 1.05) return vec3(1.9, 1.15, 0.45); bool brass = L > 0.55 || r == 3 && P.x > 2.4 || cell;
    float g = hDet(vec2(p.x * 1.1 + p.y * 0.12, p.y * 1.1 + p.x * 0.12)), l = hDet(vec2(p.x * 6.0, p.y * 0.7)); c = brass ? mix(vec3(0.34, 0.20, 0.060), vec3(0.72, 0.48, 0.150), 0.3 + 0.5 * g) : mix(vec3(0.075, 0.055, 0.075), vec3(0.200, 0.120, 0.100), g) * (0.62 + 0.62 * l); n *= brass ? 0.4 : 1.2; if (brass) { vec3 R = reflect(-V, N); glow += texture(hVolC, hUVW(P + R * 0.6)).rgb * c * 0.8 * (0.3 + pow(1.0 - max(0.0, dot(N, V)), 2.0)); }
  } else if (cell) {                                                              // pale tower stone, worn smooth by leaning on it
    float seam, d, id; vec4 a1, a2; vec3 Ns = G; c = twStone(twWallT, p * 0.92, vec2(4.6, 4.2), U, W, Ns, seam, d, a1, a2, id); float l = dot(c, vec3(0.333)); c = mix(vec3(l), c, 0.25) * vec3(2.1, 2.0, 2.15) + vec3(0.03, 0.03, 0.05); N = Ns; n = vec2(0.0); float top = front ? 9.0 : rim - P.y; c = mix(c, vec3(0.60, 0.52, 0.40), hDisc(top - 0.055, 0.004) * 0.8); c *= 1.0 - 0.5 * hDisc(abs(top - 0.062) - 0.005, 0.004);
    float bd = abs(P.y - 0.93) - 0.055; c = mix(c, vec3(0.36, 0.040, 0.045) * (0.8 + 0.4 * g2.b), hDisc(bd, 0.004)); c = mix(c, vec3(0.72, 0.48, 0.15), hDisc(abs(bd + 0.012) - 0.004, 0.003));
  } else if (flat_) {                                                             // ceilings: the night, on vellum, drawn by somebody with a ruler
    c = mix(vec3(0.030, 0.040, 0.115), vec3(0.070, 0.085, 0.200), g1.b) * (0.75 + 0.4 * g2.b); vec2 k = p / 0.95, id = floor(k), A = id + 0.25 + 0.5 * vec2(twH(id), twH(id + 4.0)); float ln = 9.0, st = 9.0; for (int i = 0; i < 4; i++) { vec2 o = id + (i == 0 ? vec2(1, 0) : i == 1 ? vec2(0, 1) : i == 2 ? vec2(-1, 0) : vec2(0, -1)), B = o + 0.25 + 0.5 * vec2(twH(o), twH(o + 4.0)), ab = B - A; float t = clamp(dot(k - A, ab) / dot(ab, ab), 0.0, 1.0); if (twH(min(id, o) + (i % 2 == 0 ? 3.0 : 17.0)) > 0.4) ln = min(ln, length(k - A - ab * t)); st = min(st, length(k - B)); } st = min(st, length(k - A));
    glow = (hDisc(ln * 0.95 - 0.003, 0.003) * 0.25 + smoothstep(0.040, 0.004, st * 0.95) * 1.2) * vec3(1.25, 0.80, 0.30) * (0.7 + 0.3 * sin(twTime * 0.8 + p.x * 2.0));
  } else if (r == 0) {                                                            // outside: the walls are what was filed
    vec2 bn; float gold; c = hBooks(vec2(p.x * 0.62, p.y + 0.2), 0.52, bn, gold) * 1.25; n = n * 0.4 + bn; float m = smoothstep(0.55, 0.75, hDet(p * 0.35) * 0.7 + 0.3 * g2.b); c = mix(c, vec3(0.20, 0.21, 0.30), m * 0.35);
  } else if (r == 1) {                                                            // front hall: ledgers below, one endless letter above
    if (p.y < 1.08) { vec2 bn; float gold; c = hBooks(p, 0.36, bn, gold); n = n * 0.3 + bn; }
    else { c = mix(vec3(0.62, 0.47, 0.30), vec3(0.80, 0.66, 0.46), big * 0.6 + 0.4 * g1.b) * (0.88 + 0.2 * g2.b); float pg = abs(fract(p.x / 1.24) - 0.5) * 1.24; c *= 1.0 - 0.45 * smoothstep(0.60, 0.62, pg); c = mix(c, vec3(0.085, 0.085, 0.190), hScript(vec2(p.x, p.y), 0.105) * step(pg, 0.50) * step(p.y, 2.55) * 0.62); vec2 k = vec2(p.x / 1.24, 0.0), id = floor(k); vec2 z = vec2((fract(k.x) - 0.5) * 1.24 - 0.34, p.y - 1.42); float an = atan(z.y, z.x), q = length(z) - 0.095 - 0.008 * sin(an * 7.0 + id.x); if (twH(id + 2.0) > 0.35) { c = mix(c, vec3(0.47, 0.040, 0.035) * (0.85 + 0.6 * smoothstep(0.012, 0.0, abs(q + 0.028))), hDisc(q, 0.003)); n = mix(n, z * 5.0, hDisc(q, 0.003) * 0.7); } n *= 0.4; }
    c = mix(c, vec3(0.42, 0.040, 0.040), hDisc(abs(p.y - 1.11) - 0.045, 0.003)); c = mix(c, vec3(0.72, 0.48, 0.15), hDisc(abs(abs(p.y - 1.11) - 0.040) - 0.005, 0.003));
  } else if (r == 2) {                                                            // office: drawers for everything, up to where nobody has been
    vec2 k = p / vec2(0.46, 0.29), id = floor(k), z = (fract(k) - 0.5) * vec2(0.46, 0.29); float h = twH(id), ed = min(0.23 - abs(z.x), 0.145 - abs(z.y)); c = mix(vec3(0.150, 0.075, 0.050), vec3(0.300, 0.165, 0.095), hDet(vec2(p.x * 0.7 + h * 3.0, p.y * 3.4))) * (0.75 + 0.5 * h); if (h > 0.93) c = mix(vec3(0.045, 0.065, 0.165), vec3(0.085, 0.115, 0.260), g2.b);
    c *= 1.0 - 0.8 * hDisc(abs(ed - 0.016) - 0.005, 0.004); n = n * 0.35 + vec2(sign(z.x), sign(z.y)) * smoothstep(0.034, 0.02, ed) * 0.5; float lb = max(abs(z.x) - 0.075, abs(z.y - 0.045) - 0.026); c = mix(c, vec3(0.72, 0.60, 0.42), hDisc(lb, 0.003)); c = mix(c, vec3(0.08, 0.07, 0.15), hDisc(abs(z.y - 0.045 - 0.006 * sin(z.x * 210.0 + h * 9.0)) - 0.0025, 0.002) * hDisc(abs(z.x) - 0.055, 0.004)); float kn = length(z - vec2(0.0, -0.045)) - 0.021; c = mix(c, vec3(0.75, 0.50, 0.16) * (0.7 + 0.6 * smoothstep(0.0, -0.02, kn)), hDisc(kn, 0.003)); c *= 1.0 - 0.35 * smoothstep(0.03, 0.0, kn) * step(0.0, kn);
    // some of them are looking
    if (twH(id + 31.0) > 0.90 && p.y > 0.6) { float bl = step(0.05, fract(twTime * 0.13 + h * 7.0)); vec2 e1 = vec2(abs(z.x) - 0.075, z.y + 0.045); float slit = hDisc(abs(z.y + 0.045) - 0.052, 0.004) * hDisc(abs(z.x) - 0.17, 0.006); c = mix(c, vec3(0.010, 0.008, 0.018), slit); glow = slit * hDisc(length(e1 * vec2(1.0, bl > 0.5 ? 1.0 : 9.0)) - 0.026, 0.006) * vec3(1.9, 1.15, 0.32); }
  } else if (r == 4) {                                                            // the talking room: red velvet, buttoned, so that whispers do not echo
    vec2 k = mat2(0.7071, 0.7071, -0.7071, 0.7071) * p / 0.27, z = fract(k) - 0.5; float b = length(z), sm = max(abs(z.x), abs(z.y)); vec2 z2 = mat2(0.7071, -0.7071, 0.7071, 0.7071) * z; c = mix(vec3(0.200, 0.018, 0.026), vec3(0.400, 0.045, 0.050), 1.0 - sm * 1.5) * (0.75 + 0.5 * g2.b); n = n * 0.3 + z2 * 1.7; vec2 o = abs(z) - 0.5; float bt = length(o) * 0.27 - 0.020; c = mix(c, vec3(0.75, 0.50, 0.16), hDisc(bt, 0.003)); if (p.y < 0.75) { vec2 bn; float gold; c = hBooks(p, 0.375, bn, gold); n = bn; } c = mix(c, vec3(0.72, 0.48, 0.15), hDisc(abs(p.y - 0.77) - 0.022, 0.003));
  } else {                                                                        // corridor: the well of the keep
    float seam, d, id; vec4 a1, a2; vec3 Ns = G; c = twStone(twWallT, p, vec2(4.6, 4.2), U, W, Ns, seam, d, a1, a2, id) * vec3(0.85, 1.02, 1.95); N = Ns; n = vec2(0.0); float an = p.x / 0.62, x = (fract(an) - 0.5) * 0.62, y = p.y - 1.32; if (abs(y) < 0.2 && twH(vec2(floor(an), 5.0)) > 0.4) { float tk = max(abs(x) - 0.15, abs(y) - 0.105); tk = max(tk, 0.035 - length(vec2(abs(x) - 0.155, y))); c = mix(c, vec3(0.76, 0.63, 0.44) * (0.85 + 0.25 * g2.b), hDisc(tk, 0.003)); float nm = hDisc(abs(length(vec2(abs(x) - 0.045, y)) - 0.030) - 0.006, 0.003); c = mix(c, vec3(0.45, 0.045, 0.040), nm); }      // tickets for a queue that left without you
    glow = smoothstep(0.55, 0.9, seam) * vec3(0.10, 0.14, 0.42) * (0.5 + 0.5 * sin(twTime * 0.7 + p.x + p.y * 2.0)) * 0.7;
  }
  if (dot(n, n) > 0.0) N = normalize(N + U * n.x + W * n.y);
  vec3 E = hLight(P, N, e, r, to); if (r != 0 && !flat_) E *= 0.72 + 0.28 * smoothstep(0.0, 0.35, P.y);
  return c * E + glow;
`;

const INDOOR = /* glsl */`
  int r = hRoom(P.xz); vec2 p = P.xz; vec4 g1 = texture2D(twDet, p * 0.62), g2 = texture2D(twDet, p * 2.3 + 0.37); vec3 c, glow = vec3(0.0); vec2 n = (g2.rg - 0.5) * 0.4; N = G; float shine = 0.0;
  if (r > 4) {                                                                    // the ring: straw mats round a sun, swept every morning
    vec2 q = p - vec2(4.42, r == 5 ? 3.97 : 1.07); float R = length(q), an = atan(q.y, q.x); vec2 t = p / vec2(0.88, 0.44); t.x += 0.5 * mod(floor(t.y), 2.0); vec2 id = floor(t), z = (fract(t) - 0.5) * vec2(0.88, 0.44); float h = twH(id), ed = min(0.44 - abs(z.x), 0.22 - abs(z.y)); float w = 0.5 + 0.5 * sin((p.y + 0.002 * sin(p.x * 40.0)) * 420.0) * smoothstep(0.006, 0.002, fwidth(p.y));
    c = mix(vec3(0.46, 0.34, 0.165), vec3(0.64, 0.50, 0.27), h * 0.5 + 0.5 * g1.b) * (0.78 + 0.26 * w); c = mix(c, vec3(0.055, 0.075, 0.190), hDisc(ed - 0.022, 0.003)); 
    float ring = hDisc(abs(R - 1.18) - 0.030, 0.004), in_ = hDisc(abs(R - 1.10) - 0.008, 0.004), ray = hDisc(abs(fract(an * 2.5465 ) - 0.5) - 0.5 * (1.0 - smoothstep(0.42, 0.74, R)), 0.05) * step(0.42, R) * step(R, 0.74); c = mix(c, vec3(0.40, 0.045, 0.045), max(ring, hDisc(R - 0.36, 0.004))); c = mix(c, vec3(0.74, 0.50, 0.17), max(in_, max(ray, hDisc(abs(R - 0.40) - 0.014, 0.004)))); 
    float cr = 9.0; for (int i = 0; i < 3; i++) { float x = (float(i) - 1.0) * 0.125; cr = min(cr, max(abs(q.x - x) * 1.0 - 0.055 * clamp((0.16 + q.y) / 0.26, 0.0, 1.0), abs(q.y) - 0.13)); } cr = min(cr, max(abs(q.x) - 0.18, abs(q.y - 0.11) - 0.035)); c = mix(c, vec3(0.78, 0.55, 0.20), hDisc(cr, 0.004)); shine = 0.12; }
  else if (r == 1) {                                                              // hall: marble, ink and vellum, with somebody's stamp on every other one
    vec2 t = p / 0.62, id = floor(t), z = (fract(t) - 0.5) * 0.62; float ch = mod(id.x + id.y, 2.0), h = twH(id), ed = 0.31 - max(abs(z.x), abs(z.y)), ve = smoothstep(0.05, 0.0, abs(hDet(p * 0.33 + h) - 0.5)); c = ch < 0.5 ? mix(vec3(0.030, 0.042, 0.125), vec3(0.075, 0.095, 0.230), g1.b) + ve * vec3(0.10, 0.10, 0.17) : mix(vec3(0.56, 0.45, 0.32), vec3(0.70, 0.60, 0.44), g1.b) - ve * 0.12; shine = 0.55; n *= 0.12;
    if (ch > 0.5 && h > 0.42) { float a0 = h * 40.0; vec2 y = mat2(cos(a0), sin(a0), -sin(a0), cos(a0)) * z; float q = length(y), s = max(hDisc(abs(q - 0.17) - 0.007, 0.004), hDisc(abs(q - 0.135) - 0.004, 0.003)); s = max(s, hDisc(max(abs(y.y) - 0.035, abs(y.x) - 0.19), 0.004)); s *= 1.0 - 0.9 * hScript(y + 0.012, 0.05) * step(abs(y.y), 0.028) * step(abs(y.x), 0.17); c = mix(c, vec3(0.45, 0.050, 0.045), s * (0.45 + 0.5 * g2.b)); } c = mix(c, vec3(0.62, 0.42, 0.14), smoothstep(0.009, 0.005, ed)); }
  else if (r == 2) {                                                              // office: a carpet of envelopes nobody has opened
    vec2 t = p / vec2(0.62, 0.42); t.x += 0.41 * twH(vec2(floor(t.y), 1.0)); vec2 id = floor(t), z = (fract(t) - 0.5) * vec2(0.62, 0.42); float h = twH(id), ed = min(0.31 - abs(z.x), 0.21 - abs(z.y)); c = h < 0.42 ? vec3(0.055, 0.075, 0.185) : h < 0.66 ? vec3(0.090, 0.110, 0.250) : h < 0.84 ? vec3(0.260, 0.045, 0.050) : vec3(0.420, 0.330, 0.215); c *= (0.60 + 0.65 * g2.b); vec3 li = c * 0.45 + vec3(0.13, 0.09, 0.045); float fl = abs(z.y - 0.21 + 0.24 * (1.0 - abs(z.x) / 0.31)); c = mix(c, li, hDisc(fl - 0.006, 0.004)); float se = length(z - vec2(0.0, -0.03)) - 0.040; c = mix(c, h > 0.66 && h < 0.84 ? vec3(0.66, 0.45, 0.15) : vec3(0.45, 0.045, 0.040), hDisc(se, 0.004)); c *= 1.0 - 0.55 * smoothstep(0.018, 0.0, ed); n = (g2.rg - 0.5) * 1.3; }
  else if (r == 4) { vec2 z = p - vec2(-1.4, -1.1); float R = max(abs(z.x) - 0.75, 0.0); R = length(vec2(R, z.y)); c = mix(vec3(0.130, 0.065, 0.050), vec3(0.260, 0.145, 0.085), hDet(vec2(p.x * 0.4, p.y * 3.0))) * (1.0 - 0.7 * smoothstep(0.045, 0.05, abs(fract(p.y / 0.11) - 0.5) * 0.11)); if (R < 1.05) { c = mix(vec3(0.045, 0.060, 0.170), vec3(0.090, 0.110, 0.260), g2.b); c = mix(c, vec3(0.62, 0.42, 0.15), max(hDisc(abs(R - 0.97) - 0.02, 0.004), hDisc(abs(R - 0.86 - 0.03 * sin(atan(z.y, z.x) * 22.0)) - 0.008, 0.004))); n = (g2.rg - 0.5) * 1.3; } shine = R < 1.05 ? 0.0 : 0.25; }
  else { float seam, d, id; vec4 a1, a2; c = twStone(twFloorT, p, vec2(4.6), vec3(1.0, 0.0, 0.0), vec3(0.0, 0.0, 1.0), N, seam, d, a1, a2, id) * vec3(0.95, 1.10, 1.95); float x = abs(p.x - 1.63); if (x < 0.42) { c = mix(vec3(0.240, 0.028, 0.035), vec3(0.400, 0.055, 0.055), g2.b); c = mix(c, vec3(0.70, 0.47, 0.16), hDisc(abs(x - 0.36) - 0.016, 0.003)); float a = abs(fract(p.y / 0.5) - 0.5) * 0.5, ch = abs(a - x * 0.9 + 0.02); c = mix(c, vec3(0.62, 0.42, 0.15), hDisc(ch - 0.008, 0.004) * step(x, 0.2)); N = G; n = (g2.rg - 0.5) * 1.1; } else { n = vec2(0.0); shine = 0.3; } }
  N = normalize(N + vec3(n.x, 0.0, n.y)); vec3 E = hLight(P, N, e, r, to); vec3 o = c * E; if (shine > 0.0) { vec3 R = reflect(-V, normalize(mix(G, N, 0.25))); float fr = pow(1.0 - max(0.0, dot(G, V)), 3.0); o += texture(hVolC, hUVW(P + R * 0.9)).rgb * (0.05 + 0.6 * fr) * shine; }
  return o + glow;
`;

const GROUND = /* glsl */`
  vec2 p = P.xz; vec4 g1 = texture2D(twDet, p * 0.62), g2 = texture2D(twDet, p * 2.3 + 0.37); N = G; vec3 c, glow = vec3(0.0);
  // a deck of old doors; ink runs in the joints
  vec2 t = p / vec2(0.88, 1.72); t.y += 0.5 * mod(floor(t.x), 2.0); vec2 id = floor(t), z = (fract(t) - 0.5) * vec2(0.88, 1.72); float h = twH(id), ed = min(0.44 - abs(z.x), 0.86 - abs(z.y)); vec3 wd = h < 0.35 ? vec3(0.115, 0.155, 0.290) : h < 0.55 ? vec3(0.300, 0.090, 0.080) : h < 0.8 ? vec3(0.330, 0.220, 0.140) : vec3(0.430, 0.360, 0.270); float gr = hDet(vec2(p.x * 3.4 + h, p.y * 0.34)); c = wd * (0.52 + 0.75 * gr) * (0.75 + 0.4 * g2.b);
  vec2 y = vec2(abs(z.x) - 0.20, abs(z.y) - 0.40); float pn = max(abs(y.x) - 0.125, abs(y.y) - 0.30); c *= 1.0 - 0.5 * hDisc(abs(pn) - 0.010, 0.005); vec2 b = normalize(y + 1e-4) * smoothstep(0.03, 0.0, abs(pn)); float kn = length(z - vec2(0.33, 0.0)) - 0.034; c = mix(c, vec3(0.72, 0.48, 0.15), hDisc(kn, 0.004)); float ink = smoothstep(0.022, 0.010, ed); c = mix(c, vec3(0.010, 0.014, 0.050), ink); glow = ink * vec3(0.06, 0.12, 0.45) * smoothstep(0.55, 0.85, hDet(p * 0.2 + twTime * 0.006)) * 1.8;
  vec2 q = p - vec2(2.6, -8.2); float R = length(q), an = atan(q.y, q.x), ring = max(hDisc(abs(R - 1.5) - 0.030, 0.005), hDisc(abs(R - 1.36) - 0.010, 0.005)); float tk = hDisc(abs(R - 1.43) - 0.05, 0.005) * step(abs(fract(an * 5.7296) - 0.5), 0.10); c = mix(c, vec3(0.75, 0.52, 0.18), max(ring, tk) * (0.6 + 0.4 * g2.b)); glow += max(ring, tk) * vec3(0.55, 0.30, 0.08) * (0.35 + 0.15 * sin(twTime + an * 3.0));
  float wet = 0.25 + 0.5 * smoothstep(0.45, 0.7, hDet(p * 0.22)); N = normalize(N + vec3(g2.r - 0.5 + b.x * 0.5, 0.0, g2.g - 0.5 + b.y * 0.5) * 0.8); vec3 E = hLight(P, N, e, 0, to), Rf = reflect(-V, normalize(mix(G, N, 0.15))); float fr = pow(1.0 - max(0.0, dot(G, V)), 4.0); return c * E + glow + (mix(vec3(0.075, 0.095, 0.220), vec3(0.030, 0.040, 0.120), max(0.0, Rf.y)) + pow(max(0.0, dot(Rf, MOONDIR)), 24.0) * vec3(1.4, 0.7, 0.30)) * (0.10 + 0.75 * fr) * wet;
`;

export const STATION_GLSL = HELP + cut('vec3 twStars', '// sky seen through') + SKY_GLSL + cut('float twEven', 'vec3 twMagic(') + /* glsl */`
vec3 twMagic(vec3 light, vec3 base, vec3 P, vec3 N, vec3 G) {
  vec3 V = normalize(cameraPosition - P), to; float e = twEven(light, base);
#ifdef STN_NONE
  return vec3(0.0);
#endif
#ifdef TW_FLORA
  float md = vK.x, ph = fract(md), g = clamp(1.0 - vColor.a, 0.0, 1.0), rim = pow(max(0.0, 1.0 - abs(dot(N, V))), 3.0), ao = min(1.0, 0.22 + e * 1.25); int r = hRoom(P.xz); if (r == 0 || r > 4) ao = max(ao, 0.45);
${cut('  if (md >= 5.0', '  vec3 b = base; float grain')}
  vec3 b = base; float grain = 0.3, moss = 0.0; if (md < 1.0) { moss = step(2.0, vK.y); grain = vK.y - 2.0 * moss; }
  vec3 A = abs(N); vec2 q = A.y > max(A.x, A.z) ? P.xz : A.x > A.z ? P.zy : P.xy; vec4 g1 = texture2D(twDet, q * 1.15), g2 = texture2D(twDet, q * 3.9 + 0.2);
  b *= mix(1.0, (0.45 + 1.05 * g1.b) * (0.68 + 0.60 * g2.b), grain); vec2 s = ((g1.rg - 0.5) * 1.1 + (g2.rg - 0.5) * 1.2) * grain; N = normalize(N + (A.y > max(A.x, A.z) ? vec3(s.x, 0.0, s.y) : A.x > A.z ? vec3(0.0, s.y, s.x) : vec3(s.x, s.y, 0.0)));
  float pulse = 0.86 + 0.14 * sin(twTime * 1.7 + P.x * 3.0 + P.z * 2.0); vec3 col = base;
  if (md >= 4.0 && md < 5.0) { float w = fract(vK.y * 1.6 - twTime * 0.35 + ph); pulse = 0.35 + 1.3 * smoothstep(0.0, 0.75, w) * smoothstep(1.0, 0.85, w); }
  if (md >= 3.0 && md < 4.0) { float h = clamp(vK.w, 0.0, 1.0); return mix(mix(vec3(0.15, 0.35, 1.3), vec3(2.3, 1.35, 0.42), smoothstep(0.0, 0.3, h)), vec3(2.0, 0.55, 0.10), smoothstep(0.45, 1.0, h)) * mix(1.0, 1.25, 1.0 - rim); }
  vec3 E = hLight(P, N, e, r, to), o = b * E * (1.0 - 0.6 * g); bool open = r == 0 || r > 4;
#ifdef TW_SAP
  vec3 R = reflect(-V, N); vec3 lc = texture(hVolC, hUVW(P + N * 0.1)).rgb; float l = length(to); o += lc * pow(max(0.0, dot(R, to / max(l, 0.05))), 26.0) * l * 0.85 + (0.05 + 0.95 * rim) * (open ? vec3(0.17, 0.21, 0.38) : vec3(0.17, 0.12, 0.11)) * (0.4 + 0.6 * smoothstep(-0.2, 0.7, R.y)) + smoothstep(0.90, 0.96, dot(R, MOONDIR)) * (open ? vec3(0.85, 0.55, 0.30) : vec3(0.42, 0.28, 0.14)) * 0.8;
#else
  o += rim * ao * (E * 0.12 + (open ? vec3(0.050, 0.065, 0.130) : vec3(0.035, 0.028, 0.030)));
#endif
  return o + (pow(max(col, 0.0), vec3(1.55)) * 1.55 + 0.05 * col * g) * g * pulse;
#else
#ifdef TW_PLAIN
  { int r = hRoom(P.xz); vec3 E = hLight(P, N, e, r, to); return base * (E * 0.95 + hAmb(N, r) * 0.6) + pow(max(0.0, 1.0 - abs(dot(N, V))), 3.0) * (E * 0.14 + vec3(0.07, 0.10, 0.19)); }
#else
${cut('#ifdef TW_SPIRIT', '  float seam, d, id;')}
#ifdef STN_SHELL
${SHELL}
#else
#ifdef STN_INDOOR
${INDOOR}
#else
#ifdef STN_GROUND
${GROUND}
#else
  { int r = hRoom(P.xz + G.xz * 0.05); vec3 A = abs(G); vec2 q = A.y > max(A.x, A.z) ? P.xz : A.x > A.z ? P.zy : P.xy; vec4 g1 = texture2D(twDet, q * 0.8), g2 = texture2D(twDet, q * 3.0); vec3 c;
#ifdef STN_CLEAR
    return hSky(-V);
#else
#ifdef STN_PRINT
    c = mix(vec3(0.58, 0.45, 0.30), vec3(0.74, 0.62, 0.44), g1.b); c = mix(c, vec3(0.08, 0.08, 0.18), hScript(q, 0.05) * 0.7);
#else
    c = mix(vec3(0.120, 0.070, 0.055), vec3(0.270, 0.160, 0.105), hDet(vec2(q.x * 1.6, q.y * 0.35))) * (0.6 + 0.7 * g2.b); N = normalize(N + (vec3(g2.r, g2.g, 0.5) - 0.5) * 0.5);
#endif
    vec3 E = hLight(P, N, e, r, to); return c * E;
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
