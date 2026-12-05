// Graphics quality. Q is read live by the renderer; nothing here touches the simulation.
// The governor is pure (no DOM, no clock of its own) so tools/qualitygate.mjs can drive it in node.

export const TIERS = ['high', 'medium', 'low'];
export const TIER_NAME = { high: 'HIGH', medium: 'MEDIUM', low: 'LOW' };

const SPEC = {
  // dpr: backing-store cap; px: max canvas pixels; passes: pencil passes per stroke;
  // fx: particle count scale; glow: flair's wide halo stroke; flair: spark/branch scale.
  high:   { dpr: 2,    px: 3.5e6, passes: 9, fx: 1,    glow: true,  flair: 1 },
  medium: { dpr: 1.5,  px: 2.2e6, passes: 9, fx: 1,    glow: true,  flair: 1 },
  low:    { dpr: 1,    px: 1.3e6, passes: 1, fx: 0.5,  glow: false, flair: 0.5 },
};

export const Q = { tier: 'high', ...SPEC.high };

export function setTier(t) {
  if (!SPEC[t]) t = 'high';
  Object.assign(Q, SPEC[t], { tier: t });
  return Q;
}

/** Scale a particle count; a lone particle survives with probability = the scale. */
export function fxCount(n) {
  if (Q.fx >= 1) return n;
  const v = n * Q.fx;
  const whole = Math.floor(v);
  return whole + (Math.random() < v - whole ? 1 : 0);
}

/**
 * Decides when Auto should step the tier. Feed it one sample per rendered frame:
 * `gap` = ms since the previous rendered frame, `work` = ms of JS that frame, `now` = ms.
 * It judges one-second windows by trimmed means, so a single hitch never counts.
 *
 * Down: 3 of the last 4 windows slow. A window is slow when frames are below ~28 fps, or below
 * ~45 fps while either the JS is heavy or the pacing is uneven. A steady 30 fps with idle JS is
 * a capped display (iOS Low Power Mode), not a struggling one, and is left alone.
 * Up: `upAfter` seconds of comfortably-60 windows in a row. Every time a step up is undone
 * within a minute, the wait triples (8 s, 24 s, 72 s ... 15 min), so it cannot flip-flop.
 */
export class Governor {
  constructor(o = {}) {
    this.win = o.win ?? 1000;
    this.upAfter = o.upAfter ?? 8;
    this.upMax = o.upMax ?? 900;
    this.floor = o.floor ?? TIERS.length - 1;
    this.level = o.level ?? 0;
    this.reset(0);
    this.history = [];
    this.wait = this.upAfter;
    this.lastUp = -Infinity;
  }

  reset(now) {
    this.t0 = now; this.gaps = []; this.works = [];
    this.recent = []; this.good = 0;
  }

  /** @returns the new level (0 = high) when Auto should change tier, else null. */
  sample(gap, work, now) {
    // A pause, a hidden tab, a held frame: not evidence about this machine.
    if (!(gap > 0) || gap > 250) { this.reset(now); return null; }
    if (!this.gaps.length) this.t0 = now - gap;
    this.gaps.push(gap); this.works.push(work);
    if (now - this.t0 < this.win || this.gaps.length < 8) return null;
    const verdict = judge(this.gaps, this.works);
    this.gaps = []; this.works = []; this.t0 = now;
    this.recent.push(verdict); if (this.recent.length > 4) this.recent.shift();

    if (verdict === 'slow' && this.recent.filter((v) => v === 'slow').length >= 3 && this.level < this.floor) {
      if (now - this.lastUp < 60000) this.wait = Math.min(this.upMax, this.wait * 3);
      return this.step(+1, now);
    }
    this.good = verdict === 'good' ? this.good + 1 : 0;
    if (this.level > 0 && this.good * (this.win / 1000) >= this.wait) {
      this.lastUp = now;
      return this.step(-1, now);
    }
    return null;
  }

  step(d, now) {
    this.level += d;
    this.history.push({ at: now, level: this.level });
    this.recent = []; this.good = 0;
    return this.level;
  }
}

const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
/** Mean of the middle 80%: one hitch cannot move it, a 16/33 ms stutter does. */
const trimmed = (a) => {
  const s = [...a].sort((x, y) => x - y), cut = Math.floor(s.length * 0.1);
  const m = s.slice(cut, s.length - cut);
  return m.reduce((x, y) => x + y, 0) / m.length;
};
const quant = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };

export function judge(gaps, works) {
  const g = trimmed(gaps), w = median(works);
  const uneven = quant(gaps, 0.8) > quant(gaps, 0.2) * 1.4;
  if (g > 36 || (g > 22 && (w > 8 || uneven))) return 'slow';
  if (g < 18.5 && w < 6) return 'good';
  return 'ok';
}
