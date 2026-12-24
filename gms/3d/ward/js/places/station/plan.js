// The police station of a small town: every dimension in one place (metres, +x east, +z south = the street). No three.js.
export const BOUNDS = { w: 12.4, d: 21.0, h: 2.9, wall: 0.24 };
export const H = 2.9;
const r = (x0, z0, x1, z1) => [x0, z0, x1, z1];

// box = inside faces. cell = the same grown to the middle of the walls
export const ROOMS = {
  lobby:     { box: r(-6.2, 5.5, 2.5, 10.5),     cell: r(-6.6, 5.42, 2.58, 10.9),   host: 'day',   surface: 'lino' },
  office:    { box: r(-6.2, 0.6, 0.6, 5.34),     cell: r(-6.6, 0.52, 0.68, 5.42),   host: 'day',   surface: 'carpet' },
  corridor:  { box: r(0.76, -2.6, 2.5, 5.34),    cell: r(0.68, -2.72, 2.58, 5.42),  host: 'night', surface: 'lino' },
  interview: { box: r(-3.3, -2.6, 0.6, 0.44),    cell: r(-3.38, -2.72, 0.68, 0.52), host: 'night', surface: 'carpet' },
  cell1:     { box: r(2.66, 2.6, 6.2, 5.34),     cell: r(2.58, 2.52, 6.6, 5.42),    host: 'night', surface: 'lino' },
  cell2:     { box: r(2.66, -0.3, 6.2, 2.44),    cell: r(2.58, -0.38, 6.6, 2.52),   host: 'night', surface: 'lino' },
  yard:      { box: r(-6.2, -10.5, 6.2, -2.84),  cell: r(-6.6, -10.9, 6.6, -2.72),  host: 'yard',  surface: 'stone', open: true },
};
export const HOUSE = r(-6.44, -2.84, 6.44, 10.74);

// line = the two faces, along the other axis from a to b. n / p = room on the low / high side
export const WALLS = [
  { id: 's',  axis: 'z', line: [10.5, 10.74],   a: -6.44, b: 6.44,  n: ['lobby'], p: [] },
  { id: 'w',  axis: 'x', line: [-6.44, -6.2],   a: -10.74, b: 10.74, n: [], p: ['yard', 'office', 'lobby'] },
  { id: 'n',  axis: 'z', line: [-10.74, -10.5], a: -6.44, b: 6.44,  n: [], p: ['yard'] },
  { id: 'e',  axis: 'x', line: [6.2, 6.44],     a: -10.74, b: 10.74, n: ['yard', 'cell2', 'cell1'], p: [] },
  { id: 'b',  axis: 'z', line: [-2.84, -2.6],   a: -6.2, b: 6.2,    n: ['yard'], p: ['interview', 'corridor'] },
  { id: 'm1', axis: 'z', line: [5.34, 5.5],     a: -6.2, b: 2.5,    n: ['office', 'corridor'], p: ['lobby'] },
  { id: 'm2', axis: 'z', line: [0.44, 0.6],     a: -6.2, b: 0.6,    n: ['interview'], p: ['office'] },
  { id: 'c1', axis: 'x', line: [0.6, 0.76],     a: -2.6, b: 5.34,   n: ['interview', 'office'], p: ['corridor'] },
  { id: 'c2', axis: 'x', line: [2.5, 2.66],     a: -2.6, b: 10.5,   n: ['corridor', 'lobby'], p: ['cell2', 'cell1'] },
  { id: 'k1', axis: 'z', line: [5.34, 5.5],     a: 2.66, b: 6.2,    n: ['cell1'], p: [] },
  { id: 'k2', axis: 'z', line: [2.44, 2.6],     a: 2.66, b: 6.2,    n: ['cell2'], p: ['cell1'] },
  { id: 'k3', axis: 'z', line: [-0.46, -0.3],   a: 2.66, b: 6.2,    n: [], p: ['cell2'] },
  { id: 'i1', axis: 'x', line: [-3.46, -3.3],   a: -2.6, b: 0.44,   n: [], p: ['interview'] },
];
// at = middle along the wall. shut = a leaf that does not open. bars = open to the eye; what of it can be walked through is in `gate`
export const OPENINGS = [
  { id: 'entrance',  wall: 's',  kind: 'door',   at: -0.4,  w: 1.7,  y0: 0,    y1: 2.2,  shut: true, leaf: 'glazed' },
  { id: 'street',    wall: 's',  kind: 'window', at: -3.9,  w: 2.6,  y0: 0.95, y1: 2.25, panes: 3 },
  { id: 'hatch',     wall: 'm1', kind: 'hatch',  at: -2.9,  w: 4.2,  y0: 1.04, y1: 2.3 },
  { id: 'way',       wall: 'm1', kind: 'arch',   at: 1.63,  w: 1.3,  y0: 0,    y1: 2.2 },
  { id: 'officeDoor', wall: 'c1', kind: 'door',  at: 4.3,   w: 1.1,  y0: 0,    y1: 2.1,  leaf: 'panel' },
  { id: 'talkDoor',  wall: 'c1', kind: 'door',   at: -0.8,  w: 1.05, y0: 0,    y1: 2.1,  leaf: 'panel' },
  { id: 'bars1',     wall: 'c2', kind: 'bars',   at: 3.97,  w: 2.3,  y0: 0,    y1: 2.3,  gate: [3.02, 4.12] },
  { id: 'bars2',     wall: 'c2', kind: 'bars',   at: 1.07,  w: 2.3,  y0: 0,    y1: 2.3,  gate: [0.12, 1.22] },
  { id: 'high1',     wall: 'e',  kind: 'window', at: 3.97,  w: 1.1,  y0: 1.95, y1: 2.5,  panes: 2 },
  { id: 'high2',     wall: 'e',  kind: 'window', at: 1.07,  w: 1.1,  y0: 1.95, y1: 2.5,  panes: 2 },
  { id: 'officeWin', wall: 'w',  kind: 'window', at: 3.1,   w: 2.0,  y0: 0.95, y1: 2.25, panes: 2 },
  { id: 'yardDoor',  wall: 'b',  kind: 'door',   at: 1.63,  w: 1.1,  y0: 0,    y1: 2.1,  leaf: 'steel' },
  { id: 'talkWin',   wall: 'b',  kind: 'window', at: -1.4,  w: 1.4,  y0: 1.0,  y1: 2.2,  panes: 2 },
  { id: 'store',     wall: 'm2', kind: 'door',   at: -5.0,  w: 0.9,  y0: 0,    y1: 2.1,  shut: true, leaf: 'panel' },
  { id: 'wash',      wall: 'c2', kind: 'door',   at: -1.5,  w: 0.9,  y0: 0,    y1: 2.1,  shut: true, leaf: 'panel' },
];
export const PORTALS = [
  ['lobby', 'office', 'hatch'], ['lobby', 'corridor', 'way'], ['office', 'corridor', 'officeDoor'], ['interview', 'corridor', 'talkDoor'],
  ['corridor', 'cell1', 'bars1'], ['corridor', 'cell2', 'bars2'], ['corridor', 'yard', 'yardDoor'], ['interview', 'yard', 'talkWin', true],
].map(([a, b, id, out]) => ({ a, b, id, out: !!out }));

export const MOON = { dir: [-0.46, 0.80, -0.38], color: [0.55, 0.75, 1.15] };
export const HOOP = [2.6, -10.42], KEY = [2.6, -8.2, 1.5];          // the hoop on the north wall; middle and radius of the ring painted on the ground
export const DOOR1 = { x: 2.58, z: 3.02, w: 1.1 };                    // the one cell door that moves: hinge at the north end, shut along +z

const inRect = (q, x, z) => x > q[0] && x < q[2] && z > q[1] && z < q[3];
export const roomAt = (x, z) => Object.keys(ROOMS).find(k => inRect(ROOMS[k].cell, x, z)) || null;

// Everything solid that is not a thing. The moving door is not in it, see door.js
export function solids() {
  const out = [], add = (x0, z0, x1, z1, tag) => out.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, tag });
  for (const w of WALLS) {
    const holes = OPENINGS.filter(o => o.wall === w.id && o.y0 === 0 && !o.shut).map(o => o.gate || [o.at - o.w / 2, o.at + o.w / 2]).sort((p, q) => p[0] - q[0]);
    let u = w.a; for (const [a, b] of [...holes, [w.b, w.b]]) { if (a - u > 0.01) w.axis === 'z' ? add(u, w.line[0], a, w.line[1], w.id) : add(w.line[0], u, w.line[1], a, w.id); u = b; }
  }
  add(-6.2, -2.6, -3.46, 0.44, 'closed'); add(2.66, 5.5, 6.2, 10.5, 'closed'); add(2.66, -2.6, 6.2, -0.46, 'closed'); add(HOOP[0] - 0.08, -10.5, HOOP[0] + 0.08, -10.2, 'pole');
  return out;
}
