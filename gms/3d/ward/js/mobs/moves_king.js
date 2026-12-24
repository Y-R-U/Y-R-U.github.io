// Act one: a monarch on a barbecue. Act two: a very small monarch, on foot, extremely cross. g* channels belong to the grill.
import { bell, ss, wob, out, clamp, lerp } from './quad.js';
const { sin, cos, PI, abs } = Math;
const H = (s, x, y, z, w = 0, k = 1) => s > 0 ? { hl: k, hlx: x, hly: y, hlz: z, wl: w } : { hr: k, hrx: -x, hry: y, hrz: z, wr: w }, both = (x, y, z, w, k) => ({ ...H(1, x, y, z, w, k), ...H(-1, x, y, z, w, k) });
const mixIn = (o, p, k) => { for (const c in p) o[c] = (o[c] || 0) * (1 - k) + p[c] * k; return o; };
const reins = { ...H(1, 0.20, -0.20, 0.34, -0.4), ...H(-1, 0.34, 0.02, 0.24, -1.0) };        // left hand on the beast, right hand holds the tongs up
const ride = (t, m) => ({ ...reins, anger: 0.7, lid: 0.22, look: 0.22 * wob(t * 0.5, m.id), nod: 0.10 + 0.04 * wob(t * 0.9, 2), chest: 0.20, glid: 0.05 + 0.035 * sin(t * 2.1), gup: 0.012 * sin(t * 2.1), wings: 0.10 * sin(t * 1.4), gheat: 0.75 + 0.12 * sin(t * 2.1), sway: 1 });
const foot = (t, m) => ({ anger: 1.1, lid: 0.1, look: m.face, chest: 0.18, squash: 0.2, nod: 0.06 + 0.03 * sin(t * 3), ...H(1, 0.36, -0.22, 0.14, -0.3), ...H(-1, 0.33, -0.02, 0.24, -0.9), hat: 0, sway: 1.4 });
export const idles = {
  // inspects the queue of subjects that is not there
  survey: { dur: 4.2, f: (u, t, m) => ({ ...ride(t, m), look: 0.85 * sin(u * PI * 2), nod: -0.18, lid: 0.42, anger: 0.3, chest: -0.12 }) },
  twirl: { dur: 3.6, f: (u, t, m) => { const k = ss(0, 0.14, u) * ss(1, 0.86, u); return mixIn(ride(t, m), { ...ride(t, m), ...H(1, 0.17 + 0.02 * sin(t * 9), 0.27 + 0.03 * cos(t * 9), 0.40, -1.7), tilt: -0.22, look: -0.2, lid: 0.45, anger: 0, nod: -0.1 }, k); } },
  // the beast belches; he pretends it was not him
  belch: { dur: 3.0, f: (u, t, m) => { const k = bell(u, 0.18, 0.42), a = ss(0.45, 0.55, u) * ss(1, 0.9, u); return { ...ride(t, m), glid: 0.05 + 0.85 * k + 0.05 * sin(t * 40) * k, gheat: 0.8 + 0.6 * k, wings: 0.5 * k, up: 0.06 * k, look: 0.9 * a, nod: -0.25 * a, lid: 0.25 - 0.4 * k + 0.4 * a, anger: 0.6 - 0.9 * k - 0.4 * a, ...(a > 0.02 ? H(1, 0.12, 0.13, 0.42, -1.4, 1) : {}) }; } },
};
export const moves = {
  move: (u, t, m) => { const r = clamp(m.speed / 2.4); return m.stage === 2 ? { ...foot(t, m), ...(r > 0.5 ? { ...H(-1, 0.30, 0.34 + 0.05 * sin(t * 18), 0.10, -1.6), pitch: 0.1, jaw: 0.5 * abs(sin(t * 9)) } : {}) } : { ...ride(t, m), look: m.face, anger: 0.95, glid: 0.08 + 0.10 * r + 0.10 * r * sin(t * 12), wings: 0.25 * r * sin(t * 12), pitch: 0.12 * r, gheat: 0.8 + 0.3 * r }; },
  // stands on his mount, tongs to heaven, and it roars for him because he squeaks
  notice: (u, t, m) => { const a = ss(0.12, 0.28, u), b = ss(0.42, 0.52, u) * ss(1, 0.92, u), tr = 0.015 * sin(t * 52) * b; return { ...ride(t, m), look: m.face, lid: lerp(0.4, 0.05, a), anger: lerp(0.1, 1.3, a), up: 0.05 * b, chest: -0.20 * b, nod: -0.22 * b, jaw: 1.0 * b, ...H(-1, 0.26, 0.42 + tr, 0.10, -1.7, Math.max(b, a)), ...H(1, 0.42, 0.02, 0.10, -0.6, b), glid: 0.05 + 1.05 * b + 0.06 * sin(t * 44) * b, gheat: 0.8 + 0.7 * b, wings: 0.9 * b + 0.3 * sin(t * 26) * b, gpitch: -0.10 * b, gup: 0.03 * b }; },
  wait: (u, t, m) => m.stage === 2 ? { ...foot(t, m), side: 0.05 * sin(t * 5), up: 0.02 * abs(sin(t * 5)) } : { ...ride(t, m), look: m.face, anger: 1, glid: 0.12 + 0.08 * sin(t * 5), gside: 0.03 * sin(t * 2.4) },
  taunt: (u, t, m) => ({ ...(m.stage === 2 ? foot(t, m) : ride(t, m)), look: m.face, nod: -0.15, jaw: 0.7 * abs(sin(t * 7)), ...H(-1, 0.18, 0.16, 0.46, -0.2 + 0.4 * sin(t * 9)), lid: 0.3, chest: -0.1 }),
  hit: (u, t, m) => { const k = (1 - u) ** 1.4, w = sin(u * 24) * k; return { ...(m.stage === 2 ? foot(t, m) : ride(t, m)), pitch: m.hitB * 0.20 * k, roll: -m.hitS * 0.26 * k, bend: m.hitS * 0.35 * k + 0.1 * w, look: -m.hitS * 0.5 * k, jaw: 0.8 * k, lid: 0.8 * bell(u, -0.1, 0.5), hat: 0.5 * k, glid: 0.35 * abs(w), groll: -m.hitS * 0.12 * k, gpitch: m.hitB * 0.10 * k, gside: m.hitS * 0.08 * k, gheat: 0.5, wings: 0.7 * k }; },
  // hat over the eyes
  stagger: (u, t, m) => { const k = ss(0, 0.08, u) * ss(1, 0.86, u); return { ...(m.stage === 2 ? foot(t, m) : ride(t, m)), hat: 1.0 * k, roll: 0.20 * sin(t * 4.4) * k, pitch: 0.10 * cos(t * 4.4) * k, look: 0.5 * cos(t * 3.3) * k, squash: 0.2 * k, jaw: 0.35, ...both(0.24 + 0.10 * sin(t * 5), 0.05 + 0.08 * cos(t * 7), 0.42, -0.5, k), glid: 0.55 * k + 0.1 * sin(t * 3) * k, groll: 0.10 * sin(t * 4.4 + 1) * k, gup: -0.10 * k, gheat: 0.35, wings: -0.5 * k }; },
  charge: {
    wind: (u, t, m) => { const k = out(clamp(u * 1.6)), p = sin(t * 13) * ss(0.25, 0.4, u); return { ...ride(t, m), look: m.face, pitch: 0.30 * k, chest: 0.1 * k, anger: 1.3, lid: 0.05, ...H(-1, 0.22, 0.16, 0.44, -0.1, k), gback: -0.20 * k, gpitch: 0.16 * k, gup: -0.10 * k + 0.02 * p, gside: 0.02 * p, glid: 0.18 + 0.12 * abs(p), gheat: 0.8 + 0.8 * u, wings: 0.7 * k, paw: 0.12 * Math.max(0, p) }; },
    strike: (u, t, m) => ({ ...ride(t, m), look: m.face, pitch: -0.12, jaw: 1, anger: 1.3, lid: -0.05, ...H(-1, 0.20, 0.12, 0.50, 0.1), glid: 0.55 + 0.25 * sin(t * 30), gpitch: 0.10, gheat: 1.6, wings: 0.8 + 0.5 * sin(t * 34), up: 0.05 * abs(sin(t * 15)) }),
    recover: (u, t, m) => { const k = 1 - ss(0.1, 0.8, u); return { ...ride(t, m), look: m.face, pitch: 0.38 * bell(u, -0.1, 0.5), hat: 0.5 * bell(u, 0, 0.6), gpitch: 0.16 * bell(u, -0.2, 0.5), glid: 0.4 * k, gheat: 0.6, squash: 0.1 * k, wings: -0.3 * k }; },
  },
  chomp: {
    wind: (u, t, m) => { const k = out(clamp(u * 1.5)); return { ...ride(t, m), look: m.face, pitch: -0.30 * k, ...H(1, 0.30, -0.05, 0.36, -0.6, k), ...H(-1, 0.34, 0.30, 0.02, -1.5, k), anger: 1.2, lid: 0.05, gback: -0.12 * k, gpitch: -0.20 * k, glid: 1.15 * k + 0.05 * sin(t * 40) * ss(0.5, 1, u), gheat: 0.8 + 0.9 * u, wings: 1.0 * k }; },
    strike: (u, t, m) => ({ ...ride(t, m), look: m.face, pitch: 0.42 * out(u), ...H(-1, 0.24, -0.05, 0.55, 0.5), jaw: 0.8, anger: 1.3, gback: 0.55 * out(u), gpitch: 0.14, glid: 1.15 * (1 - ss(0.25, 0.75, u)), gheat: 1.4, wings: -0.4 }),
    recover: (u, t, m) => { const k = 1 - ss(0, 0.75, u), ch = abs(sin(t * 16)) * bell(u, 0.1, 0.8); return { ...ride(t, m), look: m.face, pitch: 0.2 * k, gback: 0.35 * k, glid: 0.28 * ch, gheat: 0.9, up: 0.03 * ch }; },
  },
  coals: {
    wind: (u, t, m) => { const k = out(clamp(u * 1.3)), r = 0.02 * sin(t * 50) * ss(0.4, 1, u); return { ...ride(t, m), look: m.face, ...H(1, 0.30, 0.12, 0.30, -1.0, k), ...H(-1, 0.30, 0.38, 0.06, -1.7, k), nod: -0.1 * k, lid: 0.3, anger: 0.9, gup: -0.14 * k + r, gpitch: -0.10 * k, glid: 0.0, gheat: 0.8 + 1.4 * u, wings: -0.35 * k + r * 4, roll: r }; },
    strike: (u, t, m) => ({ ...ride(t, m), look: m.face, ...H(-1, 0.20, 0.02, 0.54, 0.4), ...H(1, 0.42, 0.05, 0.1, -0.6), up: 0.10, pitch: -0.16, jaw: 0.9, lid: -0.05, anger: 1.2, gup: 0.12, gpitch: -0.16, glid: 1.25, gheat: 2.2, wings: 1.1 }),
    recover: (u, t, m) => { const k = 1 - ss(0, 0.8, u); return { ...ride(t, m), look: m.face, glid: 0.5 * k, gheat: 0.4 + 0.5 * (1 - k), lid: 0.4 * k, wings: 0.2 * k }; },
  },
  // the grill lies down for good and takes the throne with it
  shift: (u, t, m) => { const sh = bell(u, 0, 0.24), fall = ss(0.20, 0.34, u), hop = bell(u, 0.24, 0.46), land = bell(u, 0.42, 0.56), blind = ss(0.42, 0.46, u) * ss(0.78, 0.72, u), rage = ss(0.74, 0.82, u) * ss(1, 0.95, u); return { anger: lerp(0.3, 1.3, rage), lid: 0.05, look: 0.6 * sin(t * 6) * blind, jaw: 0.9 * hop + rage, hat: 1.0 * blind, lift: 0.85 * hop, pitch: 0.5 * hop, roll: 0.25 * sin(t * 40) * sh + 0.12 * sin(t * 5) * blind, squash: 0.8 * land, chest: -0.2 * rage, nod: -0.2 * rage, ...both(lerp(0.44, 0.24, blind), lerp(0.25, 0.12, blind) + 0.04 * sin(t * 20) * hop + 0.28 * rage, lerp(0.1, 0.4, blind) - 0.3 * rage, -0.8, 1), glid: 0.5 * abs(sin(t * 19)) * (1 - fall) + 1.5 * fall, groll: 0.16 * sin(t * 38) * sh + 0.30 * fall, gup: -0.50 * fall, gsplay: fall, gheat: 1.2 * (1 - fall) + 0.1, wings: -0.9 * fall, seat: 1 - ss(0.22, 0.30, u) }; },
  tongs: {
    wind: (u, t, m) => { const k = out(clamp(u * 1.6)); return { ...foot(t, m), anger: 1.3, bend: -0.75 * k, look: m.face + 0.4 * k, squash: 0.15 * k, ...H(-1, 0.44, 0.24, -0.16, -1.5, k), ...H(1, 0.24, 0.05, 0.40, -0.6, k), jaw: 0.3 * k }; },
    strike: (u, t, m) => { const k = out(u); return { ...foot(t, m), anger: 1.4, bend: -0.75 + 1.5 * k, look: m.face - 0.3 * k, fwd: 0.12 * k, pitch: 0.14 * k, jaw: 0.9, ...H(-1, 0.44 - 0.62 * k, 0.24 - 0.30 * k, -0.16 + 0.62 * bell(u, -0.3, 1.4), -1.5 + 1.8 * k), ...H(1, 0.40, -0.05, -0.1, 0) }; },
    recover: (u, t, m) => { const k = 1 - ss(0, 0.7, u); return { ...foot(t, m), bend: 0.6 * k, squash: 0.2 * bell(u, 0, 0.7), jaw: 0.2 * k }; },
  },
  // puts his head down and lets the colander do the thinking
  header: {
    wind: (u, t, m) => { const k = out(clamp(u * 1.8)), p = abs(sin(t * 12)) * ss(0.3, 0.45, u); return { ...foot(t, m), hat: 0.55 * k, pitch: 0.45 * k, nod: 0.35 * k, squash: 0.45 * k, fwd: -0.10 * k, up: 0.03 * p, anger: 1.3, ...both(0.34, -0.12, -0.24, 0.8, k) }; },
    strike: (u, t, m) => ({ hat: 0.55, lift: m.air, pitch: 1.15 * out(u), nod: -0.15, anger: 1.3, jaw: 0.5, ...both(0.26, -0.20, -0.28, 0.9) }),
    recover: (u, t, m) => { const a = ss(0.0, 0.1, u), w = 1 - ss(0.55, 0.9, u); return { ...foot(t, m), hat: 1.0 * w, pitch: lerp(1.05, 0, ss(0.18, 0.4, u)), squash: 0.5 * (1 - ss(0.1, 0.4, u)), roll: 0.22 * sin(t * 5.5) * w * a, look: 0.5 * cos(t * 5.5) * w, anger: -0.4 * w + 0.8 * (1 - w), ...both(0.40, -0.10, 0.12, -0.4, w) }; },
  },
  tantrum: {
    wind: (u, t, m) => { const k = out(clamp(u * 1.5)); return { ...foot(t, m), chest: -0.25 * k, nod: -0.35 * k, up: 0.03 * k, jaw: 0.6 * k, swell: 0.022 * k, lid: 0.7 * k, anger: 1.4, ...both(0.36, 0.42 + 0.02 * sin(t * 44), 0.02, -1.7, k) }; },
    strike: (u, t, m) => { const s = sin(u * PI * 8); return { ...foot(t, m), lift: 0.16 * abs(s), bend: 0.45 * s, roll: 0.10 * s, nod: 0.2 * s, jaw: 1, anger: 1.5, lid: 0.55, hat: 0.25 * abs(s), ...H(1, 0.36, 0.12 + 0.30 * s, 0.24, -1), ...H(-1, 0.36, 0.12 - 0.30 * s, 0.24, -1) }; },
    recover: (u, t, m) => { const k = 1 - ss(0.2, 0.9, u); return { ...foot(t, m), squash: 0.35 * k, pitch: 0.22 * k, nod: 0.2 * k, jaw: 0.4 * k * abs(sin(t * 7)), anger: 0.3, lid: 0.3 * k, ...both(0.22, -0.30, 0.22, 0.6, k) }; },
  },
  // abdicates: salutes, wobbles, topples backwards off the page. The colander rings for a while
  defeat: (u, t, m) => { const a = ss(0.04, 0.12, u) * ss(0.34, 0.28, u), b = ss(0.30, 0.48, u), f = ss(0.52, 0.64, u), peek = bell(u, 0.72, 0.84); return { anger: -0.9, look: 0.3 * sin(t * 4) * (1 - f), roll: 0.24 * sin(t * 4.2) * b * (1 - f), pitch: -1.42 * f, up: -0.16 * f, fwd: -0.1 * f, nod: -0.15 * a + 0.2 * f, lid: 0.15 + 0.5 * b - 0.6 * peek, jaw: 0.3 * b, hat: 0.15 * b, chest: -0.1 * a, ...H(1, lerp(0.40, 0.13, a), lerp(-0.1, 0.36, a) + 0.1 * b, lerp(0.05, 0.30, a), -1.5), ...H(-1, 0.42, -0.05 + 0.1 * b, 0.0, 0.2), swell: 0.05 * ss(0.92, 1, u) }; },
  arrive: (u, t, m) => { const k = ss(0.3, 0.6, u) * ss(1, 0.9, u); return { ...ride(t, m), gup: -0.35 * (1 - ss(0, 0.35, u)), glid: 0.9 * bell(u, 0.35, 0.7), gheat: ss(0.1, 0.5, u) + 0.6 * bell(u, 0.3, 0.8), wings: bell(u, 0.35, 0.7), nod: -0.2 * k, ...H(-1, 0.26, 0.40, 0.10, -1.6, k) }; },
};
