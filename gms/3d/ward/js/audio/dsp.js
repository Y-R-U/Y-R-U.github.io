// Small sound tools: plain arithmetic on Float32Arrays, so the same code runs in a worker on the phone and in Node for the tests.
export const { sin, cos, PI, exp, min, max, abs, floor, tanh, pow, sqrt } = Math, TAU = PI * 2;
export const rng = n => { n = n * 2654435761 >>> 0 || 1; return () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 2147483648 - 1; }; };      // -1 .. 1
export const lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// attack in seconds, then falls to 1/e in d seconds
export const ad = (t, a, d) => t < 0 ? 0 : t < a ? t / a : exp(-(t - a) / d);
// points: [t, value, t, value ...], straight lines between
export const line = (...p) => t => { if (t <= p[0]) return p[1]; for (let i = 2; i < p.length; i += 2) if (t < p[i]) return p[i - 1] + (p[i + 1] - p[i - 1]) * (t - p[i - 2]) / (p[i] - p[i - 2]); return p.at(-1); };

export class Clip {
  constructor(seconds, sr = 24000, seed = 1) { this.sr = sr; this.d = new Float32Array(Math.ceil(seconds * sr)); this.r = rng(seed); this.seconds = seconds; }
  each(f, from = 0, to = this.seconds) { const { d, sr } = this, z = min(d.length, floor(to * sr)); for (let i = max(0, floor(from * sr)); i < z; i++) d[i] += f(i / sr - from, i); return this; }
  // a tone whose pitch f(t) and loudness a(t) move; harmonics: list of loudnesses
  tone(f, a, { from = 0, to = this.seconds, h = [1], fm = 0, fmr = 1, fmd = 0.2 } = {}) { const F = typeof f === 'function' ? f : () => f; let p = 0; const { sr } = this; return this.each(t => { const hz = F(t); p += TAU * hz / sr; if (p > 1e4) p -= TAU * 1000; const m = fm ? fm * exp(-t / fmd) * sin(p * fmr) : 0; let s = 0; for (let k = 0; k < h.length; k++) if (h[k] && hz * (k + 1) < sr * 0.46) s += h[k] * sin(p * (k + 1) + m); return s * a(t); }, from, to); }
  // struck solid: [hertz, seconds to 1/e, loudness] each
  modes(list, k = 1, { from = 0, soft = 0.0008, bend = 0 } = {}) { const { sr } = this; for (const [f, dec, amp] of list) { if (f > sr * 0.46) continue; let p = this.r() * 0.6; const to = min(this.seconds, from + dec * 7 + 0.01); this.each(t => { p += TAU * f * (1 + bend * exp(-t / 0.02)) / sr; return sin(p) * amp * k * ad(t, soft, dec); }, from, to); } return this; }
  // noise through a sliding filter. kind: lp, bp, hp; f(t) hertz, q sharpness, a(t) loudness
  hiss(kind, f, q, a, { from = 0, to = this.seconds, grit = 0 } = {}) { const F = typeof f === 'function' ? f : () => f, { sr, r } = this; let lo = 0, bp = 0, hold = 0, g = 0; const k = 1 / q; return this.each((t, i) => { if (grit) { if (--g < 0) { g = floor((1 + abs(r())) * grit * sr); hold = r() * r(); } } const w = 2 * sin(PI * min(0.24, F(t) / sr / 1)), x = (grit ? hold * (0.3 + 0.7 * abs(r())) * 3 : r()); void i; for (let n = 0; n < 2; n++) { lo += w * 0.5 * bp * 1; const hp = x - lo - k * bp; bp += w * 0.5 * hp; this._h = hp; } return (kind === 'lp' ? lo : kind === 'bp' ? bp * k : this._h) * a(t); }, from, to); }
  // many tiny knocks: leaves, gravel, crumbs. rate(t) a second
  crumbs(rate, make, { from = 0, to = this.seconds } = {}) { const { r } = this; let t = from; while (t < to) { const n = max(0.5, rate(t - from)); const gap = -Math.log(0.0001 + (r() + 1) / 2) / n; if (gap > 0.02) { t += 0.02; continue; } t += gap; if (t < to) make(t, r); } return this; }
  // something with a throat: buzzing source, three resonances. pitch(t), amp(t), mouth(t) -> [f1, f2, f3], breath 0..1, rough 0..1
  throat({ pitch, amp, mouth, breath = 0.1, rough = 0, wide = 90, from = 0, to = this.seconds, bright = 0.5 }) {
    const { sr, r } = this, y = new Float32Array(6); let p = 0, j = 0, jt = 0, s0 = 0, sub = 0;
    return this.each((t) => {
      jt += (r() - jt) * 0.02; j += (jt * rough * 0.6 - j) * 0.05; const hz = pitch(t) * (1 + j * 2.2), dt = hz / sr; p += dt; if (p >= 1) { p -= 1; sub = 1 - sub; } let v = 2 * p - 1; if (p < dt) { const x = p / dt; v -= x + x - x * x - 1; } else if (p > 1 - dt) { const x = (p - 1) / dt; v -= x * x + x + x + 1; }
      if (rough) v *= 1 - rough * 0.55 * sub; s0 += (v - s0) * (0.25 + 0.7 * bright); const x = (s0 * (1 - breath) + r() * breath * 0.7) * amp(t), F = mouth(t); let out = 0;
      for (let k = 0; k < 3; k++) { const f = min(F[k], sr * 0.45), R = exp(-PI * wide * (1 + k * 0.5) / sr), c = 2 * R * cos(TAU * f / sr), a = k * 2, o = x * (1 - R) * 1.6 + c * y[a] - R * R * y[a + 1]; y[a + 1] = y[a]; y[a] = o; out += o * [1, 0.75, 0.45][k]; } return out + x * 0.06;
    }, from, to);
  }
  room(secs, wet, damp = 0.4) { const { d, sr } = this, out = new Float32Array(d.length); for (const [ms, g] of [[29.7, 1], [37.1, 1], [41.1, 1], [43.7, 1]]) { const n = floor(ms * sr / 1000), b = new Float32Array(n), fb = pow(0.001, ms / 1000 / secs); let i = 0, l = 0; for (let k = 0; k < d.length; k++) { const y = b[i]; l += (y - l) * (1 - damp); b[i] = d[k] + l * fb; if (++i >= n) i = 0; out[k] += y * g * 0.25; } } for (const [ms, g] of [[5, 0.7], [1.7, 0.7]]) { const n = floor(ms * sr / 1000), b = new Float32Array(n); let i = 0; for (let k = 0; k < out.length; k++) { const y = b[i], x = out[k] + y * -g; b[i] = x; out[k] = y + x * g; if (++i >= n) i = 0; } } for (let k = 0; k < d.length; k++) d[k] += out[k] * wet; return this; }
  // seamless: the end is folded over the beginning
  loop(fold) { const n = floor(fold * this.sr), d = this.d, m = d.length - n, o = d.slice(0, m); for (let i = 0; i < n; i++) { const k = i / n; o[i] = d[i] * sqrt(k) + d[m + i] * sqrt(1 - k); } this.d = o; this.seconds = m / this.sr; this.looped = true; return this; }
  _cut(n) { this.d = this.d.slice(0, n); return this; }
  shape(f) { const { d } = this; for (let i = 0; i < d.length; i++) d[i] = f(d[i]); return this; }
  // loudest moment to `peak`, no thump from a constant offset, no click at either end
  done(peak) { const { d, sr } = this; let y = 0, x0 = 0, top = 1e-6; const c = exp(-TAU * 18 / sr); if (!this.looped) for (let i = 0; i < d.length; i++) { const x = d[i]; y = x - x0 + c * y; x0 = x; d[i] = y; } for (let i = 0; i < d.length; i++) top = max(top, abs(d[i])); if (!this.looped) { let z = d.length - 1; while (z > 200 && abs(d[z]) < top * 0.004) z--; if (z < d.length - 400) return this._cut(z + 300).done(peak); } const n = this.looped ? 0 : min(d.length >> 2, floor(0.012 * sr)), m = this.looped ? 0 : 24; for (let i = 0; i < d.length; i++) d[i] *= peak / top * min(1, (i + 1) / (m + 1)) * min(1, n ? (d.length - 1 - i) / n : 1); return this; }
}
