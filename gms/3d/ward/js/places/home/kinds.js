// How each thing in the house and yard behaves in the simulation (same fields as js/twin/kinds.js). No three.js, no looks.
// Extra modes are borrowed from the ones the simulation knows: cloth = stops blocking the way once wrecked; drop = perched or hung, ends on the floor.
const box = (w, d, x = 0, z = 0) => [{ x, z, w, d }], none = () => [];
const big = { shove: 0.1, turn: 0.12 }, small = { shove: 0.18, turn: 0.4, light: true };
export const UNIT_W = { 1: 0.9, 2: 1.3, 3: 0.6, 4: 0.9, 5: 0.6 };
export const BUSH_R = { 1: 0.42, 2: 0.46, 3: 0.36, 4: 0.36, 5: 0.4 };
export const POT_R = { 1: 0.19, 2: 0.24, 3: 0.2, 4: 0.13, 5: 0.27 };
export const KINDS_HOME = {
  // living room
  sofa:        { hp: 130, mode: 'topple', h: 0.86, ...big, falls: [3, 1], rects: () => box(2.12, 0.9) },
  easychair:   { hp: 90,  mode: 'topple', h: 0.98, shove: 0.16, turn: 0.3, rects: () => box(0.86, 0.86) },
  coffeetable: { hp: 50,  mode: 'topple', h: 0.44, shove: 0.18, turn: 0.3, falls: [1, 3], rects: () => box(1.15, 0.58) },
  tvunit:      { hp: 90,  mode: 'fixed',  rects: () => box(1.7, 0.44) },
  telly:       { hp: 45, perched: true,  mode: 'drop',   drop: [1.0, 0.3], rects: none },
  bookcase:    { hp: 90,  mode: 'topple', h: 1.9, shove: 0.05, turn: 0.05, falls: [1], rects: () => box(0.92, 0.32) },
  lamptable:   { hp: 40,  mode: 'topple', h: 0.55, ...small, rects: () => box(0.46, 0.46) },
  tablelamp:   { hp: 18, perched: true,  mode: 'drop',   drop: [0.3, 0.3], rects: none },
  floorlamp:   { hp: 25,  mode: 'topple', h: 1.6, solid: 0.3, ...small, rects: () => box(0.32, 0.32) },
  footstool:   { hp: 40,  mode: 'topple', h: 0.4, ...small, rects: () => box(0.52, 0.42) },
  houseplant:  { hp: 30,  mode: 'topple', h: 1.25, solid: 0.45, ...small, rects: () => box(0.36, 0.36) },
  picture:     { hp: 15,  mode: 'drop',   drop: [0.5, 0.18], rects: none },
  wallclock:   { hp: 15,  mode: 'drop',   drop: [0.3, 0.16], rects: none },
  drapes:      { hp: 35,  mode: 'fixed',  rects: none },
  // kitchen and dining
  kitchenunit: { hp: 100, mode: 'fixed',  rects: v => box(UNIT_W[v] || 0.9, 0.6) },
  sinkunit:    { hp: 120, mode: 'fixed',  rects: () => box(2.0, 0.6) },
  cooker:      { hp: 110, mode: 'fixed',  rects: () => box(0.6, 0.6) },
  fridge:      { hp: 130, mode: 'topple', h: 1.72, shove: 0.06, turn: 0.08, falls: [1], rects: () => box(0.7, 0.66) },
  wallcab:     { hp: 60,  mode: 'fixed',  rects: none },
  kettle:      { hp: 12, perched: true,  mode: 'drop',   drop: [0.24, 0.24], rects: none },
  toaster:     { hp: 14, perched: true,  mode: 'drop',   drop: [0.3, 0.24], rects: none },
  diningtable: { hp: 90,  mode: 'topple', h: 0.76, shove: 0.14, turn: 0.14, falls: [1, 3], rects: () => box(1.6, 0.9) },
  teaset:      { hp: 12, perched: true,  mode: 'drop',   drop: [0.6, 0.3], rects: none },
  fruitbowl:   { hp: 12, perched: true,  mode: 'drop',   drop: [0.36, 0.3], rects: none },
  chair:       { hp: 35,  mode: 'topple', h: 0.9, solid: 0.6, ...small, rects: () => box(0.42, 0.44) },
  dresser:     { hp: 100, mode: 'fixed',  rects: () => box(1.3, 0.42) },
  kitchenbin:  { hp: 25,  mode: 'topple', h: 0.62, ...small, rects: () => box(0.34, 0.34) },
  broom:       { hp: 15,  mode: 'fixed',  light: true, rects: none },
  corkboard:   { hp: 15,  mode: 'drop',   drop: [0.7, 0.16], rects: none },
  // hall
  coats:       { hp: 30,  mode: 'drop',   drop: [0.9, 0.4], rects: none },
  shoerack:    { hp: 30,  mode: 'topple', h: 0.42, ...small, falls: [1], rects: () => box(0.9, 0.3) },
  console:     { hp: 45,  mode: 'topple', h: 0.78, shove: 0.08, turn: 0.1, falls: [1], light: true, rects: () => box(0.95, 0.3) },
  hallmirror:  { hp: 18,  mode: 'drop',   drop: [0.6, 0.18], rects: none },
  umbrellas:   { hp: 20,  mode: 'topple', h: 0.62, ...small, rects: () => box(0.26, 0.26) },
  laundry:     { hp: 20,  mode: 'topple', h: 0.55, ...small, rects: () => box(0.52, 0.38) },
  // bedroom
  singlebed:   { hp: 110, mode: 'fixed',  shove: 0.14, turn: 0.06, rects: () => box(1.12, 2.05) },
  desk:        { hp: 80,  mode: 'topple', h: 0.74, shove: 0.08, turn: 0.08, falls: [1], rects: () => box(1.3, 0.6) },
  deskchair:   { hp: 40,  mode: 'topple', h: 0.95, solid: 0.6, shove: 0.3, turn: 0.8, light: true, rects: () => box(0.5, 0.5) },
  wardrobe:    { hp: 120, mode: 'fixed',  rects: () => box(1.2, 0.56) },
  drawers:     { hp: 80,  mode: 'fixed',  rects: () => box(0.9, 0.45) },
  guitar:      { hp: 20,  mode: 'topple', h: 1.0, solid: 0.3, ...small, falls: [1, 0, 2], rects: () => box(0.38, 0.32) },
  poster:      { hp: 8,   mode: 'fixed',  rects: none },
  slipper:     { hp: 5,   mode: 'fixed',  light: true, shove: 0.3, turn: 1.5, rects: none },
  // yard
  bush:        { hp: 45,  mode: 'cloth',  rects: v => box(BUSH_R[v] * 1.35, BUSH_R[v] * 1.35) },
  pot:         { hp: 22,  mode: 'topple', h: 0.5, solid: 0.4, ...small, rects: v => box(POT_R[v] * 1.8, POT_R[v] * 1.8) },
  tree:        { hp: 160, mode: 'fixed',  rects: () => box(0.26, 0.26) },
  bbq:         { hp: 80,  mode: 'topple', h: 1.05, shove: 0.12, turn: 0.2, falls: [1, 3], rects: () => box(1.15, 0.55) },
  gardentable: { hp: 60,  mode: 'topple', h: 0.74, shove: 0.16, turn: 0.3, rects: () => box(0.92, 0.92) },
  gardenchair: { hp: 30,  mode: 'topple', h: 0.84, solid: 0.6, ...small, rects: () => box(0.52, 0.52) },
  washing:     { hp: 60,  mode: 'fixed',  rects: () => box(0.16, 0.16) },
  shed:        { hp: 220, mode: 'fixed',  rects: () => box(2.4, 2.0) },
  birdbath:    { hp: 40,  mode: 'topple', h: 0.8, shove: 0.05, turn: 0.2, light: true, rects: () => box(0.4, 0.4) },
  bench:       { hp: 60,  mode: 'topple', h: 0.84, shove: 0.12, turn: 0.15, falls: [1, 3], rects: () => box(1.4, 0.52) },
  barrow:      { hp: 40,  mode: 'topple', h: 0.6, shove: 0.2, turn: 0.4, light: true, falls: [0, 2], rects: () => box(0.62, 1.2) },
  hosereel:    { hp: 30,  mode: 'fixed',  rects: () => box(0.46, 0.22, 0, 0.12) },
  gardentap:   { hp: 40,  mode: 'fixed',  light: true, rects: none },
  hosemess:    { hp: 8,   mode: 'fixed',  rects: none },                    // nothing at all until it lies there: js/game/lair.js
  wateringcan: { hp: 12,  mode: 'topple', h: 0.36, ...small, rects: () => box(0.3, 0.2) },
  gardentools: { hp: 20,  mode: 'fixed',  light: true, rects: () => box(0.62, 0.2) },
  gnome:       { hp: 15,  mode: 'topple', h: 0.46, ...small, rects: () => box(0.22, 0.22) },
  ball:        { hp: 5,   mode: 'fixed',  light: true, shove: 0.9, turn: 2, rects: none },
  lawnpatch:   { hp: 40,  mode: 'fixed',  rects: none },
};
