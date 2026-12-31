import { watchMix } from './context.js';
// The band on the bandstand: a small lame waltz in A minor for a comb, a bell, a tin of peas, a funnel and a lid. Made as it goes along, a few oscillators at a time.
const semi = n => 440 * 2 ** (n / 12), BAR = 6;
// eighths, semitones from the A above middle C, _ = goes on. Sixteen bars; the second time round the end is different
const TUNE = '-5 _ _ 0 _ 3 | 7 _ _ 5 _ 3 | 2 _ 3 _ 2 0 | -1 _ _ _ _ _ | -4 _ _ 0 _ 3 | 8 _ _ 7 _ 5 | 7 _ _ _ _ _ | . . 7 _ 8 7 | 5 _ _ 2 _ 5 | 9 _ _ 8 _ 5 | 7 _ 3 _ 0 _ | -5 _ _ _ . . | -4 _ 0 _ 5 _ | 3 _ 2 _ -1 _ | 0 _ _ -5 _ _ | 0 _ _ _ . .'.split('|').map(b => b.trim().split(/\s+/)).flat();
const ROOT = [-24, -24, -29, -29, -28, -31, -24, -24, -31, -31, -24, -24, -28, -29, -24, -24], CHORD = [[-9, -5], [-9, -5], [-10, -6], [-10, -6], [-9, -4], [-9, -4], [-9, -5], [-9, -5], [-7, -4], [-7, -4], [-9, -5], [-9, -5], [-9, -4], [-10, -6], [-9, -5], [-9, -5]];
export function createBand(core) {
  let on = false, at = 0, step = 0, out = null, low = null, pan = null, hiss = null, parts = [], speed = 1, k = 0, stopped = 0; const beats = new Set();
  function env(t, a, d, v, to = out) { const g = core.ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0008, t + a + d); g.connect(to); return g; }
  function osc(type, hz, t, d, to, bend = 0) { const o = core.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(hz * (1 - bend), t); if (bend) o.frequency.exponentialRampToValueAtTime(hz, t + 0.05); o.connect(to); o.start(t); o.stop(t + d + 0.05); return o; }
  function noise(t, d, hz, q, v) { const c = core.ctx; if (!hiss) { hiss = c.createBuffer(1, c.sampleRate * 0.4, c.sampleRate); const a = hiss.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const s = c.createBufferSource(), f = c.createBiquadFilter(); s.buffer = hiss; f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = q; s.connect(f).connect(env(t, 0.002, d, v)); s.start(t, Math.random() * 0.1); s.stop(t + d + 0.02); }
  const has = p => parts.includes(p), E = () => 0.205 / speed;
  const PLAY = {
    foot(t) { osc('sine', 82, t, 0.1, env(t, 0.003, 0.09, 0.34)); noise(t, 0.05, 420, 1.2, 0.16); },
    comb(t, n, len) { const d = len * E() * 0.94, g = env(t, 0.03, d, 0.20), f = core.ctx.createBiquadFilter(), f2 = core.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1150; f.Q.value = 1.1; f2.type = 'highpass'; f2.frequency.value = 380; f.connect(f2).connect(g); const v = core.ctx.createOscillator(), a = core.ctx.createGain(); v.frequency.value = 5.6; a.gain.value = 5; v.connect(a); v.start(t); v.stop(t + d + 0.05); for (const [ty, m] of [['sawtooth', 1], ['square', 1.004]]) { const o = osc(ty, semi(n) * m, t, d, f, 0.05); a.connect(o.frequency); } },
    bell(t, n) { for (const [m, v, d] of [[1, 0.07, 0.9], [2.76, 0.035, 0.5], [5.4, 0.016, 0.22]]) osc('sine', semi(n + 24) * m, t, d, env(t, 0.002, d, v)); },
    tin(t, v) { noise(t, 0.05, 5200, 0.9, v); noise(t + 0.035, 0.05, 4300, 0.9, v * 0.6); },
    hose(t, n, len) { const d = len * E() * 0.8, f = core.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(720, t + 0.07); f.frequency.linearRampToValueAtTime(330, t + d); f.connect(env(t, 0.035, d, 0.26)); osc('sawtooth', semi(n), t, d, f, 0.04); osc('triangle', semi(n) * 2, t, d, f, 0.04); },
    lid(t, v) { for (const m of [1, 1.483, 1.932, 2.546]) osc('square', 512 * m, t, 0.16, env(t, 0.002, 0.15, v * 0.16)); noise(t, 0.16, 6400, 0.6, v); },
  };
  function tick(t) {
    const s = step % BAR, i = step % TUNE.length, bar = i / BAR | 0, n = TUNE[i], late = s % 2 ? E() * 0.10 : 0; if (s === 0 || s === 2 && !has('hose')) PLAY.foot(t); beats.add([t, s]);
    if (has('comb') && n !== '_' && n !== '.') { let l = 1; while (TUNE[i + l] === '_') l++; PLAY.comb(t + late, +n, l); }
    if (has('bell') && (s === 2 || s === 4)) for (const q of CHORD[bar]) PLAY.bell(t, q - 12 + (s === 4 ? 12 : 0) * (q === CHORD[bar][0] ? 1 : 0)); if (has('tin') && s) PLAY.tin(t + late, s % 2 ? 0.05 : 0.10); if (has('hose') && (s === 0 || s === 4 && bar % 4 === 3)) PLAY.hose(t, ROOT[bar] + (s ? 7 : 0), s ? 2 : 3); if (has('lid') && (s === 0 && bar % 2 === 0 || bar % 8 === 7 && s > 1)) PLAY.lid(t, bar % 8 === 7 ? 0.06 + s * 0.012 : 0.085); step++;
  }
  return {
    get playing() { return on; }, get bar() { return step / BAR | 0; }, get long() { return TUNE.length / BAR; },
    // has a beat gone by since the last time somebody asked? 0 none, 1 a beat, 2 the first of a bar
    beat() { if (!core.running) return 0; const now = core.ctx.currentTime; let r = 0; for (const b of beats) if (b[0] <= now) { if (b[1] % 2 === 0) r = Math.max(r, b[1] ? 1 : 2); beats.delete(b); } return r; },
    // who plays; loud 0..1; from -1 left to 1 right; far 0 beside it .. 1 across the town; quick: speed
    play(who, loud, from = 0, away = 0, quick = 1) {
      if (!core.running) return false; const c = core.ctx; parts = who; speed = quick; if (!out) { out = c.createGain(); low = c.createBiquadFilter(); low.type = 'lowpass'; pan = c.createStereoPanner ? c.createStereoPanner() : null; out.gain.value = 0; out.connect(low); (pan ? low.connect(pan) : low).connect(core.bus.music); watchMix('band', out, core.bus.music); }
      if (!on) { on = true; at = c.currentTime + 0.1; if (c.currentTime - stopped > 8) step = 0; } k = loud; out.gain.setTargetAtTime(loud, c.currentTime, 0.25); low.frequency.setTargetAtTime(9000 * (700 / 9000) ** away, c.currentTime, 0.25); pan?.pan.setTargetAtTime(from, c.currentTime, 0.15); return true;
    },
    again() { step = 0; }, stop(s = 0.5) { if (!on) return; on = false; beats.clear(); stopped = core.ctx.currentTime; out.gain.setTargetAtTime(0, core.ctx.currentTime, s / 3); },
    update() { if (!on || !core.running) return; const now = core.ctx.currentTime; if (at < now) at = now + 0.03; let n = 0; while (at < now + 0.25 && n++ < 3) { if (k > 0.004) tick(at); else step++; at += E(); } },
  };
}
