// How each thing in the unit behaves in the simulation (same fields as js/twin/kinds.js). No three.js, no looks.
import { KINDS_HOME } from '../home/kinds.js';
import { GLASS } from './plan.js';
const box = (w, d, x = 0, z = 0) => [{ x, z, w, d }], none = () => [];
const small = { shove: 0.18, turn: 0.4, light: true }, up = { mode: 'drop', perched: true, rects: none };
export const BORROWED = ['houseplant', 'fridge', 'kettle', 'toaster', 'fruitbowl', 'kitchenbin', 'bush', 'pot', 'tree', 'gardentable', 'gardenchair', 'bench', 'barrow', 'wateringcan', 'gardentools', 'birdbath', 'hosereel'];
export const BIRCH_W = { 1: 0.9, 2: 0.6, 3: 1.2 };
export const KINDS_OWN = {
  // lounge and kitchen corner
  oaksofa:      { hp: 130, mode: 'topple', h: 0.78, shove: 0.1, turn: 0.12, falls: [3, 1], rects: v => box(v === 1 ? 2.0 : 1.5, 0.82) },
  oakchair:     { hp: 80,  mode: 'topple', h: 0.86, shove: 0.16, turn: 0.3, rects: () => box(0.74, 0.76) },
  roundtable:   { hp: 50,  mode: 'topple', h: 0.42, shove: 0.18, turn: 0.4, light: true, rects: () => box(0.8, 0.8) },
  longtable:    { hp: 100, mode: 'topple', h: 0.75, shove: 0.1, turn: 0.1, falls: [1, 3], rects: () => box(1.9, 0.86) },
  plychair:     { hp: 32,  mode: 'topple', h: 0.82, solid: 0.6, ...small, rects: () => box(0.44, 0.46) },
  gameshelf:    { hp: 85,  mode: 'topple', h: 1.2, shove: 0.06, turn: 0.06, falls: [1], rects: () => box(1.3, 0.34) },
  draughts:     { hp: 14,  ...up, drop: [0.44, 0.44] },
  jigsaw:       { hp: 14,  ...up, drop: [0.6, 0.44] },
  breakfast:    { hp: 16,  ...up, drop: [1.3, 0.3] },
  paperlamp:    { hp: 24,  mode: 'topple', h: 1.45, solid: 0.35, ...small, rects: () => box(0.34, 0.34) },
  oldpiano:     { hp: 170, mode: 'fixed',  shove: 0.05, turn: 0.03, rects: () => [{ x: 0, z: 0, w: 1.46, d: 0.6 }] },
  pianostool:   { hp: 35,  mode: 'topple', h: 0.5, ...small, rects: () => box(0.4, 0.4) },
  guitarstand:  { hp: 20,  mode: 'topple', h: 1.0, solid: 0.3, ...small, falls: [1, 0, 2], rects: () => box(0.38, 0.32) },
  birchunit:    { hp: 100, mode: 'fixed',  rects: v => box(BIRCH_W[v], 0.6) },
  mugrail:      { hp: 35,  mode: 'fixed',  rects: none },
  linen:        { hp: 35,  mode: 'fixed',  rects: none },
  canvas:       { hp: 15,  mode: 'drop',   drop: [0.7, 0.18], rects: none },
  // the hero's room
  pinebed:      { hp: 110, mode: 'fixed',  shove: 0.14, turn: 0.06, rects: () => box(1.04, 2.06) },
  bedside:      { hp: 40,  mode: 'topple', h: 0.5, ...small, rects: () => box(0.44, 0.4) },
  readinglamp:  { hp: 15,  ...up, drop: [0.26, 0.26] },
  writingdesk:  { hp: 75,  mode: 'topple', h: 0.74, shove: 0.08, turn: 0.08, falls: [1], rects: () => box(1.15, 0.55) },
  openwardrobe: { hp: 80,  mode: 'topple', h: 1.8, shove: 0.05, turn: 0.06, falls: [1], rects: () => box(1.0, 0.5) },
  // art room
  easel:        { hp: 30,  mode: 'topple', h: 1.6, solid: 0.5, ...small, rects: () => box(0.62, 0.56) },
  arttable:     { hp: 105, mode: 'topple', h: 0.8, shove: 0.08, turn: 0.08, falls: [1, 3], rects: () => box(2.0, 0.95) },
  workstool:    { hp: 35,  mode: 'topple', h: 0.55, ...small, rects: () => box(0.36, 0.36) },
  paintjars:    { hp: 12,  ...up, drop: [0.4, 0.26] },
  claypots:     { hp: 14,  ...up, drop: [0.46, 0.3] },
  clayshelf:    { hp: 75,  mode: 'topple', h: 1.7, shove: 0.05, turn: 0.05, falls: [1], rects: () => box(1.1, 0.36) },
  pottersbench: { hp: 90,  mode: 'fixed',  shove: 0.06, turn: 0.05, rects: () => box(0.8, 0.8) },
  dryingline:   { hp: 20,  mode: 'fixed',  light: true, rects: none },
  paperroll:    { hp: 30,  mode: 'topple', h: 1.1, ...small, rects: () => box(0.7, 0.34) },
  // corridor and the nurses' corner
  dayboard:     { hp: 18,  mode: 'drop',   drop: [1.0, 0.18], rects: none },
  roundclock:   { hp: 15,  mode: 'drop',   drop: [0.3, 0.16], rects: none },
  windowseat:   { hp: 90,  mode: 'topple', h: 0.46, shove: 0.08, turn: 0.08, rects: () => box(1.3, 0.42) },
  welcomedesk:  { hp: 120, mode: 'fixed',  shove: 0.05, turn: 0.03, rects: () => box(2.0, 0.7) },
  laptop:       { hp: 28,  ...up, drop: [0.4, 0.3] },
  teatray:      { hp: 12,  ...up, drop: [0.5, 0.36] },
  pigeonholes:  { hp: 80,  mode: 'topple', h: 1.5, shove: 0.05, turn: 0.05, falls: [1], rects: () => box(1.1, 0.36) },
  wheelychair:  { hp: 40,  mode: 'topple', h: 0.95, solid: 0.6, shove: 0.3, turn: 0.8, light: true, rects: () => box(0.5, 0.5) },
  bootrack:     { hp: 30,  mode: 'topple', h: 0.5, ...small, falls: [1], rects: () => box(1.0, 0.32) },
  // the quiet room: soft, low, and hard to impress
  beanbag:      { hp: 1200, mode: 'fixed', shove: 0.1, turn: 0.5, rects: () => box(0.78, 0.78) },
  softblock:    { hp: 1200, mode: 'fixed', shove: 0.12, turn: 0.4, rects: () => box(0.62, 0.42) },
  daybed:       { hp: 1500, mode: 'fixed', rects: () => box(2.0, 0.86) },
  glowlamp:     { hp: 1100, mode: 'fixed', rects: () => box(0.36, 0.36) },
  weightblanket: { hp: 1000, mode: 'fixed', rects: none },
  // the garden
  vegbed:       { hp: 60,  mode: 'fixed',  rects: () => box(1.9, 0.95) },
  glasshouse:   { hp: 160, mode: 'fixed',  rects: () => { const { w, d } = GLASS, t = 0.08; return [...box(t, d, -w / 2), ...box(t, d, w / 2), ...box(w, t, 0, -d / 2), ...box((w - 1.05) / 2, t, -(w + 1.05) / 4, d / 2), ...box((w - 1.05) / 2, t, (w + 1.05) / 4, d / 2)]; } },
  staging:      { hp: 45,  mode: 'fixed',  rects: () => box(0.55, 2.1) },
  pergola:      { hp: 170, mode: 'fixed',  rects: () => [-1, 1].flatMap(x => box(0.12, 0.12, x * 1.6, 1.12)) },
  henhouse:     { hp: 110, mode: 'fixed',  shove: 0.05, turn: 0.04, rects: () => box(1.3, 0.95) },
  henfence:     { hp: 30,  mode: 'topple', h: 0.8, solid: 0.7, shove: 0.04, turn: 0.08, light: true, falls: [1], rects: () => box(1.62, 0.08) },
  feeder:       { hp: 14,  mode: 'topple', h: 0.4, ...small, rects: () => box(0.28, 0.28) },
  tennistable:  { hp: 120, mode: 'topple', h: 0.76, shove: 0.08, turn: 0.08, falls: [1, 3], rects: () => box(2.4, 1.35) },
  waterbutt:    { hp: 70,  mode: 'topple', h: 1.0, shove: 0.06, turn: 0.2, rects: () => box(0.6, 0.6) },
  compost:      { hp: 70,  mode: 'fixed',  shove: 0.05, turn: 0.05, rects: () => box(0.95, 0.95) },
  birdtable:    { hp: 35,  mode: 'topple', h: 1.5, solid: 0.4, ...small, rects: () => box(0.34, 0.34) },
  oaklog:       { hp: 1000, mode: 'fixed', shove: 0.03, turn: 0.05, rects: () => box(0.5, 0.5) },
  boulder:      { hp: 2000, mode: 'fixed', rects: () => box(0.95, 0.72) },
};
export const KINDS_UNIT = { ...Object.fromEntries(BORROWED.map(k => [k, KINDS_HOME[k]])), ...KINDS_OWN };
