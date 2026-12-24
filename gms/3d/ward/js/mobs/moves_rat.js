// Belly to the ground, quick, in jerks. It never stops leaking.
import { bell, ss, wob, out, clamp, lerp } from './quad.js';
const { sin, cos, PI, abs } = Math, twitch = (t, r = 1) => (sin(t * 7.3 * r) * sin(t * 2.9 * r) > 0.62 ? 1 : 0);
// scurry, stop. Scurry, stop. When it is still, only the tail is not
const jerk = (t, s) => { const q = t * 1.15 + s * 0.6, i = Math.floor(q), a = sin(i * 7.77), b = sin((i + 1) * 7.77); return lerp(a, b, ss(0.88, 1, q - i)); };
const stand = (t, m) => ({ sway: 1.1, tail: 0.55, curl: 0.35 * sin(t * 0.9 + m.id), look: 0.55 * jerk(t, m.id), neck: 0.14 + 0.10 * jerk(t * 0.7, m.id + 2), nod: -0.05 + 0.03 * sin(t * 33) * twitch(t, 0.7), lid: 0.10, anger: 0.95, ears: 0.4 + 0.3 * twitch(t + m.id), squash: 0.30, jaw: 0.10 + 0.05 * sin(t * 6) });
export const idles = {
  sniff: { dur: 2.4, f: (u, t, m) => { const k = bell(u, 0, 1); return { ...stand(t, m), neck: 0.14 + 0.34 * k, nod: 0.08 + 0.04 * sin(t * 33) * k, look: 0.85 * Math.sign(sin(u * PI * 5)) * ss(0, 0.6, abs(sin(u * PI * 5))) * k, squash: 0.30 + 0.35 * k }; } },
  scout: { dur: 2.8, f: (u, t, m) => { const k = ss(0, 0.10, u) * ss(1, 0.92, u); return { ...stand(t, m), rear: 0.62 * k, look: 0.9 * jerk(t * 1.5, m.id) * k, nod: 0.03 * sin(t * 33), neck: 0.05, ears: -0.2 * k, tail: 0.3, jaw: 0.3 * k }; } },
  itch: { dur: 2.2, f: (u, t, m) => { const k = ss(0, 0.15, u) * ss(1, 0.85, u), s = m.id % 2 ? 1 : -1, w = sin(t * 38), h = s > 0 ? { hl: k, hlx: 0.10, hly: 0.10 + 0.045 * w, hlz: 0.16, wl: -0.8 } : { hr: k, hrx: -0.10, hry: 0.10 + 0.045 * w, hrz: 0.16, wr: -0.8 }; return { ...stand(t, m), roll: s * 0.12 * k, tilt: s * 0.55 * k, nod: 0.25 * k + 0.02 * w, lid: 0.6 * k, anger: 0.2, ears: 0.6 * k, squash: 0.35 * k, ...h }; } },
};
export const moves = {
  move: (u, t, m) => { const r = clamp(m.speed / 4); return { tail: 0.55 + 0.5 * (1 - r), sway: 1.5 - r, squash: 0.42 + (m.sneak ? 0.35 : 0), neck: 0.16, nod: -0.12, ears: 0.8 * r, anger: 0.9, lid: 0.12, look: m.face, jaw: 0.18 + 0.05 * sin(t * 9) }; },
  notice: (u, t, m) => { const j = bell(u, 0, 0.22), k = ss(0.25, 0.5, u) * ss(1, 0.88, u); return { up: 0.07 * j, squash: -0.3 * j + 0.5 * k, neck: -0.35 * j, look: m.face * 0.8, arch: -0.22 * k, tail: 0.6 + 1.5 * k, curl: 0.4 * sin(t * 16) * k, jaw: 1.0 * k, nod: -0.18 * k + 0.03 * sin(t * 44) * k, ears: 1.1 * k, lid: lerp(-0.1, 0.15, k), anger: lerp(0.2, 1.2, k) }; },
  wait: (u, t, m) => { const j = jerk(t * 1.3, m.id); return { ...stand(t, m), look: m.face, anger: 1.2, squash: 0.62, tail: 1.0, sway: 1.8, side: 0.045 * j, roll: 0.06 * j, neck: 0.06, nod: -0.06, jaw: 0.28 + 0.12 * sin(t * 3.1), ears: 0.9 }; },
  taunt: (u, t, m) => ({ ...stand(t, m), look: m.face, neck: -0.06, nod: 0.03 * sin(t * 44), jaw: 0.95, tail: 1.6, curl: 0.5 * sin(t * 9), squash: 0.75, arch: -0.14, anger: 1.3, lid: 0.05, ears: 1.1 }),
  hit: (u, t, m) => { const k = (1 - u) ** 1.3, s = sin(u * 26) * k; return { ...stand(t, m), fwd: m.hitB * 0.11 * k, side: m.hitS * 0.10 * k, roll: -m.hitS * 0.55 * k, pitch: m.hitB * 0.16 * k, bend: m.hitS * 0.8 * k + 0.2 * s, look: -m.hitS * 0.8 * k, nod: 0.3 * k * m.hitB, ears: 1.2 * k, lid: 0.8 * bell(u, -0.1, 0.5), jaw: 0.9 * k, up: 0.05 * k, tail: 1.8 * k, curl: 0.9 * s }; },
  stagger: (u, t, m) => ({ ...stand(t, m), squash: 0.95, roll: 0.22 * sin(t * 5), bend: 0.2 * sin(t * 5 + 1), look: 0.6 * cos(t * 5), tilt: 0.45 * sin(t * 5 + 0.5), nod: 0.3, neck: 0.1, lid: 0.5, anger: -0.6, ears: 0.9, jaw: 0.5, tail: 0.1, sway: 0.4 }),
  bite: {
    wind: (u, t, m) => { const k = out(clamp(u * 1.8)); return { squash: 0.65 * k, fwd: -0.10 * k, arch: -0.10 * k, neck: -0.25 * k, nod: 0.12 * k, look: m.face, jaw: 0.55 * k + 0.05 * sin(t * 50), ears: 1.1 * k, tail: 1.7 * k, curl: 0.5 * sin(t * 24), lid: 0.12, anger: 1.3 }; },
    strike: (u, t, m) => ({ lift: m.air, fwd: 0.16 * out(u), neck: 0.12, nod: -0.22 + 0.3 * ss(0.6, 0.9, u), look: m.face, jaw: 1.3 * (1 - ss(0.6, 0.85, u)), ears: 1.2, tail: 0.4, lid: 0, anger: 1.3 }),
    recover: (u, t, m) => { const k = 1 - ss(0, 0.8, u); return { squash: 0.4, look: m.face + 0.3 * sin(t * 30) * k, nod: 0.10 * k, jaw: 0.25 * k, tail: 1, anger: 0.9, ears: 0.5 * k, lid: 0.1 }; },
  },
  // cheeks fill, chest rises, one last swallow, and out it comes
  spit: {
    wind: (u, t, m) => { const k = out(clamp(u * 1.3)), g = bell(u, 0.72, 1.0); return { rear: 0.42 * k, squash: 0.2, neck: -0.42 * k + 0.12 * g, nod: -0.22 * k + 0.2 * g, look: m.face, jaw: 0.10 + 0.08 * sin(t * 40) * k, swell: 0.014 * k, ears: 0.6 * k, tail: 1.8 * k, curl: 0.25 * sin(t * 13), lid: 0.35 * k, anger: 1.1, hl: k, hlx: 0.12, hly: -0.03, hlz: 0.14, wl: 0.9, hr: k, hrx: -0.12, hry: -0.03, hrz: 0.14, wr: 0.9 }; },
    strike: (u, t, m) => ({ rear: 0.42 - 0.35 * out(u), fwd: 0.08, neck: 0.28, nod: -0.24, look: m.face, jaw: 1.35, ears: 1.1, tail: 0.9, lid: -0.05, anger: 1.3 }),
    recover: (u, t, m) => { const k = 1 - ss(0, 0.8, u); return { squash: 0.25, neck: 0.2 * k, nod: 0.12 * sin(t * 18) * k, jaw: 0.5 * k, look: m.face, tail: 1, anger: 0.7, lid: 0.3 * k }; },
  },
  get spray() { return { ...this.spit, strike: (u, t, m) => ({ ...this.spit.strike(u, t, m), look: lerp(-0.75, 0.75, u), bend: lerp(-0.2, 0.2, u) }) }; },
  // thrown over, legs and tail lashing, stiff, then slack
  defeat: (u, t, m) => { const s = m.id % 2 ? 1 : -1, d = ss(0.05, 0.20, u), run = d * ss(0.62, 0.38, u), w = sin(t * 34) * run, st = bell(u, 0.45, 0.80); return { turnAll: s * 1.9 * ss(0.02, 0.42, u), roll: s * 1.45 * d + 0.10 * w, up: -0.10 * d + 0.07 * bell(u, 0.02, 0.20), bend: s * (0.5 * st + 0.35 * w), arch: -0.35 * st, look: s * 0.5 * w, neck: -0.4 * st, jaw: 0.9 * d - 0.3 * ss(0.8, 0.95, u), squash: 0.35 * d, curl: 1.5 * sin(t * 19) * run, tail: 1.3 * run + 0.6 * st, lid: 0.05 + 0.6 * ss(0.70, 0.90, u), anger: 0.8 * (1 - d), ears: 1 }; },
  arrive: (u, t, m) => ({ ...stand(t, m), squash: 0.9 * (1 - ss(0.1, 0.5, u)), nod: 0.25 * sin(t * 40) * bell(u, 0.35, 0.8), roll: 0.22 * sin(t * 40 + 1) * bell(u, 0.35, 0.8), jaw: 0.4 * bell(u, 0.4, 0.9), tail: 1.5 }),
};
