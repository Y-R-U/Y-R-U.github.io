// Three rotten logs beside the track: their bark, broken ends and what grows on them. Lying along x, metres. Used by props.js and by js/mobs/log, so that all of them look alike.
import { geom, noise, rng, tube, lathe, ball } from '../../props/geo.js';
import * as THREE from 'three';
const { sin, cos, PI, abs, min, max } = Math, TAU = PI * 2, rgb = h => new THREE.Color(h).toArray(), mix = (a, b, t) => a.map((q, i) => q + (b[i] - q) * t);
export const LOG = { l: 3.1, r: 0.40, y: 0.33 };
const BARK = rgb('#57483a'), DEEP = rgb('#2b221a'), HEART = rgb('#94683c'), DARK = rgb('#1b120b'), MOSS = rgb('#55622e'), MUD = '#8f5a36';
// how far the bark is from the middle at angle a (0 = side, a quarter = top) and x; and how deep in a furrow that is, 0..1
export function bark(a, x, v, r = LOG.r) {
  const c = cos(a), s = sin(a), big = noise(c * 1.3 + v * 5.1, s * 1.3 + x * 0.75 + 3), f = min(1, abs(noise(c * 5.2 + v * 9.3 + x * 0.35, s * 5.2 + x * 0.8 + v)) * 3.2), g = min(1, abs(noise(x * 3.1 + c * 1.2, s * 2.4 + v * 7)) * 5);
  const deep = 1 - min(f, 0.45 + 0.55 * g); return [r * (1 + 0.10 * big + 0.05 * sin(x * 1.7 + v * 2) - 0.05 * max(0, abs(x) - 1.2)) - 0.040 * deep, deep];
}
// rings: [(a) => [x, y, z, rgb]], all round
export function loft(rings, n) {
  const pos = [], col = [], ix = []; for (const f of rings) for (let i = 0; i < n; i++) { const q = f(i / n * TAU); pos.push(q[0], q[1], q[2]); col.push(...q[3]); }
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n, a = j * n + i, b = j * n + k, c = a + n, d = b + n; ix.push(a, b, d, a, d, c); }
  const g = geom(pos, new Float32Array(pos.length), new Float32Array(pos.length / 3 * 2), ix); g.computeVertexNormals(); g.setAttribute('rgb', new THREE.Float32BufferAttribute(col, 3)); return g;
}
const at = (x, r, a, c) => [x, LOG.y + sin(a) * r * (sin(a) < 0 ? 0.92 : 1), cos(a) * r, c];
const jag = (a, v, s) => 0.10 * noise(cos(a) * 3.4 + v * 3 + s, sin(a) * 3.4 + s * 2) + 0.05 * noise(a * 5 + s, v);
// from x0 to x1; an end that is not open is a torn face of heartwood, and fits the one it was torn from
export function trunk(v, { x0 = -LOG.l / 2, x1 = LOG.l / 2, open0 = true, open1 = true, n = 18, m = 12 } = {}) {
  const side = (x, a) => { const [r, d] = bark(a, x, v), up = max(0, sin(a)), k = mix(mix(BARK, DEEP, d * 0.9), MOSS, 0.75 * up * up * min(1, max(0, noise(x * 1.6 + v * 4, cos(a) * 2) * 2 + 0.25)) * (1 - d * 0.6)), w = 0.80 + 0.35 * noise(x * 5, a * 3 + v) - 0.35 * max(0, -sin(a)); return at(x, r, a, k.map(q => q * w)); };
  const end = (x, s, open) => { const e = a => x + s * jag(a, v, x > 0 === open ? 1 : 2) * (open ? 1.3 : 1), R = a => bark(a, x, v)[0], ring = (k, d, c) => a => at(open ? e(a) - s * d : e(a) - s * d * (0.6 + 0.8 * noise(cos(a) * 2 * k + 5, sin(a) * 2 * k)), R(a) * k, a, c);
    if (n <= 10) return open
      ? [ring(0.01, 0.72, DARK), ring(0.60, 0.30, DARK), ring(0.70, 0.03, HEART), a => side(e(a), a)]
      : [ring(0.01, 0.10, mix(HEART, DARK, 0.6)), ring(0.80, 0.02, HEART), a => side(e(a), a)];
    return open ? [ring(0.01, 0.75, DARK), ring(0.52, 0.72, DARK), ring(0.60, 0.30, mix(DARK, HEART, 0.25)), ring(0.70, 0.03, mix(HEART, DARK, 0.25)), ring(0.90, 0.0, HEART), a => { const q = side(e(a), a); return q; }] : [ring(0.01, 0.10, mix(HEART, DARK, 0.6)), ring(0.45, 0.10, mix(HEART, DARK, 0.45)), ring(0.80, 0.02, HEART), a => side(e(a), a)]; };
  const body = Array.from({ length: m - 1 }, (_, i) => a => side(x0 + (x1 - x0) * (i + 1) / m, a)); return loft([...end(x0, -1, open0), ...body, ...end(x1, 1, open1).reverse()], n);
}
const one = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), q = rgb(c); for (let i = 0; i < n; i++) a.set(q, i * 3); g.setAttribute('rgb', new THREE.BufferAttribute(a, 3)); return g; };
// where on the bark
export const spot = (x, a, v, out = 0) => { const r = bark(a, x, v)[0] + out; return [x, LOG.y + sin(a) * r, cos(a) * r]; };
// what sticks out of it and grows on it: [{ x, g }]
export function growth(v, lean = 1) {
  const R = rng(v * 31 + 7), l = [], put = (x, g, c) => l.push({ x, g: one(g, c) });
  for (const [x, a, h] of [[[-0.85, 1.05, 0.34], [0.95, 2.35, 0.20]], [[0.55, 1.9, 0.38], [-1.1, 0.75, 0.17]], [[-0.30, 2.2, 0.30], [1.05, 0.9, 0.24]]][(v - 1) % 3]) { const p = spot(x, a, v, -0.06), q = [x + 0.10 * h / 0.3, p[1] + sin(a) * h, p[2] + cos(a) * h]; put(x, tube([p, [(p[0] + q[0]) / 2 + 0.02, (p[1] + q[1]) / 2 + 0.02, (p[2] + q[2]) / 2], q], t => 0.085 - 0.045 * t, { radial: lean < 1 ? 4 : 7 }), '#4b3d30'); }
  // a row of shelves, low down on one side
  for (let i = 0; i < 6 * lean; i++) { const x = (v - 2) * 0.55 - 0.45 + i * 0.16, a = (v % 2 ? 0.25 : PI - 0.25) + 0.35 * sin(i * 2.1), s = 0.055 + 0.045 * R(), p = spot(x, a, v, 0.0), g = lathe([[0, 0.020], [s * 0.7, 0.014], [s, 0], [s * 0.6, -0.010]], lean < 1 ? 5 : 8, { crease: 120 }); g.applyMatrix4(new THREE.Matrix4().makeTranslation(...p)); put(x, g, i % 2 ? '#a8763f' : '#8f6a45'); }
  // covered ways of dried mud, up from the ground
  for (let i = 0; i < 3 * lean; i++) { const x = -1.0 + 0.9 * i + 0.3 * R(), s = i % 2 ? 1 : -1, a = k => s > 0 ? -0.75 + 1.5 * k : PI + 0.75 - 1.5 * k; put(x, tube([0, 0.34, 0.67, 1].map(k => spot(x + 0.12 * sin(k * 5 + i), a(k), v, 0.012)), t => 0.030 - 0.010 * t, { radial: lean < 1 ? 3 : 5 }), MUD); }
  for (let i = 0; i < 4 * lean; i++) { const x = -1.2 + 0.75 * i + 0.2 * R(), a = 1.2 + 0.8 * R(), p = spot(x, a, v, -0.02), g = ball(0.13 + 0.05 * R(), 0.045, 0.11, lean < 1 ? 6 : 8); g.applyMatrix4(new THREE.Matrix4().makeRotationX(PI / 2 - a)); g.applyMatrix4(new THREE.Matrix4().makeTranslation(...p)); put(x, g, '#4f5f2b'); }
  return l;
}
export const paintOf = g => g.attributes.rgb.array;
