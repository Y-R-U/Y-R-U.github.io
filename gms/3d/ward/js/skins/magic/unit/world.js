// Light and surfaces of the magical unit, in place of the ward's WORLD_GLSL. Entry point twMagic(light, base, P, N, G). UN_* says which part of the building a material is.
// Rooms: 0 garden 1 lounge 2 corridor 3 desk 4 own 5 art 6 quiet
import { WORLD_GLSL } from '../world.js';
import { ROOMS, HOUSE, TERRACE, GRAVEL, BEDS, RUN, GLASS, TREE, STONES, SUN } from '../../../places/unit/plan.js';
import { BOX, QUIET } from './light.js';
const f = n => n.toFixed(3), V4 = a => `vec4(${a.map(f).join(', ')})`;
const cut = (a, b) => { const i = WORLD_GLSL.indexOf(a), j = WORLD_GLSL.indexOf(b, i + 1); if (i < 0 || j < 0) throw new Error('magic unit: the ward shader no longer has ' + (i < 0 ? a : b)); return WORLD_GLSL.slice(i, j); };
const sl = Math.hypot(...SUN.dir), SD = SUN.dir.map(v => v / sl);

// what is seen looking up or out, d = direction. Also used by the dome and by ceilings that are open to the water
export const SEA_GLSL = /* glsl */`
const vec3 uSun = vec3(${SD.map(f).join(', ')});
float uD(vec2 q) { return texture2D(twDet, q).b; }
vec3 uMist(vec3 d) { float s = max(dot(normalize(d + vec3(0.0, 0.25, 0.0)), uSun), 0.0); return mix(vec3(0.075, 0.400, 0.470), vec3(0.62, 0.72, 0.52), s * s * 0.75) * (0.80 + 0.35 * clamp(d.y * 1.5 + 0.3, 0.0, 1.0)); }
float uNet(vec2 q) { float t = twTime, a = uD(q + vec2(t * 0.0050, t * 0.0036)), b = uD(q * 1.13 + vec2(-t * 0.0046, t * 0.0058) + 0.37); float w = max(0.0, 1.0 - abs(a - b) * 5.5); return w * w * w; }
vec3 uSea(vec3 d) {
  float y = max(d.y, 0.0), a = atan(d.z, d.x) / 6.28318, s = max(dot(d, uSun), 0.0); vec2 q = d.xz / (0.16 + y); vec3 c = uMist(d);
  // the underside of the sea: a wrinkled, shining ceiling, and the sun wobbling on it like a coin
  float up = smoothstep(0.12, 0.60, y), n = uNet(q * 0.17), n2 = uNet(q * 0.41 + 0.3); vec2 wob = (texture2D(twDet, q * 0.12 + twTime * 0.004).rg - 0.5) * 0.35; float s2 = max(dot(normalize(d + vec3(wob.x, 0.0, wob.y) * 0.5), uSun), 0.0);
  c = mix(c, mix(vec3(0.16, 0.62, 0.66), vec3(0.62, 0.95, 0.84), n * 0.65 + n2 * 0.25) * (0.75 + 0.35 * s), up * 0.85); c += vec3(1.25, 0.95, 0.52) * (0.18 * pow(s, 5.0) + 0.55 * pow(s2, 26.0) * (0.6 + 0.8 * n) + 2.4 * smoothstep(0.9955, 0.9985, s2));
  // shafts
  vec3 X = normalize(cross(vec3(0.0, 1.0, 0.0), uSun)), Y = cross(uSun, X); float an = atan(dot(d, Y), dot(d, X)); float sh = uD(vec2(an * 0.55 + twTime * 0.0016, 0.21)) * uD(vec2(an * 1.7 - twTime * 0.0022, 0.63)) * 2.1; c += vec3(0.75, 0.78, 0.48) * smoothstep(0.35, 0.95, sh) * smoothstep(0.05, 0.75, s) * 0.42 * smoothstep(-0.05, 0.25, d.y);
  // rowing boats, from below, going about their morning
  for (int i = 0; i < 3; i++) { float k = float(i); vec2 o = vec2(mod(k * 1.9 + twTime * (0.010 + 0.004 * k), 5.6) - 2.8, -0.9 + 0.85 * k + 0.25 * sin(k * 5.0)), z = (q - o) * (3.6 - 0.5 * k); float ca = 0.94, sa = 0.34 * (k - 1.0); z = vec2(z.x * ca - z.y * sa, z.x * sa + z.y * ca); float hull = abs(z.y) - 0.20 * (1.0 - z.x * z.x * 2.4) , on = smoothstep(0.02, -0.02, max(hull, abs(z.x) - 0.62)); vec3 hc = mix(vec3(0.42, 0.20, 0.14), vec3(0.20, 0.13, 0.10), smoothstep(0.03, 0.0, abs(z.y))); float oar = smoothstep(0.012, 0.004, abs(z.x - 0.05 - 0.55 * (abs(z.y) - 0.2) * sin(twTime * 0.9 + k))) * step(0.16, abs(z.y)) * step(abs(z.y), 0.46); float wake = exp(-abs(z.y) * 5.0) * smoothstep(-2.6, -0.5, z.x) * step(z.x, -0.4); c += up * wake * 0.12; c = mix(c, hc * (0.7 + 0.5 * s), max(on, oar) * up * 0.92); }
  // shoals, far off
  for (int i = 0; i < 2; i++) { float k = float(i); vec2 u = vec2(a * (46.0 + 20.0 * k) + twTime * (0.10 + 0.05 * k) * (k > 0.5 ? -1.0 : 1.0), d.y * (30.0 + 10.0 * k) + 0.6 * sin(a * 30.0 + twTime * 0.2)), id = floor(u), z = fract(u) - 0.5; float band = smoothstep(0.55, 0.75, uD(vec2(a * 1.6 + 0.4 * k + twTime * 0.0012, d.y * 0.7 + 0.3 * k))); z.y += 0.10 * sin(twTime * 3.0 + id.x * 2.0 + z.x * 6.0) * 0.4; float fi = abs(z.y) - 0.11 * (1.0 - z.x * z.x * 9.0), tl = abs(abs(z.x + 0.36) - 0.05) + abs(z.y) * 0.4 - 0.09; float on = smoothstep(0.03, -0.03, min(max(fi, abs(z.x) - 0.33), tl)) * step(0.35, twH(id)) * band * smoothstep(0.05, 0.14, d.y) * smoothstep(0.62, 0.40, d.y); c = mix(c, mix(vec3(0.05, 0.27, 0.34), vec3(0.85, 0.52, 0.36), step(0.72, twH(id + 3.0)) * (1.0 - k)), on * 0.62); }
  // hills of sand, forests of weed, a village of shells with its lamps on
  float az = a * 6.28318; for (int i = 0; i < 4; i++) { float k = float(i), h = 0.150 - 0.052 * k + 0.080 * (uD(vec2(a * (1.0 + k), 0.17 + 0.21 * k)) - 0.5), ti = floor(a * (54.0 + 26.0 * k)), th = twH(vec2(ti, k + 2.0)), tw = fract(a * (54.0 + 26.0 * k)) - 0.5; float lean = 0.18 * sin(twTime * 0.5 + th * 9.0) * max(0.0, d.y - h) * 6.0, wd = step(0.45, th) * step(abs(tw + lean) - 0.11 * (0.7 + 0.5 * sin((d.y - h) * 120.0 + th * 20.0)), 0.0) * step(d.y, h + 0.05 + 0.16 * fract(th * 7.0) * (1.0 - 0.18 * k)); vec3 m = mix(uMist(d) * 0.94, mix(vec3(0.10, 0.34, 0.34), vec3(0.34, 0.40, 0.28), k / 3.0), 0.16 + 0.17 * k); if (d.y < h) c = mix(m * (0.90 + 0.25 * uD(vec2(a * 9.0, d.y * 3.0))), uMist(d), smoothstep(0.0, 0.10, h - d.y) * 0.45); else c = mix(c, m * vec3(0.72, 0.90, 0.74), wd * 0.85);
    if (i == 1) { float vi = a * 60.0, id = floor(vi), z = (fract(vi) - 0.5) / 60.0 * 6.283, on = step(0.55, twH(vec2(id, 21.0))) * smoothstep(0.35, 0.55, uD(vec2(a * 0.9 + 0.33, 0.77))), r = 0.030 + 0.016 * twH(vec2(id, 5.0)); float e = d.y - h + 0.006, l = length(vec2(z, e)); if (on > 0.5 && l < r && e > 0.0) { c = mix(uMist(d), vec3(0.78, 0.56, 0.48), 0.42) * (0.75 + 0.35 * abs(cos(atan(e, z) * 7.0))); vec2 w = vec2(abs(z) - r * 0.42, e - r * 0.40); c += vec3(1.6, 0.95, 0.35) * smoothstep(r * 0.16, r * 0.08, length(w)); } } }
  if (d.y < -0.02) { vec2 g = d.xz / max(0.02, -d.y); c = mix(c, mix(vec3(0.36, 0.44, 0.34), vec3(0.62, 0.62, 0.44), uNet(g * 0.12)) * 0.9, smoothstep(-0.02, -0.18, d.y)); } void(az);
  return c;
}
`;
const HELP = /* glsl */`
uniform highp sampler3D hVolC, hVolD; uniform sampler2D twDet; uniform vec4 uTide;
${SEA_GLSL}
vec3 uUVW(vec3 p) { return (p - vec3(${BOX.min.map(f).join(', ')})) / vec3(${BOX.size.map(f).join(', ')}); }
int uRoom(vec2 p) { return p.y > -1.08 || abs(p.x) > 9.12 || p.y < -11.62 ? 0 : p.y > -6.28 ? (p.x < -5.22 ? 4 : p.x > 3.98 ? 5 : 1) : p.y > -8.08 ? 2 : p.x < -4.5 ? 6 : 3; }
float uDisc(float r, float a) { return smoothstep(a, -a, r); }
float uRect(vec2 p, vec4 r) { vec2 q = abs(p - (r.xy + r.zw) * 0.5) - (r.zw - r.xy) * 0.5; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
// light that has come down through moving water, thrown along the sun
float uCau(vec3 P) { vec2 q = P.xz - uSun.xz / uSun.y * P.y; float a = uNet(q * 0.30); return a * 1.25 + uNet(q * 0.67 + 0.5) * 0.35; }
vec3 uLamps(vec3 P, vec3 N, out vec3 to) { vec3 q = uUVW(P + N * 0.15); vec3 c = texture(hVolC, q).rgb; to = texture(hVolD, q).xyz; return c * 0.72 * max(0.12, 0.55 + 0.85 * dot(N, to)); }
vec3 uAmb(vec3 N, int r) { float h = N.y * 0.5 + 0.5; return r == 0 ? mix(vec3(0.200, 0.260, 0.215), vec3(0.235, 0.520, 0.540), h) : r == 6 ? mix(vec3(0.110, 0.160, 0.200), vec3(0.150, 0.300, 0.360), h) : mix(vec3(0.225, 0.225, 0.185), vec3(0.215, 0.400, 0.405), h); }
// e: how much reality lights this spot (1 = a white wall in good light, more = sun)
vec3 uLight(vec3 P, vec3 N, float e, int r, out vec3 to, out float key) {
  key = smoothstep(r == 0 ? 0.50 : 0.62, r == 0 ? 1.35 : 1.50, e); float shade = clamp(0.30 + e * 0.95, 0.0, 1.15), cau = uCau(P), dn = 0.5 + 0.5 * dot(N, uSun);
  return uLamps(P, N, to) * mix(0.55, 1.0, min(1.0, shade)) + uAmb(N, r) * shade * (0.92 + 0.35 * cau * (r == 0 ? 1.0 : 0.65)) + vec3(1.62, 1.18, 0.66) * key * (0.34 + 0.95 * cau) * (0.45 + 0.75 * dn);
}
vec3 uHaze(vec3 c, vec3 P) { vec3 v = P - cameraPosition; float l = length(v), a = 1.0 - exp(-pow(l * 0.026, 1.45)); return mix(c, uMist(v / max(l, 1e-3)), min(a, 0.72)); }
// a wall of fans: shells standing in rows, each covering the one below. z = place in the shell from its hinge (0..1), id a number per shell
void uFans(vec2 p, float s, out vec2 z, out float id) { vec2 q = p / vec2(s, s * 0.5); float row = floor(q.y), y = (q.y - row) * 0.5, x = q.x + 0.5 * mod(row, 2.0), u = fract(x) - 0.5; if (length(vec2(u, y)) > 0.5) { row += 1.0; y -= 0.5; x = q.x + 0.5 * mod(row, 2.0); u = fract(x) - 0.5; if (length(vec2(u, y + 1.0)) < 0.0) y += 0.0; row -= 2.0; y += 1.0; } id = twH(vec2(floor(x), row)); z = vec2(u, y) * 2.0; }
vec3 uIrid(vec3 b, float ndv, float id, float k) { vec3 i = 0.5 + 0.5 * cos(6.2832 * (ndv * 0.9 + id * 0.35 + vec3(0.02, 0.36, 0.62))); return mix(b, b * 0.55 + i * vec3(0.62, 0.60, 0.66), k * (0.35 + 0.65 * (1.0 - ndv))); }
// cells of a reef: nearest and second nearest
vec3 uCell(vec2 p) { vec2 i = floor(p), g = fract(p); float a = 9.0, b = 9.0, id = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)), h = vec2(twH(i + o), twH(i + o + 17.0)); float d = length(o + 0.15 + 0.7 * h - g); if (d < a) { b = a; a = d; id = twH(i + o + 5.0); } else b = min(b, d); } return vec3(a, b, id); }
// a picture one could nearly climb into: u 0..1, v = where the eye comes from, in the plane of the picture. Five of them, each deeper than its frame
vec3 uPicture(vec2 u, vec2 v, float n, float asp) {
  float k = mod(n, 6.0); vec2 p = (u - 0.5) * vec2(asp, 1.0); vec2 A = p + v * 1.6, B = p + v * 0.75, C = p + v * 0.28; float t = twTime; vec3 c;
  if (k < 1.0) {        // a road that goes over the hills and does not say where
    c = mix(vec3(0.98, 0.80, 0.52), vec3(0.42, 0.74, 0.80), smoothstep(-0.05, 0.5, A.y)); c = mix(c, vec3(1.5, 1.2, 0.62), uDisc(length(A - vec2(0.22, 0.24)) - 0.075, 0.01)); float h1 = 0.05 + 0.09 * sin(A.x * 5.0 + 1.0), h2 = -0.08 + 0.10 * sin(B.x * 4.2 + 2.4), h3 = -0.24 + 0.07 * sin(C.x * 3.4 + 0.4); c = mix(c, vec3(0.42, 0.62, 0.66), uDisc(A.y - h1, 0.006)); c = mix(c, vec3(0.42, 0.62, 0.30) * (0.85 + 0.3 * uD(B * 1.3)), uDisc(B.y - h2, 0.006)); float ry = clamp((h2 - B.y) / 0.34, 0.0, 1.0), rd = abs(B.x - 0.10 * sin(ry * 7.0) - 0.05) - 0.008 - 0.045 * ry; c = mix(c, vec3(0.93, 0.80, 0.58), uDisc(rd, 0.004) * step(B.y, h2)); c = mix(c, vec3(0.78, 0.42, 0.24) * (0.8 + 0.4 * uD(C * 1.7)), uDisc(C.y - h3, 0.006)); float w = fract(t * 0.03); vec2 z = B - vec2(0.10 * sin((1.0 - w) * 7.0) + 0.05, h2 - 0.34 * (1.0 - w)); c = mix(c, vec3(0.75, 0.16, 0.14), uDisc(length(z * vec2(1.0, 0.55) - vec2(0.0, 0.010 * (1.5 - w))) - 0.013 * (1.5 - w), 0.003)); }
  else if (k < 2.0) {   // two pears, in love for years
    c = mix(vec3(0.52, 0.76, 0.80), vec3(0.94, 0.72, 0.62), smoothstep(-0.4, 0.5, A.y + 0.1 * sin(A.x * 6.0))); c = mix(c, vec3(0.88, 0.40, 0.30), uDisc(B.y + 0.20 - 0.02 * sin(B.x * 30.0), 0.005)); for (int i = 0; i < 2; i++) { float s = i == 0 ? -1.0 : 1.0; vec2 z = C - vec2(s * (0.15 - 0.012 * sin(t * 0.6)), -0.12); float r = min(length(z) - 0.145, length(z - vec2(-s * 0.03, 0.17)) - 0.075); r = min(r, length(z - vec2(-s * 0.015, 0.09)) - 0.105); vec3 pc = mix(vec3(0.72, 0.70, 0.22), vec3(0.95, 0.80, 0.38), smoothstep(0.12, -0.12, z.x + z.y * 0.4)); c = mix(c, pc, uDisc(r, 0.005)); c = mix(c, vec3(0.30, 0.20, 0.10), uDisc(length(vec2(z.x + s * 0.03 - 0.02 * z.y, max(abs(z.y - 0.28) - 0.03, 0.0))) - 0.008, 0.004)); float bl = step(0.05, fract(t * 0.17 + s * 0.2)); vec2 e = vec2(abs(z.x + s * 0.02) - 0.030, (z.y - 0.13) * (bl > 0.5 ? 1.0 : 6.0)); c = mix(c, vec3(0.08, 0.10, 0.10), uDisc(length(e) - 0.011, 0.003)); c = mix(c, vec3(0.08, 0.10, 0.10), uDisc(abs(length(z - vec2(-s * 0.02, 0.10)) - 0.025) - 0.004, 0.003) * step(z.y, 0.09)); } }
  else if (k < 3.0) {   // the Board, sitting for its portrait
    c = mix(vec3(0.16, 0.36, 0.40), vec3(0.24, 0.50, 0.50), uD(A * 0.9)); for (int i = 0; i < 3; i++) { float j = float(i) - 1.0; vec2 z = C - vec2(j * 0.23, -0.10 - 0.05 * abs(j) + 0.008 * sin(t * 0.9 + j * 2.0)); vec3 b = i == 0 ? vec3(0.80, 0.42, 0.28) : i == 1 ? vec3(0.95, 0.88, 0.74) : vec3(0.42, 0.36, 0.40); c = mix(c, b, uDisc(min(length(z * vec2(1.0, 0.85)) - 0.135, length(z - vec2(0.0, 0.18)) - 0.065), 0.005)); c = mix(c, vec3(0.90, 0.25, 0.28), uDisc(length((z - vec2(0.03, 0.27)) * vec2(0.8, 1.0)) - 0.035, 0.004)); c = mix(c, vec3(0.95, 0.68, 0.25), uDisc(abs(z.x) + abs(z.y - 0.165) * 1.6 - 0.024, 0.003)); float bl = step(0.06, fract(t * 0.13 + j * 0.3)); c = mix(c, vec3(0.05), uDisc(length(vec2(abs(z.x) - 0.030, (z.y - 0.195) * (bl > 0.5 ? 1.0 : 7.0))) - 0.009, 0.003)); } c = mix(c, vec3(0.62, 0.38, 0.24), uDisc(p.y + 0.36, 0.005)); }
  else if (k < 4.0) {   // weather, small, all day long
    float w1 = -0.06 + 0.030 * sin(B.x * 11.0 + t * 0.8), w2 = -0.18 + 0.035 * sin(C.x * 9.0 - t * 1.0); c = mix(vec3(0.94, 0.88, 0.74), vec3(0.42, 0.66, 0.78), smoothstep(-0.1, 0.45, A.y)); c = mix(c, vec3(0.98), 0.7 * smoothstep(0.55, 0.75, uD(A * vec2(0.5, 1.2) + vec2(t * 0.004, 0.0)))); vec2 z = B - vec2(0.05 + 0.04 * sin(t * 0.23), w1 + 0.03); float ro = 0.10 * sin(t * 0.8 + 0.6); z = mat2(cos(ro), -sin(ro), sin(ro), cos(ro)) * z; c = mix(c, vec3(0.98, 0.95, 0.86), uDisc(max(-z.x - 0.0, max(z.y - 0.30 + z.x * 2.0, 0.03 - z.y)), 0.004) * step(0.012, z.x)); c = mix(c, vec3(0.90, 0.42, 0.30), uDisc(max(z.x, max(z.y - 0.26 - z.x * 1.9, 0.04 - z.y)), 0.004) * step(z.x, -0.012)); c = mix(c, vec3(0.45, 0.20, 0.13), uDisc(max(abs(z.x) - 0.15 - z.y * 0.8, abs(z.y) - 0.035), 0.004)); c = mix(c, vec3(0.13, 0.46, 0.55), uDisc(B.y - w1, 0.005)); c = mix(c, vec3(0.80, 0.93, 0.90), uDisc(abs(B.y - w1) - 0.006, 0.004) * 0.7); c = mix(c, vec3(0.07, 0.34, 0.44), uDisc(C.y - w2, 0.005)); c = mix(c, vec3(0.80, 0.93, 0.90), uDisc(abs(C.y - w2) - 0.007, 0.004) * 0.6); }
  else if (k < 5.0) {   // a garden gate at dusk, left open
    c = mix(vec3(0.95, 0.62, 0.42), vec3(0.24, 0.28, 0.50), smoothstep(-0.2, 0.45, A.y)); c += step(0.985, twH(floor(A * 34.0))) * smoothstep(0.1, 0.3, A.y) * (0.5 + 0.5 * sin(t + A.x * 40.0)); c = mix(c, vec3(0.16, 0.30, 0.28), uDisc(A.y + 0.02 - 0.06 * uD(A * 2.0), 0.006)); float ar = max(abs(B.x) - 0.17, B.y - 0.16 - sqrt(max(0.0, 0.03 - B.x * B.x))); vec3 wl = mix(vec3(0.36, 0.20, 0.18), vec3(0.52, 0.30, 0.24), uD(B * 3.0)); c = mix(wl, c, uDisc(ar, 0.005)); vec2 lf = vec2(uD(B * 1.9 + 0.2), uD(B * 5.0)); c = mix(c, vec3(0.20, 0.42, 0.26) * (0.6 + 0.8 * lf.y), smoothstep(0.52, 0.60, lf.x) * step(0.0, ar)); c = mix(c, vec3(1.7, 1.1, 0.45), uDisc(length(C - vec2(-0.25, 0.10)) - 0.022, 0.006)); c += vec3(0.55, 0.32, 0.12) * exp(-length(C - vec2(-0.25, 0.10)) * 9.0); }
  else {                // a horse. It was always a horse
    c = mix(vec3(0.96, 0.82, 0.60), vec3(0.56, 0.78, 0.76), smoothstep(-0.3, 0.4, A.y)); c = mix(c, vec3(0.46, 0.66, 0.40), uDisc(B.y + 0.18 - 0.03 * sin(B.x * 7.0), 0.005)); vec2 z = C - vec2(0.0, -0.03 + 0.008 * abs(sin(t * 1.4))); float r = length(z * vec2(0.62, 1.0)) - 0.10; r = min(r, length(z - vec2(0.17, 0.13) - vec2(-0.02, 0.0)) - 0.055); r = min(r, max(abs(z.x - 0.13 - (z.y - 0.03) * 0.5) - 0.035, abs(z.y - 0.07) - 0.08)); r = min(r, length((z - vec2(0.225, 0.105)) * vec2(0.75, 1.0)) - 0.034); for (int i = 0; i < 4; i++) { float x = -0.11 + 0.07 * float(i) + 0.012 * sin(t * 1.4 + float(i) * 2.0); r = min(r, max(abs(z.x - x) - 0.014, abs(z.y + 0.15) - 0.08)); } c = mix(c, vec3(0.62, 0.30, 0.20), uDisc(r, 0.005)); c = mix(c, vec3(0.95, 0.85, 0.65), uDisc(length((z - vec2(0.10, 0.13)) * vec2(1.0, 0.6)) - 0.032, 0.004)); c = mix(c, vec3(0.05), uDisc(length(z - vec2(0.18, 0.145)) - 0.008, 0.003)); }
  float ed = min(min(u.x, 1.0 - u.x) * asp, min(u.y, 1.0 - u.y)); return c * (0.62 + 0.38 * smoothstep(0.0, 0.05, ed)) * (0.94 + 0.10 * uD(p * 4.0));
}
`;
const EYE = /* glsl */`
  if (md >= 1.0 && md < 2.0) {      // an eye that keeps you company; value = height on the ball, u = how wide open
    vec3 t = normalize(cameraPosition - P); t = normalize(t + 0.16 * vec3(sin(twTime * 0.6 + ph * 40.0), 0.6 * sin(twTime * 0.9 + ph * 9.0), 0.0)); float a = acos(clamp(dot(N, t), -1.0, 1.0)), c1 = fract(twTime * 0.15 + ph * 7.0), open = vK.z * (1.0 - smoothstep(0.0, 0.018, c1) * smoothstep(0.050, 0.030, c1));
    vec3 E = uLight(P, N, e, r, to, key); vec3 c = mix(vec3(0.95, 0.93, 0.86), base * 1.25, smoothstep(0.64, 0.58, a)); c = mix(c, base * 0.4, smoothstep(0.06, 0.02, abs(a - 0.61))); c *= 1.0 - 0.96 * smoothstep(0.36, 0.31, a); c *= E * 0.75 + 0.14; c += smoothstep(0.92, 0.97, dot(reflect(-V, N), normalize(vec3(-0.3, 0.8, 0.3) + V * 0.4)));
    float lid = smoothstep(open * 0.96, open * 0.96 + 0.06, abs(vK.y + 0.10 * (1.0 - open))); return uHaze(mix(c, vec3(0.80, 0.56, 0.46) * E * (0.75 + 0.25 * abs(vK.y)), lid), P);
  }`;
const FLORA = /* glsl */`
  float md = vK.x, ph = fract(md), g = clamp(1.0 - vColor.a, 0.0, 1.0), key; int r = uRoom(P.xz); e = max(e, r == 0 ? 0.30 : 0.22);
${EYE}
  if (md >= 3.0 && md < 4.0) { float h = clamp(vK.w, 0.0, 1.0); return mix(vec3(2.1, 1.6, 0.8), vec3(1.9, 0.75, 0.25), h); }
  if (md >= 6.0 && md < 7.0) {      // a picture; uv = place in it, value = which + shape
    vec3 T = normalize(cross(vec3(0.0, 1.0, 0.0), N) + vec3(1e-4, 0.0, 0.0)), v = -V; float dn = max(0.25, dot(V, N)); vec2 off = clamp(vec2(dot(v, T), v.y) / dn, -1.6, 1.6) * 0.16; vec3 c = uPicture(vK.zw, off, floor(vK.y), fract(vK.y) * 4.0); vec3 E = uLight(P, N, e, r, to, key); return c * (0.40 + 0.62 * min(E, vec3(1.4)));
  }
  float what = 0.0, grain = 0.3; if (md < 1.0) { what = floor(vK.y * 0.5) * 2.0; grain = vK.y - what; }
  vec3 b = base, A = abs(N); vec2 q = A.y > max(A.x, A.z) ? P.xz : A.x > A.z ? P.zy : P.xy; float ndv = clamp(abs(dot(N, V)), 0.0, 1.0), rim = pow(1.0 - ndv, 3.0); vec4 g1 = texture2D(twDet, q * 1.1), g2 = texture2D(twDet, q * 3.7 + 0.2); float pulse = 0.88 + 0.12 * sin(twTime * 1.3 + P.x * 2.0 + P.z * 1.7);
  if (what == 6.0) {                // weed, cloth, feathers: light comes through
    if (dot(N, V) < 0.0) N = -N; b *= 0.82 + 0.36 * g1.b; vec3 E = uLight(P, N, e, r, to, key), E2 = uLight(P, -N, e, r, to, key); return uHaze(b * E + b * b * E2 * vec3(0.95, 1.05, 0.75) * 0.75 + base * base * 1.7 * g * pulse, P); }
  if (what == 4.0) { float po = uCell(q * 34.0).x; b *= mix(1.16, 0.62, smoothstep(0.34, 0.12, po)) * (0.80 + 0.40 * g1.b); N = normalize(N + (vec3(g2.r, g2.g, g1.r) - 0.5) * 0.35); }
  else if (what == 0.0) { b *= mix(1.0, (0.66 + 0.62 * g1.b) * (0.80 + 0.40 * g2.b), min(1.0, grain * 1.4)); N = normalize(N + (vec3(g2.r, g2.g, g1.r) - 0.5) * grain * 0.7); }
  vec3 E = uLight(P, N, e, r, to, key), R = reflect(-V, N); vec3 lc = texture(hVolC, uUVW(P + N * 0.1)).rgb; float l = length(to), hl = pow(max(0.0, dot(R, to / max(l, 0.05))), 22.0) * l, sp = pow(max(0.0, dot(R, uSun)), 30.0) * (0.15 + key);
  if (what == 2.0) b = uIrid(b * (0.88 + 0.22 * g1.b), ndv, fract(P.y * 0.8 + g1.b * 0.5), 0.42);
  vec3 o = b * E * (1.0 - 0.55 * g);
  if (what == 2.0) o += lc * hl * 0.6 + vec3(1.0, 0.92, 0.74) * sp * 0.9 + rim * vec3(0.20, 0.34, 0.36) * min(1.0, 0.4 + e);
  else if (what == 8.0) { float w = 0.7 + 0.5 * g1.b; o = b * E * 0.55 * w + b * mix(vec3(0.24, 0.32, 0.24), vec3(0.75, 1.10, 0.95), smoothstep(-0.2, 0.7, R.y)) * 0.85 * w * min(1.0, 0.35 + e) + lc * hl * 1.2 * b * 2.0 + vec3(1.0, 0.85, 0.55) * sp * 1.5; }
  else if (what == 10.0) o = b * E * 0.42 + b * uMist(R) * (0.30 + 0.9 * rim) * min(1.1, 0.4 + e) + lc * hl + vec3(1.0, 0.96, 0.84) * sp * 1.6 + smoothstep(0.90, 0.96, dot(R, normalize(vec3(-0.35, 0.85, 0.2)))) * 0.45;
  else o += rim * E * 0.07;
  return uHaze(o + (base * base * 1.55 + 0.10 * base) * g * pulse, P);
`;
const SHELL = /* glsl */`
  float kind = -vUv.y, key; int r = uRoom(P.xz + G.xz * 0.14); bool flat_ = abs(G.y) > 0.8; vec2 p = flat_ ? P.xz : vec2(abs(G.x) > 0.6 ? P.z : P.x, P.y); vec3 U = abs(G.x) > 0.6 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0), W = flat_ ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0), c, glow = vec3(0.0);
  vec4 g1 = texture2D(twDet, p * 0.62), g2 = texture2D(twDet, p * 2.3 + 0.37); vec2 n = (g1.rg - 0.5) * 0.30 + (g2.rg - 0.5) * 0.25, z; float id, ndv = clamp(abs(dot(G, V)), 0.0, 1.0), shine = 0.0;
  if (kind < 0.5) {                                                               // joinery: driftwood gone silver; bright things stay bright
    float L = dot(base, vec3(0.3333)); if (L > 1.05) return vec3(1.6, 1.25, 0.80); bool wd = base.r > base.b * 1.35; float gr = uD(vec2(p.x * 0.9 + p.y * 0.1, p.y * 0.9 + p.x * 0.1) * vec2(1.0, 1.0)), li = uD(vec2(p.x * 5.0, p.y * 0.8));
    c = wd ? mix(vec3(0.46, 0.38, 0.29), vec3(0.78, 0.69, 0.54), gr * 0.7 + 0.3 * li) : mix(vec3(dot(base, vec3(0.3))), base, 0.8) * vec3(0.92, 1.05, 1.0) * (0.8 + 0.4 * gr); if (r == 0 && flat_ && P.y > 2.8) c = mix(vec3(0.12, 0.30, 0.20), vec3(0.42, 0.44, 0.18), g1.b);
  } else if (flat_ && P.y > 2.6) {                                                // no lid: a glass vault on ribs of mother of pearl, with the whole sea on top
    vec2 k = r == 2 ? vec2(p.x / 1.15, 0.5) : p / 1.24; vec2 q = abs(fract(k) - 0.5) * (r == 2 ? 1.15 : 1.24); float ed = r == 2 ? 0.575 - q.x : min(0.62 - q.x, 0.62 - q.y), ds = r == 2 ? 9.0 : abs(length(fract(k) - 0.5) * 1.24 - 0.40); vec3 sea = uSea(normalize(-V + vec3(0.0, 0.15, 0.0))); vec3 E = uLight(P, G, max(e, 0.7), r, to, key); c = uIrid(vec3(0.95, 0.88, 0.76), ndv, uD(p * 0.6), 0.4) * E; return mix(sea * (r == 6 ? 0.72 : 0.92), c, max(uDisc(ed - 0.045, 0.006), uDisc(ds - 0.016, 0.005)));
  } else if (r == 0 && kind > 2.5 && kind < 3.5) {                                // garden wall: a reef, grown over somebody's idea of a wall
    vec3 a = uCell(p * 1.25), s = uCell(p * 6.5); float h = a.z; vec3 k = h < 0.24 ? vec3(0.72, 0.30, 0.26) : h < 0.44 ? vec3(0.66, 0.48, 0.34) : h < 0.62 ? vec3(0.28, 0.46, 0.46) : h < 0.80 ? vec3(0.50, 0.36, 0.56) : vec3(0.70, 0.56, 0.28); float edge = smoothstep(0.02, 0.16, a.y - a.x), brain = 0.5 + 0.5 * sin(uD(p * 0.55 + h) * 58.0), po = smoothstep(0.10, 0.36, s.x);
    c = k * (0.62 + 0.55 * g1.b); c *= h < 0.45 ? mix(0.62, 1.12, brain) : mix(0.55, 1.10, po); if (h > 0.62) c = mix(c, vec3(0.95, 0.84, 0.66), uDisc(s.x - 0.16, 0.05) * 0.55); c = mix(vec3(0.17, 0.24, 0.22), c, edge); n += (vec2(uD(p * 0.62 + 0.01), uD(p * 0.62 + 0.02)) - 0.5) * 0.6; glow = k * uDisc(s.x - 0.10, 0.05) * step(0.70, s.z) * 0.35 * (0.6 + 0.4 * sin(twTime + s.z * 20.0)); c *= 0.80 + 0.25 * smoothstep(0.0, 0.5, P.y);
  } else if (r == 0) {                                                            // the house from outside: planks from many boats, painted by many hands
    float row = floor(p.y / 0.235), y = fract(p.y / 0.235), x = p.x / 1.9 + twH(vec2(row, 3.0)) * 3.0; vec2 k = vec2(floor(x), row); float h = twH(k); vec3 pc = h < 0.30 ? vec3(0.80, 0.70, 0.54) : h < 0.50 ? vec3(0.42, 0.68, 0.66) : h < 0.66 ? vec3(0.86, 0.50, 0.40) : h < 0.84 ? vec3(0.90, 0.83, 0.70) : vec3(0.30, 0.50, 0.58); float wear = smoothstep(0.50, 0.66, uD(vec2(p.x * 0.35, p.y * 2.2) + h)); c = mix(pc, vec3(0.60, 0.50, 0.38), wear * 0.75) * (0.76 + 0.45 * uD(vec2(p.x * 0.5, p.y * 5.0))); c *= 0.62 + 0.38 * smoothstep(0.0, 0.10, y); c *= 1.0 - 0.6 * uDisc(abs(fract(x) - 0.5) * -1.9 + 0.946, 0.003); n.y += (y - 0.5) * 0.25;
  } else if (r == 1) {                                                            // the lounge: fans of shell to the ceiling
    bool red = P.x < -4.9; uFans(p, red ? 0.40 : 0.31, z, id); float rr = length(z), an = atan(z.x, z.y), rib = 0.5 + 0.5 * cos(an * 15.0); c = red ? mix(vec3(0.80, 0.34, 0.26), vec3(0.98, 0.62, 0.48), rr) : mix(vec3(0.72, 0.60, 0.48), vec3(0.98, 0.90, 0.78), rr); c = mix(c, red ? vec3(0.95, 0.72, 0.52) : id < 0.14 ? vec3(0.60, 0.84, 0.80) : c, red ? step(0.86, id) * 0.6 : 0.65); c *= (0.84 + 0.18 * rib) * (0.72 + 0.28 * smoothstep(0.0, 0.35, rr)); c *= 1.0 - 0.42 * smoothstep(0.90, 1.0, rr); c = uIrid(c, ndv, id + rr * 0.5, 0.42); n = n * 0.25 + vec2(sin(an * 15.0) * 0.12 * rr, 0.10 - rr * 0.18) + z * 0.10; shine = 0.5;
    float da = abs(p.y - 0.92) - 0.032; if (p.y < 0.92) { float pl = fract(p.x / 0.19), h = twH(vec2(floor(p.x / 0.19), 4.0)); c = mix(vec3(0.30, 0.58, 0.58), vec3(0.42, 0.70, 0.67), h) * (0.72 + 0.5 * uD(vec2(p.x * 3.0, p.y * 0.5) + h)); c *= 0.6 + 0.4 * smoothstep(0.0, 0.05, min(pl, 1.0 - pl)); n = (g2.rg - 0.5) * 0.3; shine = 0.1; } c = mix(c, vec3(0.88, 0.76, 0.56) * (0.7 + 0.4 * step(0.4, fract((p.x + p.y * 1.5) * 9.0))), uDisc(da, 0.003));
  } else if (r == 4) {                                                            // the hero's room: evening water, with something kind swimming about in the paint
    c = mix(vec3(0.13, 0.36, 0.42), vec3(0.42, 0.68, 0.68), smoothstep(0.2, 2.6, p.y)) * (0.86 + 0.28 * g1.b); float wv = p.y - 0.80 - 0.05 * sin(p.x * 5.0) - 0.02 * sin(p.x * 13.0 + 1.0); c = mix(c, vec3(0.09, 0.28, 0.36), uDisc(wv, 0.004)); c = mix(c, vec3(0.86, 0.90, 0.80), uDisc(abs(wv) - 0.008, 0.004)); float w2 = p.y - 0.62 - 0.05 * sin(p.x * 4.2 + 2.0); c = mix(c, vec3(0.42, 0.68, 0.68), uDisc(abs(w2) - 0.006, 0.004) * 0.7);
    vec2 u = vec2(p.x * 1.3 + twTime * 0.018, p.y * 2.0), k = floor(u), y = fract(u) - 0.5 - 0.22 * (vec2(twH(k), twH(k + 7.0)) - 0.5); y.y += 0.04 * sin(twTime * 0.7 + twH(k) * 9.0); float fi = max(length(y * vec2(1.0, 2.0)) - 0.13, -9.0), tl = max(abs(y.y) * 1.2 - (-(y.x + 0.10)) * 0.6, -(y.x + 0.24)); float on = step(0.66, twH(k + 3.0)) * step(1.0, p.y) * max(uDisc(fi, 0.02), uDisc(tl, 0.02) * step(y.x, -0.09)); c = mix(c, vec3(0.95, 0.74, 0.42), on * 0.8); glow = on * vec3(0.50, 0.30, 0.10) * (0.5 + 0.3 * sin(twTime + k.x)); 
  } else if (r == 5) {                                                            // the art room: whitewash, and colours that have not dried and do not mean to
    float pl = p.x / 0.24, h = twH(vec2(floor(pl), 6.0)); c = mix(vec3(0.84, 0.80, 0.70), vec3(0.97, 0.94, 0.84), h) * (0.80 + 0.30 * uD(vec2(p.x * 2.4 + h, p.y * 0.35))); c *= 0.66 + 0.34 * smoothstep(0.0, 0.035, min(fract(pl), 1.0 - fract(pl)));
    for (int i = 0; i < 3; i++) { float k = float(i); vec2 u = p * (0.75 + 0.35 * k) + vec2(k * 3.1 + 0.02 * twTime * (k - 1.0), k * 1.7), j = floor(u), y = fract(u) - 0.5 - 0.35 * (vec2(twH(j), twH(j + 9.0)) - 0.5); float an = atan(y.y, y.x), h2 = twH(j + 4.0), rr = length(y) - (0.05 + 0.10 * h2) * (1.0 + 0.22 * sin(an * 5.0 + h2 * 9.0 + twTime * 0.3) + 0.10 * sin(an * 9.0 - twTime * 0.4)); float dr = max(abs(y.x - 0.02) - 0.012, max(y.y, -0.32 * h2 - y.y)); vec3 pc = h2 < 0.25 ? vec3(0.92, 0.42, 0.33) : h2 < 0.5 ? vec3(0.16, 0.60, 0.62) : h2 < 0.75 ? vec3(0.96, 0.68, 0.26) : vec3(0.60, 0.48, 0.82); c = mix(c, pc * (0.85 + 0.3 * g1.b), step(0.55, twH(j + 13.0)) * uDisc(min(rr, dr), 0.012) * 0.92); }
  } else if (r == 6) {                                                            // the quiet room: the inside of a pearl
    float rr = length(vec2(P.x - ${f(QUIET.x)}, P.z - ${f(QUIET.z)}) * 0.4 + vec2(0.0)), w = P.y * 3.2 + sin(p.x * 1.4 + twTime * 0.11) * 0.7; c = mix(vec3(0.52, 0.66, 0.74), vec3(0.93, 0.84, 0.80), smoothstep(0.0, 2.6, P.y + 0.25 * sin(p.x * 1.2))); c *= 0.93 + 0.07 * sin(w * 6.2832); c = uIrid(c, ndv, uD(p * 0.12) * 1.6 + P.y * 0.2, 0.85); n *= 0.15; shine = 0.9; void(rr);
  } else if (r == 3) {                                                            // the desk: everything that ever arrived in a bottle
    vec2 k = p / vec2(0.36, 0.235); k.x += 0.5 * mod(floor(k.y), 2.0); vec2 j = floor(k), y = (fract(k) - 0.5) * vec2(0.36, 0.235); float h = twH(j); c = mix(vec3(0.30, 0.44, 0.34), vec3(0.46, 0.58, 0.42), g1.b); float cell = 0.108 - length(y); c = mix(c, vec3(0.09, 0.16, 0.15), uDisc(-cell, 0.004)); c = mix(c, vec3(0.86, 0.74, 0.54), uDisc(abs(cell) - 0.008, 0.003)); float bo = length(y) - 0.066; vec3 gl = h < 0.4 ? vec3(0.34, 0.72, 0.62) : h < 0.7 ? vec3(0.90, 0.72, 0.42) : vec3(0.62, 0.80, 0.86); if (h > 0.16) { c = mix(c, gl * (0.55 + 0.6 * smoothstep(0.05, -0.05, y.x + y.y)), uDisc(bo, 0.003)); c = mix(c, vec3(0.62, 0.42, 0.28), uDisc(length(y) - 0.024, 0.003)); c = mix(c, vec3(1.0), uDisc(length(y - vec2(-0.03, 0.035)) - 0.008, 0.003) * 0.8); }
  } else {                                                                        // the passage: chamber after chamber of a nautilus
    float s = p.x / 1.15 + 0.10 * sin(P.y * 2.2) + 0.16 * P.y * P.y * 0.18, k = fract(s), ch = floor(s); c = mix(vec3(0.94, 0.80, 0.66), vec3(0.97, 0.92, 0.82), k); float st = smoothstep(0.25, 0.75, uD(vec2(s * 0.7, P.y * 0.16) + 0.3)); c = mix(c, mix(vec3(0.86, 0.50, 0.36), vec3(0.62, 0.34, 0.32), twH(vec2(ch, 2.0))), st * smoothstep(1.3, 2.6, P.y + 0.6 * sin(s * 6.2832)) * 0.85); c *= 1.0 - 0.45 * uDisc(min(k, 1.0 - k) - 0.018, 0.006); c = uIrid(c, ndv, k * 0.7 + ch * 0.13, 0.5); n = n * 0.3 + vec2((0.5 - k) * 0.35, 0.0); shine = 0.6; float da = abs(P.y - 0.95 - 0.03 * sin(p.x * 5.5)) - 0.012; c = mix(c, vec3(0.30, 0.62, 0.62), uDisc(da, 0.003));
  }
  N = normalize(N + U * n.x + W * n.y); vec3 E = uLight(P, N, e, r, to, key), R = reflect(-V, N); if (r != 0 && !flat_) E *= 0.78 + 0.22 * smoothstep(0.0, 0.3, P.y);
  vec3 o = c * E + glow; if (shine > 0.0) { float fr = pow(1.0 - ndv, 3.0); o += (texture(hVolC, uUVW(P + R * 0.7)).rgb * 0.45 + uMist(R) * 0.22 * min(1.0, e)) * (0.08 + 0.8 * fr) * shine; } return uHaze(o, P);
`;
const INDOOR = /* glsl */`
  int r = uRoom(P.xz); vec2 p = P.xz; float key; vec4 g1 = texture2D(twDet, p * 0.62), g2 = texture2D(twDet, p * 2.3 + 0.37); vec3 c, glow = vec3(0.0); vec2 n = (g2.rg - 0.5) * 0.3; N = G; float shine = 0.0;
  if (r == 6) {                                                                   // sand, raked round a light every morning by nobody
    vec2 q = p - vec2(${f(QUIET.x)}, ${f(QUIET.z)}); float R = length(q), an = atan(q.y, q.x), w = R + 0.012 * sin(an * 5.0); float rk = sin(w * 62.0), in_ = smoothstep(0.42, 0.46, R) * smoothstep(1.50, 1.46, R); c = mix(vec3(0.56, 0.55, 0.52), vec3(0.78, 0.74, 0.66), g2.b * 0.6 + 0.4 * g1.b); c *= 1.0 + 0.12 * rk * in_; n += normalize(q + 1e-4) * cos(w * 62.0) * 0.42 * in_; float lr = uDisc(abs(R - 1.15) - 0.018, 0.005), sh = uDisc(abs(fract(an * 3.8197) - 0.5) - 0.12, 0.03) * uDisc(abs(R - 1.15) - 0.045, 0.006); c = mix(c, vec3(0.97, 0.90, 0.80), max(lr, sh)); glow = max(lr, sh) * vec3(0.34, 0.26, 0.15) * (0.6 + 0.4 * sin(twTime * 0.8 - R * 3.0)); float bl = exp(-R * R * 2.2); glow += bl * vec3(0.10, 0.07, 0.03) * uTide.w; }
  else if (r == 5) { vec2 t = p / 0.52, j = floor(t), z = (fract(t) - 0.5) * 0.52; float h = twH(j), ed = 0.26 - max(abs(z.x), abs(z.y)); c = mix(vec3(0.52, 0.50, 0.42), vec3(0.70, 0.66, 0.54), h) * (0.76 + 0.45 * g1.b); c *= 1.0 - 0.45 * smoothstep(0.012, 0.004, ed); for (int i = 0; i < 3; i++) { float s = 0.38 + 0.30 * float(i); vec2 u = p / s + float(i) * 3.7, k = floor(u), y = fract(u) - 0.5; float h2 = twH(k + 11.0); y -= (vec2(twH(k + 3.0), twH(k + 7.0)) - 0.5) * 0.6; float a = atan(y.y, y.x), sr = (length(y) - (0.05 + 0.10 * h2) * (0.62 + 0.38 * abs(cos(a * 2.5 + h2 * 9.0)))) * s; vec3 pc = h2 < 0.25 ? vec3(0.92, 0.42, 0.33) : h2 < 0.5 ? vec3(0.14, 0.56, 0.60) : h2 < 0.75 ? vec3(0.96, 0.68, 0.26) : vec3(0.60, 0.48, 0.82); c = mix(c, pc, uDisc(sr, 0.005) * step(0.45, twH(k + 21.0)) * 0.9); } shine = 0.12; }
  else {                                                                          // decking from a ship that retired here; the sea still shows between the planks
    bool along = P.z < -6.28; vec2 q = along ? p.yx : p; float w = 0.215, row = floor(q.x / w), u = q.y / 2.1 + twH(vec2(row, 3.0)); vec2 j = vec2(row, floor(u)); float h = twH(j), gx = w * 0.5 - abs(fract(q.x / w) - 0.5) * w, gz = (0.5 - abs(fract(u) - 0.5)) * 2.1; c = mix(vec3(0.54, 0.44, 0.33), vec3(0.80, 0.70, 0.54), h * 0.5 + 0.55 * uD(vec2(q.x * 1.6 + h * 7.0, q.y * 0.14))) * (0.74 + 0.42 * uD(vec2(q.x * 6.0 + h, q.y * 0.4))); if (h > 0.90) c = mix(c, vec3(0.42, 0.68, 0.66), 0.55); if (h < 0.06) c = mix(c, vec3(0.86, 0.50, 0.40), 0.55);
    float gp = smoothstep(0.0085, 0.0045, min(gx, gz)); c = mix(c, vec3(0.03, 0.16, 0.19), gp); glow = gp * vec3(0.10, 0.62, 0.60) * (0.35 + 0.65 * uD(p * 0.5 + twTime * 0.01)) * 0.75; float nl = length(vec2(gx - 0.025, gz - 0.05)) - 0.007; c = mix(c, vec3(0.86, 0.64, 0.34), uDisc(nl, 0.002)); n = (g2.rg - 0.5) * 0.35; shine = 0.35; }
  N = normalize(N + vec3(n.x, 0.0, n.y)); vec3 E = uLight(P, N, e, r, to, key), R = reflect(-V, normalize(mix(G, N, 0.3))); float fr = pow(1.0 - max(0.0, dot(G, V)), 3.0); vec3 o = c * E + glow; if (shine > 0.0) o += (texture(hVolC, uUVW(P + R * 0.8)).rgb * 0.5 + uMist(R) * 0.30 * min(1.2, e)) * (0.05 + 0.6 * fr) * shine; return uHaze(o, P);
`;
const GROUND = /* glsl */`
  vec2 p = P.xz; float key; vec4 g1 = texture2D(twDet, p * 0.62), g2 = texture2D(twDet, p * 2.3 + 0.37), g3 = texture2D(twDet, p * 6.1); N = G; vec3 c, glow = vec3(0.0); vec2 n = (g2.rg - 0.5) * 0.5; float soft = 0.10 * (g1.b - 0.5), shine = 0.0;
  float ter = min(uRect(p, ${V4(TERRACE)}), uRect(p, vec4(${f(GLASS.x - GLASS.w / 2)}, ${f(GLASS.z - GLASS.d / 2 - 0.45)}, ${f(GLASS.x + GLASS.w / 2)}, ${f(GLASS.z + GLASS.d / 2)}))), bed = min(min(uRect(p, ${V4(BEDS[0])}), uRect(p, ${V4(BEDS[1])})), length(p - vec2(${f(TREE[0])}, ${f(TREE[1])})) - ${f(TREE[2])}), grav = uRect(p, ${V4(GRAVEL)}), run = uRect(p, ${V4(RUN)}), st = 9.0, sid = 0.0; vec2 sz = vec2(0.0);
  vec2 S[${STONES.length}]; ${STONES.map((s, i) => `S[${i}] = vec2(${f(s[0])}, ${f(s[1])});`).join(' ')} for (int i = 0; i < ${STONES.length}; i++) { vec2 d = p - S[i]; float l = length(d) - 0.29; if (l < st) { st = l; sid = float(i); sz = d; } }
  vec3 sand = mix(vec3(0.60, 0.50, 0.34), vec3(0.88, 0.78, 0.56), g2.b * 0.5 + g3.b * 0.5) * (0.88 + 0.16 * sin((p.y + 0.35 * uD(p * 0.3) * 4.0 + 0.2 * sin(p.x * 0.9)) * 21.0)); 
  if (ter < 0.0) {                                                                // terrace: the backs of old turtles, who like the company
    vec3 a = uCell(p * 1.12 + 0.3); float h = a.z, ed = a.y - a.x, rg = fract(a.x * 7.5); c = mix(vec3(0.42, 0.44, 0.33), vec3(0.66, 0.58, 0.42), h); if (h > 0.72) c = mix(c, vec3(0.40, 0.60, 0.56), 0.6); if (h < 0.15) c = mix(c, vec3(0.78, 0.48, 0.38), 0.5); c *= (0.70 + 0.50 * g1.b) * (0.86 + 0.16 * smoothstep(0.2, 0.5, rg) * smoothstep(1.0, 0.8, rg)); float jo = smoothstep(0.10, 0.03, ed); c = mix(c, sand * 0.85, jo); n += vec2(uD(p * 1.12) - 0.5, 0.0) * 0.2 * (1.0 - jo); shine = 0.4 * (1.0 - jo); }
  else if (bed < 0.0) { c = mix(vec3(0.20, 0.17, 0.15), vec3(0.40, 0.33, 0.26), g3.b * g2.b * 1.7); }
  else if (grav < 0.0) {                                                          // pearls, swept up from under everybody's bed
    vec3 a = uCell(p * 17.0); float h = a.z, far = smoothstep(2.0, 7.0, distance(P, cameraPosition)); vec3 k = h < 0.5 ? vec3(0.90, 0.84, 0.74) : h < 0.72 ? vec3(0.95, 0.72, 0.64) : h < 0.9 ? vec3(0.62, 0.80, 0.78) : vec3(0.72, 0.64, 0.84); c = mix(k * (1.15 - 1.1 * a.x), vec3(0.72, 0.66, 0.57), far * 0.85); c = mix(vec3(0.42, 0.38, 0.32), c, max(far, smoothstep(0.02, 0.14, a.y - a.x))) * (0.84 + 0.3 * g1.b); shine = 0.25; }
  else {                                                                          // sea grass on sand, combed by whatever goes by
    float th = smoothstep(0.30, 0.62, g1.b * 0.6 + uD(p * 0.17) * 0.5); vec3 gr = mix(vec3(0.090, 0.260, 0.170), vec3(0.250, 0.460, 0.230), g3.b * 0.7 + 0.3 * g2.b); c = mix(sand * vec3(0.80, 0.92, 0.80), gr, 0.40 + 0.50 * th); float rr = smoothstep(0.06, -0.06, run + soft); c = mix(c, sand, rr);
    float an = atan(sz.x, sz.y), rib = 0.5 + 0.5 * cos(an * 13.0), rs = (st + 0.29) / 0.29; vec3 fanc = mix(vec3(0.92, 0.62, 0.52), vec3(0.98, 0.88, 0.76), rs) * (0.80 + 0.24 * rib) * (0.9 + 0.1 * cos(rs * 20.0)); fanc = uIrid(fanc, clamp(dot(G, V), 0.0, 1.0), sid * 0.21, 0.35); float s = uDisc(st + 0.012 * rib, 0.008); c *= 1.0 - 0.4 * smoothstep(0.06, 0.0, abs(st)); c = mix(c, fanc, s); shine = 0.5 * s; }
  N = normalize(N + vec3(n.x, 0.0, n.y)); vec3 E = uLight(P, N, e, 0, to, key), R = reflect(-V, normalize(mix(G, N, 0.3))); float fr = pow(1.0 - max(0.0, dot(G, V)), 4.0); vec3 o = c * E + glow + shine * uMist(R) * (0.06 + 0.6 * fr) * min(1.2, e);
  if (uTide.z > 0.0) { float R2 = length(p - uTide.xy), l = uDisc(abs(R2 - 3.35) - 0.03, 0.01) * step(0.3, fract(atan(p.y - uTide.y, p.x - uTide.x) * 3.8197 + twTime * 0.08)); o += uTide.z * l * vec3(0.95, 0.75, 0.42); }
  return uHaze(o, P);
`;
export const UNIT_GLSL = HELP + cut('float twEven', 'vec3 twMagic(').replace(/vec3 twStone[\s\S]*?\n}\n/, '').replace(/vec3 twMoss[^\n]*\n/, '') + /* glsl */`
vec3 twMagic(vec3 light, vec3 base, vec3 P, vec3 N, vec3 G) {
  vec3 V = normalize(cameraPosition - P), to; float e = twEven(light, base);
#ifdef UN_NONE
  return vec3(0.0);
#endif
#ifdef TW_FLORA
${FLORA}
#else
#if defined(TW_PLAIN) || defined(TW_SPIRIT)
  // people are people, on both sides; only the light on them is wet
  { int r = uRoom(P.xz); float key; vec3 E = uLight(P, N, e, r, to, key); return uHaze(base * (E * 0.80 + uAmb(N, r) * 0.45) + pow(max(0.0, 1.0 - abs(dot(N, V))), 3.0) * (E * 0.10 + vec3(0.06, 0.12, 0.12)), P); }
#else
#ifdef UN_SHELL
${SHELL}
#else
#ifdef UN_INDOOR
${INDOOR}
#else
#ifdef UN_GROUND
${GROUND}
#else
  { int r = uRoom(P.xz + G.xz * 0.05); float key; vec3 A = abs(G), c; vec2 q = A.y > max(A.x, A.z) ? P.xz : A.x > A.z ? P.zy : P.xy; vec4 g1 = texture2D(twDet, q * 0.8);
#ifdef UN_CLEAR
    return uMist(reflect(-V, N)) * 0.7 + uCau(P) * 0.35;
#else
#ifdef UN_GRASS
    float l = dot(base, vec3(0.3, 0.6, 0.1)) * 6.0; c = mix(vec3(0.060, 0.250, 0.200), vec3(0.340, 0.620, 0.300), clamp(l * (0.6 + 0.8 * g1.b), 0.0, 1.0)); c = mix(c, vec3(0.86, 0.62, 0.40), step(0.93, twH(floor(P.xz * 9.0))) * 0.55); if (dot(N, V) < 0.0) N = -N;
#else
#ifdef UN_LEAF
    float l = clamp(dot(base, vec3(0.4, 0.5, 0.1)) * 4.0, 0.0, 1.0), k = uD(P.xy * 0.31 + P.zz * 0.23); bool fl = base.r > base.g * 1.15; c = fl ? mix(vec3(0.95, 0.42, 0.40), vec3(0.98, 0.78, 0.52), g1.b) : k < 0.42 ? mix(vec3(0.10, 0.36, 0.33), vec3(0.32, 0.66, 0.54), l) : k < 0.62 ? mix(vec3(0.34, 0.42, 0.14), vec3(0.74, 0.70, 0.30), l) : mix(vec3(0.44, 0.22, 0.42), vec3(0.80, 0.52, 0.72), l); if (dot(N, V) < 0.0) N = -N;
#else
#ifdef UN_PICTURE
    // what the hero has painted goes on by itself
#ifdef USE_MAP
    { vec2 w = vec2(sin(vMapUv.y * 60.0 + twTime * 0.9), cos(vMapUv.x * 52.0 + twTime * 0.7)) * 0.0022; vec3 a = texture2D(map, vMapUv + w).rgb; float hi = uNet(vMapUv * 1.7); c = a * (0.96 + 0.35 * hi) + a * a * 0.25; vec3 E = uLight(P, N, e, r, to, key); return c * (0.35 + 0.75 * min(E, vec3(1.3))); }
#else
    c = base;
#endif
#else
    c = mix(vec3(dot(base, vec3(0.33))), base, 1.15) * vec3(0.92, 1.06, 1.02) * (0.82 + 0.30 * g1.b);
#endif
#endif
#endif
    vec3 E = uLight(P, N, e, r, to, key); return uHaze(c * E, P);
#endif
  }
#endif
#endif
#endif
#endif
#endif
}
`;
