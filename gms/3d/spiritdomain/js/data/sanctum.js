// The Sanctum courtyard: where everything stands, in metres from its centre (the Anchor). Pure, so node can walk it.
// Builders are matched by id in js/render/sanctum.js. hx, hz = half footprint on the ground (0 = nothing solid).
export const COURT = { x0: -9, x1: 9, z0: -7, z1: 5.6, gate: [-1.5, 1.5] };
const P = (id, x, z, hx, hz, o = {}) => ({ id, x, z, hx, hz, ry: 0, scale: 1, tilt: 0, ...o });
export const PROPS = [
  P('floor', 0, 0, 0, 0), P('north', 0, -7.2, 9.4, 0.5), P('chapel', 0, -6.5, 2.9, 0.7, { part: false }), P('west', -9.25, -0.7, 0.3, 6.4, { at: -7 }), P('east', 9.25, -0.7, 0.3, 6.4, { at: -7 }),
  P('lowL', -5.4, 5.85, 3.65, 0.3), P('lowR', 5.4, 5.85, 3.65, 0.3), P('postL', -1.75, 5.85, 0.4, 0.4), P('postR', 1.75, 5.85, 0.4, 0.4),
  P('tree', -7.4, -5.5, 0.3, 0.3), P('bedW', -8.3, 2.5, 0.6, 1.3), P('bedE', 8.3, 2.4, 0.6, 1.7), P('bedN', 7.6, -6.0, 1, 0.6, { ry: 1.5708 }),
  P('lampNW', -8.4, -6.4, 0.2, 0.2), P('lampNE', 8.4, -6.4, 0.2, 0.2), P('lampSW', -8.4, 5.0, 0.2, 0.2), P('lampSE', 8.4, 5.0, 0.2, 0.2),
  P('bench', -4.4, 4.7, 1.1, 0.3), P('shelf', -5.4, -6.5, 1.4, 0.3), P('lectern', -3.6, -5.2, 0.5, 0.45, { ry: 0.3, scale: 1.2, tilt: 0.3 }), P('board', 4.2, 4.9, 1.1, 0.2, { scale: 1.1 }), P('cushion', -1.6, 2.4, 0, 0),
  P('stall', -6.0, -2.9, 1.4, 0.75, { scale: 1.5, tilt: 0.5 }), P('crate1', -8.0, -1.5, 0.4, 0.4, { ry: 0.3, scale: 1.3, tilt: 0.5 }), P('crate2', -7.8, -0.2, 0.35, 0.35, { ry: -0.2, scale: 1.1, tilt: 0.5 }),
  P('forge', 6.4, -2.7, 0.75, 0.55, { scale: 1.5, tilt: 0.5 }), P('anvil', 4.8, 1.6, 0.8, 0.45, { ry: 0.2, scale: 1.35, tilt: 0.5 }), P('seer', 0, -4.7, 0.5, 0.5, { scale: 1.4, tilt: 0.5 }),
  P('door', 5.4, -6.9, 1, 0.25),
];
// [x, z, colour, radius, strength, flicker]
export const LAMPS = [[0, -0.5, 'ffcf90', 11, 0.42, 0.02], [0, -6.0, 'ffc060', 4.5, 1.1, 0.06], [-6.0, -1.8, 'ffd08a', 4, 0.8, 0.03], [6.4, -1.6, 'ff8c3c', 5, 1.2, 0.12], [0, -4.4, 'c8a0ff', 3.6, 0.9, 0.03],
  [-3.4, -4.6, 'ffe0a0', 2.6, 0.8, 0.1], [-8.4, -6.2, 'ffb060', 3.6, 0.9, 0.1], [8.4, -6.2, 'ffb060', 3.6, 0.9, 0.1], [-8.4, 5.1, 'ffb060', 3.6, 0.9, 0.1], [8.4, 5.1, 'ffb060', 3.6, 0.9, 0.1],
  [-1.75, 5.9, 'ffc870', 3, 0.8, 0.1], [1.75, 5.9, 'ffc870', 3, 0.8, 0.1], [-1.6, 2.4, 'c8b0ff', 1.8, 0.5, 0.03]];
// Where the UI pins its labels, and where you would stand to use each one. y = pin height.
export const SPOTS = {
  shop: [-6.0, -2.9, 3.2], smith: [6.4, -2.6, 2.6], seer: [0, -4.7, 3.6], anchor: [0, 0.4, 1.6], codex: [-3.6, -5.2, 2.4],
  pets: [-1.6, 2.4, 0.9], quests: [4.2, 4.9, 2.6], endless: [5.4, -6.4, 3.8],
};
export const HERO = [0.2, 1.9];
