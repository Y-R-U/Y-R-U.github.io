// How each thing in the street behaves in the simulation (same fields as js/twin/kinds.js). No three.js, no looks.
import { KINDS_HOME } from '../home/kinds.js';
const box = (w, d, x = 0, z = 0) => [{ x, z, w, d }], none = () => [], small = { shove: 0.16, turn: 0.4, light: true };
export const KINDS_ROAD = {
  cone:        { hp: 14,  mode: 'topple', h: 0.72, shove: 0.3, turn: 1.0, light: true, rects: () => box(0.38, 0.38) },
  barrier:     { hp: 36,  mode: 'topple', h: 1.0, solid: 0.6, shove: 0.14, turn: 0.2, light: true, falls: [1, 3], rects: () => box(1.5, 0.44) },
  jersey:      { hp: 60,  mode: 'topple', h: 0.95, shove: 0.10, turn: 0.15, falls: [1, 3], rects: () => box(1.5, 0.5) },
  warnlight:   { hp: 18,  mode: 'topple', h: 1.05, solid: 0.4, ...small, rects: () => box(0.34, 0.34) },
  roadsign:    { hp: 34,  mode: 'topple', h: 1.5, solid: 0.6, shove: 0.10, turn: 0.2, light: true, falls: [1, 3], rects: () => box(0.9, 0.5) },
  portaloo:    { hp: 110, mode: 'topple', h: 2.25, shove: 0.08, turn: 0.1, falls: [3, 0, 2], rects: () => box(1.1, 1.1) },
  mixer:       { hp: 90,  mode: 'topple', h: 1.45, shove: 0.10, turn: 0.2, falls: [0, 2], rects: () => box(0.8, 1.15) },
  brickstack:  { hp: 90,  mode: 'fixed',  rects: () => box(1.05, 0.8) },
  pipestack:   { hp: 80,  mode: 'fixed',  rects: () => box(3.0, 1.0) },
  plankbridge: { hp: 60,  mode: 'fixed',  rects: none },
  wheeliebin:  { hp: 32,  mode: 'topple', h: 1.08, shove: 0.2, turn: 0.4, light: true, falls: [1, 0, 2], rects: () => box(0.56, 0.66) },
  letterbox:   { hp: 40,  mode: 'topple', h: 1.1, solid: 0.4, shove: 0.02, turn: 0.1, rects: () => box(0.36, 0.36) },
  cablereel:   { hp: 60,  mode: 'topple', h: 0.8, shove: 0.2, turn: 0.4, falls: [1, 3], rects: () => box(1.0, 0.62) },
  cementbags:  { hp: 40,  mode: 'fixed',  rects: () => box(1.1, 0.9) },
  drum:        { hp: 40,  mode: 'topple', h: 0.88, shove: 0.12, turn: 0.4, rects: () => box(0.58, 0.58) },
  generator:   { hp: 60,  mode: 'topple', h: 0.6, shove: 0.12, turn: 0.2, falls: [1, 3], rects: () => box(0.85, 0.55) },
  siglamp:     { hp: 26,  mode: 'topple', h: 1.1, solid: 0.4, ...small, rects: () => box(0.72, 0.4) },      // over there a candle in an iron holder: ../../skins/magic/road/things.js
  greypuddle:  { hp: 8,   mode: 'fixed',  rects: none },                                                       // nothing at all until somebody leaves it: js/game/lair.js
  trestle:     { hp: 40,  mode: 'topple', h: 0.8, shove: 0.12, turn: 0.2, light: true, falls: [1, 3], rects: () => box(1.7, 0.7) },
};
const BORROWED = ['barrow', 'gardentools', 'bush'];
export const KINDS_ALL = { ...KINDS_ROAD, ...Object.fromEntries(BORROWED.map(k => [k, KINDS_HOME[k]])) };
export { BORROWED };
