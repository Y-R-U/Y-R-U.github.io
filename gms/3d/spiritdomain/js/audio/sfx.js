import { tone, hiss } from './synth.js';

const R = (a, b) => a + Math.random() * (b - a);

// Swings: a noise whoosh shaped per weapon class, plus a small tonal edge.
const SWING = {
  sword:      { f: 1800, f2: 700, d: 0.16, g: 0.22, ring: 1400 },
  greatsword: { f: 900, f2: 260, d: 0.3, g: 0.3, ring: 0, low: 90 },
  daggers:    { f: 3200, f2: 1500, d: 0.08, g: 0.16, ring: 2600 },
  spear:      { f: 2400, f2: 1200, d: 0.12, g: 0.2, ring: 0, thrust: 1 },
  hammer:     { f: 600, f2: 180, d: 0.32, g: 0.32, ring: 0, low: 70 },
  scythe:     { f: 1500, f2: 400, d: 0.26, g: 0.22, ring: 900, curl: 1 },
  staff:      { f: 2000, f2: 3000, d: 0.18, g: 0.12, ring: 0, zap: 1 },
};

// Breakage materials by breakable kind.
export function material(kind = '') {
  if (/window|glass|phonebox|kiosk|tv|lampFloor/.test(kind)) return 'glass';
  if (/car|van|bus|bin|lamp|trolley|hydrant|postbox|barrel|railing|traffic|sign|tramPole|bollard|skip|metal/.test(kind)) return 'metal';
  if (/wood|crate|bench|table|stool|bookcase|armchair|barricade|door|tree|planter|roof\.tiles/.test(kind)) return 'wood';
  if (/papers|rug|boxes|sandbags|inner\./.test(kind)) return 'soft';
  return 'stone';
}

// Each recipe: (E, t, o) where o.pan, o.g are set by the caller. `len` is the voice budget estimate in seconds.
export const SFX = {
  swing: { len: 0.35, play(E, t, o) {
    const w = SWING[o.cls] || SWING.sword, g = o.g * (o.heavy ? 1.25 : 1), pan = o.pan, k = 1 + (o.combo || 0) * 0.08;
    hiss(E, { t, f: w.f * k, f2: w.f2, q: 1.4, a: w.thrust ? 0.01 : 0.04, d: w.d, g: g * w.g, pan });
    if (w.ring) tone(E, { t: t + 0.02, f: w.ring * k, f2: w.ring * 0.8, d: 0.12, g: g * 0.04, type: 'triangle', pan });
    if (w.low) tone(E, { t, f: w.low * 1.6, f2: w.low, d: w.d, g: g * 0.25, pan });
    if (w.curl) hiss(E, { t: t + 0.1, f: 500, f2: 1800, q: 3, d: 0.15, g: g * 0.1, pan });
    if (w.zap) tone(E, { t, f: 700, f2: 1800, d: 0.15, type: 'square', g: g * 0.05, lp: 2500, pan, send: 0.3 });
  } },
  hit: { len: 0.14, play(E, t, o) {
    tone(E, { t, f: R(150, 190), f2: 60, d: 0.09, g: o.g * 0.4, pan: o.pan });
    hiss(E, { t, f: R(1800, 2600), q: 0.8, d: 0.06, g: o.g * 0.22, pan: o.pan });
  } },
  crit: { len: 0.4, play(E, t, o) {
    tone(E, { t, f: 140, f2: 50, d: 0.14, g: o.g * 0.5, pan: o.pan });
    hiss(E, { t, f: 4200, q: 2, d: 0.1, g: o.g * 0.25, pan: o.pan });
    tone(E, { t: t + 0.01, f: 2093, d: 0.35, g: o.g * 0.08, type: 'triangle', pan: o.pan, send: 0.4 });
    tone(E, { t: t + 0.01, f: 3136, d: 0.25, g: o.g * 0.05, pan: o.pan });
  } },
  // Anomalies do not die like animals: a bit-crushed pitch collapse, a stutter, then nothing.
  kill: { len: 0.45, play(E, t, o) {
    const f = R(500, 800), big = o.big ? 1.4 : 1;
    tone(E, { t, f, f2: 40, d: 0.32 * big, g: o.g * 0.22, type: 'square', crush: 6, lp: 3000, pan: o.pan });
    for (let i = 0; i < 3; i++) tone(E, { t: t + 0.05 + i * 0.045, f: f * R(0.5, 2), d: 0.02, g: o.g * 0.08, type: 'square', crush: 4, pan: o.pan });
    hiss(E, { t, f: 900, f2: 200, q: 0.7, d: 0.18 * big, g: o.g * 0.16, pan: o.pan });
    if (o.big) tone(E, { t, f: 90, f2: 30, d: 0.5, g: o.g * 0.4, pan: o.pan });
  } },
  killElite: { len: 1.0, play(E, t, o) {
    SFX.kill.play(E, t, { ...o, big: true });
    tone(E, { t: t - 0, f: 220, f2: 880, a: 0.5, d: 0.05, g: o.g * 0.12, type: 'sawtooth', lp: 1800, pan: o.pan, send: 0.5 });
    for (let i = 0; i < 6; i++) tone(E, { t: t + 0.55 + i * 0.03, f: R(200, 1600), d: 0.02, g: o.g * 0.07, type: 'square', crush: 3, pan: o.pan });
  } },
  purify: { len: 0.6, play(E, t, o) {
    tone(E, { t, f: R(660, 990), d: 0.5, g: o.g * 0.1, pan: o.pan, send: 0.5 });
    hiss(E, { t, f: 3000, f2: 6000, q: 2, d: 0.3, g: o.g * 0.06, pan: o.pan });
  } },
  hurt: { len: 0.4, play(E, t, o) {
    const big = o.big ? 1.5 : 1;
    tone(E, { t, f: 220, f2: 90, d: 0.22 * big, g: o.g * 0.45, type: 'sawtooth', lp: 900, q: 3 });
    hiss(E, { t, f: 700, q: 0.6, d: 0.12 * big, g: o.g * 0.3 });
    tone(E, { t, f: 55, d: 0.25 * big, g: o.g * 0.5 });
  } },
  dash: { len: 0.3, play(E, t, o) {
    hiss(E, { t, f: 500, f2: 3500, q: 1.2, a: 0.03, d: 0.2, g: o.g * 0.22, pan: o.pan });
    tone(E, { t, f: 300, f2: 900, d: 0.12, g: o.g * 0.05, type: 'triangle', send: 0.3 });
  } },
  dodge: { len: 0.4, play(E, t, o) { tone(E, { t, f: 1200, f2: 2400, d: 0.25, g: o.g * 0.1, send: 0.6 }); } },
  mote: { len: 0.25, play(E, t, o) { tone(E, { t, f: 1320 * (1 + (o.n || 0) * 0.06), d: 0.18, g: o.g * 0.08, send: 0.4 }); } },
  coin: { len: 0.3, play(E, t, o) {
    tone(E, { t, f: 1976, d: 0.08, g: o.g * 0.1, type: 'square', lp: 5000 });
    tone(E, { t: t + 0.06, f: 2637, d: 0.22, g: o.g * 0.09, type: 'square', lp: 5000 });
  } },
  xp: { len: 0.2, play(E, t, o) { tone(E, { t, f: 880 * (1 + (o.n || 0) * 0.04), d: 0.12, g: o.g * 0.08, type: 'triangle' }); } },
  // secrets: a shimmer that climbs and hangs; a dull no; something waking; the dog's whine; a companion's chirp
  secret: { len: 2.2, play(E, t, o) {
    [523, 784, 1047, 1319, 1568, 2093].forEach((f, i) => tone(E, { t: t + i * 0.07, f, d: 0.9 - i * 0.08, g: o.g * 0.07, type: 'triangle', send: 0.7 }));
    tone(E, { t: t + 0.42, f: 262, f2: 263, d: 1.6, g: o.g * 0.08, type: 'sine', send: 0.8 });
    hiss(E, { t, f: 6000, f2: 9000, q: 2, a: 0.3, d: 1.4, g: o.g * 0.04 });
  } },
  secretNo: { len: 0.4, play(E, t, o) { tone(E, { t, f: 140, f2: 90, d: 0.25, g: o.g * 0.14, type: 'square', lp: 600 }); hiss(E, { t, f: 400, q: 1, d: 0.12, g: o.g * 0.05 }); } },
  secretWake: { len: 1.6, play(E, t, o) { [196, 185, 147].forEach((f, i) => tone(E, { t: t + i * 0.22, f, f2: f * 0.97, d: 0.7, g: o.g * 0.12, type: 'sawtooth', lp: 900, send: 0.6 })); } },
  sniff: { len: 0.5, play(E, t, o) { const k = o.k || 0; tone(E, { t, f: 700 + k * 500, f2: 1100 + k * 700, d: 0.16 + k * 0.1, g: o.g * (0.03 + k * 0.05), type: 'triangle' }); tone(E, { t: t + 0.18, f: 1000 + k * 600, f2: 800, d: 0.14, g: o.g * (0.02 + k * 0.04), type: 'triangle' }); } },
  petAct: { len: 0.3, play(E, t, o) { tone(E, { t, f: 1760, f2: 2200, d: 0.1, g: o.g * 0.05, type: 'triangle', send: 0.4 }); } },
  heart: { len: 0.5, play(E, t, o) { [523, 659, 784].forEach((f, i) => tone(E, { t: t + i * 0.06, f, d: 0.3, g: o.g * 0.1, type: 'triangle', send: 0.3 })); } },
  loot: { len: 1.2, play(E, t, o) {
    const r = o.r || 0, n = 2 + Math.min(4, r);
    for (let i = 0; i < n; i++) tone(E, { t: t + i * 0.07, f: 660 * Math.pow(1.26, i), d: 0.4 + r * 0.1, g: o.g * 0.08, type: 'triangle', send: 0.5 });
    if (r >= 3) hiss(E, { t, f: 4000, f2: 9000, q: 1, a: 0.3, d: 0.6, g: o.g * 0.06 });
  } },
  level: { len: 1.6, play(E, t, o) {
    [392, 523, 659, 784, 1047].forEach((f, i) => tone(E, { t: t + i * 0.08, f, d: 1.1, g: o.g * 0.11, type: 'triangle', send: 0.6 }));
    hiss(E, { t, f: 2000, f2: 8000, q: 1, a: 0.4, d: 0.5, g: o.g * 0.06 });
  } },
  boon: { len: 1.0, play(E, t, o) {
    const f = o.fusion ? 330 : 440;
    for (const [m, k] of [[1, 0.14], [1.5, 0.09], [2, 0.07]]) tone(E, { t, f: f * m, a: 0.02, d: 0.9, g: o.g * k, send: 0.5 });
    if (o.fusion) tone(E, { t, f: 110, f2: 220, d: 0.8, g: o.g * 0.2, type: 'sawtooth', lp: 800 });
  } },
  offer: { len: 0.6, play(E, t, o) { tone(E, { t, f: 587, f2: 880, d: 0.5, g: o.g * 0.08, type: 'triangle', send: 0.5 }); } },
  orbFull: { len: 1.4, play(E, t, o) {
    for (let i = 0; i < 4; i++) tone(E, { t: t + i * 0.12, f: [784, 988, 1175, 1568][i], d: 0.9, g: o.g * 0.1, send: 0.7 });
    tone(E, { t, f: 196, f2: 392, a: 0.4, d: 0.8, g: o.g * 0.12, type: 'triangle' });
  } },
  // Expansion: a breath in (charge), then a long swelling whoosh with the zoom-out (wave), then a settle chord.
  domainCharge: { len: 0.8, play(E, t, o) {
    hiss(E, { t, f: 3000, f2: 300, q: 1.5, a: 0.5, d: 0.12, g: o.g * 0.3 });
    tone(E, { t, f: 220, f2: 110, a: 0.55, d: 0.1, g: o.g * 0.2, type: 'sawtooth', lp: 600 });
  } },
  domainWave: { len: 3.2, play(E, t, o) {
    hiss(E, { t, f: 200, f2: 2600, q: 0.8, a: 0.4, hold: 0.8, d: 1.8, g: o.g * 0.45, type: 'lowpass', send: 0.5 });
    hiss(E, { t: t + 0.05, f: 1200, f2: 6000, q: 2, a: 0.9, d: 1.6, g: o.g * 0.12, send: 0.6 });
    tone(E, { t, f: 55, f2: 41, a: 0.05, d: 2.6, g: o.g * 0.55 });
    for (const m of [1, 1.5, 2, 3]) tone(E, { t: t + 0.1, f: 110 * m, a: 0.8, d: 2, g: o.g * 0.06, type: 'triangle', send: 0.6 });
  } },
  domainSettled: { len: 2.0, play(E, t, o) {
    for (const f of o.full ? [262, 330, 392, 523] : [294, 440, 587]) tone(E, { t, f, a: 0.15, d: 1.6, g: o.g * 0.07, send: 0.6 });
  } },
  denied: { len: 0.25, play(E, t, o) { tone(E, { t, f: 160, d: 0.18, g: o.g * 0.14, type: 'square', lp: 900 }); } },
  break: { len: 0.6, play(E, t, o) {
    const m = o.mat, g = o.g * (o.big ? 1.3 : 1) * (o.stage >= 3 ? 1.2 : 0.8), pan = o.pan;
    if (m === 'glass') { hiss(E, { t, f: 5000, q: 3, d: 0.35, g: g * 0.22, pan }); for (let i = 0; i < 4; i++) tone(E, { t: t + i * R(0.02, 0.06), f: R(2500, 5200), d: 0.12, g: g * 0.05, pan }); }
    else if (m === 'metal') { tone(E, { t, f: R(180, 320), fm: 2.7, fmi: 3, d: 0.5, g: g * 0.22, pan }); hiss(E, { t, f: 2400, q: 6, d: 0.2, g: g * 0.12, pan }); }
    else if (m === 'wood') { tone(E, { t, f: R(140, 220), f2: 80, d: 0.12, g: g * 0.35, type: 'triangle', pan }); hiss(E, { t, f: 900, q: 2, d: 0.18, g: g * 0.25, pan }); }
    else if (m === 'soft') hiss(E, { t, f: 1500, q: 0.5, d: 0.15, g: g * 0.18, pan });
    else { tone(E, { t, f: 70, f2: 40, d: 0.25, g: g * 0.4, pan }); hiss(E, { t, f: 600, f2: 250, q: 0.6, d: 0.35, g: g * 0.3, type: 'lowpass', pan }); }
  } },
  crash: { len: 0.8, play(E, t, o) {
    tone(E, { t, f: 60, f2: 30, d: 0.5, g: o.g * 0.55, pan: o.pan });
    hiss(E, { t, f: 800, f2: 150, type: 'lowpass', d: 0.6, g: o.g * 0.35, pan: o.pan, send: 0.3 });
  } },
  explode: { len: 1.5, play(E, t, o) {
    tone(E, { t, f: 80, f2: 25, d: 1.0, g: o.g * 0.7, pan: o.pan });
    hiss(E, { t, f: 3000, f2: 120, type: 'lowpass', d: 1.2, g: o.g * 0.5, pan: o.pan, send: 0.4 });
  } },
  ignite: { len: 0.5, play(E, t, o) { hiss(E, { t, f: 400, f2: 2000, q: 0.7, a: 0.08, d: 0.35, g: o.g * 0.16, pan: o.pan }); } },
  pop: { len: 0.05, play(E, t, o) { hiss(E, { t, f: R(1500, 4500), q: 4, d: R(0.008, 0.03), g: o.g * R(0.1, 0.3), pan: o.pan }); } },
  // Anomaly vocabulary: stutters, reversed swells, crushed blips.
  glitch: { len: 0.35, play(E, t, o) {
    const f = R(300, 1400), n = 3 + (Math.random() * 4) | 0;
    for (let i = 0; i < n; i++) tone(E, { t: t + i * R(0.025, 0.05), f: f * (i % 2 ? 1.5 : 1), d: 0.018, g: o.g * 0.06, type: 'square', crush: 3, pan: o.pan });
  } },
  hop: { len: 0.35, play(E, t, o) {
    hiss(E, { t, f: 600, f2: 3000, q: 4, a: 0.22, d: 0.01, g: o.g * 0.12, pan: o.pan });
    tone(E, { t: t + 0.23, f: 90, d: 0.04, g: o.g * 0.2, type: 'square', crush: 2, pan: o.pan });
  } },
  step: { len: 0.08, play(E, t, o) { tone(E, { t, f: R(60, 90), d: 0.05, g: o.g * 0.1, type: 'square', crush: 2, lp: 600, pan: o.pan }); } },
  strike: { len: 0.2, play(E, t, o) { hiss(E, { t, f: 1200, f2: 400, q: 2, d: 0.12, g: o.g * 0.12, pan: o.pan }); } },
  tell: { len: 0.7, play(E, t, o) { tone(E, { t, f: 180, f2: 420, a: Math.min(1.2, o.wind || 0.5), d: 0.03, g: o.g * 0.08, type: 'sawtooth', lp: 1200, pan: o.pan }); } },
  land: { len: 0.4, play(E, t, o) { tone(E, { t, f: 90, f2: 40, d: 0.25, g: o.g * 0.35, pan: o.pan }); hiss(E, { t, f: 700, type: 'lowpass', d: 0.25, g: o.g * 0.2, pan: o.pan }); } },
  quake: { len: 0.7, play(E, t, o) { tone(E, { t, f: 48, f2: 30, d: 0.55, g: o.g * 0.6 }); hiss(E, { t, f: 300, type: 'lowpass', d: 0.5, g: o.g * 0.3 }); } },
  inhale: { len: 1.5, play(E, t, o) { hiss(E, { t, f: 200, f2: 1400, q: 1, a: 1.2, d: 0.1, g: o.g * 0.3, type: 'lowpass' }); } },
  doorSlam: { len: 0.5, play(E, t, o) { tone(E, { t, f: 110, f2: 50, d: 0.2, g: o.g * 0.5, type: 'triangle', pan: o.pan }); hiss(E, { t, f: 1200, q: 1, d: 0.1, g: o.g * 0.3, pan: o.pan, send: 0.4 }); } },
  skill: { len: 0.7, play(E, t, o) {
    tone(E, { t, f: 330, f2: 990, d: 0.45, g: o.g * 0.12, type: 'triangle', send: 0.6 });
    hiss(E, { t, f: 1500, f2: 5000, q: 1.5, d: 0.3, g: o.g * 0.1 });
  } },
  bolt: { len: 0.4, play(E, t, o) { hiss(E, { t, f: 6000, f2: 800, q: 0.5, d: 0.25, g: o.g * 0.3, crush: 5, pan: o.pan }); tone(E, { t, f: 70, d: 0.2, g: o.g * 0.3, pan: o.pan }); } },
  blast: { len: 0.6, play(E, t, o) { hiss(E, { t, f: 2000, f2: 200, type: 'lowpass', d: 0.45, g: o.g * 0.35, pan: o.pan }); tone(E, { t, f: 120, f2: 50, d: 0.3, g: o.g * 0.3, pan: o.pan }); } },
  freeze: { len: 0.5, play(E, t, o) { for (let i = 0; i < 3; i++) tone(E, { t: t + i * 0.04, f: R(2500, 4000), d: 0.3, g: o.g * 0.05, pan: o.pan }); } },
  heal: { len: 0.6, play(E, t, o) { tone(E, { t, f: 523, f2: 784, a: 0.1, d: 0.4, g: o.g * 0.08, send: 0.5 }); } },
  shield: { len: 0.5, play(E, t, o) { tone(E, { t, f: 260, fm: 3, fmi: 1, d: 0.4, g: o.g * 0.15, send: 0.4 }); } },
  block: { len: 0.25, play(E, t, o) { tone(E, { t, f: 900, fm: 1.7, fmi: 2, d: 0.18, g: o.g * 0.15, pan: o.pan }); } },
  bossIntro: { len: 4.5, play(E, t, o) {
    const k = o.mini ? 0.7 : 1;
    tone(E, { t, f: 36, f2: 31, a: 0.3, hold: 1.5, d: 2.2, g: o.g * 0.6 * k });
    for (const m of [1, 1.414, 2.01]) tone(E, { t: t + 0.2, f: 73 * m, type: 'sawtooth', a: 1.2, hold: 0.8, d: 1.8, g: o.g * 0.08 * k, lp: 700, send: 0.5 });
    tone(E, { t: t + 0.1, f: 400, f2: 1600, a: 2.0, d: 0.04, g: o.g * 0.1 * k, type: 'sawtooth', crush: 4, lp: 3000 });
    for (let i = 0; i < 8; i++) tone(E, { t: t + 2.1 + i * 0.04, f: R(100, 900), d: 0.03, g: o.g * 0.08 * k, type: 'square', crush: 3 });
  } },
  bossPhase: { len: 2.0, play(E, t, o) {
    tone(E, { t, f: 55, f2: 27, d: 1.2, g: o.g * 0.6 });
    tone(E, { t, f: 880, f2: 110, d: 0.8, g: o.g * 0.1, type: 'sawtooth', crush: 5, lp: 2500, send: 0.5 });
    hiss(E, { t, f: 150, f2: 2000, a: 0.8, d: 0.05, g: o.g * 0.2, type: 'lowpass' });
  } },
  bossDying: { len: 3.2, play(E, t, o) {
    for (let i = 0; i < 12; i++) tone(E, { t: t + i * 0.09, f: R(80, 1200) * (1 - i / 16), d: 0.05, g: o.g * 0.1, type: 'square', crush: 3, pan: R(-0.6, 0.6) });
    tone(E, { t, f: 300, f2: 25, d: 2.8, g: o.g * 0.35, type: 'sawtooth', lp: 1500, lp2: 80, send: 0.5 });
  } },
  bossGone: { len: 4.0, play(E, t, o) {
    tone(E, { t, f: 50, f2: 30, d: 1.0, g: o.g * 0.6 });
    hiss(E, { t, f: 4000, f2: 200, type: 'lowpass', d: 1.5, g: o.g * 0.4, send: 0.5 });
    if (!o.mini) [262, 330, 392, 523, 659].forEach((f, i) => tone(E, { t: t + 1.0 + i * 0.15, f, a: 0.05, d: 2.4, g: o.g * 0.08, type: 'triangle', send: 0.7 }));
  } },
  death: { len: 4.0, play(E, t, o) {
    tone(E, { t, f: 220, f2: 40, d: 2.6, g: o.g * 0.3, type: 'sawtooth', lp: 1200, lp2: 100, send: 0.6 });
    tone(E, { t, f: 233, f2: 41, d: 2.6, g: o.g * 0.2, type: 'sawtooth', lp: 1200, lp2: 100 });
    hiss(E, { t: t + 0.3, f: 3000, f2: 100, a: 0.2, d: 2.5, g: o.g * 0.18, type: 'lowpass' });
  } },
  complete: { len: 4.0, play(E, t, o) { [262, 330, 392, 523, 659, 784].forEach((f, i) => tone(E, { t: t + i * 0.12, f, a: 0.05, d: 2.6, g: o.g * 0.08, send: 0.7 })); } },
  // ---- lieutenants of Dimensions 2-4 ----
  beat: { len: 0.3, play(E, t, o) { tone(E, { t, f: 120, f2: 42, d: 0.2, g: o.g * (o.bar ? 0.55 : 0.4) }); if (o.bar) hiss(E, { t, f: 7000, q: 0.8, d: 0.05, g: o.g * 0.06 }); else hiss(E, { t: t + 0.01, f: 9000, q: 1.2, d: 0.03, g: o.g * 0.03 }); } },
  strobe: { len: 0.7, play(E, t, o) { tone(E, { t, f: o.on ? 900 : 200, f2: o.on ? 60 : 1200, d: 0.4, g: o.g * 0.14, type: 'square', crush: 4, lp: 2500 }); hiss(E, { t, f: 3000, q: 0.7, d: 0.06, g: o.g * 0.12 }); } },
  riser: { len: 4.5, play(E, t, o) { const d = o.dur || 3.6; hiss(E, { t, f: 300, f2: 6000, q: 2, a: d * 0.95, d: 0.05, g: o.g * 0.16 }); tone(E, { t, f: 110, f2: 880, a: d * 0.95, d: 0.05, g: o.g * 0.07, type: 'sawtooth', lp: 3000 }); } },
  bassDrop: { len: 2.5, play(E, t, o) { tone(E, { t, f: 65, f2: 30, hold: 0.5, d: 1.6, g: o.g * 0.75 }); tone(E, { t, f: 55, f2: 28, d: 1.2, g: o.g * 0.25, type: 'sawtooth', lp: 220 }); hiss(E, { t, f: 2500, f2: 120, type: 'lowpass', d: 0.9, g: o.g * 0.35, crush: 4, send: 0.4 }); } },
  tide: { len: 3.2, play(E, t, o) { hiss(E, { t, f: 200, f2: 1400, type: 'lowpass', a: (o.wind || 2.6) * 0.9, d: 0.4, g: o.g * 0.35, send: 0.5 }); tone(E, { t, f: 48, f2: 62, a: 2, d: 0.6, g: o.g * 0.25 }); } },
  flood: { len: 2.2, play(E, t, o) { hiss(E, { t, f: 3000, f2: 250, type: 'lowpass', d: 1.8, g: o.g * 0.5, send: 0.6 }); tone(E, { t, f: 70, f2: 35, d: 1, g: o.g * 0.5 }); for (let i = 0; i < 6; i++) tone(E, { t: t + 0.2 + i * 0.12, f: R(500, 1400), f2: R(1500, 2500), d: 0.06, g: o.g * 0.05, type: 'sine' }); } },
  splash: { len: 1.2, play(E, t, o) { hiss(E, { t, f: 2500, f2: 300, type: 'lowpass', d: 0.8, g: o.g * 0.45, pan: o.pan }); tone(E, { t, f: 90, f2: 40, d: 0.5, g: o.g * 0.45, pan: o.pan }); } },
  current: { len: 2.2, play(E, t, o) { for (let i = 0; i < 10; i++) tone(E, { t: t + i * 0.17, f: R(180, 420), f2: R(500, 900), d: 0.09, g: o.g * 0.06, pan: o.pan }); hiss(E, { t, f: 400, f2: 900, q: 3, a: 0.6, hold: 0.8, d: 0.6, g: o.g * 0.18, pan: o.pan }); } },
  graftCall: { len: 1.4, play(E, t, o) { for (let i = 0; i < 5; i++) tone(E, { t: t + i * 0.09, f: R(90, 160), f2: R(60, 90), d: 0.12, g: o.g * 0.14, type: 'sawtooth', lp: 600, pan: o.pan }); hiss(E, { t, f: 600, f2: 200, q: 2, d: 0.6, g: o.g * 0.15, pan: o.pan }); } },
  graft: { len: 0.8, play(E, t, o) { tone(E, { t, f: 260, f2: 70, d: 0.3, g: o.g * 0.2, type: 'triangle', pan: o.pan }); hiss(E, { t, f: 900, f2: 300, q: 3, d: 0.25, g: o.g * 0.18, pan: o.pan }); } },
  roots: { len: 0.7, play(E, t, o) { for (let i = 0; i < 4; i++) tone(E, { t: t + i * 0.05, f: R(70, 140), d: 0.08, g: o.g * 0.12, type: 'square', crush: 4, lp: 900, pan: o.pan }); hiss(E, { t, f: 800, f2: 150, type: 'lowpass', d: 0.35, g: o.g * 0.25, pan: o.pan }); } },
  // ---- lieutenants of Dimensions 5-7 ----
  rail: { len: 1.6, play(E, t, o) { for (let i = 0; i < 6; i++) tone(E, { t: t + i * 0.11, f: 1800 + i * 120, d: 0.05, g: o.g * 0.05, type: 'square', lp: 4000, pan: o.pan }); hiss(E, { t, f: 600, f2: 3000, q: 2, a: 1, d: 0.2, g: o.g * 0.14, pan: o.pan }); tone(E, { t: t + 0.9, f: 70, f2: 50, d: 0.6, g: o.g * 0.3, type: 'sawtooth', lp: 400 }); } },
  express: { len: 1.4, play(E, t, o) { hiss(E, { t, f: 1800, f2: 300, type: 'lowpass', a: 0.05, d: 1.1, g: o.g * 0.5, send: 0.3, pan: o.pan }); tone(E, { t, f: 466, f2: 420, d: 0.9, g: o.g * 0.08, type: 'triangle', send: 0.4 }); tone(E, { t, f: 370, f2: 330, d: 0.9, g: o.g * 0.08, type: 'triangle' }); for (let i = 0; i < 6; i++) tone(E, { t: t + i * 0.12, f: 60, d: 0.06, g: o.g * 0.25 }); } },
  countdown: { len: 1.2, play(E, t, o) { const z = !o.n; tone(E, { t, f: z ? 880 : 660, d: z ? 0.8 : 0.12, g: o.g * (z ? 0.16 : 0.1), type: 'square', lp: 2400 }); hiss(E, { t, f: 5000, q: 3, d: 0.04, g: o.g * 0.08 }); if (z) tone(E, { t: t + 0.1, f: 659, d: 0.7, g: o.g * 0.1, type: 'square', lp: 2400 }); } },
  uncouple: { len: 1.2, play(E, t, o) { tone(E, { t, f: 220, f2: 90, d: 0.25, g: o.g * 0.3, type: 'square', crush: 4, lp: 1200, pan: o.pan }); hiss(E, { t: t + 0.05, f: 4000, f2: 800, q: 1.5, d: 0.6, g: o.g * 0.2, pan: o.pan }); tone(E, { t: t + 0.3, f: 1200, f2: 1100, d: 0.4, g: o.g * 0.06, type: 'triangle', pan: o.pan }); } },
  whistle: { len: 1.6, play(E, t, o) { tone(E, { t, f: 740, a: 0.05, hold: 0.7, d: 0.5, g: o.g * 0.1, type: 'triangle', send: 0.5 }); tone(E, { t, f: 932, a: 0.05, hold: 0.7, d: 0.5, g: o.g * 0.08, type: 'triangle' }); hiss(E, { t, f: 3500, q: 0.8, a: 0.1, hold: 0.6, d: 0.6, g: o.g * 0.22 }); } },
  pour: { len: 1.8, play(E, t, o) { hiss(E, { t, f: 900, f2: 300, type: 'lowpass', a: 0.1, hold: 0.6, d: 0.9, g: o.g * 0.4, pan: o.pan }); for (let i = 0; i < 8; i++) tone(E, { t: t + 0.2 + i * 0.13, f: R(90, 200), f2: R(40, 70), d: 0.12, g: o.g * 0.12, pan: o.pan }); } },
  belt: { len: 1.4, play(E, t, o) { for (let i = 0; i < 10; i++) tone(E, { t: t + i * 0.12, f: i % 2 ? 140 : 180, d: 0.06, g: o.g * 0.12, type: 'square', crush: 4, lp: 900 }); hiss(E, { t, f: 400, q: 2, a: 0.3, hold: 0.6, d: 0.4, g: o.g * 0.12 }); } },
  hook: { len: 1.0, play(E, t, o) { for (let i = 0; i < 7; i++) tone(E, { t: t + i * 0.05, f: R(1400, 2600), d: 0.04, g: o.g * 0.05, type: 'triangle', pan: o.pan }); tone(E, { t: t + 0.4, f: 110, f2: 45, d: 0.4, g: o.g * 0.4, pan: o.pan }); } },
  melt: { len: 2.4, play(E, t, o) { hiss(E, { t, f: 2500, f2: 200, type: 'lowpass', a: 0.2, d: 1.8, g: o.g * 0.4, send: 0.4 }); tone(E, { t, f: 160, f2: 40, d: 1.6, g: o.g * 0.3, type: 'sawtooth', lp: 500 }); } },
  reform: { len: 1.6, play(E, t, o) { tone(E, { t, f: 50, f2: 110, a: 0.15, d: 0.8, g: o.g * 0.5 }); hiss(E, { t, f: 300, f2: 3000, q: 1, a: 0.2, d: 0.6, g: o.g * 0.3, send: 0.4 }); tone(E, { t: t + 0.25, f: 70, f2: 35, d: 0.7, g: o.g * 0.5 }); } },
  tether: { len: 0.9, play(E, t, o) { tone(E, { t, f: 1900, f2: o.on === false ? 900 : 2600, d: 0.3, g: o.g * 0.06, type: 'triangle', pan: o.pan }); hiss(E, { t, f: 6000, q: 4, d: 0.25, g: o.g * 0.08, pan: o.pan }); } },
  beam: { len: 3.4, play(E, t, o) { [523, 659, 784, 1047].forEach((f, i) => tone(E, { t: t + i * 0.05, f, a: 0.4, hold: 1.8, d: 0.8, g: o.g * 0.05, type: 'sine', send: 0.8 })); hiss(E, { t, f: 8000, q: 1, a: 0.5, hold: 1.6, d: 0.6, g: o.g * 0.05, send: 0.6 }); } },
  unstitch: { len: 1.4, play(E, t, o) { for (let i = 0; i < 8; i++) hiss(E, { t: t + i * 0.09, f: R(2500, 5000), q: 5, d: 0.07, g: o.g * 0.12, pan: o.pan }); tone(E, { t, f: 330, f2: 180, d: 0.9, g: o.g * 0.1, type: 'triangle', send: 0.5 }); } },
  suture: { len: 0.6, play(E, t, o) { tone(E, { t, f: 880, f2: 1100, d: 0.25, g: o.g * 0.04, type: 'sine', send: 0.6 }); } },
  gurney: { len: 1.0, play(E, t, o) { for (let i = 0; i < 4; i++) tone(E, { t: t + i * 0.1, f: R(500, 900), f2: R(300, 500), d: 0.08, g: o.g * 0.07, type: 'square', lp: 2000 }); hiss(E, { t, f: 1200, q: 2, d: 0.4, g: o.g * 0.1 }); } },
  // ---- lieutenants of Dimensions 8-9 ----
  whip: { len: 0.5, play(E, t, o) { hiss(E, { t, f: 2500, f2: 7000, q: 1.2, d: 0.08, g: o.g * 0.3, pan: o.pan }); tone(E, { t: t + 0.06, f: 1600, f2: 300, d: 0.06, g: o.g * 0.14, type: 'square', crush: 3, pan: o.pan }); } },
  spotlight: { len: 1.0, play(E, t, o) { tone(E, { t, f: 70, d: 0.12, g: o.g * 0.25, type: 'square', lp: 600 }); [784, 988].forEach((f, i) => tone(E, { t: t + 0.05 + i * 0.07, f, a: 0.02, d: 0.6, g: o.g * 0.05, type: 'sine', send: 0.7, pan: o.pan })); } },
  swap: { len: 0.4, play(E, t, o) { hiss(E, { t, f: 600, f2: 2400, q: 2, a: 0.1, d: 0.2, g: o.g * 0.1, pan: o.pan }); } },
  shuffle: { len: 2.0, play(E, t, o) { [523, 587, 659, 587, 523, 494].forEach((f, i) => tone(E, { t: t + i * 0.16, f, d: 0.14, g: o.g * 0.06, type: 'triangle', send: 0.4 })); } },
  honk: { len: 0.6, play(E, t, o) { tone(E, { t, f: 330, f2: 300, a: 0.01, hold: 0.12, d: 0.1, g: o.g * 0.14, type: 'sawtooth', lp: 1600, pan: o.pan }); tone(E, { t, f: 415, f2: 380, a: 0.01, hold: 0.12, d: 0.1, g: o.g * 0.1, type: 'sawtooth', lp: 1600, pan: o.pan }); } },
  hoops: { len: 1.6, play(E, t, o) { hiss(E, { t, f: 500, f2: 1800, type: 'lowpass', a: 0.2, hold: 0.6, d: 0.6, g: o.g * 0.35, send: 0.3 }); tone(E, { t, f: 196, f2: 392, d: 0.5, g: o.g * 0.08, type: 'square', lp: 1500 }); } },
  canopy: { len: 2.4, play(E, t, o) { hiss(E, { t, f: 300, f2: 1500, q: 1, a: 1.4, d: 0.4, g: o.g * 0.25, send: 0.4 }); tone(E, { t: t + 1.75, f: 80, f2: 35, d: 0.6, g: o.g * 0.45 }); hiss(E, { t: t + 1.75, f: 900, f2: 200, type: 'lowpass', d: 0.7, g: o.g * 0.35 }); } },
  clownCar: { len: 1.4, play(E, t, o) { for (let i = 0; i < 3; i++) tone(E, { t: t + i * 0.18, f: 440, f2: 400, a: 0.01, hold: 0.08, d: 0.06, g: o.g * 0.1, type: 'sawtooth', lp: 1800, pan: o.pan }); for (let i = 0; i < 6; i++) tone(E, { t: t + 0.6 + i * 0.07, f: R(600, 1400), d: 0.05, g: o.g * 0.05, type: 'square', crush: 4 }); } },
  mirrors: { len: 2.0, play(E, t, o) { [1175, 1568, 2093, 1397].forEach((f, i) => tone(E, { t: t + i * 0.09, f, a: 0.02, d: 1.1, g: o.g * 0.045, type: 'sine', send: 0.9, pan: (i % 2 ? 1 : -1) * 0.5 })); hiss(E, { t, f: 7000, q: 2, a: 0.3, d: 0.8, g: o.g * 0.06 }); } },
  audit: { len: 1.4, play(E, t, o) { for (let i = 0; i < Math.min(8, (o.n || 3) + 2); i++) tone(E, { t: t + i * 0.08, f: 1200 + (i % 3) * 200, d: 0.04, g: o.g * 0.07, type: 'square', lp: 3500 }); tone(E, { t: t + 0.8, f: 1568, d: 0.4, g: o.g * 0.08, type: 'sine', send: 0.5 }); } },
  paperStorm: { len: 0.8, play(E, t, o) { for (let i = 0; i < 5; i++) hiss(E, { t: t + i * 0.05, f: R(3000, 7000), q: 3, d: 0.08, g: o.g * 0.1, pan: o.pan }); } },
  stamp: { len: 0.9, play(E, t, o) { tone(E, { t, f: 120, f2: 45, d: 0.35, g: o.g * 0.45, type: 'square', crush: 4, lp: 800, pan: o.pan }); hiss(E, { t, f: 1500, f2: 300, type: 'lowpass', d: 0.4, g: o.g * 0.3, pan: o.pan }); } },
  fine: { len: 1.4, play(E, t, o) { if (!o.amount) { tone(E, { t, f: 196, f2: 147, d: 0.4, g: o.g * 0.1, type: 'square', lp: 1500 }); return; } for (let i = 0; i < 6; i++) tone(E, { t: t + i * 0.06, f: 2000 - i * 180, d: 0.08, g: o.g * 0.06, type: 'triangle', send: 0.4 }); hiss(E, { t: t + 0.3, f: 9000, q: 2, d: 0.5, g: o.g * 0.07, send: 0.5 }); } },
  fineLost: { len: 0.6, play(E, t, o) { hiss(E, { t, f: 6000, q: 4, d: 0.2, g: o.g * 0.1, pan: o.pan }); tone(E, { t, f: 1400, f2: 700, d: 0.2, g: o.g * 0.04, type: 'sine', pan: o.pan }); } },
  shred: { len: 2.4, play(E, t, o) { for (let i = 0; i < 14; i++) tone(E, { t: t + 1.4 + i * 0.07, f: R(90, 160), d: 0.06, g: o.g * 0.12, type: 'sawtooth', crush: 4, lp: 1400 }); hiss(E, { t: t + 1.4, f: 4000, q: 1, a: 0.1, d: 0.9, g: o.g * 0.15 }); tone(E, { t, f: 880, f2: 880, d: 0.1, g: o.g * 0.06, type: 'square', lp: 3000 }); } },
  adjust: { len: 0.6, play(E, t, o) { tone(E, { t, f: o.n === 1 ? 988 : 784, d: 0.18, g: o.g * 0.12, type: 'square', lp: 2600 }); } },
  invert: { len: 1.2, play(E, t, o) { tone(E, { t, f: o.on === false ? 300 : 600, f2: o.on === false ? 600 : 300, d: 0.5, g: o.g * 0.12, type: 'triangle', send: 0.5 }); tone(E, { t, f: o.on === false ? 450 : 900, f2: o.on === false ? 900 : 450, d: 0.5, g: o.g * 0.07, type: 'sine' }); } },
  // Qettarak and the Mimic.
  fold: { len: 3.0, play(E, t, o) { tone(E, { t, f: 55, f2: 41, a: 0.4, hold: 1.6, d: 0.9, g: o.g * 0.35, type: 'sawtooth', lp: 400, send: 0.5 }); for (let i = 0; i < 6; i++) hiss(E, { t: t + i * 0.32, f: 300 + i * 120, q: 3, a: 0.05, d: 0.25, g: o.g * 0.12, pan: o.pan }); tone(E, { t, f: 220, f2: 233, a: 0.8, hold: 1, d: 1, g: o.g * 0.05, type: 'square', lp: 900, send: 0.7 }); } },
  foldOut: { len: 1.4, play(E, t, o) { hiss(E, { t, f: 400, f2: 3000, q: 1.5, a: 0.2, d: 0.9, g: o.g * 0.18, send: 0.5 }); tone(E, { t, f: 330, f2: 494, d: 0.9, g: o.g * 0.06, type: 'triangle', send: 0.6 }); } },
  foldWall: { len: 1.2, play(E, t, o) { tone(E, { t, f: 90, f2: 40, d: 0.5, g: o.g * 0.35, type: 'square', crush: 4, lp: 700, pan: o.pan }); hiss(E, { t, f: 2500, f2: 400, type: 'lowpass', d: 0.6, g: o.g * 0.25, pan: o.pan }); tone(E, { t: t + 0.15, f: 1400, f2: 900, d: 0.2, g: o.g * 0.04, type: 'square', lp: 3000 }); } },
  mirror: { len: 1.6, play(E, t, o) { [988, 1319, 1976].forEach((f, i) => tone(E, { t: t + i * 0.06, f, f2: f * 0.98, a: 0.02, d: 1.2, g: o.g * 0.05, type: 'sine', send: 0.9, pan: i - 1 })); hiss(E, { t, f: 9000, q: 6, a: 0.3, d: 0.6, g: o.g * 0.05, send: 0.7 }); } },
  court: { len: 1.6, play(E, t, o) { [392, 494, 587].forEach((f) => tone(E, { t, f, a: 0.03, d: 0.6, g: o.g * 0.08, type: 'square', lp: 2000, send: 0.4 })); [392, 494, 587, 784].forEach((f) => tone(E, { t: t + 0.4, f, a: 0.03, d: 1, g: o.g * 0.08, type: 'square', lp: 2200, send: 0.5 })); } },
  reveal: { len: 3.0, play(E, t, o) { tone(E, { t, f: 70, f2: 30, d: 2.4, g: o.g * 0.5, send: 0.4 }); hiss(E, { t, f: 6000, f2: 300, type: 'lowpass', d: 2.6, g: o.g * 0.3, send: 0.6 }); tone(E, { t: t + 0.05, f: 1760, f2: 1700, d: 2.6, g: o.g * 0.04, type: 'sine', send: 0.9 }); } },
  revealEnd: { len: 2.0, play(E, t, o) { [196, 233, 277, 330].forEach((f, i) => tone(E, { t: t + i * 0.08, f, a: 0.05, d: 1.6, g: o.g * 0.07, type: 'sawtooth', lp: 1200, send: 0.6 })); } },
  glitch: { len: 0.3, play(E, t, o) { for (let i = 0; i < 4; i++) tone(E, { t: t + i * 0.035, f: R(200, 3000), d: 0.03, g: o.g * 0.07, type: 'square', crush: 3, pan: R(-0.6, 0.6) }); hiss(E, { t, f: R(1000, 6000), q: 8, d: 0.12, g: o.g * 0.08 }); } },
  peel: { len: 3.4, play(E, t, o) { for (let i = 0; i < 10; i++) hiss(E, { t: t + i * 0.07, f: 1200 + i * 300, q: 2, d: 0.15, g: o.g * 0.14 }); tone(E, { t, f: 140, f2: 35, d: 1.6, g: o.g * 0.45, type: 'sawtooth', lp: 800, send: 0.4 }); [466, 440, 415, 392].forEach((f, i) => tone(E, { t: t + 0.6 + i * 0.4, f, a: 0.1, d: 1.2, g: o.g * 0.06, type: 'sine', send: 0.9 })); } },
  mimicRise: { len: 2.6, play(E, t, o) { tone(E, { t, f: 110, f2: 440, a: 1.2, d: 0.8, g: o.g * 0.12, type: 'triangle', send: 0.7 }); hiss(E, { t, f: 300, f2: 5000, q: 2, a: 1.4, d: 0.6, g: o.g * 0.12, send: 0.6 }); } },
  revealSkip: { len: 0.5, play(E, t, o) { hiss(E, { t, f: 800, f2: 6000, q: 1, d: 0.3, g: o.g * 0.15 }); } },
  mimicCopy: { len: 0.7, play(E, t, o) { tone(E, { t, f: 660, f2: 990, d: 0.18, g: o.g * 0.06, type: 'square', lp: 2500, pan: o.pan }); tone(E, { t: t + 0.12, f: 660, f2: 990, d: 0.18, g: o.g * 0.04, type: 'square', lp: 2500, pan: -(o.pan || 0) }); } },
  mimicEcho: { len: 1.2, play(E, t, o) { for (let i = 0; i < 5; i++) tone(E, { t: t + i * 0.12, f: 880 - i * 60, d: 0.2, g: o.g * 0.05 * (1 - i * 0.15), type: 'sine', send: 0.8, pan: o.pan }); } },
  mimicSkill: { len: 1.0, play(E, t, o) { tone(E, { t, f: 220, fm: 1.5, fmi: 3, d: 0.6, g: o.g * 0.12, send: 0.6, pan: o.pan }); hiss(E, { t, f: 3000, q: 3, d: 0.4, g: o.g * 0.08 }); } },
  unfold: { len: 6.0, play(E, t, o) { hiss(E, { t, f: 8000, f2: 600, type: 'lowpass', a: 0.6, d: 4, g: o.g * 0.25, send: 0.8 }); [262, 330, 392, 494, 587, 659, 784].forEach((f, i) => tone(E, { t: t + 0.5 + i * 0.22, f, a: 0.3, d: 3.6, g: o.g * 0.06, type: 'triangle', send: 0.9 })); tone(E, { t, f: 65, d: 4, a: 0.8, g: o.g * 0.2, send: 0.5 }); } },
  line: { len: 0.3, play(E, t, o) { tone(E, { t, f: o.who === 'The Mimic' ? 1100 : o.who ? 140 : 520, f2: o.who ? undefined : 500, d: 0.2, g: o.g * 0.05, type: o.who === 'The Mimic' ? 'sine' : 'triangle', send: 0.5 }); } },
  click: { len: 0.06, play(E, t, o) { tone(E, { t, f: 1400, d: 0.03, g: o.g * 0.08, type: 'square', lp: 3500 }); } },
  back: { len: 0.08, play(E, t, o) { tone(E, { t, f: 900, f2: 600, d: 0.05, g: o.g * 0.07, type: 'square', lp: 3000 }); } },
};
