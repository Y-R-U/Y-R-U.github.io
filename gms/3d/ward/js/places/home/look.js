// Light and colour of the house. Radiance units are those of the bake; the sky the player sees reads the same numbers.
import { ROOMS } from './plan.js';
export const SKY = {
  dome: { top: [0.075, 0.20, 0.50], horizon: [0.60, 0.66, 0.70], glow: [1.0, 0.60, 0.24] },
  bake: { top: [0.30, 0.42, 0.66], horizon: [0.62, 0.62, 0.60], ground: [0.20, 0.215, 0.10], glow: [0.8, 0.55, 0.28] },
};
const warm = a => a.map((v, i) => v * [1, 0.86, 0.64][i]);
export const LIGHT = {
  height: 3.4, top: 4.4, indoor: [ROOMS.bedroom.box[0] - 0.1, -11.5, 7.3, -1.08],
  probe: { at: [0.2, 1.6, -3.7], box: [-7.2, 0, -6.2, 7.2, 3.0, -1.2] }, outside: [0, 1.5, 5],
  sky: SKY.bake, window: [3.5, 3.5, 3.35],
  albedo: {
    living:  { floor: [0.38, 0.31, 0.22], ceil: [0.86, 0.84, 0.79], w: [0.76, 0.70, 0.57], e: [0.76, 0.70, 0.57], n: [0.76, 0.70, 0.57], s: [0.7, 0.64, 0.52] },
    kitchen: { floor: [0.42, 0.42, 0.32], ceil: [0.86, 0.84, 0.79], w: [0.78, 0.74, 0.60], e: [0.74, 0.70, 0.58], n: [0.78, 0.74, 0.60], s: [0.7, 0.67, 0.55] },
    bedroom: { floor: [0.18, 0.22, 0.28], ceil: [0.86, 0.84, 0.79], w: [0.56, 0.64, 0.67], e: [0.56, 0.64, 0.67], n: [0.56, 0.64, 0.67], s: [0.56, 0.64, 0.67] },
    hall:    { floor: [0.42, 0.24, 0.11], ceil: [0.86, 0.84, 0.79], w: [0.68, 0.70, 0.62], e: [0.68, 0.70, 0.62], n: [0.68, 0.70, 0.62], s: [0.68, 0.70, 0.62] },
  },
  // ceiling lamps are on low; in the light map they are soft patches rather than points
  lamps: {
    living: [{ face: 'ceil', a0: -5.0, a1: -2.8, b0: -4.6, b1: -2.8, L: warm([0.9, 0.9, 0.9]) }], kitchen: [{ face: 'ceil', a0: 2.5, a1: 4.4, b0: -4.8, b1: -3.0, L: warm([1.1, 1.1, 1.1]) }],
    hall: [{ face: 'ceil', a0: -1.0, a1: 0.4, b0: -9.6, b1: -8.0, L: warm([4.6, 4.6, 4.6]) }, { face: 'n', a0: -0.7, a1: 0.1, b0: 1.0, b1: 1.95, L: [1.6, 1.5, 1.3] }], bedroom: [{ face: 'ceil', a0: -5.4, a1: -3.8, b0: -9.5, b1: -7.9, L: warm([2.4, 2.4, 2.4]) }],
  },
  bounce: { yard: [0.20, 0.17, 0.115] },
  patch: { tree: 2.4, shed: 2.4, sofa: 2.0, lawnpatch: 1.4 },
};
export const FLOOR_RUGS = [[[-6.0, -5.35, -3.0, -3.35], 'rug'], [[-1.05, -10.9, 0.15, -7.0], 'runner'], [[-5.2, -9.6, -3.2, -8.0], 'rag'], [[0.72, -2.0, 1.58, -1.4], 'mat']];
