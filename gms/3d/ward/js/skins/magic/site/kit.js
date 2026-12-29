// Shapes of the keep: bone, black iron, split oak, cord. A thing is drawn once per kind and variant and used wherever that kind stands.
import * as THREE from 'three';
import { Form, tube as formTube, lathe, spline, noise, rng, shade, plate, roundPoly, rock, flame, candle, rune, ball, rbox, surf, pillow } from '../form.js';
import { form, join, forget, fallen } from '../unit/kit.js';
export { THREE, Form, lathe, spline, noise, rng, shade, plate, roundPoly, rock, flame, candle, rune, ball, rbox, surf, pillow, form, join, forget, fallen };
export const tube = (p, r, o) => formTube(p.map(q => q.isVector3 ? q : new THREE.Vector3(...q)), r, o);
export const { sin, cos, PI, abs, min, max, sqrt, hypot } = Math, X90 = [PI / 2, 0, 0], TAU = PI * 2;
export const OAK = '#5b4632', OAKD = '#3a2c20', PALE = '#7b6448', IRON = '#34363a', RUST = '#5e3420', BONE = '#a89c80', BONED = '#7d7259', CORD = '#6d5a3c', STONE = '#6f7074', STONED = '#4e5054', RAG = '#4a2320', RAGB = '#2f3640', WAX = '#d8c9a0', GILT = '#a8803a', RED = '#7c1f1c';
export const IR = { grain: 0.55, wet: true }, OK = { grain: 0.85 }, BO = { grain: 0.55 };
// split, never planed: grain along the longest side
export const beam = (k, w, h, d, p, r = null, c = OAK, seed = 1, o = {}) => k.add(shade(rbox(w, h, d, min(w, h, d) * 0.16), (x, y, z) => { const L = w > h && w > d ? x : h > d ? y : z, a = w > h && w > d ? y + z : h > d ? x + z : x + y; return 0.66 + 0.45 * noise(a * 34 + seed * 7, L * 2.4); }), c, { ...OK, p, r, ...o });
export const iron = (k, P, r, o = {}, c = IRON) => k.add(tube(P, r, { radial: o.radial || 5 }), c, { ...IR, ...o });
export const curve = (P, n = 8) => spline(P, n);
// a long bone from a to b with its two heads
export function bone(k, a, b, r, o = {}, c = BONE) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()));
  k.at(a, [q.x, q.y, q.z], () => { k.add(shade(tube([[0, 0, 0], [r * 0.35, L * 0.35, 0], [-r * 0.2, L * 0.7, r * 0.2], [0, L, 0]], t => r * (0.72 + 0.75 * abs(2 * t - 1) ** 5), { radial: r > 0.03 ? 7 : 5 }), (x, y) => 0.72 + 0.35 * noise(y * 9, x * 20)), c, { ...BO, ...o }); if (r > 0.012) for (const y of [0, L]) for (const s of [-1, 1]) k.add(ball(r * 1.05, r * 0.95, r * 0.9, r > 0.03 ? 8 : 5), c, { ...BO, p: [s * r * 0.72, y, 0], ...o }); });
}
export const lash = (k, p, r, r3 = null, n = 3, c = CORD) => k.at(p, r3, () => { for (let i = 0; i < n; i++) k.add(tube(Array.from({ length: 8 }, (_, j) => [cos(j * TAU / 7) * r, (i - (n - 1) / 2) * 0.016 + 0.004 * sin(j * 2 + i), sin(j * TAU / 7) * r]), 0.009, { radial: 4, cap: false }), c, { grain: 0.8 }); });
export function skull(k, s, o = {}) {
  k.at(o.p, o.r, () => { k.add(shade(ball(s * 0.5, s * 0.47, s * 0.6, 12), (x, y, z) => 0.75 + 0.3 * noise(x * 20, z * 20 + y * 9)), BONE, { ...BO, p: [0, s * 0.55, -s * 0.06] }); k.add(rbox(s * 0.5, s * 0.36, s * 0.4, s * 0.1), BONE, { ...BO, p: [0, s * 0.2, s * 0.28] });
    for (const q of [-1, 1]) { k.add(ball(s * 0.16, s * 0.15, s * 0.10, 7), '#070606', { grain: 0, p: [q * s * 0.2, s * 0.5, s * 0.46] }); if (o.lit) k.add(ball(s * 0.05, s * 0.05, s * 0.04, 5), '#ff8a35', { glow: 1, p: [q * s * 0.2, s * 0.5, s * 0.52] }); if (o.horn) k.add(tube(spline([[q * s * 0.42, s * 0.75, 0], [q * s * 0.85, s * 1.0, -s * 0.1], [q * s * 1.0, s * 1.5, s * 0.05]], 6), t => s * 0.13 * (1 - 0.9 * t), { radial: 5 }), OAKD, { grain: 0.8 }); }
    k.add(lathe([[0, 0], [s * 0.05, 0], [0, s * 0.13]], 3), '#070606', { grain: 0, p: [0, s * 0.3, s * 0.485] }); for (let i = -2; i <= 2; i++) k.add(rbox(s * 0.07, s * 0.09, s * 0.05, 0), '#c9bea0', { p: [i * s * 0.095, s * 0.045, s * 0.46] }); });
}
// cloth that has been out in all weathers: hangs from y down by l, torn below
export const rag = (k, x, y, z, w, l, c = RAG, o = {}) => k.add(surf((u, v) => { const e = l * (1 - 0.32 * abs(sin(u * 9.7 + w * 5)) * v); return [x + (u - 0.5) * w * (1 - 0.12 * v), y - e * v, z + 0.035 * sin(u * 11 + v * 2) * (0.35 + v)]; }, max(4, Math.round(w * 9)), 5), c, { grain: 0.75, sway: (a, b) => (o.wind ?? 1.1) * max(0, y - b), ...o });
export const stud = (k, x, y, z, s = 0.016, o = {}) => k.add(ball(s, s, s * 0.6, 5), IRON, { ...IR, p: [x, y, z], ...o });
export const chain = (k, a, b, n, r = 0.026) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; k.add(tube(Array.from({ length: 9 }, (_, j) => [cos(j * TAU / 8) * r * 0.62, sin(j * TAU / 8) * r * 1.25, 0]), r * 0.24, { radial: 4, cap: false }), IRON, { ...IR, p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], r: [0, i % 2 * PI / 2, 0] }); } };
export const chips = (k, n, y, c, s = 0.05, from = 2) => { for (let i = 0; i < n; i++) k.part('chip' + i, { hidden: true, loose: from + i % (4 - from), size: s / 2, flat: true, pivot: [0, y, 0] }).add(rock(s * (1.2 + 0.4 * sin(i * 3)), s * 0.7, s, i + 3, s * 0.18, 4), Array.isArray(c) ? c[i % c.length] : c, { grain: 0.7, p: [0, y, 0], r: [0, i * 2, 0] }); k.part('main'); };
