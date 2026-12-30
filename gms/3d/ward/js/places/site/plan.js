// The unfinished flats: every dimension in one place (metres, +x east, +z south). Three floors side by side along z, see docs/SITE.md. No three.js.
export const H = 2.9, STEP = 3.15, C = [-16.6, 0, 16.6], BOUNDS = { w: 16.6, d: 45.2, h: H, wall: 0.24 };
const r = (i, x0, v0, x1, v1) => [x0, C[i] + v0, x1, C[i] + v1];
// box = inside faces, cell = the same grown to the middle of the walls
export const ROOMS = {
  ground: { box: r(0, -7.8, -5.6, 3.5, 5.6),   cell: r(0, -8.3, -8, 3.58, 8),      host: 'f0',    surface: 'stone', open: true },
  office: { box: r(0, 3.66, -5.6, 7.8, -1.38), cell: r(0, 3.58, -8, 8.3, -1.3),    host: 'day',   surface: 'lino' },
  store:  { box: r(0, 3.66, -1.22, 7.8, 5.6),  cell: r(0, 3.58, -1.3, 8.3, 8),     host: 'day',   surface: 'stone' },
  first:  { box: r(1, -7.8, -5.6, 3.5, 5.6),   cell: r(1, -8.3, -8, 3.58, 8),      host: 'f1',    surface: 'stone', open: true },
  bed:    { box: r(1, 3.66, -5.6, 7.8, -1.38), cell: r(1, 3.58, -8, 8.3, -1.3),    host: 'night', surface: 'carpet' },
  living: { box: r(1, 3.66, -1.22, 7.8, 5.6),  cell: r(1, 3.58, -1.3, 8.3, 8),     host: 'night', surface: 'wood' },
  top:    { box: r(2, -7.8, -5.6, 7.8, 5.6),   cell: r(2, -8.3, -8, 8.3, 8),       host: 'f2',    surface: 'stone', open: true },
};
export const FLOORS = [['ground', 'office', 'store'], ['first', 'bed', 'living'], ['top']];
export const storey = (x, z) => z < -8.3 ? 0 : z < 8.3 ? 1 : 2;

const wall = (i, id, axis, a, b, at, t, kind, n, p) => ({ id: id + i, i, kind, axis, line: axis === 'z' ? [C[i] + at, C[i] + at + t] : [at, at + t], a: axis === 'z' ? a : C[i] + a, b: axis === 'z' ? b : C[i] + b, n, p });
// line = the two faces, along the other axis from a to b. n / p = room on the low / high side. rail: nothing but a barrier
export const WALLS = [
  wall(0, 'n', 'z', -8, 8, -5.8, 0.2, 'brick', [], ['ground', 'office']), wall(0, 's', 'z', -8, 8, 5.6, 0.2, 'brick', ['ground', 'store'], []), wall(0, 'e', 'x', -5.8, 5.8, 7.8, 0.2, 'brick', ['office', 'store'], []), wall(0, 'w', 'x', -5.8, 5.8, -8, 0.2, 'brick', [], ['ground']),
  wall(0, 'p', 'x', -5.6, 5.6, 3.5, 0.16, 'inner', ['ground'], ['office', 'store']), wall(0, 'q', 'z', 3.66, 7.8, -1.38, 0.16, 'inner', ['office'], ['store']),
  wall(1, 'n', 'z', -8, 8, -5.8, 0.2, 'brick', [], ['first', 'bed']), wall(1, 's', 'z', -8, 8, 5.6, 0.2, 'brick', ['first', 'living'], []), wall(1, 'e', 'x', -5.8, 5.8, 7.8, 0.2, 'brick', ['bed', 'living'], []), wall(1, 'w', 'x', -5.8, 5.8, -8, 0.2, 'rail', [], ['first']),
  wall(1, 'p', 'x', -5.6, 5.6, 3.5, 0.16, 'inner', ['first'], ['bed', 'living']), wall(1, 'q', 'z', 3.66, 7.8, -1.38, 0.16, 'inner', ['bed'], ['living']),
  wall(2, 'n', 'z', -8, 8, -5.8, 0.2, 'rail', [], ['top']), wall(2, 's', 'z', -8, 8, 5.6, 0.2, 'rail', ['top'], []), wall(2, 'e', 'x', -5.8, 5.8, 7.8, 0.2, 'rail', ['top'], []), wall(2, 'w', 'x', -5.8, 5.8, -8, 0.2, 'rail', [], ['top']),
];
const hole = (id, w, i, at, width, y0, y1, more = {}) => ({ id, wall: w, kind: y0 ? 'window' : 'door', at: 'wep'.includes(w[0]) ? C[i] + at : at, w: width, y0, y1, ...more });
export const OPENINGS = [
  hole('gate', 'w0', 0, 3.4, 1.7, 0, 2.3), hole('west0', 'w0', 0, -2.2, 3.8, 0.85, 2.35), hole('north0', 'n0', 0, -4.4, 4.0, 0.85, 2.35), hole('south0', 's0', 0, 0.3, 3.4, 0.85, 2.35), hole('lift0', 's0', 0, -4.8, 1.9, 0, 2.5),
  hole('officeDoor', 'p0', 0, -2.4, 1.0, 0, 2.1), hole('storeDoor', 'p0', 0, 1.9, 1.7, 0, 2.3), hole('officeWin', 'e0', 0, -3.4, 1.7, 0.95, 2.15), hole('storeWin', 'e0', 0, 3.0, 1.5, 1.5, 2.2),
  hole('north1', 'n1', 1, -4.4, 4.6, 0.5, 2.6), hole('south1', 's1', 1, 0.3, 3.4, 0.85, 2.35), hole('lift1', 's1', 1, -4.8, 1.9, 0, 2.5),
  hole('flatDoor', 'p1', 1, 0.7, 1.0, 0, 2.1), hole('bedDoor', 'q1', 1, 4.5, 0.95, 0, 2.1), hole('bedWin', 'e1', 1, -3.5, 1.8, 0.9, 2.2), hole('livingWin', 'e1', 1, 2.4, 2.8, 0.45, 2.25),
  hole('lift2', 's2', 2, -4.8, 1.9, 0, 2.5),
];
export const PORTALS = [['ground', 'office', 'officeDoor'], ['ground', 'store', 'storeDoor'], ['first', 'living', 'flatDoor'], ['bed', 'living', 'bedDoor']].map(([a, b, id]) => ({ a, b, id }));

// The stairs are a concrete box; what goes on behind its openings is only drawn. x of each way: [down, up]
export const STAIR = { x0: 0.5, x1: 3.5, v0: -5.6, v1: -3.5, t: 0.15, w: 1.0, down: 1.25, up: 2.75, ways: [['up'], ['down', 'up'], ['down']] };
export const LIFT = { x: -4.8, v0: 5.85, v1: 7.5, w: 1.9 }, PILLAR = [-2.2, -1.3, 0.36], SEAT = { x: -5.9, z: C[2] - 1.2, r: 1.3 };
// late in the afternoon, low in the west: the long shadows run along each floor and never across to the next
export const SUN = { dir: [-0.86, 0.33, -0.24], color: [6.6, 3.75, 1.75] };
const inRect = (q, x, z) => x > q[0] && x < q[2] && z > q[1] && z < q[3];
export const roomAt = (x, z) => Object.keys(ROOMS).find(k => inRect(ROOMS[k].cell, x, z)) || null;

export function solids() {
  const out = [], add = (x0, z0, x1, z1, tag) => out.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, tag });
  for (const w of WALLS) {
    const outer = 'nsew'.includes(w.id[0]), holes = outer ? [] : OPENINGS.filter(o => o.wall === w.id && !o.y0).map(o => [o.at - o.w / 2, o.at + o.w / 2]).sort((p, q) => p[0] - q[0]);
    let u = w.a; for (const [a, b] of [...holes, [w.b, w.b]]) { if (a - u > 0.01) w.axis === 'z' ? add(u, w.line[0], a, w.line[1], w.id) : add(w.line[0], u, w.line[1], a, w.id); u = b; }
  }
  const [px, pv, ps] = PILLAR; for (const i of [0, 1, 2]) { add(STAIR.x0, C[i] + STAIR.v0, i === 2 ? STAIR.x1 + 0.15 : STAIR.x1, C[i] + STAIR.v1, 'stairs'); if (i < 2) add(px - ps / 2, C[i] + pv - ps / 2, px + ps / 2, C[i] + pv + ps / 2, 'pillar'); }
  add(-7.8, SEAT.z - 0.75, SEAT.x - 0.05, SEAT.z + 0.75, 'seat'); return out;
}
const S = Math.PI, near = STAIR.v1 + 0.95;
export const SPAWNS = {
  start: { x: -6.7, z: C[0] + 3.4, yaw: -S / 2 + 0.25 }, fromUp: { x: STAIR.up, z: C[0] + near, yaw: S }, first: { x: STAIR.down, z: C[1] + near, yaw: S }, fromTop: { x: STAIR.up, z: C[1] + near, yaw: S }, top: { x: STAIR.down, z: C[2] + near, yaw: S - 0.9 },
  lift0: { x: LIFT.x, z: C[0] + 4.6, yaw: 0 }, lift1: { x: LIFT.x, z: C[1] + 4.6, yaw: 0 }, lift2: { x: LIFT.x, z: C[2] + 4.6, yaw: 0 },
};
const stairs = (id, i, x, at, way, more) => ({ id, from: FLOORS[i][0], to: 'site', at, text: way, way, x, z: C[i] + STAIR.v1 + 0.35, w: STAIR.w, open: true, climb: true, ...more }), LIFTS = ['Hoist to the ground floor', 'Hoist to the first floor', 'Hoist to the top'];
export const DOORS = [
  { id: 'gate', from: 'ground', to: 'road', back: true, at: 'flats', text: 'Back to the street works', way: 'Back to the street works', x: -7.6, z: C[0] + 3.4, w: 1.7, open: false },
  { id: 'harbour', from: 'ground', to: 'docks', back: true, at: 'start', text: 'Shipping docks via Harbour Road', way: 'Shipping docks via Harbour Road', x: -7.6, z: C[0] + 3.4, w: 1.7, open: false },
  stairs('up0', 0, STAIR.up, 'first', 'Up the stairs'), stairs('down1', 1, STAIR.down, 'fromUp', 'Down the stairs'), stairs('up1', 1, STAIR.up, 'top', 'Up to the top'), stairs('down2', 2, STAIR.down, 'fromTop', 'Down the stairs'),
  ...[0, 1, 2].flatMap(i => [0, 1, 2].filter(j => j !== i).map(j => ({ id: `lift${i}${j}`, from: FLOORS[i][0], to: 'site', at: 'lift' + j, text: LIFTS[j], way: LIFTS[j], x: LIFT.x, z: C[i] + 5.35, w: LIFT.w, open: false, climb: true, lift: true }))),
];
