// How each thing on the bush walk behaves in the simulation (same fields as js/twin/kinds.js). No three.js, no looks.
const box = (w, d, x = 0, z = 0) => [{ x, z, w, d }], none = () => [], small = { shove: 0.16, turn: 0.4, light: true };
// radius, height, leaf cards: see props.js
export const SHRUB = { wattle: [0.62, 2.0], teatree: [0.52, 1.5], bottlebrush: [0.5, 1.7], hakea: [0.46, 1.35], heath: [0.36, 0.72], correa: [0.46, 0.85], dogwood: [0.55, 1.6] };
const shrub = (hp, k) => ({ hp, mode: 'cloth', rects: () => box(SHRUB[k][0] * 1.1, SHRUB[k][0] * 1.1) });
export const KINDS_BUSH = {
  wattle: shrub(50, 'wattle'), teatree: shrub(42, 'teatree'), bottlebrush: shrub(45, 'bottlebrush'), hakea: shrub(40, 'hakea'), heath: shrub(24, 'heath'), correa: shrub(30, 'correa'), dogwood: shrub(42, 'dogwood'),
  bracken:     { hp: 16,  mode: 'fixed',  light: true, rects: none },
  treefern:    { hp: 90,  mode: 'fixed',  rects: () => box(0.34, 0.34) },
  grasstree:   { hp: 80,  mode: 'fixed',  rects: () => box(0.38, 0.38) },
  sapling:     { hp: 32,  mode: 'topple', h: 2.7, solid: 0.3, shove: 0, turn: 0.1, light: true, rects: () => box(0.16, 0.16) },
  deadwood:    { hp: 28,  mode: 'topple', h: 2.0, solid: 0.35, shove: 0.04, turn: 0.3, light: true, rects: () => box(0.24, 0.24) },
  termite:     { hp: 70,  mode: 'fixed',  rects: v => box([0.62, 0.8, 0.5][v - 1], [0.62, 0.8, 0.5][v - 1]) },
  rotlog:      { hp: 55,  mode: 'fixed',  rects: () => box(1.5, 0.42) },
  hollowlog:   { hp: 130, mode: 'cloth',  rects: () => box(2.9, 0.70) },       // in two halves nobody has to go round it
  mapboard:    { hp: 90,  mode: 'topple', h: 2.0, solid: 0.8, shove: 0.03, turn: 0.04, falls: [3, 1], rects: () => box(1.9, 0.2) },
  infoboard:   { hp: 50,  mode: 'topple', h: 1.2, shove: 0.03, turn: 0.1, falls: [3, 1], rects: () => box(0.8, 0.16) },
  trailsign:   { hp: 30,  mode: 'topple', h: 1.5, solid: 0.35, shove: 0.02, turn: 0.4, light: true, rects: () => box(0.16, 0.16) },
  parkbin:     { hp: 45,  mode: 'topple', h: 1.05, shove: 0.12, turn: 0.3, rects: () => box(0.56, 0.56) },
  picnic:      { hp: 110, mode: 'topple', h: 0.8, shove: 0.12, turn: 0.14, falls: [1, 3], rects: () => box(1.85, 1.6) },
  railing:     { hp: 55,  mode: 'fixed',  rects: () => box(1.8, 0.1) },
  trackgate:   { hp: 80,  mode: 'fixed',  rects: () => [...box(0.18, 0.18, -0.9), ...box(0.18, 0.18, 0.9), ...box(0.1, 1.5, 0.86, 0.86)] },
  bollard:     { hp: 40,  mode: 'topple', h: 0.8, solid: 0.6, shove: 0.02, turn: 0.2, light: true, rects: () => box(0.2, 0.2) },
  cairn:       { hp: 24,  mode: 'fixed',  light: true, rects: () => box(0.42, 0.42) },
  logbench:    { hp: 60,  mode: 'topple', h: 0.46, shove: 0.1, turn: 0.2, falls: [1, 3], rects: () => box(1.5, 0.38) },
};
export const BY_RANGER = new Set(['mapboard', 'infoboard', 'trailsign', 'parkbin', 'picnic', 'railing', 'trackgate', 'bollard', 'cairn', 'logbench']);
export const RANGER = { who: 'ranger', after: 240, gap: 12 };
