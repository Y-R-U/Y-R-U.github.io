// How each thing in the park behaves in the simulation (same fields as js/twin/kinds.js). No three.js, no looks.
import { KINDS_HOME } from '../home/kinds.js';
const box = (w, d, x = 0, z = 0) => [{ x, z, w, d }], none = () => [], small = { shove: 0.16, turn: 0.4, light: true };
// radius and height of a rose bush by variety; clipped shapes: 1 rabbit, 2 ball on a stem, 3 cone
export const ROSE = { 1: [0.36, 0.95], 2: [0.40, 0.86], 3: [0.34, 1.05], 4: [0.38, 0.9] }, TOPIARY = { 1: [1.25, 1.0, 2.1], 2: [0.62, 0.62, 1.55], 3: [0.74, 0.74, 1.7] };
export const KINDS_PARK = {
  rose:        { hp: 34,  mode: 'cloth',  rects: v => box(ROSE[v][0] * 1.2, ROSE[v][0] * 1.2) },
  boxhedge:    { hp: 48,  mode: 'cloth',  rects: () => box(1.3, 0.42) },
  topiary:     { hp: 70,  mode: 'cloth',  rects: v => box(TOPIARY[v][0] * 0.86, TOPIARY[v][1] * 0.86) },
  lavender:    { hp: 22,  mode: 'cloth',  light: true, rects: () => box(0.5, 0.5) },
  annuals:     { hp: 16,  mode: 'fixed',  light: true, rects: none },
  reeds:       { hp: 26,  mode: 'fixed',  light: true, rects: none },
  turf:        { hp: 40,  mode: 'fixed',  rects: none },
  parkbench:   { hp: 65,  mode: 'topple', h: 0.86, shove: 0.12, turn: 0.15, falls: [1, 3], rects: () => box(1.7, 0.56) },
  litterbin:   { hp: 45,  mode: 'topple', h: 1.15, shove: 0.12, turn: 0.3, rects: () => box(0.56, 0.56) },
  parklamp:    { hp: 75,  mode: 'topple', h: 3.4, solid: 0.5, shove: 0.02, turn: 0.1, rects: () => box(0.32, 0.32) },
  flowertub:   { hp: 38,  mode: 'topple', h: 0.8, shove: 0.12, turn: 0.4, light: true, rects: () => box(0.66, 0.66) },
  deckboards:  { hp: 42,  mode: 'fixed',  rects: none },
  lifering:    { hp: 35,  mode: 'topple', h: 1.5, solid: 0.35, shove: 0.03, turn: 0.3, light: true, rects: () => box(0.2, 0.2) },
  parksign:    { hp: 36,  mode: 'topple', h: 1.5, solid: 0.5, shove: 0.02, turn: 0.2, light: true, falls: [1, 3], rects: v => v === 1 ? box(1.5, 0.18) : box(0.62, 0.14) },
  chesstable:  { hp: 80,  mode: 'topple', h: 0.78, shove: 0.08, turn: 0.3, rects: () => box(0.8, 0.8) },
  chessstool:  { hp: 40,  mode: 'topple', h: 0.46, ...small, rects: () => box(0.38, 0.38) },
  drinkfountain: { hp: 60, mode: 'topple', h: 1.0, shove: 0.04, turn: 0.2, rects: () => box(0.38, 0.38) },
  swings:      { hp: 120, mode: 'fixed',  rects: () => [...box(0.24, 1.7, -1.75), ...box(0.24, 1.7, 1.75)] },
  slide:       { hp: 120, mode: 'fixed',  rects: () => [...box(0.86, 1.0, 0, -1.25), ...box(0.6, 2.1, 0, 0.35)] },
  springhorse: { hp: 45,  mode: 'fixed',  rects: () => box(0.42, 0.8) },
  seesaw:      { hp: 60,  mode: 'fixed',  rects: () => box(2.6, 0.36) },
  bandrail:    { hp: 60,  mode: 'fixed',  rects: none },
  hooprail:    { hp: 24,  mode: 'fixed',  light: true, rects: () => box(1.5, 0.08) },
  mulchbag:    { hp: 24,  mode: 'fixed',  light: true, shove: 0.12, turn: 0.4, rects: () => box(0.62, 0.4) },
  parkchair:   { hp: 26,  mode: 'topple', h: 0.8, shove: 0.2, turn: 0.4, light: true, falls: [1, 3, 0], rects: () => box(0.46, 0.44) },
  swansign:    { hp: 60,  mode: 'fixed',  rects: none },      // away until there is something to put a rope up for: arrive() in index.js
  swanmess:    { hp: 8,   mode: 'fixed',  rects: none },      // nothing at all until somebody leaves it: js/game/lair.js
  seedtrays:   { hp: 28,  mode: 'topple', h: 0.8, ...small, falls: [1], rects: () => box(1.1, 0.5) },
};
// also used here, made for the garden at home
const BORROWED = ['shed', 'barrow', 'wateringcan', 'gardentools', 'gnome', 'birdbath'];
export const KINDS_ALL = { ...KINDS_PARK, ...Object.fromEntries(BORROWED.map(k => [k, KINDS_HOME[k]])) };
export { BORROWED };
