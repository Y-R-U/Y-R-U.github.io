// What each kind of thing is and how it breaks. Plain data: no three.js, no looks.
// mode   topple = shoved, then on its side | bed = shoved, bedding off, tipped | cloth | drop = falls off the wall | fixed
// h      length it covers when lying down;  solid = how much of that length blocks the way (a pole can be stepped over)
// falls  local sides it can go over: 0 +x, 1 +z, 2 -x, 3 -z;  light = can be bowled over by something bigger;  shove = metres
export const STEPS = ['intact', 'knocked', 'broken', 'wrecked'];
export const LIMITS = [0.75, 0.4, 0];      // health fraction at or below which each next step begins
const box = (w, d, x = 0, z = 0) => [{ x, z, w, d }];
const curtain = v => {
  const f = v % 2 ? -1 : 1, a = [0.62, 0.56, 1.0, 0.7][v - 1] ?? 0.62, b = [0.46, 0.44, 0.42, 0.46][v - 1] ?? 0.46;
  return [...box(0.2, a + 0.08, f * -1.4, 0.08 + a / 2), ...box(0.2, b + 0.08, f * 1.85, 0.08 + b / 2)];
};
// rects(variant): footprint in the prop's own frame; the browser test checks it against the props
export const KINDS = {
  bed:         { hp: 120, mode: 'bed',    h: 1.02, shove: 0.13, turn: 0.07, falls: [0, 2], rects: () => box(1.02, 2.15) },
  curtain:     { hp: 40,  mode: 'cloth',  shove: 0, turn: 0, rects: curtain },
  ivstand:     { hp: 30,  mode: 'topple', h: 2.05, solid: 0.3, shove: 0.12, turn: 0.5, light: true, rects: () => box(0.46, 0.46) },
  cabinet:     { hp: 70,  mode: 'topple', h: 0.86, shove: 0.1,  turn: 0.16, rects: () => box(0.46, 0.44) },
  overbed:     { hp: 45,  mode: 'topple', h: 0.86, shove: 0.16, turn: 0.2, light: true, falls: [1, 3], rects: v => box(0.91, 0.44, v % 2 ? -0.035 : 0.035) },
  armchair:    { hp: 80,  mode: 'topple', h: 1.12, shove: 0.16, turn: 0.3, rects: () => box(0.66, 0.76, 0, -0.03) },
  bins:        { hp: 40,  mode: 'topple', h: 0.7,  shove: 0.12, turn: 0.2, light: true, falls: [1, 3, 0, 2], rects: () => box(0.76, 0.38) },
  obs_trolley: { hp: 60,  mode: 'topple', h: 1.0,  shove: 0.2,  turn: 0.3, light: true, rects: () => box(0.62, 0.45, 0.02) },
  wheelchair:  { hp: 50,  mode: 'topple', h: 0.95, shove: 0.25, turn: 0.4, light: true, falls: [0, 2, 1, 3], rects: () => box(0.62, 1.0, 0, 0.05) },
  plant:       { hp: 35,  mode: 'topple', h: 1.5,  solid: 0.45, shove: 0.08, turn: 0.4, light: true, rects: () => box(0.36, 0.36) },
  sidetable:   { hp: 40,  mode: 'topple', h: 0.62, shove: 0.12, turn: 0.3, light: true, rects: () => box(0.48, 0.48) },
  monitor:     { hp: 45,  mode: 'drop', drop: [0.36, 0.24], rects: () => [] },
  tv:          { hp: 60,  mode: 'drop', drop: [1.0, 0.26], rects: () => [] },
  whiteboard:  { hp: 50,  mode: 'drop', drop: [1.0, 0.2], rects: () => [] },
  clock:       { hp: 20,  mode: 'drop', drop: [0.34, 0.16], rects: () => [] },
  glovebox:    { hp: 25,  mode: 'drop', drop: [0.4, 0.2], rects: () => [] },
  headwall:    { hp: 140, mode: 'fixed', rects: () => [] },
  sink:        { hp: 140, mode: 'fixed', rects: () => box(0.58, 0.48, 0, 0.24) },
  radiator:    { hp: 120, mode: 'fixed', rects: () => box(3.36, 0.13, 0, 0.06) },
  // living things: beaten means gone home for a while, never harmed
  animal:      { hp: 60, mode: 'animal', away: 60, rects: () => [] },
};
export const DEFAULT = { hp: 50, mode: 'fixed', rects: () => [] };

// Who puts a place right, and how long after the last blow. `gap` = seconds between two jobs by the same person.
export const PLACES = {
  ward:   { who: 'cleaner',  after: 75,  gap: 6 },
  psych:  { who: 'staff',    after: 75,  gap: 6 },
  yard:   { who: 'parent',   after: 180, gap: 10 },
  home:   { who: 'parent',   after: 240, gap: 15 },
  park:   { who: 'gardener', after: 150, gap: 8 },
  station: { who: 'constable', after: 150, gap: 8 },
  bush:   { who: 'nature',   after: 300, gap: 0 },
  docks:  { who: 'stevedore', after: 480, gap: 22 },
  site:   { who: 'builder',  after: 420, gap: 20 },
  street: { who: 'council',  after: 420, gap: 20 },
  shop:   { who: 'owner',    after: 420, gap: 20 },
};
