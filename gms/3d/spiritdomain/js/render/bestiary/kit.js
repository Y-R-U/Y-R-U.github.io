import { Voxels, emis } from '../model.js';

// Shared bits for anomaly bodies. Voxels are 1/16 m; +z faces the camera; light comes from the upper left.
export const S = Math.sin, C = Math.cos, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => 1 - (1 - k) ** 3;
export const hash = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
export const phase = (s) => ({ w: s.act === 'wind' ? ease(s.k) : 0, r: s.act === 'rec' ? 1 - clamp(s.k * 1.6, 0, 1) : 0 });
export const box = (w, h, d, fn) => { const v = new Voxels(w, h, d); for (let y = 0; y < h; y++) for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) { const c = fn(x, y, z); if (c) v.set(x, y, z, c); } return v; };
export const front = (v, x, y, c) => { for (let z = v.d - 1; z >= 0; z--) if (v.get(x, y, z) >= 0) { v.set(x, y, z, c); return; } };
export const top = (v, x, z, c) => { for (let y = v.h - 1; y >= 0; y--) if (v.get(x, y, z) >= 0) { v.set(x, y, z, c); return; } };
export { emis, Voxels };
// P = [light, mid, dark, ink]. Lit from the top-left: the top rows and the left third are light, the right and back dark.
export const tone = (P, w, h, d) => (x, y, z) => (y >= h - 1 ? P[0] : x < w * 0.3 ? (y > h * 0.6 ? P[0] : P[1]) : x > w * 0.72 || z < d * 0.25 ? P[3] : P[2]);
// An ellipsoid filling a w x h x d box, toned. p > 2 squares it off.
export const blob = (w, h, d, P, p = 3, extra) => { const v = new Voxels(w, h, d), t = tone(P, w, h, d); v.ball(w / 2, h / 2, d / 2, w / 2, h / 2, d / 2, (x, y, z, ny) => extra?.(x, y, z, ny) || t(x, y, z), p); return v; };
export const slab = (w, h, d, P, extra) => { const t = tone(P, w, h, d); return box(w, h, d, (x, y, z) => extra?.(x, y, z) ?? t(x, y, z)); };
// A limb hanging from its pivot (top centre).
export const limb = (w, len, d, P, end) => box(w, len, d, (x, y, z) => (y < (end?.n || 0) ? end.c : x === 0 ? P[1] : x === w - 1 ? P[3] : P[2]));
export const eyes = (v, pts, c) => { for (const [x, y] of pts) front(v, x, y, c); return v; };
export const G = { white: emis('ffffff'), mag: emis('ff4fd8'), cyan: emis('6ffcff'), red: emis('ff4a3c'), orange: emis('ffa040'), yellow: emis('ffe27a'), green: emis('b8ffd0'), lime: emis('d8ff6c'), ice: emis('c8f4ff'), gold: emis('ffd870'), violet: emis('c890ff'), pink: emis('ff7cc8') };
// A body: parts(A) -> {slot: part}, slots, animate(J, s), plus look: fps, tilt, goo:[body, glow], death style.
export const def = (o) => ({ fps: 10, tilt: 0.36, death: 'shatter', ...o });
