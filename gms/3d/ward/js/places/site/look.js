// Light and colour of the site: the end of a working day. Radiance units are those of the bake; the sky the player sees reads the same numbers.
export const SKY = {
  dome: { top: [0.10, 0.19, 0.42], horizon: [0.86, 0.60, 0.42], glow: [1.5, 0.72, 0.22] },
  bake: { top: [0.42, 0.47, 0.66], horizon: [0.98, 0.76, 0.58], ground: [0.19, 0.155, 0.115], glow: [1.0, 0.55, 0.24] },
};
const room = (floor, wall, more) => ({ floor, ceil: [0.78, 0.75, 0.70], w: wall, e: wall, n: wall, s: wall, ...more }), ceil = (a0, a1, b0, b1, k, c = [1, 0.80, 0.54]) => ({ face: 'ceil', a0, a1, b0, b1, L: c.map(v => v * k) });
export const LIGHT = {
  height: 3.3, top: 3.4, indoor: [3.58, -22.4, 8, 5.8], probe: { at: [5.7, 1.6, 2.2], box: [3.66, 0, -22.2, 7.8, 2.9, 5.6] }, outside: [-5, 1.6, 0], sky: SKY.bake, window: [1.0, 0.78, 0.66],
  albedo: { office: room([0.30, 0.31, 0.30], [0.62, 0.66, 0.62]), store: room([0.34, 0.33, 0.31], [0.50, 0.48, 0.45]), living: room([0.46, 0.33, 0.20], [0.80, 0.76, 0.68]), bed: room([0.55, 0.51, 0.45], [0.66, 0.70, 0.70]) },
  lamps: { office: [ceil(5.1, 6.3, -20.6, -19.9, 7)], store: [ceil(5.3, 6.1, -15.0, -14.2, 13)], living: [ceil(5.2, 6.4, 1.7, 2.9, 6), ceil(5.2, 6.0, 4.3, 5.1, 6)], bed: [ceil(5.0, 6.2, -4.1, -3.1, 5)] },
  bounce: { ground: [0.62, 0.47, 0.35], first: [0.60, 0.46, 0.34], top: [0.26, 0.20, 0.15] },
  patch: { doorstack: 1.6, formwork: 2.0, rebar: 2.2 },
  // three floors in one map: a little coarser than elsewhere
  opt: { low: { floorPx: 26, voxel: 0.26, sun: 1536 }, medium: { floorPx: 34, voxel: 0.21, sun: 2048 }, high: { floorPx: 44, voxel: 0.18, sun: 2816 }, ultra: { floorPx: 56, voxel: 0.16, sun: 3584 } },
};
