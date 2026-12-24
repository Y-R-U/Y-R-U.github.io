// Light and colour of the unit: morning, the rain has just gone. Radiance units are those of the bake; the sky the player sees reads the same numbers.
export const SKY = {
  dome: { top: [0.085, 0.25, 0.60], horizon: [0.66, 0.76, 0.84], glow: [1.15, 0.78, 0.40] },
  bake: { top: [0.50, 0.62, 0.86], horizon: [1.02, 0.98, 0.90], ground: [0.27, 0.27, 0.15], glow: [0.9, 0.62, 0.34] },
};
const cream = [0.80, 0.755, 0.66], ceil = [0.82, 0.74, 0.60], oak = [0.50, 0.36, 0.22], room = (floor, wall, more) => ({ floor, ceil, w: wall, e: wall, n: wall, s: wall, ...more });
const lamp = (a0, a1, b0, b1, k) => ({ face: 'ceil', a0, a1, b0, b1, L: [k, k * 0.86, k * 0.62] });
export const LIGHT = {
  height: 3.4, top: 4.4, indoor: [-9.1, -11.6, 9.1, -1.08],
  probe: { at: [-0.4, 1.6, -3.7], box: [-5.14, 0, -6.2, 3.9, 2.8, -1.2] }, outside: [0, 1.5, 5],
  sky: SKY.bake, window: [2.7, 2.65, 2.45],
  albedo: { lounge: room(oak, cream, { w: [0.70, 0.46, 0.34] }), own: room(oak, [0.66, 0.70, 0.68]), art: room([0.36, 0.33, 0.27], [0.74, 0.70, 0.62]), corridor: room(oak, cream), desk: room(oak, [0.80, 0.74, 0.62], { n: [0.52, 0.60, 0.50] }), quiet: room([0.24, 0.27, 0.30], [0.66, 0.66, 0.56]) },
  lamps: {
    lounge: [lamp(1.6, 3.0, -3.3, -2.4, 1.6), { face: 'n', a0: 1.2, a1: 3.0, b0: 1.0, b1: 1.5, L: [1.8, 1.4, 0.9] }], own: [lamp(-7.6, -6.6, -4.2, -3.2, 1.4)], art: [lamp(5.6, 7.4, -4.4, -3.0, 0.5)],
    corridor: [lamp(-6.8, -5.6, -7.4, -6.9, 5.2), lamp(-3.2, -2.0, -7.4, -6.9, 5.2), lamp(3.8, 5.0, -7.4, -6.9, 5.2), lamp(7.0, 8.2, -7.4, -6.9, 5.2)], desk: [lamp(0, 1.6, -10.4, -9.4, 3.2)], quiet: [{ face: 'n', a0: -6.8, a1: -5.8, b0: 0.2, b1: 1.2, L: [7.5, 4.6, 3.4] }, lamp(-7.4, -6.2, -10.2, -9.2, 2.6)],
  },
  bounce: { garden: [0.26, 0.225, 0.155] },
  patch: { tree: 2.4, glasshouse: 2.6, oaksofa: 2.0, pergola: 2.6, vegbed: 1.9, tennistable: 2.0, henhouse: 1.9 },
};
export const RUGS = [[[-4.4, -4.65, -1.75, -2.15], 'rugA'], [[-7.75, -4.6, -6.35, -2.7], 'rugB']];
