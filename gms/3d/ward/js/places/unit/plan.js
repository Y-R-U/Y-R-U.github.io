// The unit: a small house on one floor with a walled garden. Every dimension in one place (metres, +x east, +z south = the garden). No three.js.
export const BOUNDS = { w: 18, d: 23, h: 2.8, wall: 0.24 };
export const H = 2.8, GH = 2.3;           // rooms; the garden wall
const r = (x0, z0, x1, z1) => [x0, z0, x1, z1];

// box = inside faces. cell = the same grown to the middle of the walls
export const ROOMS = {
  own:      { box: r(-9, -6.2, -5.3, -1.2),      cell: r(-9.4, -6.28, -5.22, -1.08),   host: 'night', surface: 'boards' },
  lounge:   { box: r(-5.14, -6.2, 3.9, -1.2),    cell: r(-5.22, -6.28, 3.98, -1.08),   host: 'day',   surface: 'boards' },
  art:      { box: r(4.06, -6.2, 9, -1.2),       cell: r(3.98, -6.28, 9.4, -1.08),     host: 'night', surface: 'lino' },
  corridor: { box: r(-9, -8.0, 9, -6.36),        cell: r(-9.4, -8.08, 9.4, -6.28),     host: 'day',   surface: 'boards' },
  quiet:    { box: r(-9, -11.5, -4.6, -8.16),    cell: r(-9.4, -11.9, -4.52, -8.08),   host: 'night', surface: 'carpet' },
  desk:     { box: r(-1.34, -11.5, 2.9, -8.16),  cell: r(-1.42, -11.9, 2.98, -8.08),   host: 'day',   surface: 'boards' },
  garden:   { box: r(-9, -0.96, 9, 11.5),        cell: r(-9.4, -1.08, 9.4, 11.9),      host: 'yard',  surface: 'grass', open: true },
};
export const HOUSE = r(-9.24, -11.74, 9.24, -0.96);

// line = the two faces, along the other axis from a to b. n / p = room on the low / high side
export const WALLS = [
  { id: 'n',  axis: 'z', line: [-11.74, -11.5], a: -9.24, b: 9.24,   n: [], p: ['quiet', 'desk'] },
  { id: 'gs', axis: 'z', line: [11.5, 11.74],   a: -9.24, b: 9.24,   n: ['garden'], p: [], garden: true },
  { id: 'e',  axis: 'x', line: [9, 9.24],       a: -11.74, b: -0.96, n: ['corridor', 'art'], p: [] },
  { id: 'w',  axis: 'x', line: [-9.24, -9],     a: -11.74, b: -0.96, n: [], p: ['quiet', 'corridor', 'own'] },
  { id: 's',  axis: 'z', line: [-1.2, -0.96],   a: -9.24, b: 9.24,   n: ['own', 'lounge', 'art'], p: ['garden'] },
  { id: 'm',  axis: 'z', line: [-6.36, -6.2],   a: -9, b: 9,         n: ['corridor'], p: ['own', 'lounge', 'art'] },
  { id: 'k',  axis: 'z', line: [-8.16, -8.0],   a: -9, b: 9,         n: ['quiet', 'desk'], p: ['corridor'] },
  { id: 'i1', axis: 'x', line: [-5.3, -5.14],   a: -6.2, b: -1.2,    n: ['own'], p: ['lounge'] },
  { id: 'i2', axis: 'x', line: [3.9, 4.06],     a: -6.2, b: -1.2,    n: ['lounge'], p: ['art'] },
  { id: 'q1', axis: 'x', line: [-4.6, -4.44],   a: -11.5, b: -8.16,  n: ['quiet'], p: [] },
  { id: 'q2', axis: 'x', line: [-1.5, -1.34],   a: -11.5, b: -8.16,  n: [], p: ['desk'] },
  { id: 'q3', axis: 'x', line: [2.9, 3.06],     a: -11.5, b: -8.16,  n: ['desk'], p: [] },
  { id: 'gw', axis: 'x', line: [-9.24, -9],     a: -0.96, b: 11.74,  n: [], p: ['garden'], garden: true },
  { id: 'ge', axis: 'x', line: [9, 9.24],       a: -0.96, b: 11.74,  n: ['garden'], p: [], garden: true },
];
// at = middle along the wall. shut = a leaf that somebody else opens
export const OPENINGS = [
  { id: 'gardenDoor', wall: 's', kind: 'door',   at: -0.4,  w: 1.9,  y0: 0,    y1: 2.25, leaf: 'glazed' },
  { id: 'bigWindow',  wall: 's', kind: 'window', at: -3.3,  w: 2.9,  y0: 0.42, y1: 2.3,  panes: 2 },
  { id: 'tableWindow', wall: 's', kind: 'window', at: 2.35, w: 2.4,  y0: 0.62, y1: 2.3,  panes: 2 },
  { id: 'artWindow',  wall: 's', kind: 'window', at: 6.55,  w: 3.6,  y0: 0.72, y1: 2.35, panes: 3 },
  { id: 'ownWindow',  wall: 's', kind: 'window', at: -7.15, w: 2.2,  y0: 0.55, y1: 2.25, panes: 2 },
  { id: 'artSide',    wall: 'e', kind: 'window', at: -3.7,  w: 2.2,  y0: 0.72, y1: 2.35, panes: 2 },
  { id: 'quietWindow', wall: 'w', kind: 'window', at: -9.8, w: 1.7,  y0: 0.8,  y1: 2.1,  panes: 2 },
  { id: 'endWindow',  wall: 'w', kind: 'window', at: -7.18, w: 1.0,  y0: 0.8,  y1: 2.2,  panes: 1 },
  { id: 'deskWindow', wall: 'n', kind: 'window', at: 0.8,   w: 2.4,  y0: 1.05, y1: 2.2,  panes: 2 },
  { id: 'frontDoor',  wall: 'e', kind: 'door',   at: -7.18, w: 1.2,  y0: 0,    y1: 2.2,  leaf: 'front', moves: true },
  { id: 'way',        wall: 'm', kind: 'arch',   at: -0.4,  w: 2.3,  y0: 0,    y1: 2.35 },
  { id: 'ownDoor',    wall: 'm', kind: 'door',   at: -6.1,  w: 1.05, y0: 0,    y1: 2.1,  leaf: 'timber' },
  { id: 'artDoor',    wall: 'm', kind: 'door',   at: 5.3,   w: 1.25, y0: 0,    y1: 2.1,  leaf: 'timber' },
  { id: 'peek',       wall: 'i2', kind: 'gap',   at: -2.75, w: 1.8,  y0: 1.0,  y1: 2.15 },
  { id: 'corner',     wall: 'k', kind: 'arch',   at: 0.78,  w: 3.7,  y0: 0,    y1: 2.35 },
  { id: 'quietDoor',  wall: 'k', kind: 'door',   at: -5.6,  w: 1.05, y0: 0,    y1: 2.1,  leaf: 'timber' },
  { id: 'room2',      wall: 'k', kind: 'door',   at: -2.95, w: 0.95, y0: 0,    y1: 2.1,  shut: true, leaf: 'timber' },
  { id: 'room3',      wall: 'k', kind: 'door',   at: 4.2,   w: 0.95, y0: 0,    y1: 2.1,  shut: true, leaf: 'timber' },
  { id: 'room4',      wall: 'k', kind: 'door',   at: 6.0,   w: 0.95, y0: 0,    y1: 2.1,  shut: true, leaf: 'timber' },
  { id: 'wash',       wall: 'k', kind: 'door',   at: 7.75,  w: 0.95, y0: 0,    y1: 2.1,  shut: true, leaf: 'timber' },
];
export const PORTALS = [
  ['lounge', 'garden', 'gardenDoor'], ['lounge', 'garden', 'bigWindow'], ['lounge', 'garden', 'tableWindow'], ['art', 'garden', 'artWindow'], ['own', 'garden', 'ownWindow'],
  ['lounge', 'corridor', 'way'], ['own', 'corridor', 'ownDoor'], ['art', 'corridor', 'artDoor'], ['quiet', 'corridor', 'quietDoor'], ['desk', 'corridor', 'corner'], ['lounge', 'art', 'peek'],
  ['art', 'garden', 'artSide', true], ['quiet', 'garden', 'quietWindow', true], ['corridor', 'garden', 'endWindow', true], ['desk', 'garden', 'deskWindow', true],
].map(([a, b, id, out]) => ({ a, b, id, out: !!out }));

export const SUN = { dir: [0.60, 0.50, 0.62], color: [6.3, 4.9, 3.15] };
export const TERRACE = r(-5.3, -0.96, 9, 2.1), GRAVEL = r(-9, 2.5, -3.5, 11.5), LAWN = r(-3.3, 2.3, 4.9, 10.45);
export const BEDS = [r(-9, -0.96, -5.45, 1.4), r(-3.3, 10.6, 5.0, 11.5)];
export const RUN = r(5.55, 2.75, 8.9, 6.7);                       // where the hens live
export const GLASS = { x: 7.35, z: 9.75, w: 2.7, d: 2.9 };        // the greenhouse
export const TREE = [2.7, 7.9, 0.62];
export const STONES = [[5.2, 2.9], [5.05, 3.7], [5.2, 4.5], [5.1, 5.3], [5.2, 6.1], [5.15, 6.9], [5.5, 7.55], [6.2, 7.75]];
export const EXIT = { x: 9.12, z: -7.18, w: 1.2 };

const inRect = (q, x, z, m = 0) => x > q[0] - m && x < q[2] + m && z > q[1] - m && z < q[3] + m;
export const roomAt = (x, z) => Object.keys(ROOMS).find(k => inRect(ROOMS[k].cell, x, z)) || null;
export const isGrass = (x, z, m = 0) => inRect(ROOMS.garden.box, x, z, -0.02) && !inRect(TERRACE, x, z, m) && !inRect(GRAVEL, x, z, m) && !BEDS.some(b => inRect(b, x, z, m)) && !inRect(RUN, x, z, m - 0.25)
  && Math.hypot(x - TREE[0], z - TREE[1]) > TREE[2] + m && !STONES.some(c => Math.hypot(x - c[0], z - c[1]) < 0.27 + m) && !(Math.abs(x - GLASS.x) < GLASS.w / 2 + m && Math.abs(z - GLASS.z) < GLASS.d / 2 + m);

// Everything solid that is not a thing. The front door is not in it, see door.js
export function solids() {
  const out = [], add = (x0, z0, x1, z1, tag) => out.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, tag });
  for (const w of WALLS) {
    const holes = OPENINGS.filter(o => o.wall === w.id && o.y0 === 0 && !o.shut).map(o => [o.at - o.w / 2, o.at + o.w / 2]).sort((p, q) => p[0] - q[0]);
    let u = w.a; for (const [a, b] of [...holes, [w.b, w.b]]) { if (a - u > 0.01) w.axis === 'z' ? add(u, w.line[0], a, w.line[1], w.id) : add(w.line[0], u, w.line[1], a, w.id); u = b; }
  }
  add(-4.44, -11.5, -1.5, -8.16, 'closed'); add(3.06, -11.5, 9, -8.16, 'closed'); add(9.24, -7.9, 9.4, -6.4, 'porch'); return out;
}
