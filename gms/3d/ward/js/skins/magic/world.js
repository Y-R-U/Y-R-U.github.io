// The magical world's light and surfaces, one function for every material. light = what reality puts on this pixel (used here only for how
// open to the light the spot is), base = its colour, G = the flat normal. WARD_SHELL / WARD_FLOOR come from the room's own materials.
import { LANTERNS } from './light.js';
import { ROOM } from '../../layout.js';
const f = n => n.toFixed(3);
export const FAR_WALL = -ROOM.d / 2;

export const WORLD_GLSL = /* glsl */`
uniform highp sampler3D twVolC, twVolD; uniform sampler2D twDet, twWallT, twFloorT;
vec3 twUVW(vec3 p) { return vec3(p.x / ${f(ROOM.w)} + 0.5, p.y / ${f(ROOM.h)}, p.z / ${f(ROOM.d)} + 0.5); }
// everything that glows, added up
vec3 twLamps(vec3 P, vec3 N, out vec3 to) {
  vec3 q = twUVW(P + N * 0.10); vec3 c = texture(twVolC, q).rgb; to = texture(twVolD, q).xyz;
  return c * 0.80 * max(0.10, 0.50 + 0.92 * dot(N, to)) * (0.97 + 0.03 * sin(twTime * 7.0 + P.x * 2.0) * sin(twTime * 4.3 + P.z));
}
vec3 twAmb(vec3 N) { return mix(vec3(0.052, 0.042, 0.080), vec3(0.075, 0.118, 0.210), N.y * 0.5 + 0.5); }
vec3 twStars(vec2 q, float n) { vec2 k = floor(q * n), f = fract(q * n) - 0.5; float h = twH(k + 1.3), r = length(f + (vec2(twH(k + 4.0), twH(k + 9.0)) - 0.5) * 0.6), s = step(0.88, h) * (0.4 + 0.6 * twH(k + 5.0));
  return mix(vec3(0.7, 0.85, 1.0), vec3(1.0, 0.85, 0.6), twH(k + 2.0)) * s * (smoothstep(0.13, 0.0, r) * 1.6 + 0.22 * smoothstep(0.42, 0.0, r)) * (0.65 + 0.35 * sin(twTime * (1.0 + h * 2.0) + h * 50.0)); }
// sky seen through the open roof, q = metres on a plane well above it
vec3 twSky(vec2 q) {
  float band = exp(-pow((q.x * 0.55 + q.y * 0.35 + 0.8 * twN(q * 0.45)) * 0.75, 2.0)), dust = twN(q * 1.4) * 0.6 + twN(q * 3.1) * 0.4;
  float a = smoothstep(0.42, 0.85, twN(vec2(q.x * 0.5 + twTime * 0.02, q.y * 0.32))) * (0.35 + 0.65 * twN(vec2(q.x * 2.6 + twTime * 0.09, q.y * 0.3)));
  return mix(vec3(0.012, 0.022, 0.075), vec3(0.05, 0.03, 0.12), twN(q * 0.3 + 3.0)) + band * dust * dust * vec3(0.20, 0.16, 0.36) + a * mix(vec3(0.03, 0.42, 0.30), vec3(0.30, 0.10, 0.50), smoothstep(0.3, 0.8, twN(q * 0.4 + 7.0))) * 0.42 + twStars(q, 3.2) + twStars(q + 7.7, 7.0) * 0.6;
}
// the wood outside the window; P on the glass, d = view direction
vec3 twWood(vec3 P, vec3 d) {
  float k = 1.0 / max(0.12, -d.z); vec2 s = P.xy + d.xy * k * 11.0, m = s - vec2(-1.35, 3.15); float r = length(m), h = P.y;
  vec3 c = mix(vec3(0.16, 0.40, 0.50), vec3(0.035, 0.085, 0.24), smoothstep(-0.2, 5.0, s.y)) + twStars(s * 0.6, 2.2) * smoothstep(1.5, 3.5, s.y) * smoothstep(1.2, 2.4, r);
  float cl = smoothstep(0.45, 0.8, twN(s * vec2(0.35, 1.2) + vec2(twTime * 0.02, 0.0))); c += cl * vec3(0.10, 0.17, 0.24) * exp(-r * 0.22);
  vec3 disc = vec3(1.55, 1.50, 1.25) * (0.72 + 0.28 * twN(m * 3.4 + 2.0)); c += vec3(0.30, 0.46, 0.52) * exp(-r * 0.95) + vec3(0.10, 0.18, 0.24) * exp(-r * 0.35); c = mix(c, disc, smoothstep(0.86, 0.80, r) * (1.0 - 0.35 * cl));
  vec2 b = P.xy + d.xy * k * 7.0; float hill = 1.15 + 0.55 * twN(vec2(b.x * 0.35, 1.0)) + 0.22 * abs(fract(b.x * 1.7) - 0.5) * twN(vec2(b.x * 1.7, 4.0)) * 2.0 + 0.10 * twN(vec2(b.x * 6.0, 2.0)); c = mix(c, vec3(0.045, 0.135, 0.175), smoothstep(0.03, -0.03, b.y - hill));
  for (int i = 0; i < 2; i++) { float z = i == 0 ? 4.2 : 1.7, n = i == 0 ? 0.95 : 0.55; vec2 t = P.xy + d.xy * k * z; float x = t.x * n + 0.10 * sin(t.y * 1.3 + floor(t.x * n) * 3.0), id = floor(x), w = (0.09 + 0.10 * twH(vec2(id, 3.0 + float(i)))) * (1.0 + 0.5 * smoothstep(1.2, 0.2, t.y)), o = abs(fract(x) - 0.3 - 0.4 * twH(vec2(id, 7.0)));
    float br = abs(fract(t.y * 0.9 + (fract(x) - 0.5) * 0.9 * (twH(vec2(id, 5.0)) > 0.5 ? 1.0 : -1.0)) - 0.5); o = min(o, br * 2.4 + 0.02 + 0.40 * abs(fract(x) - 0.3 - 0.4 * twH(vec2(id, 7.0)))); c = mix(c, i == 0 ? vec3(0.022, 0.075, 0.105) : vec3(0.010, 0.030, 0.050), smoothstep(w, w - 0.025, o) * step(0.22, twH(vec2(id, 9.0 + float(i)))));
    float fog = smoothstep(2.1, 0.5, t.y + 0.5 * twN(vec2(t.x * 0.7 + twTime * 0.05 * float(i + 1), t.y))); c = mix(c, vec3(0.16, 0.36, 0.42), fog * (i == 0 ? 0.55 : 0.35)); }
  vec2 g = P.xy * vec2(6.2, 4.4); vec2 lead = abs(fract(vec2(g.x + g.y, g.x - g.y) * 0.5) - 0.5); float edge = min(lead.x, lead.y); vec2 id = floor(vec2(g.x + g.y, g.x - g.y) * 0.5);
  c *= 0.86 + 0.28 * twH(id); c = mix(c, c * vec3(1.25, 0.95, 0.6), step(0.90, twH(id + 3.0)) * 0.7); float fw = fwidth(P.x) * 2.0, lw = 0.016; return mix(vec3(0.020, 0.028, 0.038), c * 1.35, smoothstep(lw, lw + 0.012 + fw, edge + 0.3 * fw));
}
float twEven(vec3 light, vec3 base) { return clamp(dot(light, vec3(0.2126, 0.7152, 0.0722)) / max(0.03, dot(base, vec3(0.2126, 0.7152, 0.0722))), 0.0, 1.6); }

// p metres on the surface, U V its axes. Returns colour, changes the normal, gives the joint depth.
vec3 twStone(sampler2D map, vec2 p, vec2 size, vec3 U, vec3 V, inout vec3 N, out float seam, out float d, out vec4 g1, out vec4 g2, out float id) {
  vec4 t = texture2D(map, p / size); g1 = texture2D(twDet, p * 0.62); g2 = texture2D(twDet, p * 2.3 + 0.37); id = t.a;
  d = t.b * 0.14 + (g1.b - 0.5) * 0.030 + (g2.b - 0.5) * 0.010; seam = 1.0 - smoothstep(0.004, 0.024, d); float bevel = 1.0 - smoothstep(0.018, 0.085, d);
  vec2 n = (t.rg * 2.0 - 1.0) * bevel * 0.85 * (1.0 - seam) + (g1.rg - 0.5) * 1.15 + (g2.rg - 0.5) * 0.95 + vec2(twH(vec2(floor(id * 255.0), 1.0)), twH(vec2(floor(id * 255.0), 2.0))) * 0.30 - 0.15;
  N = normalize(N + U * n.x + V * n.y);
  vec3 c = id < 0.45 ? mix(vec3(0.20, 0.205, 0.235), vec3(0.30, 0.30, 0.325), id * 2.2) : id < 0.8 ? mix(vec3(0.33, 0.29, 0.245), vec3(0.25, 0.245, 0.25), (id - 0.45) * 2.8) : vec3(0.23, 0.265, 0.25);
  c *= 0.80 * (0.36 + 1.12 * g1.b) * (0.68 + 0.56 * g2.b) * (1.0 - 0.45 * g1.a * smoothstep(0.55, 0.9, twH(vec2(floor(id * 255.0), 4.0)))); c += bevel * (1.0 - seam) * g2.b * 0.075;
  return c * (1.0 - 0.80 * seam);
}
vec3 twMoss(float k, vec4 g2, float broad) { return mix(vec3(0.020, 0.062, 0.022), mix(vec3(0.110, 0.215, 0.040), vec3(0.200, 0.250, 0.050), broad), g2.b * g2.b * 1.3) * (0.55 + 0.6 * k); }

vec3 twMagic(vec3 light, vec3 base, vec3 P, vec3 N, vec3 G) {
  vec3 V = normalize(cameraPosition - P), to;
#ifdef TW_FLORA
  float md = vK.x, ph = fract(md), g = clamp(1.0 - vColor.a, 0.0, 1.0), rim = pow(max(0.0, 1.0 - abs(dot(N, V))), 3.0), ao = min(1.0, 0.12 + twEven(light, base) * 1.25);
  if (md >= 6.0 && md < 7.0) return twWood(P, -V);
  if (md >= 5.0 && md < 6.0) {                                                    // a pool that shows other places; uv -1..1
    vec2 q = vK.zw; float side = max(abs(q.x) / 1.8, abs(q.y)); float r = length(q), a = atan(q.y, q.x) + 1.6 * (1.0 - r) + twTime * 0.10, sw = texture2D(twDet, vec2(a * 0.3183, r * 0.35 - twTime * 0.02)).b, s2 = texture2D(twDet, q * 0.28 + vec2(twTime * 0.013, sin(a) * 0.05)).b;
    vec3 c = mix(vec3(0.02, 0.05, 0.16), vec3(0.06, 0.62, 0.66), smoothstep(0.35, 0.85, sw * 0.6 + s2 * 0.55)); c = mix(c, vec3(0.60, 0.22, 0.78), smoothstep(0.55, 0.95, s2) * 0.7);
    float e = length(q * vec2(0.80, 1.7 + 6.0 * smoothstep(0.93, 1.0, sin(twTime * 0.5)))), iris = smoothstep(0.62, 0.50, e); c += iris * smoothstep(0.10, 0.45, length(q * vec2(0.8, 1.0))) * vec3(0.95, 0.72, 0.25) * (0.35 + 0.5 * sw) * 0.9; c *= 1.0 - 0.9 * iris * smoothstep(0.20, 0.13, length(q * vec2(1.7, 0.75)));
    return c * base * 1.7 * smoothstep(1.04, 0.70, side) + twStars(q + 3.0 + twTime * 0.01, 9.0) * 0.4;
  }
  if (md >= 1.0 && md < 2.0) {                                                    // an eye that watches you; value = height on the ball, u = how wide open
    vec3 t = normalize(cameraPosition - P); t = normalize(t + 0.18 * vec3(sin(twTime * 0.7 + ph * 40.0), 0.6 * sin(twTime * 1.1 + ph * 9.0), 0.0)); float a = acos(clamp(dot(N, t), -1.0, 1.0)), c1 = fract(twTime * 0.17 + ph * 7.0), open = vK.z * (1.0 - smoothstep(0.0, 0.018, c1) * smoothstep(0.050, 0.030, c1));
    vec3 X = normalize(cross(vec3(0.0, 1.0, 0.0), t)), Y = cross(t, X); float an = atan(dot(N, Y), dot(N, X)), ray = texture2D(twDet, vec2(an * 0.637, a * 0.35)).b;
    vec3 white = mix(vec3(0.62, 0.66, 0.55), vec3(0.55, 0.30, 0.24), smoothstep(0.55, 0.95, texture2D(twDet, vec2(an * 0.48, a * 0.5) + 0.3).a + 0.35 * a - 0.2)); vec3 iris = base * (0.55 + 1.5 * ray) * (1.0 - 0.6 * smoothstep(0.46, 0.60, a)) + base * 0.5 * smoothstep(0.30, 0.18, a);
    vec3 E = twLamps(P, N, to) + twAmb(N); float in_ = smoothstep(0.62, 0.56, a); vec3 c = mix(white * E * ao * 0.9 + white * 0.10, iris * 1.25, in_); c *= 1.0 - 0.97 * smoothstep(0.25, 0.21, length(vec2(dot(N, X) * 1.75, dot(N, Y))) );
    vec3 R = reflect(-V, N); c += (smoothstep(0.93, 0.97, dot(R, normalize(vec3(-0.35, 0.75, 0.3) + V * 0.4)))) * vec3(1.0, 0.97, 0.88) * 1.1;
    float lid = smoothstep(open * 0.96, open * 0.96 + 0.05, abs(vK.y + 0.10 * (1.0 - open))); vec3 skin = (base * 0.22 + vec3(0.115, 0.095, 0.075)) * (0.6 + 0.8 * texture2D(twDet, vec2(an, vK.y) * 0.9).b) * (0.8 + 0.2 * sin(vK.y * 34.0));
    c *= 0.55 + 0.45 * smoothstep(open, open * 0.6, abs(vK.y)); return mix(c, skin * E * ao, lid);
  }
  vec3 b = base; float grain = 0.3, moss = 0.0; if (md < 1.0) { moss = step(2.0, vK.y); grain = vK.y - 2.0 * moss; }
  vec3 A = abs(N); vec2 q = A.y > max(A.x, A.z) ? P.xz : A.x > A.z ? P.zy : P.xy; vec4 g1 = texture2D(twDet, q * 1.15), g2 = texture2D(twDet, q * 3.9 + 0.2);
  b *= mix(1.0, (0.40 + 1.10 * g1.b) * (0.66 + 0.62 * g2.b), grain); vec2 s = ((g1.rg - 0.5) * 1.1 + (g2.rg - 0.5) * 1.2) * grain; N = normalize(N + (A.y > max(A.x, A.z) ? vec3(s.x, 0.0, s.y) : A.x > A.z ? vec3(0.0, s.y, s.x) : vec3(s.x, s.y, 0.0)));
  if (moss > 0.5) { float m = smoothstep(0.47, 0.61, 0.42 * smoothstep(-0.1, 0.9, N.y) + 0.34 * g1.b + 0.34 * twN(q * 3.1) + 0.20 * exp(-P.y * 3.0) - 0.02); b = mix(b * (1.0 - 0.4 * smoothstep(0.0, 0.25, m) * (1.0 - m)), twMoss(1.0, g2, twN(q * 1.3)), m); }
  vec3 E = twLamps(P, N, to); float pulse = 0.86 + 0.14 * sin(twTime * 1.7 + P.x * 3.0 + P.z * 2.0); vec3 col = base;
  if (md >= 4.0 && md < 5.0) { float w = fract(vK.y * 1.6 - twTime * 0.35 + ph); pulse = 0.35 + 1.3 * smoothstep(0.0, 0.75, w) * smoothstep(1.0, 0.85, w); }
  if (md >= 3.0 && md < 4.0) { float h = clamp(vK.w, 0.0, 1.0); return mix(mix(vec3(0.15, 0.35, 1.3), vec3(2.3, 1.35, 0.42), smoothstep(0.0, 0.3, h)), vec3(2.0, 0.55, 0.10), smoothstep(0.45, 1.0, h)) * mix(1.0, 1.25, 1.0 - rim); }
  vec3 o = b * (E * mix(0.35, 1.0, ao) + twAmb(N) * ao) * (1.0 - 0.6 * g);
#ifdef TW_SAP
  vec3 R = reflect(-V, N); vec3 lc = texture(twVolC, twUVW(P + N * 0.1)).rgb; float l = length(to); o += lc * pow(max(0.0, dot(R, to / max(l, 0.05))), 26.0) * l * 0.85 + (0.05 + 0.95 * rim) * vec3(0.10, 0.17, 0.26) * (0.4 + 0.6 * smoothstep(-0.2, 0.7, R.y)) + smoothstep(0.90, 0.96, dot(R, normalize(vec3(-0.1, 0.55, -0.8)))) * vec3(0.30, 0.42, 0.52) * 0.8;
#else
  o += rim * ao * (E * 0.10 + vec3(0.020, 0.045, 0.060));
#endif
  return o + (pow(max(col, 0.0), vec3(1.55)) * 1.55 + 0.05 * col * g) * g * pulse;
#else
#ifdef TW_PLAIN
  float ao = min(1.0, 0.25 + twEven(light, base)); vec3 E = twLamps(P, N, to); return base * (E * 0.95 + twAmb(N) * 1.25) * ao + pow(max(0.0, 1.0 - abs(dot(N, V))), 3.0) * (E * 0.12 + vec3(0.05, 0.11, 0.14));
#else
#ifdef TW_SPIRIT
  // people: figures of night sky and pearl, clear in the face, gone to mist below the knee
  float ndv = min(1.0, abs(dot(N, V))), rim = pow(1.0 - ndv, 2.4), h = P.y, bl = dot(base, vec3(0.2126, 0.7152, 0.0722)), hemi = 0.5 + 0.5 * N.y, mist = smoothstep(0.60, 0.04, h + 0.16 * twN(vec2(P.x * 6.0 + P.z * 5.0, h * 5.0 - twTime * 0.5)));
  if (mist > 0.22 + 0.78 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))) discard;
  vec2 q = vec2(P.x + P.z, h) + V.xy * 0.4; vec3 E = twLamps(P, N, to); float cl = twN(q * vec2(2.6, 1.5) + vec2(twTime * 0.04, -twTime * 0.06)), soft = 0.55 + 0.75 * max(0.0, dot(N, normalize(to + V * 0.7 + vec3(0.0, 0.5, 0.0))));
  vec3 night = mix(vec3(0.020, 0.040, 0.130), vec3(0.075, 0.035, 0.140), cl) + pow(cl, 3.0) * vec3(0.05, 0.38, 0.42) + (twStars(q, 9.0) + 0.8 * twStars(q + 3.3, 19.0)) * (0.5 + 0.5 * ndv);
  float seams = smoothstep(0.25, 0.0, abs(dFdx(bl)) + abs(dFdy(bl)) - 0.02); vec3 body = night * (0.55 + 0.55 * soft) + bl * soft * vec3(0.012, 0.030, 0.048) + (1.0 - seams) * vec3(0.03, 0.08, 0.10) + E * 0.014 * soft;
  vec3 pearl = 0.5 + 0.5 * cos(6.2832 * (vec3(0.02, 0.34, 0.62) + ndv * 0.8 + h * 0.3 + twTime * 0.03));
  vec3 face = mix(vec3(0.62, 0.78, 0.92), vec3(1.0, 0.93, 0.86), 0.35 * hemi) * soft * (0.42 + 0.22 * E) * mix(0.30, 1.0, smoothstep(0.010, 0.22, bl));
  return mix(body, face, 0.86 * smoothstep(1.36, 1.50, h + 0.05 * cl)) + rim * mix(vec3(0.30, 0.72, 0.85), pearl * vec3(0.95, 0.90, 1.0), 0.65) * 0.85 + mist * vec3(0.08, 0.24, 0.30);
#else
  float seam, d, id; vec4 g1, g2; vec3 g = G, c; float e = twEven(light, base);
#ifdef WARD_FLOOR
  float ao = smoothstep(0.02, 0.62, e); N = g; c = twStone(twFloorT, P.xz, vec2(4.6), vec3(1.0, 0.0, 0.0), vec3(0.0, 0.0, 1.0), N, seam, d, g1, g2, id);
  float edge = min(4.4 - abs(P.x), 4.6 - abs(P.z)), low = twN(P.xz * 0.52 + 11.3) * 0.7 + twN(P.xz * 1.3 + 2.0) * 0.3, broad = twN(P.xz * 0.9 + 5.0);
  float m = 0.62 * twN(P.xz * 1.5 + 1.7) + 0.20 * g1.b + 0.14 * g2.b + 0.34 * exp(-edge * 1.4) + 0.26 * seam - 0.10 * low, moss = smoothstep(0.60, 0.70, m);
  float pool = smoothstep(0.605, 0.635, low + 0.10 * seam + 0.05 * (0.5 - g1.b)) * smoothstep(0.35, 0.8, edge) * (1.0 - smoothstep(0.60, 0.66, m)), damp = smoothstep(0.53, 0.63, low);
  c *= 1.25 - 0.50 * damp * (1.0 - pool); c *= 1.0 - 0.35 * smoothstep(0.52, 0.62, m); c = mix(c, twMoss(smoothstep(0.62, 0.80, m), g2, broad), moss); N = normalize(mix(N, g + vec3(g2.r - 0.5, 0.0, g2.g - 0.5) * 1.6, moss));
  // moonlight through the four pointed panes, laid out on the flags
  vec2 w = vec2(P.x + (P.z + 4.6) * 0.16, (P.z + 4.6) / 1.9); float px = abs(fract(w.x / 1.3) - 0.5) * 1.3, arch = 2.70 - 0.62 * pow(px / 0.56, 2.2), y = 0.95 + (w.y - 0.10) * 1.05, lat = min(abs(fract(w.x * 2.6 + y * 1.8) - 0.5), abs(fract(w.x * 2.6 - y * 1.8) - 0.5));
  float beam = smoothstep(0.60, 0.52, px) * smoothstep(0.95, 1.05, y) * smoothstep(arch, arch - 0.14, y) * step(abs(w.x), 2.6) * (0.55 + 0.45 * smoothstep(0.03, 0.10, lat)) * smoothstep(5.2, 0.6, P.z + 4.6);
  vec3 E = twLamps(P, N, to) * mix(0.25, 1.0, ao) + twAmb(N) * ao + beam * ao * vec3(0.42, 0.72, 1.05) * 1.25; vec3 o = c * E;
  float vein = seam * (1.0 - moss) * (1.0 - pool) * smoothstep(0.60, 0.80, twN(P.xz * 0.7 + 4.0)); o += vein * vec3(0.03, 0.62, 0.50) * (0.45 + 0.3 * sin(twTime * 0.9 + P.x * 2.0 + P.z));
  float wet = max(pool, damp * (1.0 - moss) * 0.22 * (1.0 - seam)); if (wet > 0.01) {
    vec3 n = normalize(mix(N, vec3((texture2D(twDet, P.xz * 0.8 + twTime * 0.012).rg - 0.5) * 0.05, 1.0).xzy, pool)), R = reflect(-V, n); R.y = max(R.y, 0.02); float fr = 0.10 + 0.90 * pow(clamp(1.0 - dot(n, V), 0.0, 1.0), 3.0);
    vec3 far; float tn = (P.z - ${f(FAR_WALL)}) / max(-R.z, 1e-3), ty = (4.2 - P.y) / R.y, tx = R.x > 0.0 ? (4.4 - P.x) / max(R.x, 1e-3) : (4.4 + P.x) / max(-R.x, 1e-3); float t = min(min(tn, ty), min(tx, R.z > 0.0 ? (4.6 - P.z) / max(R.z, 1e-3) : 999.0)); vec3 h = P + R * t;
    far = texture(twVolC, twUVW(h * 0.94)).rgb * vec3(0.17, 0.17, 0.18); if (t == ty) far = twSky(h.xz + R.xz / max(0.15, R.y) * 1.6); else if (t == tn && abs(h.x) < 2.6 && h.y > 0.95 && h.y < 2.7) { float w2 = abs(fract(h.x / 1.3) - 0.5) * 1.3, top = 2.68 - 0.60 * pow(w2 / 0.58, 2.2); float moon = length(vec2(h.x + 0.55, h.y - 2.25)); far = mix(far, (mix(vec3(0.26, 0.54, 0.62), vec3(0.07, 0.15, 0.36), (h.y - 0.95) / 1.8) * 0.95 + vec3(1.3, 1.25, 1.0) * smoothstep(0.24, 0.16, moon) + vec3(0.25, 0.32, 0.34) * exp(-moon * 2.5)), smoothstep(0.60, 0.55, w2) * smoothstep(top + 0.03, top - 0.05, h.y) * smoothstep(0.95, 1.05, h.y)); }
    for (int i = 0; i < 8; i++) { vec3 l = twLan[i] - P; float k = dot(normalize(l), R); far += vec3(2.4, 1.35, 0.50) * exp((k - 1.0) * 1500.0) + vec3(0.40, 0.20, 0.06) * exp((k - 1.0) * 90.0); }
    o = mix(o, o * 0.55 + far * fr * (0.35 + 0.65 * ao), wet); o += pool * smoothstep(0.635, 0.605, low + 0.10 * seam + 0.05 * (0.5 - g1.b)) * 0.05; }
  return o;
#else
#ifdef WARD_SHELL
  if (g.y < -0.8 && P.y > ${f(ROOM.h - 0.05)}) return twSky(P.xz - V.xz / max(0.15, abs(V.y)) * 1.6);
  float ao = smoothstep(0.02, 0.70, e); vec3 U, Vv = vec3(0.0, 1.0, 0.0); vec2 p; if (abs(g.y) > 0.8) { p = P.xz; U = vec3(1.0, 0.0, 0.0); Vv = vec3(0.0, 0.0, 1.0); ao = 0.8; } else if (abs(g.x) > 0.6) { p = vec2(P.z + (g.x > 0.0 ? 0.0 : 2.1), P.y); U = vec3(0.0, 0.0, 1.0); } else { p = vec2(P.x + (g.z > 0.0 ? 1.3 : 3.2), P.y); U = vec3(1.0, 0.0, 0.0); }
  bool outside = abs(P.x) > ${f(ROOM.w / 2 + 0.01)} || abs(P.z) > ${f(ROOM.d / 2 + 0.01)}; if (outside) ao = 0.75;
  N = g; c = twStone(twWallT, p, vec2(4.6, 4.2), U, Vv, N, seam, d, g1, g2, id);
  float broad = twN(p * 0.8 + 4.0), run = texture2D(twDet, vec2(p.x * 0.9, p.y * 0.07)).b; c *= 0.80 + 0.45 * twN(p * 0.55 + 9.0); c = mix(c, c * vec3(0.55, 0.72, 0.60), smoothstep(0.45, 0.75, run) * 0.8);
  float m = 0.62 * twN(p * 1.05 + 1.7) + 0.22 * g1.b + 0.15 * g2.b - 0.05 + 0.40 * exp(-P.y * 2.4) + 0.12 * smoothstep(3.3, 4.2, P.y) + 0.22 * seam + 0.10 * smoothstep(0.4, 0.8, run), moss = smoothstep(0.60, 0.69, m);
  c *= 1.0 - 0.35 * smoothstep(0.52, 0.62, m); c = mix(c, twMoss(smoothstep(0.60, 0.80, m), g2, broad), moss); N = normalize(mix(N, g + (U * (g2.r - 0.5) + Vv * (g2.g - 0.5)) * 1.8, moss));
  vec3 o = c * ((outside ? vec3(0.10, 0.12, 0.16) : twLamps(P, N, to) * mix(0.3, 1.0, ao)) + twAmb(N) * ao);
  float ore = step(0.955, id) * (1.0 - moss) * smoothstep(0.02, 0.05, d) * smoothstep(0.45, 0.8, g1.b); o += ore * vec3(0.10, 0.55, 0.62) * (0.5 + 0.3 * sin(twTime * 0.8 + id * 90.0));
  float spark = moss * step(0.965, twH(floor(p * 21.0))) * smoothstep(0.22, 0.02, length(fract(p * 21.0) - 0.5)) * (0.5 + 0.5 * sin(twTime * 2.0 + p.x * 9.0)); return o + spark * vec3(0.35, 1.0, 0.6) * 0.8;
#else
  // a thing without a magical form of its own: overgrown, and dyed by the lamps
  float ao = min(1.0, 0.15 + e); vec3 A = abs(N); vec2 q = A.y > max(A.x, A.z) ? P.xz : A.x > A.z ? P.zy : P.xy; g2 = texture2D(twDet, q * 3.0); c = mix(vec3(dot(base, vec3(0.33))), base, 0.8) * vec3(0.55, 0.60, 0.62) * (0.6 + 0.7 * g2.b);
  c = mix(c, twMoss(1.0, g2, 0.5), smoothstep(0.35, 0.8, N.y) * smoothstep(0.4, 0.62, twN(q * 3.0))); return c * (twLamps(P, N, to) + twAmb(N)) * ao;
#endif
#endif
#endif
#endif
#endif
}
`;
export const LANTERN_GLSL = `uniform vec3 twLan[${LANTERNS.length}];`;
