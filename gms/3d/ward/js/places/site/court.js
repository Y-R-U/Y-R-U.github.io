// What the fight on the top floor has to know about it (js/mobs/lord). pen: where he walks; edge, shut: where a blow may land; bars: the starter bars he can be blown on to, dir: the wind that does it. No three.js.
import { C, SEAT } from './plan.js';
const Z = C[2];
export const FLOOR = { home: { x: SEAT.x - 0.75, z: SEAT.z, yaw: Math.PI / 2 }, pivot: { x: 1.0, y: 3.24, z: Z + 1.6 }, floor: { pen: [-4.6, Z - 2.7, 5.4, Z + 3.7], edge: [-6.9, Z - 4.9, 6.9, Z + 4.9], out: [-4.3, Z - 1.2], pivot: [1.0, Z + 1.6], shut: [[0.2, Z - 5.6, 3.9, Z - 3.2], [-7.8, Z - 2.3, -5.7, Z - 0.1]],
  bars: [{ dir: [1, 0], x: 6.5, z: Z + 0.1 }, { dir: [0, -1], x: -2.2, z: Z - 4.3, not: b => b.x > 0.2 }, { dir: [0, 1], x: -1.6, z: Z + 4.3 }], shun: [{ x: 2.6, z: Z + 2.8, r: 0.9 }] } };
