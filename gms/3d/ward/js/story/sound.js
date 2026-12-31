import { watchSound, watchMix } from '../audio/context.js';
// The room itself, made on the spot: air, a monitor far off, something larger and odder in the other world, and a few small noises scenes ask for.
export function createSound(voice) {
  let ctx = null, bus = null, noise = null, beds = {}, beep = 0, drip = 0, mood = null; const engines = []; const level = { real: 0.5, magic: 0.55, car: 0.5, dry: 0.4 };
  let cue = null;
  voice.onOpen((c, b) => {
    ctx = c; bus = c.createGain(); bus.gain.value = 0.8; bus.connect(b); const n = c.sampleRate * 2; noise = c.createBuffer(1, n, c.sampleRate); const d = noise.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { l = (l + 0.03 * (Math.random() * 2 - 1)) / 1.03; d[i] = l * 6; } for (let i = 0; i < 2000; i++) d[i] = d[i] * i / 2000 + d[n - 2000 + i] * (1 - i / 2000);
    const bed = (g0, build) => { const g = c.createGain(); g.gain.value = 0; build(g); g.connect(bus); return { g, full: g0 }; };
    beds = { real: bed(0.07, g => { const s = c.createBufferSource(), f = c.createBiquadFilter(); s.buffer = noise; s.loop = true; s.playbackRate.value = 0.9; f.type = 'lowpass'; f.frequency.value = 420; s.connect(f); f.connect(g); s.start(); }),
      magic: bed(0.05, g => { for (const [f, k, w] of [[82.4, 0.5, 0.07], [123.5, 0.35, 0.11], [185, 0.16, 0.05], [246.9, 0.1, 0.13]]) { const o = c.createOscillator(), q = c.createGain(), m = c.createOscillator(), mg = c.createGain(); o.type = 'triangle'; o.frequency.value = f; q.gain.value = k; m.frequency.value = w; mg.gain.value = k * 0.5; m.connect(mg); mg.connect(q.gain); o.connect(q); q.connect(g); o.start(); m.start(); } }),
      // an old car in the rain
      ...Object.fromEntries([['car', 1], ['dry', 0]].map(([name, wet]) => [name, bed(0.16, g => { const o = c.createOscillator(), f = c.createBiquadFilter(), k = c.createGain(), w = c.createOscillator(), wg = c.createGain(); o.type = 'sawtooth'; o.frequency.value = 38; f.type = 'lowpass'; f.frequency.value = 150; k.gain.value = 0.55; w.frequency.value = 9; wg.gain.value = 0.1; w.connect(wg); wg.connect(k.gain); o.connect(f); f.connect(k); k.connect(g); o.start(); w.start(); engines.push(o); for (const [hz, q, v] of wet ? [[260, 'lowpass', 1.1], [3600, 'highpass', 0.8]] : [[230, 'lowpass', 1]]) { const s = c.createBufferSource(), b = c.createBiquadFilter(), n = c.createGain(); s.buffer = noise; s.loop = true; b.type = q; b.frequency.value = hz; n.gain.value = v; s.connect(b); b.connect(n); n.connect(g); s.start(); } })])) };
    for (const [key, bed] of Object.entries(beds)) watchMix('story ' + key, bed.g, bus);
    if (mood) { const m = mood; mood = null; api.world(m, 1.5); }
  });
  function tone(f, t, len, vol, { type = 'sine', to = f, pan = 0, attack = 0.008 } = {}) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g); route(g, pan); o.start(t); watchSound(cue || (mood === 'real' ? 'monitor' : 'drip'), o, t, bus); o.stop(t + len + 0.05); }
  function hiss(t, len, vol, { f = 1200, q = 0.8, pan = 0, type = 'bandpass' } = {}) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(b); b.connect(g); route(g, pan); s.start(t, Math.random() * 1.5, len + 0.05); watchSound(cue || 'hiss', s, t, bus); }
  function route(g, pan) { if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); p.connect(bus); } else g.connect(bus); }
  const NOISES = {
    croak: (t, p) => { for (let i = 0; i < 7; i++) tone(150 - i * 5, t + i * 0.042, 0.05, 0.16, { type: 'sawtooth', to: 95, pan: p, attack: 0.004 }); },
    chime: (t, p) => { for (const [f, d] of [[659, 0], [622, 0.16]]) tone(f, t + d, 0.7, 0.05, { pan: p }); },
    scratch: (t, p) => { for (let i = 0; i < 6; i++) hiss(t + i * 0.07 + Math.random() * 0.03, 0.05, 0.5, { f: 3200, q: 2, pan: p }); },
    door: (t, p) => { hiss(t, 0.5, 0.5, { f: 500, q: 0.7, pan: p }); tone(95, t + 0.02, 0.18, 0.14, { to: 60, pan: p }); hiss(t + 0.9, 0.3, 0.6, { f: 260, pan: p }); },
    dial: (t, p) => { [[697, 1209], [770, 1336], [852, 1477], [697, 1336], [941, 1336], [770, 1209]].forEach((l, i) => { for (const f of l) tone(f, t + i * 0.17, 0.1, 0.03, { pan: p }); }); for (const d of [1.35, 2.35]) for (const f of [440, 480]) tone(f, t + d, 0.55, 0.018, { pan: p, attack: 0.03 }); },
    step: (t, p) => { hiss(t, 0.09, 0.55, { f: 340, q: 0.9, pan: p }); tone(120, t, 0.06, 0.04, { to: 70, pan: p }); },
    sparkle: (t, p) => { for (let i = 0; i < 5; i++) tone(900 * 1.26 ** i, t + i * 0.055, 0.35, 0.03, { pan: p }); },
    whistle: (t, p) => { for (const [f, v] of [[1980, 0.022], [2480, 0.012]]) { tone(f * 0.72, t, 5, v, { to: f, pan: p, attack: 1.6 }); } hiss(t, 4.4, 0.10, { f: 3600, q: 1.4, pan: p }); },
    breath: (t, p) => { hiss(t, 1.5, 0.20, { f: 160, to: 320, q: 1.2, pan: p }); hiss(t + 1.7, 2.0, 0.26, { f: 300, to: 110, q: 1.2, pan: p }); },
    pour: (t, p) => { hiss(t, 1.9, 0.16, { f: 900, to: 2300, q: 3, pan: p }); for (let i = 0; i < 14; i++) tone(420 + i * 26 + 60 * Math.sin(i * 3), t + 0.1 + i * 0.12, 0.05, 0.02, { pan: p }); },
    slam: (t, p) => { hiss(t, 0.16, 1.0, { f: 210, q: 0.6, pan: p }); tone(74, t, 0.2, 0.22, { to: 42, pan: p }); hiss(t + 0.03, 0.05, 0.3, { f: 1900, q: 1, pan: p }); },
    ticks: t => { for (let i = 0; i < 9; i++) { hiss(t + i * 0.72, 0.03, 0.22, { f: 2300, q: 4 }); hiss(t + i * 0.72 + 0.34, 0.03, 0.16, { f: 1700, q: 4 }); } },
    bell: (t, p) => { for (const [f, v] of [[1244, 0.05], [2490, 0.02], [3320, 0.012]]) tone(f, t, 1.4, v, { pan: p, attack: 0.003 }); },
    phone: (t, p) => { for (const d of [0, 0.42, 1.5, 1.92]) for (let i = 0; i < 6; i++) for (const f of [1130, 1410]) tone(f, t + d + i * 0.05, 0.07, 0.022, { pan: p, attack: 0.003 }); },
    radio: (t, p) => { hiss(t, 0.05, 0.5, { f: 2600, q: 1.5, pan: p }); hiss(t + 0.06, 0.55, 0.12, { f: 1900, q: 0.7, pan: p }); tone(1180, t + 0.62, 0.09, 0.02, { pan: p, type: 'square' }); },
    sheets: t => { hiss(t, 0.6, 0.35, { f: 1500, q: 0.5 }); hiss(t + 0.35, 0.7, 0.3, { f: 900, q: 0.5 }); },
  };
  const api = {
    play(name, pan = 0) { if (ctx?.state === 'running') { cue = name; try { NOISES[name]?.(ctx.currentTime + 0.01, pan); } finally { cue = null; } } },
    // 'real', 'magic' or null for silence
    world(w, seconds = 1.5) { if (mood === w) return; mood = w; if (!ctx) return; for (const k in beds) beds[k].g.gain.setTargetAtTime(k === w ? beds[k].full * level[k] * 2 : 0, ctx.currentTime, seconds / 3); },
    // how fast the car goes, 0 waiting to 1
    rev(k) { for (const engine of engines) engine.frequency.setTargetAtTime(26 + 14 * k, ctx.currentTime, 0.9); },
    update(dt) { if (ctx?.state !== 'running') return; if (mood === 'real' && (beep -= dt) < 0) { beep = 1.15; tone(988, ctx.currentTime + 0.01, 0.09, 0.008, { pan: -0.4 }); } if (mood === 'magic' && (drip -= dt) < 0) { drip = 1.6 + Math.random() * 3; tone(700 + Math.random() * 500, ctx.currentTime + 0.01, 0.13, 0.03, { to: 1500, pan: Math.random() - 0.5 }); } },
  };
  return api;
}
