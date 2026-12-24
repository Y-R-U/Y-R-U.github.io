// The parents' house and back yard: every dimension in one place (metres, +x east, +z south = the yard, centred on the origin). No three.js.
export const BOUNDS = { w: 14.4, d: 22.8, h: 3.0, wall: 0.24 };
export const H = 3.0;
const r = (x0, z0, x1, z1) => [x0, z0, x1, z1];

// box = inside faces. cell = the same grown to the middle of the walls; cells never overlap, so every point belongs to one room.
export const ROOMS = {
  living:  { box: r(-7.2, -6.2, -0.1, -1.2),    cell: r(-7.6, -6.28, -0.02, -1.08), host: 'day',   surface: 'carpet' },
  kitchen: { box: r(0.06, -6.2, 7.2, -1.2),     cell: r(-0.02, -6.28, 7.6, -1.08),  host: 'day',   surface: 'lino' },
  bedroom: { box: r(-7.2, -11.4, -2.0, -6.36),  cell: r(-7.6, -11.8, -1.92, -6.28), host: 'night', surface: 'carpet' },
  hall:    { box: r(-1.84, -11.4, 1.2, -6.36),  cell: r(-1.92, -11.8, 1.28, -6.28), host: 'night', surface: 'boards' },
  yard:    { box: r(-7.2, -0.96, 7.2, 11.4),    cell: r(-7.6, -1.08, 7.6, 11.8),    host: 'yard',  surface: 'grass', open: true },
};
export const HOUSE = r(-7.44, -11.64, 7.44, -0.96);

// Walls: line = the two faces, along the other axis from a to b. n / p = room on the low / high side ('' = outside).
export const WALLS = [
  { id: 's',   axis: 'z', line: [-1.2, -0.96],  a: -7.44, b: 7.44,  n: ['living', 'kitchen'], p: ['yard'] },
  { id: 'w',   axis: 'x', line: [-7.44, -7.2],  a: -11.64, b: -0.96, n: [], p: ['bedroom', 'living'] },
  { id: 'n',   axis: 'z', line: [-11.64, -11.4], a: -7.44, b: 1.44, n: [], p: ['bedroom', 'hall'] },
  { id: 'e',   axis: 'x', line: [7.2, 7.44],    a: -6.44, b: -0.96, n: ['kitchen'], p: [] },
  { id: 'mid', axis: 'z', line: [-6.36, -6.2],  a: -7.2, b: 7.2,    n: ['bedroom', 'hall'], p: ['living', 'kitchen'] },
  { id: 'i1',  axis: 'x', line: [-0.1, 0.06],   a: -6.2, b: -1.2,   n: ['living'], p: ['kitchen'] },
  { id: 'i2',  axis: 'x', line: [-2.0, -1.84],  a: -11.4, b: -6.36, n: ['bedroom'], p: ['hall'] },
  { id: 'i3',  axis: 'x', line: [1.2, 1.44],    a: -11.4, b: -6.36, n: ['hall'], p: [] },
];
// at = middle along the wall. shut = a door leaf that does not open (it leads somewhere else)
export const OPENINGS = [
  { id: 'livingBack', wall: 's', kind: 'window', at: -4.3,  w: 3.4, y0: 0.5,  y1: 2.3, panes: 3 },
  { id: 'backDoor',   wall: 's', kind: 'door',   at: 1.15,  w: 1.2, y0: 0,    y1: 2.12, leaf: 'glazed' },
  { id: 'sinkWindow', wall: 's', kind: 'window', at: 4.3,   w: 2.0, y0: 1.08, y1: 2.15, panes: 2 },
  { id: 'livingSide', wall: 'w', kind: 'window', at: -3.8,  w: 1.8, y0: 0.8,  y1: 2.25, panes: 2 },
  { id: 'bedWindow',  wall: 'w', kind: 'window', at: -8.6,  w: 1.8, y0: 0.85, y1: 2.25, panes: 2 },
  { id: 'frontDoor',  wall: 'n', kind: 'door',   at: -0.3,  w: 1.05, y0: 0,   y1: 2.12, shut: true, leaf: 'front' },
  { id: 'hallDoor',   wall: 'mid', kind: 'door', at: -0.95, w: 1.2, y0: 0,    y1: 2.12 },
  { id: 'arch',       wall: 'i1', kind: 'arch',  at: -3.7,  w: 2.6, y0: 0,    y1: 2.35 },
  { id: 'bedDoor',    wall: 'i2', kind: 'door',  at: -7.3,  w: 1.15, y0: 0,   y1: 2.12, leaf: 'panel' },
  { id: 'parentsDoor', wall: 'i3', kind: 'door', at: -7.6,  w: 0.86, y0: 0,   y1: 2.1, shut: true, leaf: 'panel' },
  { id: 'bathDoor',   wall: 'i3', kind: 'door',  at: -10.1, w: 0.86, y0: 0,   y1: 2.1, shut: true, leaf: 'panel' },
];
// Which rooms can be seen through which hole; the last mark: only from the first to the second
export const PORTALS = [
  ['living', 'yard', 'livingBack'], ['kitchen', 'yard', 'backDoor'], ['kitchen', 'yard', 'sinkWindow'], ['living', 'yard', 'livingSide', true],
  ['living', 'hall', 'hallDoor'], ['living', 'kitchen', 'arch'], ['bedroom', 'hall', 'bedDoor'], ['bedroom', 'yard', 'bedWindow', true],
].map(([a, b, id, out]) => ({ a, b, id, out: !!out }));

export const PATIO = r(-1.6, -0.96, 7.2, 2.5);
// Garden beds: soil instead of grass
export const BEDS = [r(-7.2, -0.96, -6.25, 11.4), r(-6.25, 10.45, 3.6, 11.4), r(6.35, 3.0, 7.2, 8.3), r(-6.25, -0.96, -1.6, -0.3)];
export const ROUNDS = [[-3.6, 5.4, 0.62], [-1.0, 4.1, 0.55]];               // soil rings round the tree and the lone bush
export const STONES = [[1.35, 3.0], [1.95, 3.62], [2.75, 4.05], [3.55, 4.6], [4.2, 5.3], [4.65, 6.1], [4.95, 6.95], [5.25, 7.8]];
export const PATCH = [-2.1, 8.3, 1.05];
export const SUN = { dir: [-0.70, 0.56, 0.44], color: [5.2, 3.75, 2.15] };

const inRect = (q, x, z, m = 0) => x > q[0] - m && x < q[2] + m && z > q[1] - m && z < q[3] + m;
export const roomAt = (x, z) => Object.keys(ROOMS).find(k => inRect(ROOMS[k].cell, x, z)) || null;
export const isGrass = (x, z, m = 0) => inRect(ROOMS.yard.box, x, z, -0.02) && !inRect(PATIO, x, z, m) && !BEDS.some(b => inRect(b, x, z, m))
  && !ROUNDS.some(c => Math.hypot(x - c[0], z - c[1]) < c[2] + m) && !STONES.some(c => Math.hypot(x - c[0], z - c[1]) < 0.27 + m);

// Everything solid that is not a thing: walls left and right of the openings, shut doors, the part of the house behind shut doors
export function solids() {
  const out = [], add = (x0, z0, x1, z1, tag) => out.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, tag });
  for (const w of WALLS) {
    const holes = OPENINGS.filter(o => o.wall === w.id && o.y0 === 0 && !o.shut).map(o => [o.at - o.w / 2, o.at + o.w / 2]).sort((p, q) => p[0] - q[0]);
    let u = w.a; for (const [a, b] of [...holes, [w.b, w.b]]) { if (a - u > 0.01) w.axis === 'z' ? add(u, w.line[0], a, w.line[1], w.id) : add(w.line[0], u, w.line[1], a, w.id); u = b; }
  }
  add(1.3, -11.4, 7.2, -6.36, 'closed');
  return out;
}
