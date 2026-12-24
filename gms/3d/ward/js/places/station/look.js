// Light and colour of the station at night. Radiance units are those of the bake.
export const SKY = {
  dome: { top: [0.006, 0.010, 0.026], horizon: [0.050, 0.054, 0.080], glow: [0.10, 0.07, 0.045] },
  bake: { top: [0.12, 0.17, 0.31], horizon: [0.24, 0.24, 0.29], ground: [0.075, 0.08, 0.095], glow: [0.10, 0.10, 0.12] },
};
const warm = k => [k, k * 0.76, k * 0.46], neutral = k => [k, k * 0.93, k * 0.80], ceil = (a0, a1, b0, b1, L) => ({ face: 'ceil', a0, a1, b0, b1, L });
const cream = [0.70, 0.66, 0.56], room = (floor, wall) => ({ floor, ceil: [0.82, 0.81, 0.77], w: wall, e: wall, n: wall, s: wall });
export const LIGHT = {
  height: 3.3, top: 4.2, indoor: [-6.3, -2.72, 6.3, 10.62],
  probe: { at: [-2.2, 1.6, 7.6], box: [-6.2, 0, 5.5, 2.5, 2.9, 10.5] }, outside: [0, 1.5, -6.5],
  sky: SKY.bake, window: [0.22, 0.34, 0.58],
  albedo: {
    lobby: room([0.33, 0.35, 0.33], cream), office: room([0.17, 0.20, 0.24], [0.66, 0.65, 0.58]), corridor: room([0.33, 0.35, 0.33], cream),
    interview: room([0.20, 0.24, 0.22], [0.58, 0.64, 0.62]), cell1: room([0.32, 0.34, 0.33], [0.66, 0.68, 0.62]), cell2: room([0.32, 0.34, 0.33], [0.66, 0.68, 0.62]),
  },
  // ceiling lamps, and low warm patches where the desk lamps stand
  lamps: {
    lobby: [ceil(-4.7, -3.3, 7.4, 8.4, neutral(10.5)), ceil(-0.6, 0.8, 7.4, 8.4, neutral(10.5)), { face: 'w', a0: 8.6, a1: 9.6, b0: 0.6, b1: 1.8, L: [0.35, 0.75, 1.0] }],
    office: [ceil(-3.4, -2.2, 2.4, 3.2, neutral(3.0)), { face: 's', a0: -4.4, a1: -1.4, b0: 0.8, b1: 1.5, L: warm(7.5) }, { face: 'w', a0: 1.0, a1: 2.0, b0: 0.9, b1: 1.6, L: warm(10) }, { face: 'n', a0: -3.6, a1: -0.6, b0: 0.9, b1: 1.6, L: warm(8) }],
    corridor: [ceil(1.35, 1.95, 3.4, 4.8, neutral(8.5)), ceil(1.35, 1.95, -1.4, 0.0, neutral(8))],
    interview: [ceil(-1.9, -0.8, -1.5, -0.7, warm(13))],
    cell1: [ceil(4.1, 4.9, 3.6, 4.3, neutral(11))], cell2: [ceil(4.1, 4.9, 0.7, 1.4, neutral(9))],
  },
  bounce: { yard: [0.13, 0.12, 0.115] },
  patch: { officedesk: 2.0, drinksmachine: 1.9 },
};
