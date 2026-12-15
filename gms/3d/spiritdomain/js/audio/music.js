import { INSTR } from './synth.js';
import { SCALES, MIX, paletteFor } from './palettes.js';

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const ramp = (p, v, t, k) => { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, k); };

// Generative music. schedule(until) lays down notes up to `until` (context time); live, an interval calls it with a short
// lookahead, offline the test calls it once. Layers: drone (the domain border), calm (pad + lead), pulse, drums, boss.
export function createMusic(E) {
  const { ctx } = E;
  const input = ctx.createGain(); input.connect(E.music);
  const send = ctx.createGain(); send.gain.value = 0.35; send.connect(E.space);
  let P = null, key = null, set = null, nextT = 0, step = 0, deg = 7, intensity = 0, boss = 0, fin = 0, stage = 0;
  const dying = [];

  function makeSet(pal) {
    const t = ctx.currentTime, s = { pal };
    for (const k of ['calm', 'pulse', 'drum', 'boss']) { s[k] = ctx.createGain(); s[k].gain.value = 0; s[k].connect(input); s[k].connect(send); }
    ramp(s.calm.gain, 1, t, 1.2);
    const [wave, det, cut] = pal.drone, base = pal.root - 24;
    s.dg = ctx.createGain(); s.dg.gain.value = 0; s.dg.connect(input); ramp(s.dg.gain, 0.16, t, 1.5);
    s.lp = ctx.createBiquadFilter(); s.lp.type = 'lowpass'; s.lp.Q.value = 2; s.lp.frequency.value = cut; s.lp.connect(s.dg);
    s.cut = cut; s.osc = [];
    for (const [m, d, type] of [[base, -det, wave], [base + 7, det, wave], [base - 12, 0, 'sine']]) {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = mtof(m); o.detune.value = d; o.connect(s.lp); o.start(t); s.osc.push(o);
    }
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.06; lg.gain.value = cut * 0.3; lfo.connect(lg); lg.connect(s.lp.frequency); lfo.start(t); s.osc.push(lfo);
    return s;
  }

  function retire(s, t) {
    for (const k of ['calm', 'pulse', 'drum', 'boss', 'dg']) ramp(s[k].gain, 0, t, 0.6);
    for (const o of s.osc) o.stop(t + 3);
    dying.push({ s, at: t + 3.2 });
  }

  function chordAt(i) { const pal = set.pal; return pal.prog[Math.floor(i) % pal.prog.length]; }
  function note(pal, d, oct = 0) { const sc = SCALES[pal.scale], n = sc.length, o = Math.floor(d / n); return pal.root + sc[((d % n) + n) % n] + 12 * (o + oct); }

  function playStep(t) {
    const pal = set.pal, e8 = 60 / pal.bpm / 2, barLen = pal.bar * 2, chordLen = barLen * 2, ci = Math.floor(step / chordLen), c = chordAt(ci);
    const calmV = Math.max(0.35, 1 - intensity * 0.5) * (boss ? 0.6 : 1);
    if (step % chordLen === 0) {
      const dur = chordLen * e8 * 1.05;
      for (const d of [c, c + 2, c + 4]) INSTR[pal.pad](E, set.calm, t, mtof(note(pal, d, -1)), dur, 0.55 * calmV, pal.padWave, pal.cut);
    }
    if (Math.random() < pal.density * (1 + intensity * 0.6)) {
      deg += Math.random() < 0.5 ? -1 : 1; if (Math.random() < 0.2) deg += Math.random() < 0.5 ? -2 : 2;
      if (Math.random() < 0.25) deg = c + 7 + (Math.random() < 0.5 ? 0 : 2);
      deg = Math.max(5, Math.min(14, deg));
      const inst = pal.lead === 'mix' ? MIX[(Math.random() * MIX.length) | 0] : pal.lead;
      INSTR[inst](E, set.calm, t, mtof(note(pal, deg)), inst === 'rev' ? e8 * 3 : e8 * 2, 0.45 * calmV);
    }
    const pv = set.pulse.gain.value, pat = pal.pulse;
    if (pat && (pv > 0.02 || intensity > 0.15) && pat[step % pat.length] === 'x') INSTR.pluck(E, set.pulse, t, mtof(note(pal, c, -2)), e8 * 0.9, 0.7);
    const dp = pal.drum;
    if (dp && (set.drum.gain.value > 0.02 || intensity > 0.45)) {
      const ch = dp[step % dp.length];
      if (ch === 'k') INSTR.kick(E, set.drum, t, 0, 0, 0.8); else if (ch === 't') INSTR.tom(E, set.drum, t, mtof(pal.root - 24), 0, 0.7);
      else if (ch === 'h') INSTR.hat(E, set.drum, t, 0, 0, 0.7); else if (ch === 'c') INSTR.clank(E, set.drum, t, 0, 0, 0.6);
    }
    if (boss || set.boss.gain.value > 0.02) {
      const r = pal.root - 24;
      if (step % barLen === 0) for (const m of [r, r + 6]) INSTR.pad(E, set.boss, t, mtof(m), barLen * e8, 0.9, 'sawtooth', 500);
      if (step % 2 === 0) INSTR.kick(E, set.boss, t, 0, 0, step % 4 === 0 ? 0.8 : 0.45);
      if (step % barLen === barLen - 1) INSTR.tom(E, set.boss, t, mtof(r + 12), 0, 0.6);
      // The last fight: an organ fifth over the tritone, a falling bell every bar and the kick doubled up.
      if (fin) {
        if (step % barLen === 0) for (const m of [r + 19, r + 24, r + 31]) INSTR.pad(E, set.boss, t, mtof(m), barLen * e8, 0.5, 'square', 1400);
        if (step % 2 === 1) INSTR.kick(E, set.boss, t, 0, 0, 0.3);
        if (step % barLen === 4 % barLen) INSTR.pluck(E, set.boss, t, mtof(r + 36 - ((step / barLen | 0) % 4) * 2), e8 * 3, 0.6);
      }
    }
    step++;
    return t + e8;
  }

  const M = {
    get key() { return key; }, get palette() { return P; },
    setZone(k) {
      if (k === key) return; key = k; P = paletteFor(k);
      const t = ctx.currentTime; if (set) retire(set, t);
      set = makeSet(P); step = 0; deg = 7; nextT = Math.max(nextT, t + 0.1); M.setStage(stage);
    },
    setIntensity(v) {
      v = Math.max(0, Math.min(1, v || 0)); intensity = v; if (!set) return;
      const t = ctx.currentTime, sm = (a, b) => { const x = Math.max(0, Math.min(1, (v - a) / (b - a))); return x * x * (3 - 2 * x); };
      ramp(set.pulse.gain, P.calm ? 0 : sm(0.12, 0.5), t, 1.5);
      ramp(set.drum.gain, P.calm ? 0 : sm(0.45, 0.85) * 0.9, t, 2);
    },
    setBoss(on, final) { fin = final ? 1 : 0; boss = on ? 1 : 0; if (set) ramp(set.boss.gain, boss * 0.8, ctx.currentTime, boss ? 0.8 : 2.5); },
    setStage(s) { stage = s | 0; if (set) ramp(set.lp.frequency, set.cut * (1 + stage * 0.18), ctx.currentTime, 1); },
    // The border drone opens up with the wave, then settles a notch brighter than before.
    brighten(to) {
      if (!set) return; const t = ctx.currentTime, f = set.lp.frequency, g = set.dg.gain;
      f.cancelScheduledValues(t); f.setTargetAtTime(set.cut * 4, t, 0.3); f.setTargetAtTime(set.cut * (1 + (to ?? stage) * 0.18), t + 1.6, 0.8);
      g.cancelScheduledValues(t); g.setTargetAtTime(0.3, t, 0.3); g.setTargetAtTime(0.16, t + 1.6, 1);
      if (to != null) stage = to;
    },
    duck(k) { ramp(input.gain, k, ctx.currentTime, 0.3); },
    schedule(until) {
      if (!set) return;
      if (nextT < ctx.currentTime) nextT = ctx.currentTime + 0.02;
      let guard = 64; while (nextT < until && guard-- > 0) nextT = playStep(nextT);
      for (let i = dying.length - 1; i >= 0; i--) if (ctx.currentTime > dying[i].at) { const s = dying[i].s; for (const k of ['calm', 'pulse', 'drum', 'boss', 'dg']) s[k].disconnect(); dying.splice(i, 1); }
    },
    stop() { if (set) retire(set, ctx.currentTime); set = null; key = null; },
  };
  return M;
}
