// The mouse's repertoire: a heavy animal that is mostly nose, and then mostly teeth. Each move: (u 0..1 through it, t seconds, m = the mob) => channels of quad.js.
import { bell, ss, wob, out, clamp, lerp } from './quad.js';
const { sin, cos, PI } = Math, hand = (s, x, y, z, w = 0.9, k = 1) => s > 0 ? { hl: k, hlx: x, hly: y, hlz: z, wl: w } : { hr: k, hrx: -x, hry: y, hrz: z, wr: w };
const mixIn = (o, p, k) => { for (const c in p) o[c] = (o[c] || 0) * (1 - k) + p[c] * k; return o; };
// it works in bursts: a run of sniffs, then nothing at all moves but the eyes
const nose = (t, s = 0) => { const q = (t * 0.42 + s) % 1; return q < 0.45 ? sin(t * 27) * sin(q / 0.45 * PI) : 0; }, glance = (t, s) => { const q = t * 0.31 + s * 0.7, i = Math.floor(q), a = sin(i * 12.99) * 0.5, b = sin((i + 1) * 12.99) * 0.5; return lerp(a, b, ss(0.86, 1, q - i)); };
const stand = (t, m) => ({ sway: 0.5, tail: 0.10, look: 0.75 * glance(t, m.id), neck: 0.20 + 0.10 * glance(t * 1.3, m.id + 3), nod: -0.06 + 0.03 * nose(t, m.id), lid: 0.14, anger: 0.8, ears: 0.25 + 0.15 * glance(t * 2, m.id + 5), squash: 0.16, jaw: 0.10 });

export const idles = {
  // nose along the floor, one side to the other, and a dead stop with the head up
  sniff: { dur: 3.2, f: (u, t, m) => { const k = ss(0, 0.12, u) * ss(0.80, 0.72, u), up = ss(0.76, 0.80, u) * ss(1, 0.95, u); return { ...stand(t, m), neck: 0.20 + 0.42 * k - 0.30 * up, nod: 0.10 * k + 0.035 * sin(t * 27) * k - 0.10 * up, look: 0.6 * sin(u * PI * 3.2) * k, squash: 0.16 + 0.30 * k, ears: 0.25 - 0.6 * up, flare: 0.8 * up, lid: 0.14 - 0.14 * up, jaw: 0.05 }; } },
  // gnaws at its own shoulder
  groom: { dur: 4.4, f: (u, t, m) => { const k = ss(0, 0.12, u) * ss(1, 0.88, u), s = m.id % 2 ? 1 : -1, w = sin(t * 17) * bell(u, 0.1, 0.9); return mixIn(stand(t, m), { bend: s * 0.75, look: s * 1.15, neck: 0.15, nod: 0.25 + 0.06 * w, tilt: s * 0.35, jaw: 0.25 + 0.22 * w, lid: 0.45, squash: 0.35, roll: s * 0.10, ears: 0.7, tail: 0.1, anger: 0.5 }, k); } },
  // rears, sways, tests the air, sinks again
  preen: { dur: 4.6, f: (u, t, m) => { const k = ss(0.05, 0.22, u) * ss(0.92, 0.76, u); return mixIn(stand(t, m), { rear: 0.85, look: 0.7 * glance(t * 1.6, m.id), neck: 0.12, nod: -0.05 + 0.04 * nose(t, m.id), roll: 0.03 * sin(t * 1.7), ears: -0.2, flare: 0.8, tail: 0.3, lid: 0.05, jaw: 0.22, anger: 0.8, ...hand(1, 0.13, -0.16, 0.22, 0.9), ...hand(-1, 0.13, -0.16, 0.22, 0.9) }, k); } },
};
export const moves = {
  move: (u, t, m) => { const r = clamp(m.speed / 3); return { tail: 0.12 + 0.35 * r, sway: 0.6 - 0.4 * r, neck: 0.26 - 0.16 * r + (m.sneak ? 0.10 : 0), nod: -0.12 + 0.16 * r + 0.02 * nose(t, m.id), ears: 0.35 + 0.35 * r + (m.sneak ? 0.3 : 0), anger: 1, lid: m.sneak ? 0.20 : 0.10, squash: m.sneak ? 0.60 : 0.20, look: m.face, jaw: 0.12 + 0.15 * r }; },
  // stops dead. Turns the head. Rises, mouth opening, and holds it a moment too long
  notice: (u, t, m) => { const k = ss(0.34, 0.60, u) * ss(1, 0.9, u), s = 1 - ss(0, 0.06, u); return { flare: 1, ears: lerp(-0.4, 0.9, k), squash: 0.18 * s, neck: lerp(0.10, -0.05, k), lid: lerp(0.0, 0.06, k), anger: lerp(0.4, 1.3, ss(0.3, 0.55, u)), rear: 0.9 * k, tail: 0.3 + 0.3 * k, jaw: 1.15 * bell(u, 0.42, 0.98), nod: 0.10 * k + 0.025 * sin(t * 34) * bell(u, 0.5, 0.95), look: m.face * 0.8, tilt: 0.22 * bell(u, 0.08, 0.40), ...(k > 0.02 ? { ...hand(1, 0.24, 0.02, 0.24, -0.4, k), ...hand(-1, 0.24, 0.02, 0.24, -0.4, k) } : {}) }; },
  // waiting its turn: belly low, eyes on you, weight going from one shoulder to the other
  wait: (u, t, m) => ({ ...stand(t, m), anger: 1.1, lid: 0.12, squash: 0.50 + 0.06 * sin(t * 1.7), neck: 0.16, nod: -0.10, sway: 1.0, tail: 0.25, look: m.face, ears: 0.6, side: 0.035 * sin(t * 1.7), roll: 0.055 * sin(t * 1.7), jaw: 0.14 + 0.25 * bell((t * 0.4) % 1, 0.6, 0.9) }),
  taunt: (u, t, m) => { const k = ss(0, 0.15, u) * ss(1, 0.85, u); return mixIn({ ...stand(t, m) }, { squash: 0.7, neck: 0.05, nod: -0.12 + 0.03 * sin(t * 31), look: m.face, jaw: 1.0, lid: 0.02, anger: 1.3, ears: 1.0, tail: 0.7, arch: -0.10, swell: 0.010 }, k); },
  hit: (u, t, m) => { const k = (1 - u) ** 1.4, sh = sin(u * 22) * k; return { ...stand(t, m), fwd: m.hitB * 0.13 * k, side: m.hitS * 0.10 * k, roll: -m.hitS * 0.30 * k, pitch: -m.hitB * -0.22 * k, bend: m.hitS * 0.55 * k + 0.12 * sh, look: -m.hitS * 0.7 * k, nod: 0.30 * k * m.hitB + 0.1 * sh, tilt: m.hitS * 0.4 * k, ears: 1.1 * k, lid: 0.85 * bell(u, -0.1, 0.55), anger: 0.7, jaw: 0.75 * k, squash: 0.3 * k, tail: 1.2 * k, swell: 0.012 * k }; },
  // legs folding, head swinging, trying to find which way is up
  stagger: (u, t, m) => { const k = ss(0, 0.08, u) * ss(1, 0.9, u); return mixIn({ ...stand(t, m) }, { squash: 0.95, roll: 0.20 * sin(t * 4.2), pitch: 0.06 * cos(t * 4.2), bend: 0.16 * sin(t * 4.2 + 1), look: 0.4 * cos(t * 4.2), neck: 0.35, tilt: 0.42 * sin(t * 4.2 + 0.6), nod: 0.2, lid: 0.5, anger: -0.3, ears: 0.9, jaw: 0.6, tail: 0 }, k); },
  swipe: {
    wind: (u, t, m) => { const k = out(clamp(u * 1.5)), tr = 0.012 * sin(t * 60) * ss(0.5, 1, u); return { rear: 0.95 * k, look: m.face * 0.7 - 0.12 * k, bend: -0.34 * k, roll: 0.06 * k, neck: 0.03, nod: 0.18 * k, jaw: 0.35 * k, lid: 0.05, anger: 1.15, ears: 0.75 * k, tail: 0.9 * k, curl: -0.4 * k, ...hand(-1, lerp(0.16, 0.42, k) + tr, lerp(-0.1, 0.38, k), lerp(0.2, 0.06, k), lerp(0.9, -1.0, k)), ...hand(1, 0.17, 0.02, 0.26, 0.5, k) }; },
    strike: (u, t, m) => { const k = out(u), e = 1.45 - 2.4 * k; return { rear: 0.95 - 0.70 * k, look: m.face * 0.7 + 0.3 * k, bend: -0.34 + 0.95 * k, roll: 0.06 - 0.22 * k, fwd: 0.10 * k, nod: 0.18, jaw: 0.7, lid: 0.0, anger: 1.2, ears: 0.9, tail: 0.6, curl: 0.5 * k, ...hand(-1, 0.33 * sin(e) + 0.02, 0.36 - 0.62 * k, 0.10 + 0.50 * bell(u, -0.15, 1.35), -1.0 + 1.6 * k), ...hand(1, 0.20, -0.06, 0.12, 0.9) }; },
    recover: (u, t, m) => { const k = 1 - ss(0, 0.7, u); return { rear: 0.25 * k, bend: 0.5 * k, roll: -0.12 * k, look: m.face, jaw: 0.25 * k, squash: 0.35 * bell(u, 0, 0.7), anger: 0.8, lid: 0.15, ears: 0.4 * k, tail: 0.4, sway: 1 - k }; },
  },
  pounce: {
    wind: (u, t, m) => { const k = out(clamp(u * 2)), w = sin(t * 19) * ss(0.3, 0.55, u); return { squash: 1.15 * k, pitch: 0.20 * k, fwd: -0.13 * k, chest: 0.03 * k, neck: -0.05, nod: -0.02, bend: 0.0, yaw: 0.10 * w, side: 0.022 * w, look: m.face * 0.7 - 0.08 * w, ears: 0.95 * k, tail: 1.5 * k, curl: 0.55 * w, lid: 0.22 * k, anger: 1.2, jaw: 0.1 }; },
    strike: (u, t, m) => { const a = m.air; return { lift: a, pitch: lerp(-0.48, 0.42, u), arch: -0.22 * bell(u, 0, 1), neck: -0.12, nod: -0.05, jaw: 0.85 * ss(0.1, 0.4, u), ears: 1, tail: 0.6, lid: -0.05, anger: 1.2, squash: -0.25 * bell(u, 0, 0.6), ...hand(1, 0.17, 0.06 - 0.14 * u, 0.42, -0.5), ...hand(-1, 0.17, 0.06 - 0.14 * u, 0.42, -0.5) }; },
    recover: (u, t, m) => { const k = 1 - ss(0.15, 0.8, u); return { squash: 1.0 * bell(u, -0.25, 0.75), pitch: 0.18 * k, nod: -0.1 * k, look: m.face, tail: 0.9 * k, ears: 0.5 * k, anger: 0.8, lid: 0.12, bend: 0.12 * sin(t * 26) * bell(u, 0.45, 0.95), roll: 0.10 * sin(t * 26 + 1) * bell(u, 0.45, 0.95) }; },
  },
  // curls away, and the tail comes round
  whip: {
    wind: (u, t, m) => { const k = out(clamp(u * 1.4)); return { bend: 0.75 * k, look: 0.85 * k, neck: -0.1, squash: 0.45 * k, tail: 1.1 * k, curl: -1.5 * k, lid: 0.35 * k, anger: 0.6, ears: 0.4, tilt: 0.12 * k }; },
    strike: (u, t, m) => ({ bend: 0.75 - 1.3 * u, squash: 0.3, tail: 0.35, curl: -1.5 + 3.6 * out(u), look: 0.4 - 0.6 * u, jaw: 0.4, lid: 0.05, anger: 1.1, ears: 0.9, roll: 0.12 * bell(u, 0, 1) }),
    recover: (u, t, m) => { const k = 1 - ss(0, 0.7, u); return { curl: 0.8 * k, bend: -0.4 * k, look: m.face * (1 - k), nod: -0.2 * bell(u, 0.2, 0.9), lid: 0.4 * bell(u, 0.2, 0.9), anger: 0.5, tail: 0.6, squash: 0.2 * k }; },
  },
  // up on the hind legs with it, then down on its side; the legs run on for a little, then stop
  defeat: (u, t, m) => { const k = ss(0, 0.10, u) * ss(0.34, 0.24, u), fall = ss(0.20, 0.36, u) ** 1.5, s = m.id % 2 ? 1 : -1, run = fall * ss(0.72, 0.45, u), w = sin(t * 21) * run; return { rear: 0.7 * k, jaw: 1.1 * k + 0.45 * fall, neck: -0.25 * k + 0.12 * fall, nod: -0.2 * k + 0.05 * w, roll: s * (0.08 * sin(t * 14) * k + 1.38 * fall), side: -s * 0.10 * fall, up: -0.40 * fall, squash: 0.2 * fall, bend: s * (0.15 * fall + 0.06 * w), look: s * 0.2 * fall, lid: 0.10 + 0.75 * ss(0.62, 0.80, u), anger: 0.9 * (1 - fall), ears: 0.9, tail: 0.15 + 0.2 * w, ...hand(1, 0.16, -0.12 + 0.05 * w, 0.26 + 0.10 * w, 0.6, Math.max(k, fall)), ...hand(-1, 0.16, -0.12 - 0.05 * w, 0.26 - 0.10 * w, 0.6, Math.max(k, fall)), swell: -0.006 * ss(0.8, 1, u) }; },
  arrive: (u, t, m) => { const k = bell(u, 0.35, 0.75); return { ...stand(t, m), squash: 1.0 * (1 - ss(0.05, 0.45, u)) + 0.16, neck: 0.4 - 0.3 * ss(0.2, 0.5, u), roll: 0.12 * sin(t * 26) * k, bend: 0.12 * sin(t * 26 + 1) * k, lid: 0.3, anger: 1 }; },
};
