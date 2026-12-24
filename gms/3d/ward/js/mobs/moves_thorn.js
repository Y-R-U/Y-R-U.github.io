// Keeps very still, creaks, and is suddenly closer. Folded over its own claws unless it strikes.
import { bell, ss, wob, out, clamp, lerp } from './quad.js';
const { sin, cos, PI, abs } = Math;
const H = (s, x, y, z, w = 0, k = 1) => s > 0 ? { hl: k, hlx: x, hly: y, hlz: z, wl: w } : { hr: k, hrx: -x, hry: y, hrz: z, wr: w }, both = (x, y, z, w, k) => ({ ...H(1, x, y, z, w, k), ...H(-1, x, y, z, w, k) });
const mixIn = (o, p, k) => { for (const c in p) o[c] = (o[c] || 0) * (1 - k) + p[c] * k; return o; };
const claws = (k = 1) => both(0.40, -0.40, 0.34, -0.5, k);
const LOW = { squash: 0.55, arch: 0.30, nod: -0.28 };                     // how it always stands: folded, knuckles near the ground
// long stillness, then a creak
const creak = (t, s = 0) => { const q = (t * 0.45 + s) % 1; return q < 0.10 ? sin(q / 0.10 * PI) : 0; };
const stand = (t, m) => ({ ...LOW, ...claws(), anger: 0.9, lid: 0.2, look: 0.45 * Math.sign(sin(t * 0.7 + m.id)) * ss(0, 0.5, abs(sin(t * 0.7 + m.id))), tilt: 0.30 * creak(t, m.id * 0.37), roll: 0.02 * sin(t * 0.9), puff: 0.025 * sin(t * 1.3), jaw: 0.05 + 0.35 * creak(t, m.id * 0.37) });
export const idles = {
  // smells the ground, head swinging close over it
  mutter: { dur: 3.4, f: (u, t, m) => { const k = bell(u, 0, 1); return { ...stand(t, m), arch: 0.42 + 0.35 * k, squash: 0.55 + 0.3 * k, look: 0.8 * sin(u * PI * 3) * k, nod: 0.25 * k + 0.03 * sin(t * 24) * k, jaw: 0.2 * k, ...both(0.44, -0.46, 0.36, -0.4) }; } },
  // drags its claws over its own back and pulls something out
  pick: { dur: 3.6, f: (u, t, m) => { const s = m.id % 2 ? 1 : -1, k = ss(0.05, 0.2, u) * ss(0.9, 0.75, u), w = sin(t * 7); return mixIn(stand(t, m), { arch: 0.55, squash: 0.6, tilt: -s * 0.3, look: s * 0.5, roll: -s * 0.08, puff: 0.06 * w, ...H(s, 0.24, 0.16 + 0.06 * w, -0.02 + 0.05 * w, -1.4) }, k); } },
  shake: { dur: 2.0, f: (u, t, m) => { const k = bell(u, 0.15, 0.7); return { ...stand(t, m), bend: 0.30 * sin(t * 27) * k, roll: 0.07 * sin(t * 27 + 1) * k, look: -0.25 * sin(t * 27) * k, puff: 0.18 * k, lid: 0.6 * k }; } },
};
export const moves = {
  move: (u, t, m) => { if (m.bare) { const k = 0.5 + 0.5 * sin(t * 3); return { anger: -0.3, lid: 0.55, look: 0.25 * sin(t * 1.1), nod: 0.35, arch: 0.75, squash: 0.95, roll: 0.10 * sin(t * 3), jaw: 0.3, ...H(1, 0.34, -0.52, 0.20 + 0.22 * k, -0.4), ...H(-1, 0.34, -0.52, 0.42 - 0.22 * k, -0.4) }; } const r = clamp(m.speed / 1.6), g = sin(t * 9); return { ...LOW, anger: 1.1, lid: 0.12, look: m.face, pitch: 0.18 * r, arch: 0.32 + 0.12 * r, jaw: 0.15 + 0.25 * r, puff: 0.03, roll: 0.05 * g * r, ...H(1, 0.36, -0.42 + 0.12 * r * Math.max(0, g), 0.36 + 0.18 * r * g, -0.6), ...H(-1, 0.36, -0.42 + 0.12 * r * Math.max(0, -g), 0.36 - 0.18 * r * g, -0.6) }; },
  // two embers in a heap of dead leaves. Then the heap unfolds
  notice: (u, t, m) => { const k = ss(0.35, 0.60, u) * ss(1, 0.88, u), r = bell(u, 0.48, 1); return { squash: lerp(0.95, 0.15, k), arch: lerp(0.65, 0.05, k), lid: lerp(0.9, 0, ss(0.05, 0.3, u)), anger: lerp(0, 1.3, ss(0.3, 0.5, u)), look: m.face, puff: 0.24 * k + 0.03 * sin(t * 44) * r, jaw: 1.1 * r, nod: -0.12 * r, tilt: 0.25 * bell(u, 0.15, 0.4), ...both(lerp(0.34, 0.50, k), lerp(-0.42, 0.16, k) + 0.02 * sin(t * 40) * r, lerp(0.3, 0.18, k), lerp(-0.4, -1.2, k)) }; },
  wait: (u, t, m) => ({ ...LOW, ...claws(), anger: 1.2, lid: 0.15, look: m.face, side: 0.05 * sin(t * 1.9), roll: 0.04 * sin(t * 1.9), tilt: 0.22 * creak(t, m.id * 0.3), jaw: 0.15 + 0.3 * creak(t, m.id * 0.3), puff: 0.03 * sin(t * 2.6) }),
  taunt: (u, t, m) => { const k = ss(0, 0.15, u) * ss(1, 0.85, u), w = sin(t * 11); return mixIn({ ...stand(t, m), look: m.face }, { look: m.face, squash: 0.85, arch: 0.55, jaw: 0.9, puff: 0.16 + 0.05 * w, nod: -0.1, anger: 1.3, ...both(0.46, -0.48 + 0.05 * abs(w), 0.42, -0.4) }, k); },
  hit: (u, t, m) => { const k = (1 - u) ** 1.4, w = sin(u * 24) * k; return { anger: 0.6, lid: 0.9 * bell(u, -0.1, 0.55), jaw: 0.8 * k, fwd: m.hitB * 0.12 * k, side: m.hitS * 0.11 * k, pitch: m.hitB * 0.30 * k, roll: -m.hitS * 0.34 * k, bend: m.hitS * 0.5 * k + 0.2 * w, look: -m.hitS * 0.6 * k, puff: 0.28 * w, squash: 0.35 * k, ...both(0.46, 0.05 + 0.1 * w, 0.0, 0, k) }; },
  stagger: (u, t, m) => ({ anger: -0.5, lid: 0.45, jaw: 0.4, roll: 0.20 * sin(t * 4.4), pitch: 0.12 * cos(t * 4.4), bend: 0.2 * sin(t * 4.4 + 1), look: 0.4 * cos(t * 4.4), tilt: 0.3 * sin(t * 4.4 + 0.5), squash: 0.45, puff: 0.05 * sin(t * 9), ...both(0.44, -0.28, 0.05, 0.4) }),
  jab: {
    wind: (u, t, m) => { const k = out(clamp(u * 1.6)), tr = 0.010 * sin(t * 60) * ss(0.5, 1, u); return { anger: 1.3, look: m.face, bend: -0.62 * k, arch: 0.20 - 0.15 * k, squash: 0.45, jaw: 0.3 * k, puff: 0.12 * k, ...H(-1, 0.40 + tr, 0.12, -0.16, -1.2, k), ...H(1, 0.16, 0.02, 0.38, -0.8, k) }; },
    strike: (u, t, m) => { const k = out(u); return { anger: 1.4, look: m.face, bend: -0.62 + 1.25 * k, pitch: 0.20 * k, fwd: 0.16 * k, jaw: 0.8, ...H(-1, 0.40 - 0.38 * k, 0.12 - 0.06 * k, -0.16 + 0.80 * k, -1.2 + 0.5 * k), ...H(1, 0.36, -0.1, -0.05, 0) }; },
    recover: (u, t, m) => { const k = 1 - ss(0, 0.7, u); return { anger: 1, look: m.face, bend: 0.5 * k, pitch: 0.12 * k, jaw: 0.2 * k, ...claws(1), squash: 0.2 * bell(u, 0, 0.7) }; },
  },
  // plucks thorns from his own head (ow) and lets fly
  volley: {
    wind: (u, t, m) => { const a = ss(0, 0.25, u), b = ss(0.5, 0.72, u), ow = bell(u, 0.40, 0.62); return { anger: 1.1 - 1.2 * ow, lid: 0.8 * ow, look: m.face * b, jaw: 0.5 * ow + 0.2 * b, bend: -0.50 * b, arch: -0.16 * b, nod: 0.15 * a * (1 - b) - 0.1 * b, puff: 0.12 * ow, squash: 0.15 * a, ...H(-1, lerp(0.16, 0.40, b), lerp(0.30 + 0.05 * ow, 0.30, b), lerp(0.10, -0.16, b), -1.2, a), ...H(1, 0.24, 0.0, 0.34, -0.7, b) }; },
    strike: (u, t, m) => { const k = out(u); return { anger: 1.4, look: m.face, bend: -0.5 + 1.1 * k, pitch: 0.18 * k, arch: -0.16 + 0.3 * k, jaw: 0.9, ...H(-1, 0.40 - 0.24 * k, 0.30 - 0.28 * k, -0.16 + 0.68 * k, -1.2 + 1.2 * k), ...H(1, 0.42, -0.1, -0.12, 0) }; },
    recover: (u, t, m) => { const k = 1 - ss(0, 0.7, u); return { anger: 1, look: m.face, bend: 0.55 * k, pitch: 0.16 * k, jaw: 0.3 * k, ...claws(1) }; },
  },
  twirl: {
    wind: (u, t, m) => { const k = out(clamp(u * 1.4)); return { anger: 1.3, look: m.face + 0.5 * k, bend: -0.9 * k, squash: 0.65 * k, puff: 0.10 * k, jaw: 0.3, ...both(0.30, -0.12, 0.26, -0.8, k) }; },
    strike: (u, t, m) => ({ turnAll: 12.566 * u, anger: 1.4, lid: 0.3, jaw: 1, puff: 0.40, roll: 0.10 * sin(u * 25), up: 0.05, ...both(0.58, 0.02, 0.0, -0.2) }),
    recover: (u, t, m) => { const k = 1 - ss(0.2, 0.9, u); return { anger: 0.2, lid: 0.5 * k, roll: 0.22 * sin(t * 6) * k, look: 0.5 * cos(t * 6) * k, tilt: 0.3 * sin(t * 6) * k, squash: 0.3 * k, jaw: 0.3 * k, ...both(0.46, -0.18, 0.05, 0.2, k) }; },
  },
  // the leaves let go all at once; what is left folds up, and drags itself off to go out somewhere
  defeat: (u, t, m) => { const a = bell(u, 0, 0.22), b = ss(0.16, 0.34, u); return { anger: lerp(1, -0.4, b), lid: lerp(0, 0.6, b), jaw: 1.1 * a + 0.2 * b, chest: -0.35 * a, nod: -0.4 * a + 0.4 * b, arch: 0.85 * b, squash: 1.0 * b, roll: 0.10 * sin(t * 30) * a, puff: 0.2 * a, look: 0.2 * sin(t * 1.5) * b, tilt: 0.35 * b, ...both(lerp(0.46, 0.34, b), lerp(0.15, -0.50, b), lerp(0.0, 0.30, b), lerp(-1.2, -0.3, b), ss(0, 0.06, u)) }; },
  arrive: (u, t, m) => ({ ...stand(t, m), squash: 0.55 + 0.4 * (1 - ss(0.1, 0.5, u)), puff: -0.4 * (1 - ss(0, 0.45, u)) + 0.25 * bell(u, 0.4, 0.8) * (1 + sin(t * 30) * 0.3), lid: 0.5 * (1 - u), bend: 0.25 * sin(t * 26) * bell(u, 0.45, 0.85) }),
};
