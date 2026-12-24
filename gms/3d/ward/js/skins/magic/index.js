// Magical forms by kind. To add one: write a small file like bins.js and list it here. Kinds without a form keep their real shape,
// overgrown by the world shader, and are drawn only once for both worlds.
//   build(k, e)   k.part(name, { pivot, loose, hidden }) then k.add(geometry, colour, { glow, sway, wet, p, r, s }), in the prop's own frame
//   poses(step, { e, side })   where parts are at steps 1..3: { part: { p, r, s } }. Tipping over, sliding and landing are done for you
//   wall: true, pivot          hangs on a wall: askew, by one corner, on the floor, exactly like the real one
//   light   { at, color, power: [per step] } lends its glow to everything near it; `lights` = more of them, scaled from the first. halo = size of the shine, glare = its strength
import bed from './bed.js';
import curtain from './curtain.js';
import ivstand from './ivstand.js';
import wheelchair from './wheelchair.js';
import bins from './bins.js';
import headwall from './headwall.js';
import monitor from './monitor.js';
import cabinet from './cabinet.js';
import overbed from './overbed.js';
import armchair from './armchair.js';
import sink from './sink.js';
import glovebox from './glovebox.js';
import whiteboard from './whiteboard.js';
import obs_trolley from './obs_trolley.js';
import tv from './tv.js';
import clock from './clock.js';
import radiator from './radiator.js';
import plant from './plant.js';
import sidetable from './sidetable.js';
import './arch.js';
export const FORMS = { bed, curtain, ivstand, wheelchair, bins, headwall, monitor, cabinet, overbed, armchair, sink, glovebox, whiteboard, obs_trolley, tv, clock, radiator, plant, sidetable };
