import { watchMix } from './context.js';
// Soft music for the other world, made up as it goes along: a pad, a thumb piano that remembers its own tunes, and a pulse that wakes when something is after you.
const BPM = 92, STEP = 60 / BPM / 4, semi = n => 2 ** (n / 12), pick = a => a[Math.random() * a.length | 0];
// semitones from A. Chords: root of the bass, then the notes above it
const CALM = [[-7, [0, 5, 9, 12]], [-2, [2, 5, 10, 14]], [-12, [0, 4, 7, 14]], [-5, [2, 7, 11, 14]]], TENSE = [[-7, [-7, 0, 5, 8]], [-9, [-5, 0, 3, 10]], [-11, [-4, 3, 5, 8]], [-12, [-5, 0, 4, 7]]], SCALE = [0, 2, 5, 7, 9, 12, 14, 17, 19, 21], DARK = [0, 3, 5, 8, 10, 12, 15, 17, 20, 22];
export function createMusic({ core, bank }) {
  let on = false, want = 0, heat = 0, boss = false, step = 0, at = 0, pad = [], tune = null, tunes = [], quiet = 0, out = null, tone = null, aside = null; const live = new Set();
  const play = (n, t, gain, rate = 1, { loop = false, attack = 0.002, stop = 0, release = 0.05 } = {}) => { const b = bank.get(n); if (!b) return null; const c = core.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; s.loop = loop; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); if (stop) { g.gain.setValueAtTime(gain, Math.max(t + attack, stop)); g.gain.linearRampToValueAtTime(0, stop + release);} s.connect(g).connect(tone); s.start(t); if (stop) s.stop(stop + release + 0.02); live.add(s); s.onended = () => { live.delete(s); g.disconnect(); }; return s; };
  const compose = () => { let i = 3 + Math.random() * 3 | 0; const l = []; for (let s = 0; s < 32; s++) { if (s % 2 || Math.random() < (s % 8 === 0 ? 0.15 : 0.52)) { l.push(null); continue; } i = Math.max(0, Math.min(9, i + pick([-2, -1, -1, 1, 1, 2, 0]))); l.push(i); } return l; };
  function beat(t) {
    const bar = step >> 4, s = step & 15, chord = (bar >> 1) & 3, set = heat > 0.45 ? TENSE : CALM, scale = heat > 0.45 ? DARK : SCALE, [root, notes] = set[chord], swing = s % 2 ? STEP * 0.12 : 0;
    if (s === 0) heat += Math.sign(want - heat) * Math.min(0.5, Math.abs(want - heat));
    if (step % 32 === 0) {
      const end = t + STEP * 32; for (const n of notes.slice(0, 3)) play('i_pad', t, 0.17 + 0.02 * heat, semi(n), { loop: true, attack: 0.9, stop: end - 0.2, release: 1.1 });
      if (step % 128 === 0) { quiet = heat > 0.2 ? 0 : quiet ? 0 : step && Math.random() < 0.35 ? 1 : 0; } tune = quiet ? null : tunes.length > 2 && Math.random() < 0.6 ? pick(tunes) : compose(); if (tune && !tunes.includes(tune)) { tunes.push(tune); if (tunes.length > 5) tunes.shift(); }
    }
    const n = tune?.[step % 32]; if (n !== null && n !== undefined && (heat < 0.8 || s % 4 === 0)) play('i_kalimba', t + swing, 0.20 + 0.07 * Math.random() + (s === 0 ? 0.05 : 0), semi(scale[n]));
    if (s === 0 && bar % 2 === 0 && Math.random() < 0.7) play('i_glass', t + STEP * 2, 0.14, semi(pick(notes) + 12));
    if (heat > 0.15) {
      const f = heat; if (s % 4 === 0 || f > 0.6 && s % 8 === 6) play('i_bass', t, 0.24 + 0.16 * f, semi(root + (s === 12 ? 7 : 0))); if (s === 0 || s === 10 || f > 0.7 && s === 6) play('i_drum', t, 0.26 + 0.2 * f, boss ? 0.86 : 1); if (s === 4 || s === 12 || f > 0.5 && (s === 7 || s === 15)) play('i_tap', t + swing, 0.16 + 0.1 * f, s === 12 ? 0.9 : 1); if (f > 0.4 && s % 2 === 0) play('i_shake', t, s % 4 ? 0.12 : 0.2);
      if (boss && s % 16 === 14) play('i_drum', t, 0.3, 0.7);
    }
    step++;
  }
  return {
    get heat() { return heat; }, get playing() { return on; }, get notes() { return live.size; },
    // 0 = strolling, 1 = the King
    feel(k, isBoss = false) { want = k; boss = isBoss; },
    // makes room for somebody else's music: 0 none .. 1 all of it
    aside(k) { aside?.gain.setTargetAtTime(1 - k, core.ctx.currentTime, 0.5); },
    start() { if (on || !core.running || !bank.has('i_pad')) return false; const c = core.ctx; if (!out) { out = c.createGain(); tone = c.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 5200; aside = c.createGain(); tone.connect(out).connect(aside).connect(core.bus.music); watchMix('music', out, aside, core.bus.music); } on = true; step = 0; heat = want; at = c.currentTime + 1.2; out.gain.cancelScheduledValues(c.currentTime); out.gain.setValueAtTime(0, c.currentTime); out.gain.linearRampToValueAtTime(0.95, c.currentTime + 3); return true; },
    stop(seconds = 0.8) { if (!on) return; on = false; const c = core.ctx; out.gain.setTargetAtTime(0, c.currentTime, seconds / 3); const old = [...live]; setTimeout(() => { for (const s of old) try { s.stop(); } catch { /* had finished */ } }, seconds * 1000 + 200); },
    update() { if (!on || !core.running) return; const now = core.ctx.currentTime; if (at < now) at = now + 0.05; let n = 0; while (at < now + 0.28 && n++ < 3) { beat(at); at += STEP; } },
  };
}
