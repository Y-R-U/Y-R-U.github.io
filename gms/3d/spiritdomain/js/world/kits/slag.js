import { buildBuilding } from '../building.js';

// Dimension 6, the Slagworks. A foundry district still pouring with nobody at the ladles. No. 3 Smelter closes the pour
// yard to the north; south of Furnace Road a molten channel runs between two conveyor lines and the slag heaps.
export const meta = {
  id: 6, kit: 'slag', name: 'Slagworks',
  size: { w: 144, d: 108 }, anchor: { x: 0, z: 2.5 }, edge: { a: 66, b: 50, n: 4.5 },
  radii: [9, 14, 20, 27, 36, 48, 95],
};

const SOLID = {
  lampC: [0.2, 0.2], bench: [0.85, 0.35], conveyor: [3.8, 0.55], ladle: [1.4, 1.1], ingots: [0.8, 0.5], slagheap: [2.2, 1.3], gantry: [0.4, 0.4], scrap: [1.2, 0.7],
  moulds: [0.8, 0.5], girders: [1.6, 0.4], hoist: [0.3, 0.3], forklift: [1, 0.6], slagpot: [1.6, 0.9], cylinders: [0.5, 0.35], skip: [1.4, 0.7], crate: [0.5, 0.45], barrel: [0.35, 0.3],
  railing: [1, 0.1], fence: [1, 0.12], 'car.burnt': [2.1, 0.95], 'van.ice': [2.4, 1], anchor: [0.8, 0.65], bollard: [0.15, 0.15], canister: [0.28, 0.28], fuel: [0.75, 0.45], phonebox: [0.55, 0.45], bin: [0.35, 0.3],
};
const FLAM = new Set(['bench', 'crate', 'boxes', 'papers', 'moulds', 'fence', 'conveyor']);
const TOUGH = { conveyor: 160, ladle: 400, slagheap: 1e9, gantry: 300, ingots: 200, girders: 220, hoist: 120, scrap: 140, forklift: 110, slagpot: 260, anchor: 1e9, skip: 120, 'van.ice': 110, 'car.burnt': 60 };
const EMBER = 'ff6a1c', MOLTEN = 'ffa030';

export function build(zone, R) {
  const { rects, decals } = zone.ground;
  const road = (x0, z0, x1, z1, dir) => { rects.push({ t: 'road', x0, z0, x1, z1, dir }); zone.streets.push({ x0, z0, x1, z1, dir }); };
  const rect = (t, x0, z0, x1, z1) => rects.push({ t, x0, z0, x1, z1 });
  const prop = (kind, x, z, o = {}) => {
    const s = SOLID[kind];
    const p = zone.add({ kind, x, z, hp: TOUGH[kind] || 25, solid: !!s, flammable: FLAM.has(kind), shape: { hx: s ? s[0] : 0.4, hy: 1.2, hz: s ? s[1] : 0.3 }, ...o });
    zone.props.push(p.id);
    return p;
  };
  const light = (x, z, r, color, o = {}) => zone.lights.push({ x, z, r, color, ...o });
  const lamp = (x, z, lit = true, r = 4.5) => { prop('lampC', x, z, { variant: lit ? 0 : 1 }); if (lit) light(x, z + 0.4, r, 'ffb060', { i: 0.55, f: 0.3 }); };
  // A run of molten slag: low emissive troughs, one light splat every few metres.
  const molten = (x0, x1, z, lit = 3) => { for (let x = x0; x < x1; x += 2) { prop('slagrun', x + 1, z, { solid: false, hp: 1e9, variant: (x >> 1) & 3 }); if (((x - x0) / 2) % lit === 0) light(x + 1, z + 0.2, 4, EMBER, { i: 0.75, f: 0.35 }); } rects.push({ t: 'trench', x0: x0 - 0.2, z0: z - 0.85, x1: x1 + 0.2, z1: z + 0.85 }); };
  const B = (s) => buildBuilding(zone, s);

  // ---- ground ----
  rect('cinder', -72, -54, 72, 54);
  rect('pave', -66, -30, 66, -20); rect('pave', -66, 2.5, 66, 15); rect('pave', -66, 30, 66, 41.25);
  rect('pave', -36.25, -54, -26.25, 54); rect('pave', 26.25, -54, 36.25, 54);
  rect('alley', -14, -20, -10, -7.5); rect('alley', 10, -20, 14, -7.5);
  road(-72, -25.625, 72, -21.875, 'x'); road(-72, 5, 72, 11.25, 'x'); road(-72, 33.125, 72, 38.125, 'x');
  road(-33.75, -54, -28.75, 54, 'z'); road(28.75, -54, 33.75, 54, 'z');
  rect('plate', -14, -7.5, 14, 4.4); rect('plate', -13, 12, 13, 13.6);
  rect('works', -26.5, 15, 26.5, 30);
  for (const [x0, z0, x1, z1] of [[-26, -19, -16, -11.5], [16, -19, 25, -12], [-57, -19, -40, -12], [39, -18, 58, -11], [-57, 15.8, -37, 18.8], [38, 15.8, 58, 18.8]]) rect('yard', x0, z0, x1, z1);
  decals.push({ t: 'sigil', x: 0, z: -1.4, r: 4 });

  // ---- No. 3 Smelter closes the pour yard ----
  B({ name: 'No. 3 Smelter', x0: -10, zFront: -7.5, w: 10, d: 5, F: 3, style: 'soot', roof: 'flatS', crack: 0.35, hollow: 1,
    front: ['pggpdddpgg', 'pwppppppwp', 'pwwpppwwwp'], paper: ['sootI', 'sootI', 'sootI'], floor: ['lino', 'boards', 'boards'],
    bites: [{ i: 0.5, j: 0.5, r: 1.2, h: 0.6, k: 0.8 }, { i: 8, j: 3.4, r: 2, h: 2.2, k: 1.1 }], burnt: 0.25,
    furniture: [['furnace', 4.5, 3, 0], ['slagpot', 2, 1.6, 0], ['ingots', 7.6, 1.4, 0], ['moulds', 8.4, 2.8, 0], ['hoist', 6.2, 2.2, 0]],
    signs: [['sign.smelter', 4.5, 2.05, { shape: { hx: 4, hy: 1.5, hz: 0.5 } }], ['sign.danger', 2.4, 0.9]] });
  light(0, -10.4, 7, EMBER, { i: 0.85, f: 0.45 }); light(0, -6.2, 4, MOLTEN, { i: 0.6, f: 0.5 });

  // ---- north side of Furnace Road ----
  B({ name: 'Time Office', x0: -28, zFront: 2.5, w: 4, d: 4, F: 2, style: 'works', front: ['pdsp', 'wwbw'], roof: 'flatS', paper: ['bare', 'bare'], floor: ['lino', 'boards'],
    bites: [{ i: 3.3, j: 2.2, r: 0.9, h: 1, k: 0.9 }], furniture: [['clockrack', 1, 2.6], ['desk', 2.6, 1.2], ['papers', 1.4, 0.8]],
    signs: [['sign.time', 1.5, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  B({ name: 'Gatehouse', x0: -20, zFront: 2.5, w: 3, d: 4, F: 2, style: 'soot', front: ['wdb', 'bwb'], roof: 'tilesS', paper: ['bare', 'bare'], floor: ['boards'],
    bites: [{ i: 0, j: 1.4, r: 0.6, h: 1.1, k: 1 }], furniture: [['cylinders', 1, 2.2]] });
  B({ name: 'Works Canteen', x0: 14, zFront: 2.5, w: 4, d: 4, F: 2, style: 'canteen', front: ['ssds', 'wwbw'], roof: 'flatS', paper: ['mint', 'bare'], floor: ['checkbw', 'boards'], crack: 0.25,
    bites: [{ i: 0, j: 2.4, r: 0.8, h: 1.05, k: 0.9 }], furniture: [['hotplate', 1.2, 2.5], ['table', 1, 1], ['stool', 2, 0.9], ['table', 3, 1], ['stool', 3.2, 1.8], ['bed', 2.2, 0.5, 1]],
    signs: [['sign.canteen', 1.5, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  light(18, 3.4, 5, 'ffc070', { i: 0.5, f: 0.35 });
  B({ name: 'Pattern Shop', x0: 22, zFront: 2.5, w: 3, d: 5, F: 2, style: 'corr', front: ['sds', 'wbw'], roof: 'tilesS', paper: ['bare', 'bare'], floor: ['boards', 'boards'],
    bites: [{ i: 2.4, j: 3.2, r: 0.8, h: 0.7, k: 0.9 }], furniture: [['moulds', 1, 2.6], ['girders', 1.5, 1], ['crate', 2.4, 3.6]],
    signs: [['sign.pattern', 1, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  lamp(27.4, 3.3); prop('cylinders', 23, 3.9); prop('moulds', 25.6, 4.2);

  B({ name: 'Union Hall', x0: -60, zFront: 2.5, w: 5, d: 5, F: 3, style: 'union', front: ['pwdwp', 'wwwww', 'pwbwp'], roof: 'tilesS', paper: ['damask', 'green', 'green'], floor: ['boards', 'boards', 'boards'],
    bites: [{ i: 4.4, j: 1, r: 0.8, h: 0.5, k: 0.8 }, { i: 1, j: 3, r: 1, h: 2.2, k: 1 }], rooms: [{ s: 1, j: 2, from: 0, to: 4, paper: 'green' }],
    furniture: [['lectern', 2.5, 3.4], ['pew', 1.2, 2], ['pew', 3.6, 2], ['pew', 1.2, 1], ['pew', 3.6, 1], ['banner', 2.5, 4.4], ['desk', 1, 0.6, 1], ['bookcase', 3, 2.6, 1]],
    signs: [['sign.union', 2, 2.05, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  B({ name: 'Assay Office', x0: -50, zFront: 2.5, w: 4, d: 4, F: 2, style: 'works', front: ['sdsp', 'wwbw'], roof: 'flatS', paper: ['bare', 'bare'], floor: ['lino', 'boards'],
    bites: [{ i: 2.6, j: 1.6, r: 0.9, h: 1.05, k: 0.9 }], furniture: [['desk', 1, 2.4], ['ingots', 2.6, 2.2], ['bookcase', 3, 1.8, 1], ['vault', 3.2, 0.8]],
    signs: [['sign.assay', 1.5, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  B({ name: 'Furnace Arms', x0: -42, zFront: 2.5, w: 4, d: 4, F: 2, style: 'soot', front: ['sdsp', 'wwww'], roof: 'tilesS', paper: ['damask', 'bare'], floor: ['boards', 'boards'],
    bites: [{ i: 0.2, j: 0.2, r: 0.5, h: 0.7, k: 0.7 }], burnt: 0.3, furniture: [['counter', 1.5, 1], ['table', 3, 1.5], ['stool', 2, 0.6], ['bed', 2, 2, 1]],
    signs: [['sign.arms', 1.5, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  light(-40, 3.2, 4.5, 'ffa050', { i: 0.5, f: 0.3 });
  B({ name: 'Foundry Row', x0: 36, zFront: 2.5, w: 7, d: 4, F: 2, style: 'soot', front: ['wdwbwdw', 'wwbwbww'], roof: 'tilesS', paper: ['floral', 'bare'], floor: ['boards', 'boards'],
    bites: [{ i: 0, j: 0, r: 1.4, h: 0.6, k: 0.62 }, { i: 5, j: 2.5, r: 0.6, h: 1.4, k: 1 }], burnt: 0.2,
    rooms: [{ s: 1, j: 1, from: 1, to: 6, paper: 'bare' }], furniture: [['sofa', 1.7, 0.6, 1], ['tv', 2.7, 0.7, 1], ['bed', 3, 1.3, 1], ['bed', 5.5, 2.5, 1]] });
  B({ name: 'Scrapyard Office', x0: 50, zFront: 2.5, w: 5, d: 4, F: 1, style: 'corr', front: ['gdggs'], roof: 'flatS', paper: ['bare'], floor: ['lino'],
    bites: [{ i: 4.5, j: 1, r: 1, h: 0.4, k: 0.8 }], furniture: [['scrap', 1.4, 1.6], ['scrap', 3.4, 2.4], ['desk', 3.4, 0.8]],
    signs: [['sign.scrap', 2, 0.95, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  for (const [x, z] of [[52, 4.4], [57.6, 4], [54.5, 13.6]]) prop('scrap', x, z, { variant: (x | 0) & 1 });

  // ---- Ingot Lane, north row ----
  const lane = (o) => B({ zFront: -27.5, d: 4, roof: 'tilesS', paper: ['bare', 'floral', 'bare'], floor: ['boards', 'boards', 'boards'], ...o });
  lane({ name: 'Ingot Lane 1', x0: -58, w: 4, F: 2, style: 'soot', front: ['wdww', 'wwbw'], bites: [{ i: 3, j: 1, r: 0.6, h: 0.8, k: 0.8 }], furniture: [['bed', 1.6, 2, 1]] });
  lane({ name: 'Ingot Lane 3', x0: -50, w: 3, F: 2, style: 'union', front: ['wdw', 'bwb'], bites: [{ i: 1, j: 2.4, r: 0.5, h: 1.1, k: 1 }], furniture: [['sofa', 1, 2.4, 1]] });
  lane({ name: 'Ingot Lane 5', x0: -44, w: 3, F: 1, style: 'soot', front: ['wdw'], bites: [{ i: 2, j: 1, r: 0.9, h: 0.2, k: 0.6 }] });
  lane({ name: 'Rolling Mill', x0: -26, w: 5, F: 2, style: 'plate', roof: 'flatS', front: ['ggdgg', 'wpwpw'], bites: [{ i: 4.6, j: 1, r: 0.6, h: 0.7, k: 0.75 }], furniture: [['girders', 1.5, 1.2], ['girders', 3.2, 2.4], ['hoist', 2.4, 1.8]] });
  lane({ name: 'Ingot Flats', x0: -16, w: 5, F: 2, style: 'works', roof: 'flatS', front: ['wdwwd', 'wwwbw'], bites: [{ i: 0.4, j: 0, r: 0.5, h: 0.6, k: 0.8 }, { i: 3, j: 2.5, r: 0.5, h: 1.05, k: 1 }], furniture: [['bed', 1.2, 0.5, 1], ['sofa', 3, 2.4, 1]] });
  lane({ name: 'Tool Store', x0: -5, w: 5, F: 1, style: 'corr', roof: 'flatS', front: ['ggdgg'], paper: ['bare'], floor: ['lino'], bites: [{ i: 3.5, j: 2, r: 1, h: 0.3, k: 0.8 }], furniture: [['cylinders', 1.6, 2], ['barrel', 3.6, 2.6]] });
  lane({ name: 'Ingot Lane 9', x0: 6, w: 4, F: 2, style: 'soot', front: ['wdww', 'wwbw'], bites: [{ i: 3.4, j: 0.4, r: 0.8, h: 0.5, k: 0.75 }], furniture: [['bed', 2, 0.55, 1]] });
  lane({ name: 'Ingot Lane 11', x0: 15, w: 5, F: 2, style: 'union', front: ['wdwwb', 'wwbww'], bites: [{ i: 1, j: 1.5, r: 0.8, h: 0.9, k: 0.9 }] });
  lane({ name: 'Compressor House', x0: 36, w: 5, F: 2, style: 'plate', roof: 'flatS', front: ['pwdwp', 'pwbwp'], bites: [{ i: 4, j: 2, r: 0.9, h: 0.6, k: 0.8 }], furniture: [['cylinders', 1.2, 1.4], ['cylinders', 3.4, 1.4]] });
  lane({ name: 'Ingot Lane 21', x0: 47, w: 4, F: 2, style: 'soot', front: ['wdww', 'wwbw'], bites: [{ i: 0.5, j: 0, r: 0.5, h: 0.7, k: 0.8 }], furniture: [['wardrobe', 1.5, 0.7, 1]] });

  // ---- south of the works: sheds ----
  const south = (o) => B({ zFront: 30, d: 4, F: 1, paper: ['bare'], floor: ['lino'], roof: 'flatS', ...o });
  south({ name: 'Weighbridge', x0: -58, w: 5, style: 'works', front: ['pwdwp'], bites: [{ i: 1.5, j: 2.2, r: 0.9, h: 0.5, k: 0.5 }], furniture: [['desk', 2, 1.5], ['papers', 3, 2], ['clockrack', 1, 2.8]] });
  south({ name: 'Gas Shed', x0: -44, w: 3, style: 'corr', front: ['pdp'], bites: [{ i: 2.6, j: 1, r: 0.5, h: 0.5, k: 0.9 }], furniture: [['cylinders', 1, 1.5], ['barrel', 2, 2.4]] });
  south({ name: 'Mould Store', x0: 37, w: 4, style: 'corr', front: ['ggdg'], bites: [{ i: 0.5, j: 1, r: 1.2, h: 0.3, k: 0.7 }], furniture: [['moulds', 2, 1.2], ['moulds', 2, 2.6]] });
  south({ name: 'Slag Shed', x0: 47, w: 6, style: 'plate', front: ['gspgsp'], bites: [{ i: 4, j: 1, r: 1.4, h: 0.3, k: 0.7 }], furniture: [['slagpot', 1.5, 1.8], ['ingots', 4.2, 2.4]] });

  // ---- the pour yard ----
  prop('anchor', 0, 2.5);
  prop('ladle', -6.6, -4.4, { rot: 0.3 }); light(-5.2, -3.6, 4, MOLTEN, { i: 0.7, f: 0.5 }); decals.push({ t: 'spill', x: -4.8, z: -3, r: 1.8 });
  prop('ingots', 6.4, -4.6); prop('ingots', 8.4, -4.4, { variant: 1 }); prop('moulds', 11.6, -5.6);
  for (const [x, z] of [[-9.5, -4], [9.5, -1.4], [-9.5, 12.6], [9.5, 12.6]]) lamp(x, z, true, 5);
  prop('bench', -3.4, -5.6); prop('bin', 3.4, -5.4); prop('phonebox', -12, -5.2); prop('cylinders', 12.2, -1);
  prop('girders', -11.6, 1.2); prop('cylinders', 11.8, 3.6); prop('slagpot', 6.2, 6.6, { rot: 0.2 }); prop('ingots', -3.2, -2.8, { variant: 1 });
  for (const x of [-4, -2, 2, 4]) prop('bollard', x, 13.4);

  // ---- Furnace Road ----
  prop('forklift', -21.5, 8.2, { rot: 0.3 }); prop('girders', -18.8, 10.4);
  prop('van.ice', 26.2, 6.6, { rot: -0.2, burnt: 1 }); prop('car.burnt', 12.6, 8.4, { rot: 0.35, burnt: 1 }); prop('forklift', 43, 9.2, { rot: 2.7 }); prop('car.burnt', -43, 7, { rot: -0.3, burnt: 1 }); prop('slagpot', 56, 7.4, { rot: 0.05 });
  prop('hoist', -27.4, 4.4); prop('cylinders', 27, 12.6); prop('hoist', -35, 12.4);
  for (let x = -58; x <= 60; x += 14.5) if (Math.abs(x) > 13) lamp(x + 6, 3.9, R.chance(0.55));
  prop('moulds', -16, 3.6); prop('scrap', -46.5, 13.4, { variant: 1 });
  for (const x of [-52, -40, 40, 52]) { prop('gantry', x, 13.8); }

  // ---- yards behind the north row ----
  prop('skip', -12, -15.6); prop('bin', -11, -11); prop('barrel', 12, -12); prop('crate', 13.2, -9); prop('scrap', 13.1, -16.5); prop('ingots', 10.8, -17.4);
  for (const [a, b] of [[-28, -14], [14, 28], [-60, -36], [36, 60]]) for (let x = a + 1; x < b; x += 2) if (R.chance(0.6)) prop('fence', x, -16.5, { shape: { hx: 1, hy: 1, hz: 0.12 }, solid: true, stage: R.chance(0.3) ? 2 : 0 });
  for (const [x, z] of [[-21, -14], [21, -13.5], [-46, -14], [48, -14]]) prop(R.pick(['scrap', 'slagheap', 'girders']), x, z, { variant: R.int(0, 1) });
  prop('car.burnt', -20, -23.8, { rot: 3.1, burnt: 1 }); prop('forklift', 4, -23.5, { rot: 0.2 }); prop('van.ice', 40, -23.6, { burnt: 1 });
  for (let x = -54; x <= 58; x += 16) lamp(x, -20.8, R.chance(0.5));
  for (const [x0, z0, x1, z1] of [[-26, -19, -16, -11.5], [16, -19, 25, -12], [-57, -19, -40, -12], [39, -18, 58, -11], [-57, 15.8, -37, 18.8], [38, 15.8, 58, 18.8]])
    for (let n = 0; n < 4; n++) { const x = R.range(x0, x1), z = R.range(z0, z1); if (zone.breakables.every((b) => Math.abs(b.x - x) > 1.3 || Math.abs(b.z - z) > 1.2)) prop(R.pick(['tyre', 'crate', 'moulds', 'rubble.soot0', 'cylinders', 'scrap', 'boxes', 'rubble.corr1', 'barrel', 'ingots']), x, z); }

  // ---- the works: conveyors either side of a molten channel, heaps and a gantry ----
  for (const x of [-20, -9, 6, 17]) prop('conveyor', x, 17.6, { variant: (x & 1) });
  for (const x of [-17, -3, 12]) prop('conveyor', x, 27.6, { variant: 1 - (x & 1) });
  molten(-25, 25, 22.4);
  for (const x of [-12.6, 2.2, 14.6]) { prop('bridge', x, 22.4, { solid: false, hp: 1e9 }); }
  prop('slagheap', -22.4, 25.4); prop('slagheap', 22.6, 19.6, { variant: 1 }); prop('slagheap', 23.4, 26.4);
  prop('gantry', -6, 20); prop('gantry', -6, 25); prop('gantry', 8, 20); prop('gantry', 8, 25); prop('slagpot', -15.4, 24.6, { rot: 0.1 });
  prop('ladle', 19.6, 23.6, { rot: -0.5, variant: 1 }); light(19.4, 24.2, 3.5, MOLTEN, { i: 0.7, f: 0.6 });
  prop('ingots', -24.2, 16.2); prop('girders', 24, 16.6);

  // ---- side streets and the lower road ----
  prop('car.burnt', -31.2, -12, { rot: 1.5, burnt: 1 }); prop('forklift', 31, -10, { rot: 1.75 }); prop('scrap', 30, 24); prop('scrap', 32.2, 24.1, { variant: 1 }); prop('car.burnt', -30.6, 22, { rot: 1.4, burnt: 1 });
  prop('slagpot', 18, 35.6, { rot: -0.05 }); prop('car.burnt', -22, 35, { rot: 0.1, burnt: 1 }); prop('van.ice', -48, 36, { rot: 3, burnt: 1 }); prop('girders', 46, 31.6);
  for (let x = -56; x <= 58; x += 15) lamp(x, 31.4, (x & 1) === 0);
  for (let x = -62; x <= 62; x += 2) if (R.chance(0.7) && Math.abs(Math.abs(x) - 31) > 3) prop('fence', x, 41, { shape: { hx: 1, hy: 1, hz: 0.12 }, solid: true, stage: R.chance(0.25) ? 2 : 0 });
  for (let x = -60; x <= 60; x += 9) prop(R.pick(['slagheap', 'scrap', 'girders']), x + R.range(-2, 2), 44 + R.range(0, 2), { variant: R.int(0, 1) });

  const clear = (x, z, r) => zone.breakables.every((b) => !b.solid || b.y > 1 || Math.abs(b.x - x) > b.shape.hx + r || Math.abs(b.z - z) > b.shape.hz + r);
  const strips = [[-62, 11.6, 62, 13], [-62, 3, 62, 4.6], [-62, -21.5, 62, -20.4], [-62, 30.8, 62, 32.8], [-35.6, -18, -34, 28], [34, -18, 35.6, 28]];
  const litter = ['papers', 'clinker', 'boxes', 'rubble.soot1', 'rubble.works0', 'tyre', 'clinker', 'moulds', 'crate', 'rubble.corr2', 'clinker', 'cylinders'];
  for (let n = 0; n < 100; n++) {
    const s = R.pick(strips), x = R.range(s[0], s[2]), z = R.range(s[1], s[3]);
    if (Math.abs(x) < 12 && z > -8 && z < 14) continue;
    if (clear(x, z, 0.6)) prop(R.pick(litter), x, z, { solid: false });
  }
  for (let n = 0; n < 40; n++) decals.push({ t: 'soot', x: R.range(-62, 62), z: R.range(-42, 44), r: R.range(1, 3) });
  for (let n = 0; n < 30; n++) decals.push({ t: 'cinders', x: R.range(-62, 62), z: R.range(-42, 44), r: R.range(0.8, 2.2) });
  for (let n = 0; n < 10; n++) decals.push({ t: 'spill', x: R.range(-58, 58), z: R.pick([R.range(5.6, 10.8), R.range(-25, -22.5), R.range(34, 37.5)]), r: R.range(0.6, 1.3) });
  for (let n = 0; n < 50; n++) decals.push({ t: 'crack', x: R.range(-60, 60), z: R.range(-40, 40), r: R.range(1.5, 4) });
  for (const [x0, x1, z] of [[-64, 64, 8.1], [-64, 64, -23.75], [-64, 64, 35.6]]) decals.push({ t: 'rails', x0, x1, z });
  for (const b of zone.breakables) if (b.kind === 'slagheap') light(b.x, b.z + 0.6, 3, EMBER, { i: 0.4, f: 0.5 });
  for (let n = 0; n < 6; n++) { const x = R.range(-60, 60), z = R.pick([R.range(13, 14.6), R.range(-29, -27.8)]); if (clear(x, z, 0.3)) zone.fires.push({ x, y: 0, z, s: 0.5 }); }

  for (const [x, z] of [[10.3, 5.2], [-44.2, 4.2], [53.6, 3.6], [-4.4, -26.4], [49.2, 27.6], [-12.4, -12.2], [-24.6, 3.6]]) prop('canister', x, z, { explosive: 2.8, hp: 10 });
  for (const [x, z] of [[-15.2, 12.6], [20.6, 14.6]]) prop('fuel', x, z, { explosive: 4.4, hp: 16 });
}
