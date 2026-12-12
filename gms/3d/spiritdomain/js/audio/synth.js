// Small voice builders. Every one schedules itself at time t and stops itself; nothing is kept alive.
const fin = (v, d) => (Number.isFinite(v) ? v : d);

export function amp(E, t, a, peak, d, dest, hold = 0) {
  const g = E.ctx.createGain(), p = g.gain; peak = Math.max(1e-4, fin(peak, 0.1));
  p.setValueAtTime(0.0001, t); p.linearRampToValueAtTime(peak, t + Math.max(0.002, a));
  if (hold > 0) p.setValueAtTime(peak, t + a + hold);
  p.exponentialRampToValueAtTime(0.0001, t + a + hold + Math.max(0.01, d));
  g.connect(dest); return g;
}

export function panTo(E, dest, pan) {
  if (!pan || !E.ctx.createStereoPanner) return dest;
  const p = E.ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(dest); return p;
}

// tone: pitched oscillator with an optional glide, filter and envelope.
export function tone(E, o) {
  const { ctx } = E, t = o.t ?? ctx.currentTime, a = o.a ?? 0.005, d = o.d ?? 0.2, hold = o.hold ?? 0;
  const dest = panTo(E, o.dest || E.sfx, o.pan), g = amp(E, t, a, o.g ?? 0.2, d, dest, hold);
  let node = g;
  if (o.lp || o.hp || o.bp) {
    const f = ctx.createBiquadFilter(); f.type = o.lp ? 'lowpass' : o.hp ? 'highpass' : 'bandpass';
    f.frequency.setValueAtTime(fin(o.lp || o.hp || o.bp, 1000), t); f.Q.value = o.q ?? 0.7;
    if (o.lp2) f.frequency.exponentialRampToValueAtTime(Math.max(20, o.lp2), t + a + hold + d);
    f.connect(g); node = f;
  }
  if (o.crush) { const c = E.crusher(o.crush), cg = ctx.createGain(); cg.connect(c); c.connect(node); node = cg; }
  const s = ctx.createOscillator(); s.type = o.type || 'sine';
  s.frequency.setValueAtTime(Math.max(1, fin(o.f, 220)), t);
  if (o.f2) s.frequency.exponentialRampToValueAtTime(Math.max(1, o.f2), t + (o.glide ?? a + hold + d));
  if (o.det) s.detune.value = o.det;
  if (o.fm) {
    const m = ctx.createOscillator(), mg = ctx.createGain(); m.frequency.value = o.f * o.fm; mg.gain.setValueAtTime(o.f * (o.fmi ?? 2), t);
    mg.gain.exponentialRampToValueAtTime(1, t + a + hold + d); m.connect(mg); mg.connect(s.frequency); m.start(t); m.stop(t + a + hold + d + 0.05);
  }
  s.connect(node); s.start(t); s.stop(t + a + hold + d + 0.05);
  if (o.send) { const sg = ctx.createGain(); sg.gain.value = o.send; g.connect(sg); sg.connect(E.space); }
  return t + a + hold + d;
}

// hiss: filtered noise with a sweep.
export function hiss(E, o) {
  const { ctx } = E, t = o.t ?? ctx.currentTime, a = o.a ?? 0.003, d = o.d ?? 0.15, hold = o.hold ?? 0;
  const dest = panTo(E, o.dest || E.sfx, o.pan), g = amp(E, t, a, o.g ?? 0.2, d, dest, hold);
  const f = ctx.createBiquadFilter(); f.type = o.type || 'bandpass'; f.Q.value = o.q ?? 1;
  f.frequency.setValueAtTime(Math.max(20, fin(o.f, 1200)), t);
  if (o.f2) f.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + a + hold + d);
  let into = f;
  if (o.crush) { const c = E.crusher(o.crush); c.connect(f); into = c; }
  f.connect(g);
  const s = ctx.createBufferSource(); s.buffer = E.noise; s.loop = true; s.playbackRate.value = o.rate ?? 1;
  s.connect(into); s.start(t, Math.random() * 0.8); s.stop(t + a + hold + d + 0.05);
  if (o.send) { const sg = ctx.createGain(); sg.gain.value = o.send; g.connect(sg); sg.connect(E.space); }
  return t + a + hold + d;
}

// ---- music instruments: (E, dest, t, f, dur, v) ----
export const INSTR = {
  bell: (E, dest, t, f, dur, v) => { tone(E, { t, f, d: 2.6, g: v * 0.5, dest }); tone(E, { t, f: f * 2.76, d: 0.9, g: v * 0.18, dest }); tone(E, { t, f: f * 5.4, d: 0.3, g: v * 0.06, dest }); },
  glass: (E, dest, t, f, dur, v) => { tone(E, { t, f, a: 0.01, d: 3.2, g: v * 0.4, dest }); tone(E, { t, f: f * 3.01, type: 'triangle', d: 1.2, g: v * 0.08, dest, det: 7 }); },
  wood: (E, dest, t, f, dur, v) => { tone(E, { t, f, type: 'triangle', d: 0.45, g: v * 0.55, dest }); tone(E, { t, f: f * 4, d: 0.05, g: v * 0.15, dest }); },
  square: (E, dest, t, f, dur, v) => tone(E, { t, f, type: 'square', d: 0.32, g: v * 0.16, lp: 2600, lp2: 300, q: 4, dest }),
  metal: (E, dest, t, f, dur, v) => tone(E, { t, f, fm: 1.41, fmi: 3, d: 0.9, g: v * 0.28, dest }),
  organ: (E, dest, t, f, dur, v) => { for (const [m, k] of [[1, 0.3], [2, 0.16], [4, 0.07]]) tone(E, { t, f: f * m, a: 0.12, hold: dur * 0.6, d: 0.6, g: v * k, dest }); },
  box: (E, dest, t, f, dur, v) => { const det = (Math.random() - 0.5) * 30; tone(E, { t, f: f * 2, d: 1.1, g: v * 0.35, det, dest }); tone(E, { t, f: f * 6, d: 0.2, g: v * 0.08, det, dest }); },
  rev: (E, dest, t, f, dur, v) => { const g = amp(E, t, dur * 0.95, v * 0.22, 0.03, dest), s = E.ctx.createOscillator(), lp = E.ctx.createBiquadFilter(); s.type = 'sawtooth'; s.frequency.value = f; lp.type = 'lowpass'; lp.frequency.setValueAtTime(200, t); lp.frequency.exponentialRampToValueAtTime(3000, t + dur); s.connect(lp); lp.connect(g); s.start(t); s.stop(t + dur + 0.1); },
  pluck: (E, dest, t, f, dur, v) => tone(E, { t, f, type: 'sawtooth', d: Math.min(0.5, dur), g: v * 0.3, lp: 900, lp2: 120, q: 2, dest }),
  pad: (E, dest, t, f, dur, v, wave = 'sawtooth', cut = 700) => { for (const det of [-9, 9]) tone(E, { t, f, type: wave, det, a: Math.min(1.6, dur * 0.4), hold: dur * 0.4, d: dur * 0.5, g: v * 0.11, lp: cut, q: 0.5, dest }); },
  choir: (E, dest, t, f, dur, v) => { for (const det of [-12, 0, 11]) tone(E, { t, f, type: 'triangle', det, a: 1.2, hold: dur * 0.4, d: dur * 0.5, g: v * 0.1, bp: 750, q: 1.2, dest }); },
  kick: (E, dest, t, f, dur, v) => tone(E, { t, f: 110, f2: 38, glide: 0.12, d: 0.32, g: v * 0.7, dest }),
  tom: (E, dest, t, f, dur, v) => tone(E, { t, f: f * 2, f2: f, glide: 0.15, d: 0.35, g: v * 0.45, dest }),
  hat: (E, dest, t, f, dur, v) => hiss(E, { t, f: 8000, type: 'highpass', d: 0.05, g: v * 0.12, dest }),
  clank: (E, dest, t, f, dur, v) => { hiss(E, { t, f: 3200, q: 8, d: 0.12, g: v * 0.2, dest }); tone(E, { t, f: 620, fm: 2.3, fmi: 4, d: 0.25, g: v * 0.12, dest }); },
};
