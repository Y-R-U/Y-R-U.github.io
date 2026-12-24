// Sound of the whole game. Everybody imports the same object:
//   import { audio } from '../audio/index.js'
//   audio.ctx                  the one AudioContext (made on first use; runs after the first touch: audio.whenOn(f))
//   audio.voices               the bus for spoken lines: source.connect(audio.voices). It has its own volume and is not ducked
//   audio.duck(true | false)   everything but the voices steps back while somebody speaks
//   audio.volume, audio.set(kind, 0..1)   kinds: music, fx, voice; kept on the device
//   audio.play(name, { at: { x, z }, gain, rate, delay })   any sound of js/audio/sounds.js
import { createCore } from './core.js';
import { createBank } from './bank.js';
import { createMusic } from './music.js';
import { createScene } from './scene.js';
import { S } from './sounds.js';
const core = createCore(), bank = createBank(), music = createMusic({ core, bank }), scene = createScene({ core, bank, music, groups: n => S[n]?.[1] });
export const audio = {
  get ctx() { return core.ctx; }, get voices() { return core.ctx && core.bus.voices; }, get running() { return core.running; }, volume: core.volume, core, bank, music,
  whenOn: core.whenOn, duck: core.duck, dull: core.dull, set: core.set, reset: core.reset, play: scene.play, get stats() { return scene.stats; },
  enter: scene.enter, leave: scene.leave, update: scene.update,
};
core.whenOn(() => {});
