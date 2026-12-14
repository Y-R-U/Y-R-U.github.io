// The context clock freezes when the visitor leaves Home or mutes the scene.
// Schedule on that clock so even a pause during the crossfade is seamless.
export function soundtrack() {
  let context, timer, music, room, ambience;
  let dining = false;
  let enabled = false, active = true, disposed = false;
  const request = new AbortController();

  async function start() {
    let clip;
    const timeout = setTimeout(() => request.abort(), 8000);
    try {
      const response = await fetch(new URL('./intro.m4a', import.meta.url), { signal: request.signal });
      if (response.ok) clip = await context.decodeAudioData(await response.arrayBuffer());
    } catch {
      // The synth can play on its own if the network or AAC decoder fails.
    } finally {
      clearTimeout(timeout);
    }
    if (disposed) return;
    const now = context.currentTime + 0.05;
    const end = now + (clip?.duration || 0);
    const fade = Math.max(now, end - 3.5);
    if (clip) {
      const player = context.createBufferSource();
      player.buffer = clip;
      const level = context.createGain();
      level.gain.setValueAtTime(0, now);
      level.gain.linearRampToValueAtTime(0.32, now + 0.12);
      level.gain.setValueAtTime(0.32, fade);
      level.gain.linearRampToValueAtTime(0, end);
      player.connect(level).connect(music);
      player.start(now);
      player.onended = () => { player.buffer = null; };
    }
    timer = playSkyline(context, fade, end, music);
  }

  function route() {
    if (!context || disposed) return;
    const now = context.currentTime;
    music.gain.setTargetAtTime(dining ? .43 : 1, now, .46);
    if (dining) {
      ambience ??= diningRoom(context);
      const source = context.createBufferSource();
      source.buffer = ambience;
      source.loop = true;
      const level = context.createGain();
      level.gain.value = 0;
      level.gain.setTargetAtTime(1, now, .42);
      source.connect(level).connect(context.destination);
      source.start(now, Math.random() * ambience.duration);
      room = {source, level};
    } else if (room) {
      room.level.gain.setTargetAtTime(0, now, .22);
      room.source.stop(now + 1.8);
      room = null;
    }
  }

  function sync() {
    if (!context || disposed) return;
    // A pending resume can reject when the renderer switches to video.
    const change = active && enabled ? context.resume() : context.suspend();
    change.catch(error => {
      if (!disposed) console.warn('Sound unavailable', error);
    });
  }

  return {
    toggle() {
      if (disposed || !window.AudioContext) return false;
      enabled = !enabled;
      if (!context) {
        context = new AudioContext();
        music = context.createGain();
        music.connect(context.destination);
        if (dining) route();
        start();
      }
      sync();
      return enabled;
    },
    setDining(value) {
      if (dining === value) return;
      dining = value;
      route();
    },
    setActive(value) {
      active = value;
      sync();
    },
    dispose() {
      disposed = true;
      request.abort();
      clearInterval(timer);
      if (context && context.state !== "closed") context.close().catch(console.warn);
    }
  };
}

// Bake the room once on first use. No timers or per-plate audio nodes on mobile.
function diningRoom(ctx) {
  const rate = 22050, seconds = 24, tau = Math.PI * 2;
  const buffer = ctx.createBuffer(2, rate * seconds, rate);
  const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
  let slow = 0, fast = 0;
  for (let i = 0; i < left.length; i++) {
    const t = i / rate;
    const noise = Math.random() * 2 - 1;
    slow += (noise - slow) * .05;
    fast += (noise - fast) * .41;
    // Roller rumble, motor harmonics and a distant pan of sizzling oil.
    const roll = slow * .095 + .009 * Math.sin(tau * 98 * t) + .004 * Math.sin(tau * 196 * t);
    const hiss = (noise - fast) * (.008 + .005 * Math.sin(tau * t / 8));
    left[i] = roll + hiss;
    right[i] = roll * .8 + hiss * .36 + .005 * (Math.random() - .5);
  }
  function strike(time, pan, hz, length, amplitude) {
    const decay = Math.exp(-7 / (length * rate));
    const offset = Math.floor(time * rate);
    for (let i = 0; i < length * rate; i++) {
      const sample = amplitude * Math.sin(i * tau * hz / rate);
      const index = (offset + i) % left.length;
      left[index] += sample * (1 - pan);
      right[index] += sample * pan;
      amplitude *= decay;
    }
  }
  // Soft belt joints and intermittent pairs of porcelain taps with a wall return.
  for (let t = 0; t < seconds; t += .5) {
    strike(t, .4, 370, .062, .012 + Math.random() * .012);
    strike(t + .036, .43, 580, .03, .009);
  }
  for (const t of [.7, 3.9, 5.2, 10.6, 14.3, 17, 21.4]) {
    const pan = .1 + Math.random() * .8;
    const pitch = 890 + Math.random() * 670;
    for (const at of [t, t + .07 + Math.random() * .17]) {
      strike(at, pan, 280, .09, .056);
      strike(at, pan, pitch, .28, .049);
      strike(at, pan, pitch * 2.37, .13, .026);
      strike(at + .04, 1 - pan, pitch, .35, .012);
    }
  }
  return buffer;
}

function playSkyline(ctx, start, end, music) {
  const beat = 60 / 70;
  const mix = ctx.createGain();
  mix.gain.setValueAtTime(0, start);
  mix.gain.linearRampToValueAtTime(0.82, Math.max(start + 1, end));
  mix.connect(music);

  // A soft rush of air drifting between the towers.
  const wind = ctx.createBufferSource();
  wind.buffer = ctx.createBuffer(2, ctx.sampleRate * 4, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const samples = wind.buffer.getChannelData(channel);
    for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() - 0.5) * 0.24;
  }
  wind.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 450;
  const drift = ctx.createOscillator();
  drift.frequency.value = 0.053;
  const depth = ctx.createGain();
  depth.gain.value = 240;
  drift.connect(depth).connect(filter.frequency);
  wind.connect(filter).connect(mix);
  drift.start(start);
  wind.start(start);

  const echo = ctx.createDelay();
  echo.delayTime.value = beat * 0.75;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.39;
  echo.connect(feedback);
  feedback.connect(echo);
  feedback.connect(mix);

  function voice(note, when, length, attack, volume, pan, detune = 0, bell = false) {
    const tone = ctx.createOscillator();
    tone.type = bell ? 'sine' : 'triangle';
    tone.frequency.value = 440 * 2 ** ((note - 69) / 12);
    tone.detune.value = detune;
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(0, when);
    envelope.gain.linearRampToValueAtTime(volume, when + attack);
    if (bell) envelope.gain.exponentialRampToValueAtTime(0.0001, when + length);
    else envelope.gain.linearRampToValueAtTime(0, when + length);
    const position = ctx.createStereoPanner();
    position.pan.value = pan;
    tone.connect(envelope).connect(position).connect(mix);
    if (bell) position.connect(echo);
    tone.start(when);
    tone.stop(when + length);
  }

  // Resolve the B and F-sharp in the source into a slow E major progression.
  const chords = [
    [35, 52, 54, 59, 61], [40, 51, 54, 56, 59],
    [37, 52, 56, 59, 63], [33, 52, 56, 59, 61],
    [40, 51, 54, 59, 64], [32, 51, 54, 59, 63],
    [33, 52, 56, 59, 64], [35, 51, 54, 59, 61]
  ];
  let bar = 0;
  function schedule() {
    const time = start + bar * 4 * beat;
    if (ctx.state !== 'running' || time > ctx.currentTime + 1) return;
    const [bass, ...notes] = chords[bar % chords.length];
    voice(bass, time, 5 * beat, 0.65, 0.18, 0);
    notes.forEach((note, i) => {
      const pan = (i % 2 ? 1 : -1) * 0.52;
      voice(note, time, 6 * beat, 1.7, 0.052, pan, -5);
      voice(note, time, 6 * beat, 2, 0.043, -pan, 5);
    });
    if (bar > 0) {
      const pattern = Math.random() < 0.5 ? [2, 3, 1] : [3, 1, 0];
      [0.5, 1.5, 3].forEach((offset, i) => {
        if (Math.random() < 0.28) return;
        const note = notes[pattern[i]] + 12;
        const at = time + offset * beat;
        const pan = Math.random() - 0.5;
        voice(note, at, 3, 0.018, 0.065, pan, 0, true);
        voice(note + 12, at, 1.1, 0.012, 0.017, pan, 4, true);
      });
    }
    bar++;
  }
  schedule();
  return setInterval(schedule, 250);
}
