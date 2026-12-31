import { watchSound } from '../audio/context.js';
// What the drive sounds like: engine, tyres, the click of the indicator and whoever drives past. Painted once with the tools of js/audio/dsp.js, then only turned up, down, faster and slower.
import { audio } from '../audio/index.js';
import { Clip, rng } from '../audio/dsp.js';
import { routeAt } from './routes.js';
const { min, max, exp, abs, hypot, sin, cos, PI, tanh } = Math, SR = 22050, clamp = (v, a = 0, b = 1) => min(b, max(a, v));
// four-stroke hum at 100 firings a second: played slower for idling
export function engine() { const c = new Clip(1.3, SR, 7), r = rng(3); let n = 0; c.each(t => { const p = t * 100, k = Math.floor(p), f = p - k, w = [1, 0.82, 0.93, 0.78][k % 4]; n += (r() - n) * 0.25; let s = 0; for (const [h, a] of [[0.5, 0.35], [1, 0.8], [1.5, 0.3], [2, 0.42], [3, 0.24], [4, 0.13], [6, 0.07]]) s += a * sin(2 * PI * p * h + h * 1.7); return tanh(s * 0.9) * 0.55 + n * exp(-f * 5) * w * 0.55; }); return c.loop(0.3); }
export function tyres() { const c = new Clip(2.4, SR, 11); c.hiss('bp', t => 520 + 60 * sin(t * 2.1), 0.6, () => 0.8).hiss('lp', 190, 0.7, () => 0.9).hiss('hp', 2600, 0.7, () => 0.12); return c.loop(0.5); }
function wind() { const c = new Clip(2.6, SR, 13); c.hiss('bp', t => 900 + 260 * sin(t * 1.3), 0.5, t => 0.5 + 0.2 * sin(t * 3.1)); return c.loop(0.6); }
function tick(hz) { const c = new Clip(0.07, SR, hz); c.modes([[hz, 0.006, 0.9], [hz * 2.3, 0.004, 0.6], [hz * 0.42, 0.010, 0.5]]).hiss('hp', 3000, 0.8, t => 0.5 * exp(-t * 700)); return c; }
export function createDriveSound({ ride, routes }) {
  let on = null, off = false, blink = false; const st = { set volume(v) { vol = v; }, get on() { return !!on; } }; let vol = 1;
  async function start() {
    if (off || on) return; const c = audio.ctx, wait = () => new Promise(r => setTimeout(r)), buf = async f => { const k = f(); k.done?.(0.85); await wait(); const b = c.createBuffer(1, k.d.length, k.sr); b.copyToChannel(k.d, 0); return b; }, B = { engine: await buf(engine), tyres: await buf(tyres), wind: await buf(wind), hi: await buf(() => tick(2100)), lo: await buf(() => tick(1500)) }; if (off) return;
    const out = c.createGain(), inside = c.createBiquadFilter(); out.gain.value = 0; inside.type = 'lowpass'; inside.frequency.value = 1500; out.connect(audio.core.bus.ambience); inside.connect(out);
    const loop = (b, to) => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g).connect(to); s.start(); watchSound(b === B.engine ? 'engine' : b === B.tyres ? 'tyres' : 'wind', s, 0, g, out, audio.core.bus.ambience); return { s, g }; }; const pan = c.createStereoPanner?.() || c.createGain(); pan.connect(inside); on = { c, out, inside, B, engine: loop(B.engine, inside), tyres: loop(B.tyres, inside), wind: loop(B.wind, inside), pass: loop(B.tyres, pan), passEngine: loop(B.engine, pan), pan };
  }
  audio.whenOn(start); let gear = 0, rpm = 0.3;
  st.update = (dt, camera, third) => {
    if (!on) return; const { c } = on, now = c.currentTime, to = (p, v, s = 0.06) => p.setTargetAtTime(v, now, s), v = ride.v, a = ride.a; to(on.out.gain, vol * (ride.done ? 0.35 : 1), 0.4); to(on.inside.frequency, third ? 7000 : 1700, 0.2);
    // an old automatic: three gears, and it takes a breath between them
    const up = [5.2, 10.6, 99], down = [0, 4.0, 8.8]; if (v > up[gear]) gear++; else if (v < down[gear]) gear--; const want = clamp(0.24 + (v * [0.115, 0.066, 0.046][gear]) + clamp(a, 0, 2) * 0.05, 0.24, 1.1); rpm += (want - rpm) * (1 - exp(-dt * 5)); to(on.engine.s.playbackRate, rpm); to(on.engine.g.gain, (0.13 + 0.10 * clamp(a, 0, 2) + 0.05 * rpm) * (ride.done ? 0.6 : 1)); to(on.tyres.g.gain, 0.34 * clamp(v / 14) ** 1.3 * (1 + 0.3 * ride.bump)); to(on.tyres.s.playbackRate, 0.72 + 0.4 * clamp(v / 14)); to(on.wind.g.gain, 0.10 * clamp(v / 14) ** 2);
    if (ride.blink !== blink) { blink = ride.blink; const s = c.createBufferSource(), g = c.createGain(); s.buffer = blink ? on.B.hi : on.B.lo; g.gain.value = 0.20; s.connect(g).connect(on.out); s.start(); watchSound('indicator', s, 0, g, on.out, audio.core.bus.ambience); }
    // the nearest of the others
    let best = 0, bp = 0, bv = 0; const x = ride.x, z = ride.z, m = camera.matrixWorld.elements; for (const r of routes) { const q = routeAt(r, ride.t); if (!q) continue; const dx = q.x - x, dz = q.z - z, d = hypot(dx, dz), k = 1 / (1 + (d / 6) ** 2) * (0.25 + clamp(q.v / 12)); if (k > best) { best = k; bp = clamp((dx * m[0] + dz * m[2]) / max(3, d)); bp = (dx * m[0] + dz * m[2]) / max(4, d); bv = q.v; } }
    to(on.pass.g.gain, 0.85 * best, 0.05); to(on.pass.s.playbackRate, 0.95 + 0.4 * clamp(bv / 14)); to(on.passEngine.g.gain, 0.22 * best, 0.05); to(on.passEngine.s.playbackRate, 0.4 + 0.4 * clamp(bv / 14)); if (on.pan.pan) to(on.pan.pan, clamp(bp, -0.8, 0.8), 0.05);
  };
  st.dispose = () => { off = true; if (!on) return; const o = on; on = null; o.out.gain.setTargetAtTime(0, o.c.currentTime, 0.12); setTimeout(() => { for (const k of ['engine', 'tyres', 'wind', 'pass', 'passEngine']) { try { o[k].s.stop(); } catch { /* had finished */ } o[k].g.disconnect(); } o.out.disconnect(); }, 700); }; return st;
}
void abs; void cos;
