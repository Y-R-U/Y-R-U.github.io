// node tools/audio_node.mjs — builds the audio graph on a fake AudioContext, fires every SFX and schedules music for all
// palettes. Fails on any throw or any non-finite AudioParam value. `--break` proves the gate can fail.
import { createEngine } from '../js/audio/engine.js';
import { SFX, material } from '../js/audio/sfx.js';
import { createMusic } from '../js/audio/music.js';
import { PALETTES } from '../js/audio/palettes.js';
import { createPlayer } from '../js/audio/index.js';
import { tone } from '../js/audio/synth.js';

let bad = 0, nodes = 0;
const check = (v, where) => { if (typeof v !== 'number' || !Number.isFinite(v)) { bad++; if (bad < 6) console.error('non-finite', where, v); throw new TypeError('non-finite ' + where); } };
class Param {
  constructor(n, v = 0) { this.n = n; this._v = v; }
  get value() { return this._v; } set value(v) { check(v, this.n + '.value'); this._v = v; }
  setValueAtTime(v, t) { check(v, this.n); check(t, this.n + '@t'); this._v = v; return this; }
  linearRampToValueAtTime(v, t) { check(v, this.n); check(t, this.n + '@t'); return this; }
  exponentialRampToValueAtTime(v, t) { check(v, this.n); check(t, this.n + '@t'); if (v <= 0) throw new RangeError('exp ramp to ' + v + ' on ' + this.n); return this; }
  setTargetAtTime(v, t, k) { check(v, this.n); check(t, this.n + '@t'); check(k, this.n + '@k'); return this; }
  cancelScheduledValues(t) { check(t, this.n + '@cancel'); return this; }
}
class Node {
  constructor(params = {}) { nodes++; for (const [k, v] of Object.entries(params)) this[k] = new Param(k, v); this.outs = []; }
  connect(d) { if (!d) throw new Error('connect to nothing'); this.outs.push(d); return d; }
  disconnect() { this.outs.length = 0; }
}
class Src extends Node { start(t = 0) { check(t, 'start'); if (this.started) throw new Error('started twice'); this.started = true; } stop(t = 0) { check(t, 'stop'); } }
class FakeCtx {
  constructor() { this.sampleRate = 48000; this.currentTime = 0; this.destination = new Node(); this.state = 'running'; }
  createGain() { return new Node({ gain: 1 }); }
  createOscillator() { const n = new Src({ frequency: 440, detune: 0 }); n.type = 'sine'; return n; }
  createBiquadFilter() { const n = new Node({ frequency: 350, Q: 1, gain: 0 }); n.type = 'lowpass'; return n; }
  createBufferSource() { const n = new Src({ playbackRate: 1, detune: 0 }); n.buffer = null; n.loop = false; return n; }
  createBuffer(c, len, sr) { const d = Array.from({ length: c }, () => new Float32Array(len)); return { length: len, sampleRate: sr, getChannelData: (i) => d[i] }; }
  createStereoPanner() { return new Node({ pan: 0 }); }
  createDynamicsCompressor() { return new Node({ threshold: -24, knee: 30, ratio: 12, attack: 0.003, release: 0.25 }); }
  createWaveShaper() { const n = new Node(); n.curve = null; return n; }
  createDelay() { return new Node({ delayTime: 0 }); }
  createAnalyser() { return new Node(); }
}

const breakIt = process.argv.includes('--break');
if (breakIt) SFX.crit.play = (E, t) => tone(E, { t, f: 200, f2: 300, glide: NaN });
const ctx = new FakeCtx(), E = createEngine(ctx), M = createMusic(E), play = createPlayer(E, () => ({ x: 0, z: 0 }));
let played = 0;
for (const name of Object.keys(SFX)) {
  for (const o of [{}, { x: 3, z: -2, cls: 'hammer', heavy: true, combo: 2, big: true, mat: 'glass', stage: 3, r: 5, fusion: true, mini: true, full: true, wind: 0.8, n: 5 }]) {
    try { ctx.currentTime += 0.5; if (play(name, o)) played++; } catch (e) { console.error('sfx', name, e.message); bad++; }
  }
}
for (const cls of ['sword', 'greatsword', 'daggers', 'spear', 'hammer', 'scythe', 'staff', 'nope']) { ctx.currentTime += 0.5; try { play('swing', { cls }); } catch (e) { console.error('swing', cls, e.message); bad++; } }
for (const k of ['window.x', 'car.red', 'brick.wall', 'crate', 'papers', '']) material(k);
const keys = [...Object.keys(PALETTES).map((k) => (k === 'sanctum' ? k : +k)), 11, 23];
for (const k of keys) {
  try {
    M.setZone(k);
    for (const [i, b] of [[0, 0], [0.5, 0], [1, 0], [1, 1]]) { M.setIntensity(i); M.setBoss(b); M.setStage(3); M.brighten(4); M.duck(0.5); for (let s = 0; s < 40; s++) { ctx.currentTime += 0.1; M.schedule(ctx.currentTime + 0.35); } }
  } catch (e) { console.error('music', k, e.message); bad++; }
}
console.log(`sfx recipes ${Object.keys(SFX).length}, played ${played}, palettes ${keys.length}, nodes built ${nodes}, problems ${bad}`);
process.exit(bad ? 1 : 0);
