// One AudioContext for the whole game, its buses and volumes, and the ways a phone can take the sound away.
//   music, ambience and effects -> ducked -> master;   voices -> master;   master -> dull -> limiter -> soft ceiling -> speaker
const KEY = 'ward.sound', DEFAULTS = { music: 0.7, fx: 0.9, voice: 1 };
const read = () => { try { const s = JSON.parse(localStorage.getItem(KEY)) || {}, o = {}; for (const k in DEFAULTS) o[k] = s[k] >= 0 && s[k] <= 1 ? s[k] : DEFAULTS[k]; return o; } catch { return { ...DEFAULTS }; } };
export function createCore() {
  const volume = read(), bus = {}, waiting = []; let ctx = null, ducked = false, touched = false;
  const curve = v => v * v;
  // never reaches 1, whatever comes in: straight up to 0.7, then bends
  function ceiling() { const n = 2049, a = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * 2, s = Math.abs(x); a[i] = Math.sign(x) * (s < 0.7 ? s : 0.7 + 0.27 * Math.tanh((s - 0.7) / 0.27)); } return a; }
  function build(c) {
    const g = (v, to) => { const n = c.createGain(); n.gain.value = v; if (to) n.connect(to); return n; }, half = g(0.5), shape = c.createWaveShaper(), lim = c.createDynamicsCompressor(); shape.curve = ceiling();
    lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 14; lim.attack.value = 0.002; lim.release.value = 0.16; lim.connect(half).connect(shape).connect(c.destination);
    const dull = c.createBiquadFilter(); dull.type = 'lowpass'; dull.Q.value = 0.3; dull.frequency.value = 20000; dull.connect(lim); const out = { dull, master: g(1, dull) }; out.duck = g(1, out.master); out.music = g(curve(volume.music), out.duck); out.fx = g(curve(volume.fx), out.duck); out.ambience = g(curve(volume.fx), out.duck); out.voices = g(curve(volume.voice), out.master); return out;
  }
  const core = {
    volume, bus, build, get running() { return ctx?.state === 'running'; }, get made() { return !!ctx; },
    // made on first use; silent until the player has touched something
    get ctx() {
      if (ctx) return ctx; const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older iPhones: the silent switch wins */ }
      try { ctx = new C({ latencyHint: 'interactive' }); } catch { return null; } Object.assign(bus, build(ctx)); return ctx;
    },
    set(kind, v) { volume[kind] = Math.min(1, Math.max(0, v)); try { localStorage.setItem(KEY, JSON.stringify(volume)); } catch { /* not kept */ } if (!ctx) return; const to = (n, x) => n.gain.setTargetAtTime(curve(x), ctx.currentTime, 0.03); if (kind === 'music') to(bus.music, volume.music); if (kind === 'fx') { to(bus.fx, volume.fx); to(bus.ambience, volume.fx); } if (kind === 'voice') to(bus.voices, volume.voice); },
    reset() { for (const k in DEFAULTS) core.set(k, DEFAULTS[k]); },
    duck(on, depth = 0.38) { ducked = !!on; if (ctx) bus.duck.gain.setTargetAtTime(ducked ? depth : 1, ctx.currentTime, ducked ? 0.08 : 0.35); }, get ducked() { return ducked; },
    // how clearly anything at all is heard: hertz
    dull(hz, seconds = 1) { if (!ctx) return; const p = bus.dull.frequency, t = ctx.currentTime; p.cancelScheduledValues(t); p.setValueAtTime(Math.max(60, p.value), t); p.exponentialRampToValueAtTime(hz, t + Math.max(0.05, seconds)); },
    // f runs once sound is really allowed
    whenOn(f) { if (core.running) f(); else waiting.push(f); },
  };
  const go = () => { if (document.hidden || !touched || !core.ctx) return; const done = () => { if (ctx.state === 'running') waiting.splice(0).forEach(f => f()); }; if (ctx.state === 'running') done(); else ctx.resume().then(done, () => {}); };
  // Android does not count touchstart or pointerdown as a touch by the player. These stay on: a phone call or another app can stop the sound at any time.
  if (typeof document !== 'undefined') {
    for (const t of ['touchend', 'pointerup', 'click', 'keydown']) addEventListener(t, () => { touched = true; if (!core.running || waiting.length) go(); }, { capture: true, passive: true });
    const vis = () => { if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => {}); else go(); }; document.addEventListener('visibilitychange', vis); addEventListener('pagehide', () => ctx?.suspend().catch(() => {})); addEventListener('pageshow', vis);
  }
  return core;
}
