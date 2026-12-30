// How each thing on the site behaves in the simulation (same fields as js/twin/kinds.js). No three.js, no looks.
import { KINDS_HOME } from '../home/kinds.js';
import { KINDS_STATION } from '../station/kinds.js';
import { KINDS_ALL } from '../road/kinds.js';
const box = (w, d, x = 0, z = 0) => [{ x, z, w, d }], none = () => [], small = { shove: 0.18, turn: 0.4, light: true }, some = (K, ...l) => Object.fromEntries(l.map(k => [k, K[k]]));
export const FROM_ROAD = ['cone', 'barrier', 'warnlight', 'brickstack', 'cablereel', 'cementbags', 'drum', 'generator', 'trestle', 'mixer', 'barrow'];
export const FROM_STATION = ['plasticchair', 'filing', 'officedesk', 'bucket', 'pallet', 'officebin', 'extinguisher'];
export const FROM_HOME = ['sofa', 'coffeetable', 'houseplant', 'lamptable', 'floorlamp', 'singlebed', 'diningtable', 'chair', 'fruitbowl', 'drawers', 'footstool'];
export const OWN = {
  doorstack:    { hp: 80,  mode: 'fixed',  rects: () => box(0.95, 0.5) },                                            // seven doors for eleven holes
  rebar:        { hp: 95,  mode: 'fixed',  rects: () => box(3.0, 0.55) },
  starters:     { hp: 70,  mode: 'fixed',  rects: () => box(0.44, 0.44) },                                           // bars that wait for their column
  formwork:     { hp: 80,  mode: 'topple', h: 1.6, shove: 0.06, turn: 0.06, falls: [1, 3], rects: () => box(1.9, 0.42) },
  propjack:     { hp: 26,  mode: 'topple', h: 2.6, solid: 0.35, ...small, rects: () => box(0.3, 0.3) },
  ladder:       { hp: 24,  mode: 'topple', h: 1.9, solid: 0.5, ...small, falls: [0, 2], rects: () => box(0.62, 0.9) },
  plasterboard: { hp: 50,  mode: 'fixed',  rects: () => box(1.3, 0.55) },
  bathtub:      { hp: 130, mode: 'topple', h: 0.6, shove: 0.07, turn: 0.1, falls: [1, 3], rects: () => box(1.65, 0.75) },
  esky:         { hp: 22,  mode: 'topple', h: 0.4, ...small, rects: () => box(0.56, 0.36) },
  toolbox:      { hp: 24,  mode: 'topple', h: 0.3, ...small, rects: () => box(0.5, 0.26) },
  worklight:    { hp: 22,  mode: 'topple', h: 1.4, solid: 0.4, ...small, rects: () => box(0.6, 0.5) },
  pipebundle:   { hp: 50,  mode: 'fixed',  rects: () => box(2.2, 0.6) },
  tarp:         { hp: 60,  mode: 'fixed',  rects: () => [{ x: -0.92, z: 0.72, w: 0.16, d: 0.16 }, { x: 0.92, z: 0.72, w: 0.16, d: 0.16 }] },      // over the seat on the top floor
  tarpfold:     { hp: 30,  mode: 'fixed',  rects: none },                                                            // the same, on its way back there: js/game/lair.js
  tarpmess:     { hp: 8,   mode: 'fixed',  rects: none },                                                            // nothing at all until it hangs there
  wallpanel:    { hp: 18,  mode: 'drop', drop: [0.9, 0.16], rects: none },                                           // the notice board by the gate
};
export const KINDS_SITE = { ...some(KINDS_ALL, ...FROM_ROAD), ...some(KINDS_STATION, ...FROM_STATION), ...some(KINDS_HOME, ...FROM_HOME), ...OWN };
