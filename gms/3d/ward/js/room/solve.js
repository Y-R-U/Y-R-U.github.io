// The empty room's own light, worked out on the processor. Knows nothing of three.js: it runs in the worker (js/engine/paint.js).
import { W, D, H, PANELS, RAFT, WIN } from './spec.js';

export const G = 16;   // radiosity cells per face side
const FACES = [   // origin, u axis, v axis, inward normal
  { o: [-W, 0, -D], u: [2 * W, 0, 0], v: [0, 0, 2 * D], n: [0, 1, 0], k: 'floor' },
  { o: [-W, H, -D], u: [2 * W, 0, 0], v: [0, 0, 2 * D], n: [0, -1, 0], k: 'ceil' },
  { o: [-W, 0, -D], u: [0, 0, 2 * D], v: [0, H, 0], n: [1, 0, 0], k: 'w' },
  { o: [W, 0, -D], u: [0, 0, 2 * D], v: [0, H, 0], n: [-1, 0, 0], k: 'e' },
  { o: [-W, 0, -D], u: [2 * W, 0, 0], v: [0, H, 0], n: [0, 0, 1], k: 'n' },
  { o: [-W, 0, D], u: [2 * W, 0, 0], v: [0, H, 0], n: [0, 0, -1], k: 's' },
];
const ALB = { floor: [0.45, 0.46, 0.44], ceil: [0.78, 0.76, 0.73], w: [0.64, 0.67, 0.64], e: [0.64, 0.67, 0.64], n: [0.74, 0.74, 0.71], s: [0.72, 0.73, 0.70] };
const PANEL_L = [10.4, 9.5, 8.5], STRIP_L = [11.0, 9.6, 7.6], WINDOW_L = [1.8, 1.98, 2.2];

export const madeFrom = () => JSON.stringify([W, D, H, G, FACES, ALB, PANELS, RAFT, WIN, PANEL_L, STRIP_L, WINDOW_L]) + solveRoom;
export function solveRoom() {
  const N = 6 * G * G, P = new Float32Array(N * 3), A = new Float32Array(6), E = new Float32Array(N * 3), S = 6;
  const overlap = (a0, a1, b0, b1) => Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));
  FACES.forEach((f, i) => {
    A[i] = Math.hypot(...f.u) * Math.hypot(...f.v) / (G * G);
    for (let b = 0; b < G; b++) for (let a = 0; a < G; a++) {
      const c = i * G * G + b * G + a;
      for (let k = 0; k < 3; k++) P[c * 3 + k] = f.o[k] + f.u[k] * (a + 0.5) / G + f.v[k] * (b + 0.5) / G;
      const x0 = -W + 2 * W * a / G, x1 = x0 + 2 * W / G;
      if (f.k === 'ceil') {
        const z0 = -D + 2 * D * b / G, z1 = z0 + 2 * D / G, cell = (x1 - x0) * (z1 - z0); let p = 0, s = 0;
        for (const q of PANELS) p += overlap(x0, x1, q.x - q.w / 2, q.x + q.w / 2) * overlap(z0, z1, q.z - q.d / 2, q.z + q.d / 2);
        for (const e of [-1, 1]) s += overlap(x0, x1, e * RAFT.strip - RAFT.stripW / 2, e * RAFT.strip + RAFT.stripW / 2) * overlap(z0, z1, RAFT.z0, RAFT.z1);
        for (let k = 0; k < 3; k++) E[c * 3 + k] = (p * PANEL_L[k] + s * STRIP_L[k]) / cell;
      } else if (f.k === 'n') {
        const y0 = H * b / G, y1 = y0 + H / G, w = overlap(x0, x1, -WIN.w / 2, WIN.w / 2) * overlap(y0, y1, WIN.sill, WIN.top) / ((x1 - x0) * (y1 - y0));
        for (let k = 0; k < 3; k++) E[c * 3 + k] = w * WINDOW_L[k];
      }
    }
  });
  let L = E.slice();
  const B = new Float32Array(N * 3);
  const FF = new Float32Array(N * N);
  for (let i = 0; i < N; i++) { const fi = FACES[i / (G * G) | 0].n; let sum = 0;
    for (let j = 0; j < N; j++) { const jf = j / (G * G) | 0, fj = FACES[jf].n;
      const dx = P[j * 3] - P[i * 3], dy = P[j * 3 + 1] - P[i * 3 + 1], dz = P[j * 3 + 2] - P[i * 3 + 2], r2 = dx * dx + dy * dy + dz * dz;
      const ci = dx * fi[0] + dy * fi[1] + dz * fi[2], cj = -(dx * fj[0] + dy * fj[1] + dz * fj[2]);
      if (ci > 0 && cj > 0) sum += FF[i * N + j] = ci * cj * A[jf] / (r2 * (Math.PI * r2 + A[jf])); }
    for (let j = 0; j < N; j++) FF[i * N + j] /= sum; }
  for (let it = 0; it < S; it++) {
    for (let i = 0; i < N; i++) { const al = ALB[FACES[i / (G * G) | 0].k]; let r = 0, g = 0, b = 0;
      for (let j = 0; j < N; j++) { const w = FF[i * N + j]; if (w) { r += L[j * 3] * w; g += L[j * 3 + 1] * w; b += L[j * 3 + 2] * w; } }
      B[i * 3] = E[i * 3] + al[0] * r; B[i * 3 + 1] = E[i * 3 + 1] + al[1] * g; B[i * 3 + 2] = E[i * 3 + 2] + al[2] * b; }
    L = B.slice();
  }
  // Soften the lookup copy: each baked direction stands for a ~13 degree cone, so sharp panels would leave streaks.
  for (let pass = 0; pass < 3; pass++) { const src = L.slice();
    for (let i = 0; i < N; i++) { const f0 = i - i % (G * G), a = i % G, b = (i % (G * G)) / G | 0; const c = [0, 0, 0]; let w = 0;
      for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const k = (2 - Math.abs(x)) * (2 - Math.abs(y)), aa = a + x, bb = b + y;
        const j = f0 + (bb < 0 ? 0 : bb >= G ? G - 1 : bb) * G + (aa < 0 ? 0 : aa >= G ? G - 1 : aa); w += k; for (let q = 0; q < 3; q++) c[q] += src[j * 3 + q] * k; }
      for (let q = 0; q < 3; q++) L[i * 3 + q] = c[q] / w; } }
  const data = new Float32Array(G * 3 * G * 2 * 4);
  for (let i = 0; i < N; i++) { const face = i / (G * G) | 0, c = i % (G * G), x = (face % 3) * G + c % G, y = (face / 3 | 0) * G + (c / G | 0), o = (y * G * 3 + x) * 4;
    data[o] = L[i * 3]; data[o + 1] = L[i * 3 + 1]; data[o + 2] = L[i * 3 + 2]; data[o + 3] = 1; }
  return data;
}
