// The audio graph on any BaseAudioContext (live or offline): buses, a limiter, a cheap feedback-delay "space", shared noise.
//   music ─┐            ┌─> space (send) ─┐
//   sfx  ──┴─> master ──┴──────────────────┴─> comp -> soft clip -> destination
export const MAX_VOICES = 22;

export function createEngine(ctx, { destination } = {}) {
  const out = destination || ctx.destination, sr = ctx.sampleRate;
  const master = ctx.createGain(), music = ctx.createGain(), sfx = ctx.createGain(), bus = ctx.createGain();
  const comp = ctx.createDynamicsCompressor(), clip = ctx.createWaveShaper();
  comp.threshold.value = -12; comp.knee.value = 6; comp.ratio.value = 12; comp.attack.value = 0.003; comp.release.value = 0.18;
  const curve = new Float32Array(1024);
  for (let i = 0; i < curve.length; i++) { const x = (i / (curve.length - 1)) * 2 - 1; curve[i] = Math.tanh(x * 1.1) * 0.94; }
  clip.curve = curve;
  music.connect(bus); sfx.connect(bus); bus.connect(master); master.connect(comp); comp.connect(clip); clip.connect(out);

  const space = ctx.createGain(); space.gain.value = 1;
  const wet = ctx.createGain(); wet.gain.value = 0.5; wet.connect(master);
  for (const [dt, pan] of [[0.137, -0.6], [0.211, 0.6]]) {
    const d = ctx.createDelay(1), fb = ctx.createGain(), lp = ctx.createBiquadFilter(), p = ctx.createStereoPanner?.();
    d.delayTime.value = dt; fb.gain.value = 0.58; lp.type = 'lowpass'; lp.frequency.value = 2200;
    space.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d);
    if (p) { p.pan.value = pan; lp.connect(p); p.connect(wet); } else lp.connect(wet);
  }

  const noise = ctx.createBuffer(1, sr, sr), nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const curves = {};
  const crusher = (steps) => {
    let c = curves[steps];
    if (!c) { c = curves[steps] = new Float32Array(512); for (let i = 0; i < c.length; i++) { const x = (i / (c.length - 1)) * 2 - 1; c[i] = Math.round(x * steps) / steps; } }
    const ws = ctx.createWaveShaper(); ws.curve = c; return ws;
  };

  const ends = [];
  const E = {
    ctx, master, music, sfx, space, noise, crusher, voices: ends,
    now: () => ctx.currentTime,
    claim(dur, force) {
      const t = ctx.currentTime; let n = 0;
      for (let i = 0; i < ends.length; i++) if (ends[i] > t) ends[n++] = ends[i];
      ends.length = n;
      if (n >= MAX_VOICES && !force) return false;
      ends.push(t + dur); return true;
    },
    levels({ master: m = 1, music: mu = 1, sfx: s = 1 }, ramp = 0.05) {
      const t = ctx.currentTime, set = (p, v) => { p.cancelScheduledValues(t); p.setTargetAtTime(Math.max(0, v), t, ramp); };
      set(master.gain, m); set(music.gain, mu); set(sfx.gain, s);
    },
  };
  return E;
}
