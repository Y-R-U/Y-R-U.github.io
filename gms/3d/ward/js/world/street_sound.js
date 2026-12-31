import { watchSound } from '../audio/context.js';
// What the streets sound like on foot: air, the nearest cars, a horn, a bark, a magpie, the sprinkler. Painted once (js/audio/dsp.js), then only turned up and down.
import { audio } from '../audio/index.js';
import { Clip, rng } from '../audio/dsp.js';
import { engine, tyres } from './sound.js';
const { min, max, exp, sin, PI, hypot, tanh, abs } = Math, SR = 22050, clamp = (v, a = 0, b = 1) => min(b, max(a, v));
const horn = () => { const c = new Clip(0.62, SR, 21); c.each(t => { const e = min(1, t * 60) * min(1, max(0, 0.56 - t) * 18); let s = 0; for (const f of [392, 494]) for (let h = 1; h < 8; h++) s += sin(2 * PI * f * h * t + h) / h ** 0.8; return tanh(s * 0.42) * e * 0.7; }); return c; };
const bark = () => { const c = new Clip(0.3, SR, 22), r = rng(5); let n = 0; c.each(t => { const e = min(1, t * 120) * exp(-t * 15), f = 430 - 620 * t; n += (r() * 2 - 1 - n) * 0.5; return tanh((sin(2 * PI * f * t) + 0.6 * sin(4 * PI * f * t + 1) + 0.4 * sin(6 * PI * f * t) + n * 0.9) * 1.4) * e * 0.8; }); return c; };
// Short, separated calls. The pitch bends most at the start and settles before release.
const magpie = () => {
  const c = new Clip(1.45, SR, 23);
  function warble(start, length, from, crest, tail, strength) {
    let phase = 0;
    c.each(t => {
      const u = clamp(t / length);
      const bend = u < 0.28 ? u / 0.28 : (u - 0.28) / 0.72;
      const glide = bend * bend * (3 - 2 * bend);
      const hz = u < 0.28 ? from + (crest - from) * glide : crest + (tail - crest) * glide;
      phase += 2 * PI * (hz + 13 * sin(52 * t) + 4 * sin(113 * t)) / SR;
      const envelope = sin(PI * u) ** 0.72 * (1.15 - 0.45 * u);
      return strength * envelope * (sin(phase) + 0.22 * sin(phase * 2) + 0.055 * sin(phase * 3));
    }, start, start + length);
  }
  warble(0, 0.23, 640, 810, 695, 0.62);
  warble(0.27, 0.36, 735, 1080, 820, 1);
  warble(0.77, 0.16, 875, 940, 775, 0.52);
  warble(0.96, 0.34, 755, 795, 545, 0.76);
  return c;
};
const air = () => {
  const c = new Clip(4, SR, 24);
  c.hiss('bp', t => 390 + 32 * sin(t * 1.57), 0.4, t => 0.5 + 0.045 * sin(t * 1.57))
    .hiss('hp', 3800, 0.6, t => 0.035 + 0.006 * sin(t * 3.14));
  return c.loop(0.8);
};
const spray = () => { const c = new Clip(1.2, SR, 25); c.hiss('hp', 2400, 0.7, t => 0.35 + 0.45 * max(0, sin(t * 2 * PI * 5 / 1.2)) ** 3); return c.loop(0.15); };
const wings = () => { const c = new Clip(0.7, SR, 26); c.hiss('bp', 900, 0.8, t => max(0, sin(t * 2 * PI * 11)) * exp(-t * 3.5)); return c; };
export function createStreetSound() {
  let on = null, off = false, sing = 6; const st = { get on() { return !!on; }, played: {} };
  async function start() { if (off || on) return; const c = audio.ctx, buf = async f => { const k = f(); k.done?.(0.85); await new Promise(r => setTimeout(r)); const b = c.createBuffer(1, k.d.length, k.sr); b.copyToChannel(k.d, 0); return b; }, B = {}; for (const [k, f] of Object.entries({ engine, tyres, horn, bark, magpie, air, spray, wings })) B[k] = await buf(f); if (off) return; const out = c.createGain(); out.gain.value = 1; out.connect(audio.core.bus.ambience); const loop = name => { const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner?.() || c.createGain(); s.buffer = B[name]; s.loop = true; g.gain.value = 0; s.connect(g).connect(p).connect(out); s.start(); watchSound(({ air: 'wind', spray: 'sprinkler' })[name] || name, s, 0, g, out, audio.core.bus.ambience); return { s, g, p }; }; on = { c, out, B, air: loop('air'), spray: loop('spray'), cars: [0, 1].map(() => ({ t: loop('tyres'), e: loop('engine') })) }; }
  audio.whenOn(start); const where = (x, z, camera) => { const m = camera.matrixWorld.elements, dx = x - m[12], dz = z - m[14], d = hypot(dx, dz); return { d, pan: clamp((dx * m[0] + dz * m[2]) / max(3, d), -0.85, 0.85) }; };
  st.play = (name, x, z, camera, vol = 1, rate = 1) => { st.played[name] = (st.played[name] || 0) + 1; if (!on) return; const { d, pan } = where(x, z, camera), v = vol / (1 + (d / 7) ** 1.6); if (v < 0.01) return; const s = on.c.createBufferSource(), g = on.c.createGain(), p = on.c.createStereoPanner?.() || on.c.createGain(); s.buffer = on.B[name]; s.playbackRate.value = rate; g.gain.value = v; if (p.pan) p.pan.value = pan; s.connect(g).connect(p).connect(on.out); s.start(); watchSound(name === 'bark' ? 'dog bark' : name, s, 0, g, on.out, audio.core.bus.ambience); s.onended = () => { g.disconnect(); p.disconnect(); }; };
  st.update = (dt, camera, cars, spr, birds) => { if (!on) return; const now = on.c.currentTime, to = (p, v, s = 0.08) => p.setTargetAtTime(v, now, s); to(on.air.g.gain, 0.055, 1); { const { d, pan } = where(spr.x, spr.z, camera); to(on.spray.g.gain, 0.34 / (1 + (d / 4) ** 2)); if (on.spray.p.pan) to(on.spray.p.pan, pan); }
    const l = cars.map(c => ({ c, ...where(c.x, c.z, camera) })).sort((a, b) => a.d - b.d); on.cars.forEach((q, i) => { const n = l[i]; if (!n) return; const k = 1 / (1 + (n.d / 7) ** 1.8), v = n.c.v; to(q.t.g.gain, 0.75 * k * clamp(v / 12)); to(q.t.s.playbackRate, 0.8 + 0.5 * clamp(v / 14)); to(q.e.g.gain, 0.28 * k); to(q.e.s.playbackRate, 0.27 + 0.05 * v); for (const p of [q.t.p, q.e.p]) if (p.pan) to(p.pan, n.pan); });
    if ((sing -= dt) < 0) { sing = 15 + 15 * abs(sin(now * 3.1)); const b = birds.filter(q => q.state === 'sit').map(q => ({ q, d: where(q.x, q.z, camera).d })).sort((a, b) => a.d - b.d)[0]; if (b) st.play('magpie', b.q.x, b.q.z, camera, 0.23, 1 + 0.045 * sin(now)); } };
  st.dispose = () => { off = true; if (!on) return; const o = on; on = null; o.out.gain.setTargetAtTime(0, o.c.currentTime, 0.12); setTimeout(() => { for (const q of [o.air, o.spray, ...o.cars.flatMap(c => [c.t, c.e])]) { try { q.s.stop(); } catch { /* had finished */ } q.g.disconnect(); q.p.disconnect(); } o.out.disconnect(); }, 700); }; return st;
}
