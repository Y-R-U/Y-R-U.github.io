import { buildBuilding } from '../building.js';

// Dimension 4, The Overgrowth. A suburb and its garden centre under roots and fungus. The burst palm house closes the
// square to the north; the south is a lawn gone to seed with a fairy ring in it.
export const meta = {
  id: 4, kit: 'overgrowth', name: 'The Overgrowth',
  size: { w: 144, d: 108 }, anchor: { x: 0, z: 2.5 }, edge: { a: 66, b: 50, n: 4.5 },
  radii: [9, 14, 20, 27, 36, 48, 95],
};

const SOLID = {
  lampV: [0.2, 0.2], bench: [0.85, 0.35], bin: [0.35, 0.3], root: [1.6, 0.45], fungus: [0.6, 0.4], sporepod: [0.4, 0.4], busstopV: [1.9, 0.4], potstack: [0.6, 0.4], barrow: [0.9, 0.45],
  hedge: [1, 0.45], mtree: [0.4, 0.4], compost: [0.7, 0.4], trellis: [1, 0.1], mower: [0.4, 0.4], seedrack: [0.7, 0.2], plantcart: [0.85, 0.4], gnome: [0.15, 0.15], planttable: [1.5, 0.5],
  'car.blue': [2.1, 0.95], 'car.red': [2.1, 0.95], 'car.burnt': [2.1, 0.95], bus: [5.4, 1.35], skip: [1.4, 0.7], crate: [0.5, 0.45], barrel: [0.35, 0.3], railing: [1, 0.1], fence: [1, 0.12],
  phonebox: [0.55, 0.45], postbox: [0.35, 0.3], anchor: [0.8, 0.65], bollard: [0.15, 0.15], canister: [0.28, 0.28], fuel: [0.75, 0.45], trolley: [0.45, 0.35],
};
const FLAM = new Set(['bench', 'hedge', 'mtree', 'compost', 'trellis', 'crate', 'boxes', 'papers', 'fence', 'planttable', 'seedrack', 'plantcart', 'root', 'fungus']);
const TOUGH = { root: 160, mtree: 120, busstopV: 80, bus: 220, 'car.red': 90, 'car.blue': 90, 'car.burnt': 60, anchor: 1e9, skip: 120, sporepod: 30 };
const SPORE = 'd8ff70', CAP = '70ffc8', AMBER = 'ffb848';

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
  const glow = (kind, x, z, o = {}) => { prop(kind, x, z, o); light(x, z + 0.3, kind === 'sporepod' ? 4.5 : 3.2, kind === 'sporepod' ? SPORE : o.variant ? 'c8ff70' : CAP, { i: kind === 'sporepod' ? 0.7 : 0.55, f: 0.25 }); };
  const B = (s) => buildBuilding(zone, s);

  rect('earth', -72, -54, 72, 54);
  rect('pave', -66, -30, 66, -20); rect('pave', -66, 2.5, 66, 15); rect('pave', -66, 30, 66, 41.25);
  rect('pave', -36.25, -54, -26.25, 54); rect('pave', 26.25, -54, 36.25, 54);
  rect('pave', -14, -7.5, 14, 2.5); rect('alley', -14, -20, -10, -7.5); rect('alley', 10, -20, 14, -7.5);
  road(-72, -25.625, 72, -21.875, 'x'); road(-72, 5, 72, 11.25, 'x'); road(-72, 33.125, 72, 38.125, 'x');
  road(-33.75, -54, -28.75, 54, 'z'); road(28.75, -54, 33.75, 54, 'z');
  rect('square', -13, -6.25, 13, 13.125);
  rect('lawn', -15, 16.25, 15, 28.75);
  for (const [x0, z0, x1, z1] of [[-26, -19, -16, -11.5], [16, -19, 25, -12], [-57, -19, -40, -12], [39, -18, 58, -11], [-27, 15.6, -16, 18.6], [-57, 15.8, -37, 18.8], [38, 15.8, 58, 18.8]]) rect('lawn', x0, z0, x1, z1);
  rect('gravel', 17, 15.6, 27, 28);
  decals.push({ t: 'bed', x0: -11, z0: -5, x1: -6, z1: -3.6 }, { t: 'bed', x0: 6, z0: -5, x1: 11, z1: -3.6 });

  // ---- the palm house closes the square ----
  B({ name: 'Palm House', x0: -10, zFront: -7.5, w: 10, d: 5, F: 2, style: 'glasshouse', roof: 'tilesG', crack: 0.4, hollow: 1, cornice: false,
    front: ['ggpdddpggp', 'pwwwwwwwwp'], paper: ['bare', 'bare'], floor: ['soil', 'soil'],
    bites: [{ i: 5.5, j: 2, r: 2.3, h: 0.8, k: 0.6 }, { i: 0.5, j: 0.5, r: 1, h: 0.5, k: 0.8 }], burnt: 0,
    furniture: [['mtree', 5.2, 2.4, 0, { variant: 1 }], ['bed2', 2, 3.6, 0], ['bed2', 7.6, 3.4, 0], ['planttable', 1.8, 1.2, 0], ['planttable', 8, 1.4, 0], ['sporepod', 3.6, 2.6, 0], ['fungus', 7, 2.2, 0, { variant: 1 }]],
    signs: [['sign.palm', 4.5, 1.06, { shape: { hx: 4, hy: 1.5, hz: 0.5 } }]] });
  light(0, -12, 7, SPORE, { i: 0.6, f: 0.2 }); light(-4, -14, 4, CAP, { i: 0.5, f: 0.3 }); light(0, -5.6, 6, AMBER, { i: 0.5, f: 0.15 });

  // ---- north side of the high street ----
  B({ name: 'Greenfingers', x0: -28, zFront: 2.5, w: 7, d: 5, F: 1, style: 'timber', front: ['sssgsdp'], roof: 'flatG', paper: ['bare'], floor: ['lino'],
    bites: [{ i: 2.2, j: 1.6, r: 1.5, h: 0.3, k: 0.9 }, { i: 5.5, j: 4.5, r: 0.6, h: 0.3, k: 1 }],
    furniture: [['planttable', 1, 1.2], ['planttable', 1.2, 2.6], ['seedrack', 3, 1.1], ['seedrack', 3, 3.1], ['potstack', 4.8, 1.5], ['compost', 5.6, 2.9], ['mower', 4.5, 3.6], ['checkout', 2.8, 0.1], ['plantcart', 1.3, 0.35]],
    signs: [['sign.greenf', 3, 1.0, { shape: { hx: 5, hy: 1.4, hz: 0.5 } }], ['awning.sage', 0, 0.6], ['awning.sage', 1, 0.6], ['awning.sage', 2, 0.6], ['awning.sage', 5, 0.6]] });
  light(-21, 0.5, 6, AMBER, { i: 0.5, f: 0.2 });
  B({ name: 'Petal & Thorn', x0: 14, zFront: 2.5, w: 4, d: 4, F: 2, style: 'sage', front: ['sdss', 'wwbw'], roof: 'tilesM', paper: ['floral', 'stripe'], floor: ['checkpink', 'boards'], crack: 0.2,
    bites: [{ i: 0, j: 2.2, r: 0.8, h: 1.1, k: 0.9 }, { i: 3.5, j: 0, r: 0.2, h: 1.3, k: 0.9 }], rooms: [{ s: 1, j: 1, from: 1, to: 3, paper: 'stripe' }],
    furniture: [['counter', 2.2, 0.5], ['planttable', 1.4, 1.8], ['potstack', 3.2, 2.6], ['bed', 2.2, 0.5, 1], ['sofa', 0.4, 2.6, 1]],
    signs: [['sign.petal', 1.5, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }], ['awning.sage', 0, 0.6], ['awning.sage', 2, 0.6], ['awning.sage', 3, 0.6]] });
  light(18, 3.2, 5.5, 'ffc8a0', { i: 0.55, f: 0.15 });
  B({ name: 'Bloom Chemist', x0: 22, zFront: 2.5, w: 3, d: 5, F: 2, style: 'chemist', front: ['sds', 'wbw'], roof: 'flatG', paper: ['tile', 'green'], floor: ['lino', 'boards'],
    bites: [{ i: 1.2, j: 3.2, r: 0.7, h: 0.6, k: 0.9 }], furniture: [['shelf.c', 0.2, 0.75], ['shelf.c', 2, 0.75], ['fungus', 1, 2.4], ['bath', 1, 2.6, 1], ['bookcase', 0.4, 3.6, 1]],
    signs: [['sign.bloom', 1, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }], ['sign.crossG', 2.42, 1.45]] });
  light(27, 3.4, 5.5, 'b8ff70', { i: 0.7, f: 0.45 });
  B({ name: 'Post Office', x0: -60, zFront: 2.5, w: 5, d: 5, F: 2, style: 'redbrick', front: ['pspsp', 'pwbwp'], roof: 'tilesM', paper: ['green', 'floral'], floor: ['marble', 'boards'],
    bites: [{ i: 4.4, j: 1, r: 0.7, h: 0.5, k: 0.8 }], furniture: [['counter', 2, 1], ['papers', 4, 0.2], ['desk', 3.4, 0.6, 1], ['compost', 1, 3]],
    signs: [['sign.post', 2, 1.0, { shape: { hx: 4, hy: 1, hz: 0.5 } }]] });
  B({ name: 'The Potting Shed', x0: -50, zFront: 2.5, w: 4, d: 4, F: 2, style: 'redbrick', front: ['sdsp', 'wwww'], roof: 'tilesM', paper: ['floral', 'floral'], floor: ['checkbw', 'boards'],
    bites: [{ i: 2.6, j: 1.6, r: 0.9, h: 1.05, k: 0.9 }], furniture: [['table', 1, 1.4], ['table', 2.6, 1.4], ['stool', 1.8, 0.6], ['counter', 1.4, 2.7], ['bed', 2.2, 1.4, 1]],
    signs: [['sign.tea', 1.5, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }], ['awning.sage', 0, 0.6], ['awning.sage', 2, 0.6]] });
  light(-46, 3, 4.5, AMBER, { i: 0.45, f: 0.25 });
  B({ name: 'Laburnum Villas', x0: -42, zFront: 2.5, w: 3, d: 4, F: 2, style: 'pebble', front: ['wdw', 'wbw'], roof: 'tilesM', paper: ['floral', 'stripe'], floor: ['boards', 'boards'], bites: [{ i: 0.2, j: 0.2, r: 0.4, h: 0.7, k: 0.7 }], furniture: [['sofa', 1.2, 1.8, 1]] });
  B({ name: 'Hawthorn Close', x0: 36, zFront: 2.5, w: 7, d: 4, F: 2, style: 'pebble', front: ['wdwwpwd', 'wwbwpww'], roof: 'tilesM', paper: ['floral', 'stripe'], floor: ['carpetblue', 'boards'],
    bites: [{ i: 0, j: 0, r: 1.4, h: 0.6, k: 0.62 }, { i: 5, j: 2.5, r: 0.5, h: 1.5, k: 1 }], rooms: [{ s: 1, j: 1, from: 1, to: 6, paper: 'floral' }],
    furniture: [['sofa', 1.7, 0.6, 1], ['tv', 2.7, 0.7, 1], ['bed', 3, 1.3, 1], ['wardrobe', 4, 1.5, 1], ['mtree', 5.5, 2.2]] });
  B({ name: 'Rowan House', x0: 50, zFront: 2.5, w: 5, d: 4, F: 2, style: 'redbrick', front: ['wdwwb', 'wwbww'], roof: 'tilesM', paper: ['green', 'floral'], floor: ['boards', 'boards'],
    bites: [{ i: 4.5, j: 1, r: 1, h: 0.4, k: 0.8 }], burnt: 0.1, furniture: [['table', 3, 1], ['bed', 3, 2, 1]] });
  B({ name: 'Number 6', x0: -20, zFront: 2.5, w: 3, d: 4, F: 2, style: 'sage', front: ['wdw', 'bwb'], roof: 'tilesM', paper: ['floral', 'stripe'], floor: ['boards'], bites: [{ i: 2.4, j: 1.4, r: 0.6, h: 1.1, k: 1 }], furniture: [['sofa', 1, 2.4, 1]] });

  // ---- Bramble Road, north row: semis with front gardens ----
  const lane = (o) => B({ zFront: -27.5, d: 4, roof: 'tilesM', paper: ['floral', 'stripe', 'floral'], floor: ['boards', 'boards', 'carpetblue'], ...o });
  lane({ name: 'Bramble 2', x0: -58, w: 4, F: 2, style: 'pebble', front: ['wdww', 'wwbw'], bites: [{ i: 3, j: 1, r: 0.6, h: 0.8, k: 0.8 }], furniture: [['bed', 1.6, 2, 1]] });
  lane({ name: 'Bramble 4', x0: -50, w: 3, F: 2, style: 'redbrick', front: ['wdw', 'wbw'], bites: [{ i: 1, j: 2.4, r: 0.5, h: 1.1, k: 1 }], furniture: [['sofa', 1, 2.4, 1]] });
  lane({ name: 'Potting sheds', x0: -44, w: 3, F: 1, style: 'timber', roof: 'flatG', front: ['gdg'], bites: [{ i: 2, j: 1, r: 0.9, h: 0.2, k: 0.6 }], furniture: [['potstack', 1, 2], ['mower', 2, 2.6]] });
  lane({ name: 'Bramble 10', x0: -26, w: 5, F: 2, style: 'pebble', front: ['wdwwd', 'wwwbw'], bites: [{ i: 4.6, j: 1, r: 0.6, h: 0.7, k: 0.75 }], rooms: [{ s: 1, j: 1, from: 2, to: 4, paper: 'stripe' }], furniture: [['desk', 3.4, 0.6, 1]] });
  lane({ name: 'Bramble 14', x0: -16, w: 5, F: 2, style: 'sage', front: ['wdwwd', 'wwwbw'], bites: [{ i: 0.4, j: 0, r: 0.5, h: 0.6, k: 0.8 }, { i: 3, j: 2.5, r: 0.5, h: 1.05, k: 1 }], furniture: [['bed', 1.2, 0.5, 1], ['sofa', 3, 2.4, 1]] });
  lane({ name: 'Glasshouses', x0: -5, w: 5, F: 1, style: 'glasshouse', roof: 'tilesG', cornice: false, front: ['ppdpp'], paper: ['bare'], floor: ['soil'], bites: [{ i: 3.5, j: 2, r: 1, h: 0.3, k: 0.8 }], furniture: [['bed2', 1.6, 2], ['planttable', 3.4, 1.2]] });
  lane({ name: 'Bramble 20', x0: 6, w: 4, F: 2, style: 'redbrick', front: ['wdww', 'wwww'], bites: [{ i: 3.4, j: 0.4, r: 0.8, h: 0.5, k: 0.75 }], furniture: [['bed', 2, 0.55, 1]] });
  lane({ name: 'Bramble 22', x0: 15, w: 5, F: 2, style: 'pebble', front: ['wdwwb', 'wwbww'], bites: [{ i: 1, j: 1.5, r: 0.8, h: 0.9, k: 0.9 }] });
  lane({ name: 'Scout Hut', x0: 36, w: 5, F: 1, style: 'timber', roof: 'flatG', front: ['pwdwp'], bites: [{ i: 4, j: 2, r: 0.9, h: 0.3, k: 0.8 }], furniture: [['table', 2, 2], ['crate', 1, 3]] });
  lane({ name: 'Bramble 30', x0: 47, w: 4, F: 2, style: 'sage', front: ['wdww', 'wwbw'], bites: [{ i: 0.5, j: 0, r: 0.5, h: 0.7, k: 0.8 }], furniture: [['wardrobe', 1.5, 0.7, 1]] });
  for (let x = -57; x < 58; x += 4.5) if (R.chance(0.55)) prop('hedge', x, -30.6, { variant: R.chance(0.5) ? 1 : 0, stage: R.chance(0.2) ? 2 : 0 });

  // ---- south row: low, opened up ----
  const south = (o) => B({ zFront: 30, d: 4, F: 1, paper: ['bare'], floor: ['boards'], roof: 'flatG', ...o });
  B({ name: 'St Fiacre', x0: -58, zFront: 30, w: 6, d: 4, F: 1, style: 'redbrick', roof: 'none', cornice: false, front: ['pwddwp'], paper: ['bare'], floor: ['marble'],
    bites: [{ i: 1.5, j: 2.2, r: 0.9, h: 0.5, k: 0.5 }, { i: 5, j: 0, r: 0.4, h: 0.7, k: 0.8 }], furniture: [['pew', 1.2, 1.2], ['pew', 3.6, 1.2], ['mtree', 2.4, 2.4], ['fungus', 4.2, 2.8], ['altar', 2.5, 3.2]] });
  south({ name: 'Seed Store', x0: -44, w: 3, style: 'timber', front: ['gdg'], bites: [{ i: 2.6, j: 1, r: 0.5, h: 0.5, k: 0.9 }], furniture: [['compost', 1, 1.5], ['seedrack', 2, 2.4]] });
  south({ name: 'Glasshouse B', x0: -26, w: 4, style: 'glasshouse', roof: 'tilesG', cornice: false, front: ['ppdp'], floor: ['soil'], bites: [{ i: 1, j: 2, r: 1.3, h: 0.4, k: 0.8 }], furniture: [['bed2', 2, 2], ['sporepod', 3.2, 1.2]] });
  south({ name: 'Glasshouse C', x0: 17, w: 4, style: 'glasshouse', roof: 'tilesG', cornice: false, front: ['pdpp'], floor: ['soil'], bites: [{ i: 2.4, j: 1.8, r: 1.2, h: 0.3, k: 0.8 }], furniture: [['bed2', 2, 2.2], ['planttable', 2, 1]] });
  south({ name: 'Tool Hire', x0: 37, w: 4, style: 'pebble', front: ['sdsw'], bites: [{ i: 0.5, j: 1, r: 1.2, h: 0.3, k: 0.7 }], furniture: [['mower', 2, 1.2], ['barrow', 2, 2.6]] });
  south({ name: 'Depot', x0: 47, w: 6, style: 'timber', front: ['gspgsp'], floor: ['lino'], bites: [{ i: 4, j: 1, r: 1.4, h: 0.3, k: 0.7 }], furniture: [['compost', 1, 2], ['compost', 1.5, 2.6], ['crate', 3, 2.4], ['barrel', 4, 2.4]] });

  // ---- the square ----
  prop('anchor', 0, 2.5);
  for (const [x, z] of [[-9.5, -4], [9.5, -4], [-9.5, 11.4], [9.5, 11.4]]) { prop('lampV', x, z, { variant: z > 0 && x > 0 ? 1 : 0 }); if (!(z > 0 && x > 0)) light(x, z + 0.4, 5.5, AMBER, { i: 0.7, f: 0.1 }); }
  prop('bench', -6, -4.2); prop('bench', 6, -4.2); prop('bench', -5, 11.6); prop('hedge', -11.6, 1); prop('hedge', 11.6, 1, { variant: 1 }); prop('hedge', -11.6, 5);
  prop('bin', -7.4, -4.1); prop('phonebox', -12, -5.2); prop('postbox', 12.4, -4.6); prop('plantcart', 8.4, 5.2); prop('gnome', 6.2, 6.4); prop('potstack', -3.2, -3);
  glow('fungus', -8.4, -2.2); glow('fungus', 9.6, 7.6, { variant: 1 }); glow('sporepod', -11.4, 9.4);
  for (const x of [-4, -2, 2, 4]) prop('bollard', x, 12.6);
  decals.push({ t: 'roots', x: -12, z: -1, r: 9, w: 3, a: 0.4 }, { t: 'roots', x: 12, z: 10, r: 8, w: 2, a: 3.3 }, { t: 'moss', x: -6, z: 8, r: 3 }, { t: 'moss', x: 7, z: -2, r: 2.4 });

  // ---- high street: roots up through the tarmac ----
  prop('bus', -21.5, 8.6, { rot: 0.07, burnt: 0.4 }); prop('busstopV', -6, 13.6); prop('busstopV', 44, 13.6, { rot: 0.06 });
  prop('car.blue', 26.2, 6.6, { rot: -0.2 }); prop('car.burnt', 12.6, 8.2, { rot: 0.35, burnt: 1 }); prop('car.red', 43, 9.2, { rot: 0.12 }); prop('car.burnt', -43, 7, { rot: -0.3, burnt: 1 }); prop('car.blue', 56, 7, { rot: 2.9 });
  for (const [x, z, v, r] of [[4, 8.2, 1, 0.1], [-36, 8, 0, -0.2], [36.6, 7.4, 1, 0.3], [-52, 9, 0, 0.1], [19, 9.4, 0, -0.15]]) { prop('root', x, z, { variant: v, rot: r }); decals.push({ t: 'roots', x: x - 4, z: z - 0.2, r: 9, w: 3, a: r }); }
  for (let x = -58; x <= 60; x += 14.5) if (Math.abs(x) > 13) { const dead = R.chance(0.45); prop('lampV', x + 6, 3.9, { variant: dead ? 1 : 0 }); if (!dead) light(x + 6, 4.6, 5.5, AMBER, { i: 0.6, f: 0.15 }); }
  for (const [x, z] of [[-25, 4], [24.6, 12.4], [-46.5, 12.6], [50, 4.2], [-15.6, 12.4]]) glow('fungus', x, z, { variant: (x > 0) | 0 });
  for (const [x, z] of [[33.6, 3.8], [-37, 13.2], [8, 12.8]]) glow('sporepod', x, z);
  prop('barrow', -16, 3.5); prop('potstack', 22.4, 3.4); prop('compost', -28.6, 12.6); prop('plantcart', -24.6, 3.8, { rot: 1.2 }); prop('mower', 21.6, 3.2); prop('trolley', -17, 12.3, { rot: -0.3 });
  prop('hedge', -45, 4); prop('hedge', -48, 4, { variant: 1 }); prop('gnome', -44, 4.6); prop('seedrack', -26, 4.2);

  // ---- yards, back gardens ----
  prop('skip', -12, -15.6); prop('bin', -11, -11); prop('compost', 12, -12); prop('potstack', 13.2, -9); prop('barrow', 13.1, -16.5); prop('crate', 10.8, -17);
  for (const [a, b] of [[-28, -14], [14, 28], [-60, -36], [36, 60]]) for (let x = a + 1; x < b; x += 2) if (R.chance(0.6)) prop('fence', x, -16.5, { stage: R.chance(0.3) ? 2 : 0 });
  for (const [x, z] of [[-24, -13.5], [-17, -18.5], [18, -18], [25, -14], [-52, -18.4], [42, -13], [55, -18.6], [-40, -13]]) prop('mtree', x, z, { variant: R.int(0, 1) });
  for (const [x, z] of [[-21, -14], [21, -13.5], [-46, -14], [48, -14]]) prop('trellis', x, z);
  prop('car.blue', -20, -23.8, { rot: 3.1 }); prop('car.burnt', 4, -23.5, { rot: 0.2, burnt: 1 }); prop('car.red', 40, -23.6);
  for (let x = -54; x <= 58; x += 16) { prop('lampV', x, -20.8, { variant: x % 3 ? 1 : 0 }); if (x % 3 === 0) light(x, -20.2, 5, AMBER, { i: 0.55, f: 0.3 }); }
  for (const [x0, z0, x1, z1] of [[-26, -19, -17, -11.5], [16, -19, 24, -12], [-57, -19, -40, -12], [39, -18, 58, -11], [-27, 15.6, -16, 18.6], [-57, 15.8, -37, 18.8], [38, 15.8, 58, 18.8]])
    for (let n = 0; n < 4; n++) { const x = R.range(x0, x1), z = R.range(z0, z1); if (zone.breakables.every((b) => Math.abs(b.x - x) > 1.3 || Math.abs(b.z - z) > 1.2)) prop(R.pick(['potstack', 'tyre', 'compost', 'gnome', 'rubble.pebble0', 'mower', 'barrow', 'hedge', 'fungus', 'trellis', 'rubble.redbrick1', 'armchair']), x, z); }

  // ---- the lawn, the fairy ring ----
  prop('statue', 0, 22.2); light(0, 23, 4.5, AMBER, { i: 0.4 });
  for (const [x, z] of [[-11, 18], [-6, 26.5], [11.5, 19], [7, 27], [-11.5, 26], [12, 26]]) prop('mtree', x, z, { variant: (x > 0) | 0 });
  decals.push({ t: 'ring', x: -5, z: 21.5, r: 2.6 }, { t: 'ring', x: 6, z: 23, r: 1.6 });
  for (const [x, z] of [[-5, 19.4], [-2.6, 21.5], [-7.4, 21.6], [-5, 23.6]]) glow('fungus', x, z, { variant: 0 });
  glow('sporepod', 8.6, 21); prop('bench', -3.6, 17.2); prop('bench', 3.6, 17.2); prop('gnome', -5, 21.5);
  for (let x = -13; x <= 13; x += 2) if (Math.abs(x) > 2) prop('hedge', x, 15.9, { variant: (x & 2) >> 1, stage: R.chance(0.15) ? 2 : 0, shape: { hx: 1, hy: 1, hz: 0.4 } });
  // Garden centre yard, south-east.
  for (const [x, z] of [[19, 18], [19, 21], [19, 24], [24, 18], [24, 21.5]]) prop('planttable', x, z);
  prop('seedrack', 22, 26.6); prop('potstack', 25.6, 25.6); prop('compost', 18, 26.8);

  // ---- side streets and the lower road ----
  prop('car.blue', -31.2, -12, { rot: 1.5 }); prop('car.burnt', 31, -10, { rot: 1.75, burnt: 1 }); prop('root', 30.6, 24, { rot: 1.5, variant: 1 }); prop('car.red', -30.6, 22, { rot: 1.4 });
  prop('bus', 18, 35.6, { rot: -0.05 }); prop('car.red', -22, 35, { rot: 0.1 }); prop('car.burnt', -48, 36, { rot: 3, burnt: 1 }); prop('root', 46, 35.8, { variant: 1 });
  for (const [x, z, a] of [[-31, -10, 1.6], [31, 20, 1.5], [-31, 26, 1.7], [-40, 35, 0], [10, 35.6, 0.1]]) decals.push({ t: 'roots', x, z, r: 10, w: 3, a });
  for (let x = -56; x <= 58; x += 15) prop('lampV', x, 31.4, { variant: (x & 1) });
  for (let x = -62; x <= 62; x += 2) if (R.chance(0.6) && Math.abs(Math.abs(x) - 31) > 3) prop('railing', x, 41, { shape: { hx: 1, hy: 1, hz: 0.1 }, solid: true, stage: R.chance(0.3) ? 2 : 0 });
  for (let x = -60; x <= 60; x += 9) prop(R.chance(0.45) ? 'mtree' : 'hedge', x + R.range(-2, 2), 43 + R.range(0, 2), { variant: R.int(0, 1) });

  const clear = (x, z, r) => zone.breakables.every((b) => !b.solid || b.y > 1 || Math.abs(b.x - x) > b.shape.hx + r || Math.abs(b.z - z) > b.shape.hz + r);
  const strips = [[-62, 11.6, 62, 13], [-62, 3, 62, 4.6], [-62, -21.5, 62, -20.4], [-62, 30.8, 62, 32.8], [-35.6, -18, -34, 28], [34, -18, 35.6, 28]];
  const litter = ['papers', 'potstack', 'boxes', 'rubble.redbrick1', 'rubble.pebble0', 'tyre', 'compost', 'gnome', 'crate', 'rubble.glasshouse2', 'fungus', 'boxes'];
  for (let n = 0; n < 100; n++) {
    const s = R.pick(strips), x = R.range(s[0], s[2]), z = R.range(s[1], s[3]);
    if (Math.abs(x) < 12 && z > -8 && z < 14) continue;
    if (clear(x, z, 0.6)) prop(R.pick(litter), x, z, { solid: false });
  }
  for (let n = 0; n < 40; n++) decals.push({ t: 'moss', x: R.range(-62, 62), z: R.range(-42, 44), r: R.range(0.8, 2.6) });
  for (let n = 0; n < 34; n++) decals.push({ t: 'leaves', x: R.range(-62, 62), z: R.range(-42, 44), r: R.range(0.8, 2.4) });
  for (let n = 0; n < 20; n++) decals.push({ t: 'spores', x: R.range(-62, 62), z: R.range(-42, 44), r: R.range(0.8, 2) });
  for (let n = 0; n < 14; n++) decals.push({ t: 'puddle', x: R.range(-60, 60), z: R.pick([R.range(4, 12), R.range(-26, -20), R.range(32, 39)]), r: R.range(0.7, 1.6) });
  for (let n = 0; n < 50; n++) decals.push({ t: 'crack', x: R.range(-60, 60), z: R.range(-40, 40), r: R.range(1.5, 4) });
  for (let n = 0; n < 10; n++) decals.push({ t: 'roots', x: R.range(-60, 60), z: R.pick([R.range(5.6, 10.8), R.range(-25, -22.5), R.range(34, 37.5)]), r: R.range(4, 8), w: 2 });

  for (const [x, z] of [[10.3, 5.7], [-44.2, 4.6], [53.6, 3.6], [-4.4, -26.4], [49.2, 27.6], [-12.4, -12.2], [24.6, 3.5]]) prop('canister', x, z, { explosive: 2.8, hp: 10 });
  for (const [x, z] of [[-15.2, 9.9], [-27.4, 7.2]]) prop('fuel', x, z, { explosive: 4.4, hp: 16 });
}
