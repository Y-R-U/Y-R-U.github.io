// Single source of truth for room dimensions and object placement (metres).
// +x east, +z south, y up. Room is centred on the origin, floor at y=0.
export const ROOM = { w: 8.8, d: 9.2, h: 4.2, wall: 0.18 };
const W = ROOM.w / 2, D = ROOM.d / 2;

// Openings. `at` is the position along the wall (x for n/s walls, z for e/w).
export const OPENINGS = {
  window:   { wall: 'n', at: 0,    w: 5.2, sill: 0.95, top: 2.75 },  // blinds drawn, daylight glowing through
  entrance: { wall: 's', at: 0.9,  w: 1.7, h: 2.15 },                // closed double doors, vision panels
  ensuite:  { wall: 's', at: -3.0, w: 1.0, h: 2.1 },                 // closed accessible bathroom door
};

// Bed bays. Local frame of every prop: origin on the floor, FRONT faces +z,
// back (the wall side) at -z. A bed's head end is its back. rot = yaw in radians.
export const BAYS = [
  { id: 1, wall: 'w', z: -2.45, accent: 'teal' },
  { id: 2, wall: 'e', z: -2.45, accent: 'teal' },
  { id: 3, wall: 'w', z: 1.15,  accent: 'teal' },
  { id: 4, wall: 'e', z: 1.15,  accent: 'teal' },
];

// Built from the bays: s = distance along the wall (toward +z), o = distance out from the wall.
function bay(b, list) {
  const west = b.wall === 'w', rot = west ? Math.PI / 2 : -Math.PI / 2;
  const put = (type, s, o, extra = {}) => list.push({
    type, bay: b.id, x: west ? -W + o : W - o, z: b.z + s, rot: rot + (extra.turn || 0), ...extra,
  });
  put('bed',         0,     1.17, { variant: b.id });              // centre of a ~2.15 x 1.0 bed
  put('headwall',    0,     0,    { variant: b.id });              // wall-mounted: services trunking, lamp, sockets, gases, bay number
  put('cabinet',     0.92,  0.28, { variant: b.id });              // bedside locker
  put('ivstand',    -0.78,  0.42, { variant: b.id });
  put('monitor',    -0.95,  0,    { variant: b.id });              // wall-arm patient monitor, wall-mounted
  put('overbed',     0.15,  1.95, { variant: b.id });              // overbed table straddling the foot end
  put('armchair',    1.32,  1.05, { variant: b.id, turn: west ? 0.3 : -0.3 });
  put('curtain',     0,     0,    { variant: b.id });              // ceiling-track privacy curtain, parked open
}
export const PLACEMENTS = [];
BAYS.forEach(b => bay(b, PLACEMENTS));
PLACEMENTS.push(
  { type: 'sink',       x: -1.35,     z: D,         rot: Math.PI },   // clinical handwash basin, mirror, soap/towel dispensers
  { type: 'bins',       x: -2.05,     z: D - 0.26,  rot: Math.PI },
  { type: 'glovebox',   x: -0.45,     z: D,         rot: Math.PI },   // wall-mounted glove/apron dispenser
  { type: 'whiteboard', x: 2.75,      z: D,         rot: Math.PI },   // wall-mounted
  { type: 'obs_trolley',x: 3.55,      z: D - 0.36,  rot: Math.PI },   // supplies/obs trolley
  { type: 'wheelchair', x: 2.55,      z: D - 0.62,  rot: Math.PI + 0.35 },
  { type: 'tv',         x: 0,         z: -D,        rot: 0 },         // wall-mounted above the window head
  { type: 'clock',      x: 0.9,       z: D,         rot: Math.PI },   // wall-mounted above the entrance
  { type: 'radiator',   x: 0,         z: -D,        rot: 0 },         // long, low, under the window
  { type: 'plant',      x: 2.35,      z: -D + 0.35, rot: 0 },
  { type: 'sidetable',  x: -2.35,     z: -D + 0.35, rot: 0 },         // small table with flowers, books
);
// Types attached to a wall: they hide with that wall in the third-person cutaway.
export const WALL_MOUNTED = new Set(['headwall','monitor','sink','glovebox','whiteboard','tv','clock','radiator']);

export const SPAWN = { x: 0.6, z: 3.3, yaw: 0 };   // yaw 0 looks toward -z (the window)
export const EYE_HEIGHT = 1.62;
export const PLAYER_RADIUS = 0.24;
