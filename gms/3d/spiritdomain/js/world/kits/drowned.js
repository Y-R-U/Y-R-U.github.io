import { buildBuilding } from '../building.js';

// Dimension 2, the Drowned Quarter. The same street plan as Ashfall Row (so reach and the domain rings match), under a
// flood: the roads are canals, the memorial garden is a harbour basin, the cinema is the boarded public baths.
export const meta = {
  id: 2, kit: 'drowned', name: 'The Drowned Quarter',
  size: { w: 144, d: 108 }, anchor: { x: 0, z: 2.5 }, edge: { a: 66, b: 50, n: 4.5 },
  radii: [9, 14, 20, 27, 36, 48, 95],
};

const SOLID = {
  lampD: [0.2, 0.2], bench: [0.85, 0.35], bin: [0.35, 0.3], 'car.sunk': [2.1, 0.95], 'van.sunk': [2.4, 1.0], shelter: [1.9, 0.4], mooring: [0.3, 0.25], buoy: [0.35, 0.35],
  rowboat: [2, 0.6], lifering: [0.15, 0.15], pots: [0.8, 0.5], fishcrates: [0.8, 0.5], roadsign: [0.15, 0.15], nets: [1.6, 0.15], tidepost: [0.4, 0.15], neonpole: [0.15, 0.15],
  crane: [0.5, 0.5], sandbags: [1, 0.4], skip: [1.4, 0.7], crate: [0.5, 0.45], barrel: [0.35, 0.3], railing: [1, 0.1], phonebox: [0.55, 0.45], anchor: [0.8, 0.65], bollard: [0.15, 0.15], canister: [0.28, 0.28], fuel: [0.75, 0.45],
};
const FLAM = new Set(['bench', 'crate', 'pots', 'nets', 'boxes', 'papers', 'rowboat', 'fishcrates', 'weedheap']);
const TOUGH = { 'car.sunk': 90, 'van.sunk': 110, shelter: 60, anchor: 1e9, crane: 300, mooring: 140, skip: 120 };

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
  const B = (s) => buildBuilding(zone, s);

  // ---- ground ----
  rect('silt', -72, -54, 72, 54);
  rect('pave', -66, -30, 66, -20); rect('pave', -66, 2.5, 66, 15); rect('pave', -66, 30, 66, 41.25);
  rect('pave', -36.25, -54, -26.25, 54); rect('pave', 26.25, -54, 36.25, 54);
  rect('pave', -14, -7.5, 14, 2.5); rect('alley', -14, -20, -10, -7.5); rect('alley', 10, -20, 14, -7.5);
  road(-72, -25.625, 72, -21.875, 'x'); road(-72, 5, 72, 11.25, 'x'); road(-72, 33.125, 72, 38.125, 'x');
  road(-33.75, -54, -28.75, 54, 'z'); road(28.75, -54, 33.75, 54, 'z');
  rect('square', -13, -6.25, 13, 4.4); rect('square', -13, 12, 13, 13.6);
  rect('quay', -26.5, 15, 26.5, 16.5); rect('quay', -26.5, 28.5, 26.5, 30); rect('quay', -26.5, 15, -25, 30); rect('quay', 25, 15, 26.5, 30);
  rect('water', -25, 16.5, 25, 28.5);
  for (const [x0, z0, x1, z1] of [[-26, -19, -16, -11.5], [16, -19, 25, -12], [-57, -19, -40, -12], [39, -18, 58, -11], [-27, 15.6, -16, 18.6], [-57, 15.8, -37, 18.8], [38, 15.8, 58, 18.8]]) rect('yard', x0, z0, x1, z1);
  decals.push({ t: 'rose', x: 0, z: -1.2, r: 4.2 });

  // ---- the public baths close the square to the north ----
  B({ name: 'Public Baths', x0: -10, zFront: -7.5, w: 10, d: 5, F: 3, style: 'baths', roof: 'flatW', crack: 0.3, hollow: 1,
    front: ['pbbbdddbbp', 'pwbwppwbwp', 'pwwbppbwwp'], paper: ['mould', 'tile', 'tile'], floor: ['marble', 'marble', 'marble'],
    bites: [{ i: 0.5, j: 0.5, r: 1.2, h: 0.6, k: 0.8 }, { i: 7.6, j: 3.2, r: 2.2, h: 2.2, k: 1.1 }], burnt: 0.04,
    furniture: [['diveboard', 4.5, 2.2, 0], ['lockers', 1, 0.6, 0], ['lockers', 8, 0.6, 0], ['lockers', 1.6, 3.6, 0]],
    signs: [['sign.baths', 4.5, 2.05, { shape: { hx: 4, hy: 1.5, hz: 0.5 } }], ['sign.open', 2.4, 0.86]] });
  rect('pool', -7.5, -18.5, 7.5, -11);
  light(0, -5.6, 7, '7cf0d8', { i: 0.55, f: 0.15 }); light(-5.4, -6.5, 3.5, 'ff5c70', { i: 0.6, f: 0.6 });

  // ---- north side of the flooded high street ----
  B({ name: 'Lucky Anchor', x0: -28, zFront: 2.5, w: 4, d: 4, F: 2, style: 'slate', front: ['sdss', 'wwbw'], roof: 'flatW', paper: ['green', 'mould'], floor: ['carpet', 'boards'],
    bites: [{ i: 3.3, j: 2.2, r: 0.9, h: 1, k: 0.9 }], furniture: [['counter', 1.6, 1.5], ['tv', 0.5, 2.6], ['stool', 2.6, 1]],
    signs: [['sign.bet', 1.5, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  light(-24, 3.2, 4.5, 'ffc060', { i: 0.4, f: 0.3 });
  B({ name: 'Number 4', x0: -20, zFront: 2.5, w: 3, d: 4, F: 2, style: 'algae', front: ['wdb', 'bwb'], roof: 'tilesW', paper: ['mould', 'floral'], floor: ['boards'],
    bites: [{ i: 0, j: 1.4, r: 0.6, h: 1.1, k: 1 }], furniture: [['sofa', 1, 2.4, 1]] });
  B({ name: 'Suds & Tides', x0: 14, zFront: 2.5, w: 4, d: 4, F: 2, style: 'laund', front: ['ssds', 'wwbw'], roof: 'flatW', paper: ['tile', 'mould'], floor: ['checkteal', 'boards'], crack: 0.25,
    bites: [{ i: 0, j: 2.4, r: 0.8, h: 1.05, k: 0.9 }], rooms: [{ s: 0, j: 2, from: 0, to: 3, paper: 'tile' }],
    furniture: [['washer', 0.4, 1.6], ['washer', 0.9, 1.6], ['washer', 1.4, 1.6], ['washer', 1.9, 1.6], ['washer', 2.4, 1.6], ['washer', 2.9, 1.6], ['bed', 2.2, 0.5, 1]],
    signs: [['sign.suds', 1.5, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  light(18, 3.4, 5.5, '8cffe0', { i: 0.6, f: 0.5 });
  B({ name: 'Hake & Daughter', x0: 22, zFront: 2.5, w: 3, d: 5, F: 2, style: 'pier', front: ['sds', 'wbw'], roof: 'tilesW', paper: ['tile', 'mould'], floor: ['checkteal', 'boards'],
    bites: [{ i: 2.4, j: 3.2, r: 0.8, h: 0.7, k: 0.9 }], furniture: [['fishslab', 1, 0.7], ['freezer', 2, 3], ['shelf.b', 0.4, 3.4]],
    signs: [['sign.fish', 1, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  prop('neonpole', 27.4, 3.3); light(27.4, 3.6, 5, 'ff70c0', { i: 0.65, f: 0.7 }); light(26.6, 3.4, 4, '5cffe0', { i: 0.5, f: 0.4 });
  prop('fishcrates', 23, 3.9); prop('pots', 25.6, 4.2);

  B({ name: 'Harbour Savings', x0: -60, zFront: 2.5, w: 5, d: 5, F: 2, style: 'slate', front: ['pspsp', 'pwbwp'], roof: 'flatW', paper: ['mould', 'mould'], floor: ['marble', 'boards'],
    bites: [{ i: 4.4, j: 1, r: 0.8, h: 0.5, k: 0.8 }], furniture: [['vault', 3.4, 1.2], ['desk', 3.4, 0.6, 1], ['papers', 4, 0.2], ['counter', 2, 1]] });
  B({ name: 'Brine Chandlery', x0: -50, zFront: 2.5, w: 4, d: 4, F: 2, style: 'pier', front: ['sdsp', 'wwbw'], roof: 'tilesW', paper: ['bare', 'mould'], floor: ['boards', 'boards'],
    bites: [{ i: 2.6, j: 1.6, r: 0.9, h: 1.05, k: 0.9 }], furniture: [['pots', 1, 1.4], ['crate', 2.6, 2.2], ['bookcase', 3, 1.8, 1]],
    signs: [['sign.chand', 1.5, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  B({ name: 'The Drowned Man', x0: -42, zFront: 2.5, w: 4, d: 4, F: 2, style: 'algae', front: ['sdsp', 'wwww'], roof: 'tilesW', paper: ['green', 'mould'], floor: ['boards', 'boards'],
    bites: [{ i: 0.2, j: 0.2, r: 0.5, h: 0.7, k: 0.7 }], burnt: 0.1, furniture: [['counter', 1.5, 1], ['table', 3, 1.5], ['stool', 2, 0.6], ['bed', 2, 2, 1]],
    signs: [['sign.dman', 1.5, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  light(-40, 3.2, 4.5, 'ffc060', { i: 0.45, f: 0.25 });
  B({ name: 'Quayside Terrace', x0: 36, zFront: 2.5, w: 7, d: 4, F: 3, style: 'algae', front: ['wdwbpwd', 'wwbwpww', 'bwwwpbw'], roof: 'tilesW', paper: ['mould', 'floral', 'mould'], floor: ['boards', 'boards', 'carpetblue'],
    bites: [{ i: 0, j: 0, r: 1.4, h: 0.6, k: 0.62 }, { i: 5, j: 2.5, r: 0.6, h: 2.1, k: 1 }],
    rooms: [{ s: 1, j: 1, from: 1, to: 6, paper: 'mould' }, { s: 2, j: 2, from: 2, to: 6, paper: 'stripe' }],
    furniture: [['sofa', 1.7, 0.6, 1], ['tv', 2.7, 0.7, 1], ['bed', 3, 1.3, 2], ['wardrobe', 4, 1.5, 2], ['bath', 5, 2.8, 2], ['bed', 1.5, 2.5, 1]] });
  B({ name: 'Pilot House', x0: 50, zFront: 2.5, w: 5, d: 4, F: 2, style: 'slate', front: ['wdwwb', 'wwbww'], roof: 'tilesW', paper: ['mould', 'floral'], floor: ['boards', 'boards'],
    bites: [{ i: 4.5, j: 1, r: 1, h: 0.4, k: 0.8 }], furniture: [['table', 3, 1], ['bed', 3, 2, 1]] });

  // ---- Weir Lane, north row ----
  const lane = (o) => B({ zFront: -27.5, d: 4, roof: 'tilesW', paper: ['mould', 'floral', 'mould'], floor: ['boards', 'boards', 'boards'], ...o });
  lane({ name: 'Weir Lane 1', x0: -58, w: 4, F: 2, style: 'algae', front: ['wdww', 'wwbw'], bites: [{ i: 3, j: 1, r: 0.6, h: 0.8, k: 0.8 }], furniture: [['bed', 1.6, 2, 1]] });
  lane({ name: 'Weir Lane 3', x0: -50, w: 3, F: 2, style: 'pier', front: ['wdw', 'bwb'], bites: [{ i: 1, j: 2.4, r: 0.5, h: 1.1, k: 1 }], furniture: [['sofa', 1, 2.4, 1]] });
  lane({ name: 'Weir Lane 5', x0: -44, w: 3, F: 1, style: 'slate', front: ['wdw'], bites: [{ i: 2, j: 1, r: 0.9, h: 0.2, k: 0.6 }] });
  lane({ name: 'Net Loft', x0: -26, w: 5, F: 3, style: 'pier', roof: 'flatW', front: ['gdggp', 'wwbww', 'wbwww'], bites: [{ i: 4.6, j: 1, r: 0.6, h: 0.7, k: 0.75 }], rooms: [{ s: 1, j: 1, from: 2, to: 4, paper: 'mould' }], furniture: [['nets', 1.5, 1.2], ['pots', 3.2, 2.4], ['desk', 3.4, 0.6, 1]] });
  lane({ name: 'Weir Flats', x0: -16, w: 5, F: 2, style: 'algae', roof: 'flatW', front: ['wdwwd', 'wwwbw'], bites: [{ i: 0.4, j: 0, r: 0.5, h: 0.6, k: 0.8 }, { i: 3, j: 2.5, r: 0.5, h: 1.05, k: 1 }], furniture: [['bed', 1.2, 0.5, 1], ['sofa', 3, 2.4, 1]] });
  lane({ name: 'Boathouse', x0: -5, w: 5, F: 1, style: 'rust', roof: 'flatW', front: ['ggdgg'], paper: ['bare'], floor: ['lino'], bites: [{ i: 3.5, j: 2, r: 1, h: 0.3, k: 0.8 }], furniture: [['rowboat', 1.6, 2], ['barrel', 3.6, 2.6]] });
  lane({ name: 'Weir Lane 9', x0: 6, w: 4, F: 2, style: 'slate', front: ['wdww', 'wwbw'], bites: [{ i: 3.4, j: 0.4, r: 0.8, h: 0.5, k: 0.75 }], furniture: [['bed', 2, 0.55, 1]] });
  lane({ name: 'Weir Lane 11', x0: 15, w: 5, F: 2, style: 'algae', front: ['wdwwb', 'wwbww'], bites: [{ i: 1, j: 1.5, r: 0.8, h: 0.9, k: 0.9 }] });
  lane({ name: 'Seamens Mission', x0: 36, w: 5, F: 2, style: 'baths', roof: 'flatW', front: ['pwdwp', 'pwbwp'], bites: [{ i: 4, j: 2, r: 0.9, h: 0.6, k: 0.8 }], furniture: [['pew', 1.2, 1.4], ['pew', 3.4, 1.4]] });
  lane({ name: 'Weir Lane 21', x0: 47, w: 4, F: 2, style: 'pier', front: ['wdww', 'wwbw'], bites: [{ i: 0.5, j: 0, r: 0.5, h: 0.7, k: 0.8 }], furniture: [['wardrobe', 1.5, 0.7, 1]] });

  // ---- south quay: low sheds that never hide the street ----
  const south = (o) => B({ zFront: 30, d: 4, F: 1, paper: ['bare'], floor: ['boards'], roof: 'flatW', ...o });
  south({ name: 'Harbour Office', x0: -58, w: 5, style: 'slate', front: ['pwdwp'], floor: ['lino'], bites: [{ i: 1.5, j: 2.2, r: 0.9, h: 0.5, k: 0.5 }], furniture: [['desk', 2, 1.5], ['papers', 3, 2], ['bookcase', 1, 2.8]] });
  south({ name: 'Ice House', x0: -44, w: 3, style: 'baths', front: ['pdp'], bites: [{ i: 2.6, j: 1, r: 0.5, h: 0.5, k: 0.9 }], furniture: [['freezer', 1, 1.5], ['fishcrates', 2, 2.4]] });
  south({ name: 'Boat Shed', x0: -26, w: 5, style: 'rust', front: ['gdggg'], floor: ['lino'], bites: [{ i: 1, j: 2, r: 1.3, h: 0.4, k: 0.8 }], furniture: [['rowboat', 2.5, 1.8], ['pots', 4, 2.6]] });
  south({ name: 'Net Store', x0: 17, w: 4, style: 'pier', front: ['sdsp'], bites: [{ i: 2.4, j: 1.8, r: 1.2, h: 0.3, k: 0.8 }], furniture: [['nets', 1.5, 2.4], ['crate', 3, 1]] });
  south({ name: 'Slipway Shed', x0: 37, w: 4, style: 'rust', front: ['ggdg'], bites: [{ i: 0.5, j: 1, r: 1.2, h: 0.3, k: 0.7 }], furniture: [['barrel', 2, 1.2], ['crate', 2, 2.6]] });
  south({ name: 'Fish Market', x0: 47, w: 6, style: 'laund', front: ['gspgsp'], floor: ['checkteal'], bites: [{ i: 4, j: 1, r: 1.4, h: 0.3, k: 0.7 }], furniture: [['fishslab', 1.5, 1.5], ['fishslab', 1.5, 2.8], ['fishcrates', 4.2, 2.4]] });

  // ---- pump square ----
  prop('anchor', 0, 2.5);
  for (const [x, z] of [[-9.5, -4], [9.5, -4], [-9.5, 12.6], [9.5, 12.6]]) { prop('lampD', x, z, { variant: 0 }); light(x, z + 0.4, 5.5, '8cf0d8', { i: 0.75, f: 0.1 }); }
  prop('bench', -6, -4.2); prop('bench', 6, -4.2); prop('bin', -7.4, -4.1); prop('phonebox', -12, -5.2); prop('tidepost', 12.2, -4.8);
  prop('sandbags', -11.8, 1); prop('sandbags', 11.8, 1); prop('sandbags', -11.6, 4); prop('weedheap', 6.2, 6.4); prop('weedheap', -3.2, -3);
  for (const x of [-4, -2, 2, 4]) prop('bollard', x, 13.4);

  // ---- the flooded high street ----
  prop('van.sunk', -21.5, 8.6, { rot: 0.07 });
  prop('car.sunk', 26.2, 6.6, { rot: -0.2 }); prop('car.sunk', 12.6, 8.2, { rot: 0.35 }); prop('car.sunk', 43, 9.2, { rot: 0.12 }); prop('car.sunk', -43, 7, { rot: -0.3 }); prop('car.sunk', 56, 7, { rot: 2.9 });
  prop('shelter', -6, 13.6); prop('shelter', 44, 13.6, { rot: 0.08 }); prop('shelter', -50, 13.6, { rot: -0.06 });
  prop('roadsign', -27.4, 4.4); prop('roadsign', 27, 12.6); prop('roadsign', -35, 12.4);
  for (let x = -58; x <= 60; x += 14.5) if (Math.abs(x) > 13) {
    prop('lampD', x + 6, 3.9, { variant: R.chance(0.45) ? 1 : 0 });
    if (R.chance(0.5)) light(x + 6, 4.6, 5, '8cf0d8', { i: 0.6, f: 0.35 });
  }
  prop('sandbags', -30.5, 12.2); prop('sandbags', -32.6, 12.2); prop('sandbags', 30.5, 4.2);
  prop('fishcrates', -16, 3.6); prop('pots', -46.5, 3.8); prop('neonpole', -45.5, 13); light(-45.5, 13.3, 4.5, '5cffe0', { i: 0.55, f: 0.7 });

  // ---- yards behind the north row ----
  prop('skip', -12, -15.6); prop('bin', -11, -11); prop('barrel', 12, -12); prop('crate', 13.2, -9); prop('pots', 13.1, -16.5); prop('weedheap', 10.8, -17);
  for (const [a, b] of [[-28, -14], [14, 28], [-60, -36], [36, 60]]) for (let x = a + 1; x < b; x += 2) if (R.chance(0.6)) prop('railing', x, -16.5, { shape: { hx: 1, hy: 1, hz: 0.1 }, solid: true, stage: R.chance(0.3) ? 2 : 0 });
  for (const [x, z] of [[-21, -14], [21, -13.5], [-46, -14], [48, -14]]) prop('nets', x, z);
  prop('rowboat', -50, -16, { rot: 0.4 }); prop('rowboat', 44, -15, { rot: -0.3, variant: 1 });
  prop('car.sunk', -20, -23.8, { rot: 3.1 }); prop('car.sunk', 4, -23.5, { rot: 0.2 }); prop('van.sunk', 40, -23.6);
  for (let x = -54; x <= 58; x += 16) { prop('lampD', x, -20.8, { variant: x % 3 ? 1 : 0 }); if (R.chance(0.5)) light(x, -20.2, 5, '8cf0d8', { i: 0.5, f: 0.4 }); }
  for (const [x0, z0, x1, z1] of [[-26, -19, -16, -11.5], [16, -19, 25, -12], [-57, -19, -40, -12], [39, -18, 58, -11], [-57, 15.8, -37, 18.8], [38, 15.8, 58, 18.8]])
    for (let n = 0; n < 4; n++) { const x = R.range(x0, x1), z = R.range(z0, z1); if (zone.breakables.every((b) => Math.abs(b.x - x) > 1.3 || Math.abs(b.z - z) > 1.2)) prop(R.pick(['weedheap', 'tyre', 'crate', 'pots', 'rubble.algae0', 'washer', 'fishcrates', 'boxes', 'rubble.pier1', 'bath']), x, z); }

  // ---- the harbour basin ----
  for (let x = -24; x <= 24; x += 4) { prop('mooring', x, 15.7, { variant: 0 }); if (x % 8 === 0) prop('mooring', x, 29.3); }
  prop('pontoon', -14, 18.2, { solid: false }); prop('pontoon', -12, 18.2, { solid: false }); prop('pontoon', 14, 26.6, { solid: false }); prop('pontoon', 16, 26.6, { solid: false });
  prop('rowboat', -9, 20.4, { rot: 0.2 }); prop('rowboat', 6, 24, { rot: -0.5, variant: 1 }); prop('rowboat', 19, 21, { rot: 1.2 });
  for (const [x, z, v] of [[-19, 23, 0], [-3, 26, 1], [10, 19, 0], [22, 25, 1], [-22, 18, 1]]) prop('buoy', x, z, { variant: v });
  prop('lifering', -25.8, 17); prop('lifering', 25.8, 27); prop('crane', 23, 28.6); light(-19, 23.3, 2.5, 'ff6050', { i: 0.6, f: 0.5 }); light(-3, 26.3, 2.5, 'ffe070', { i: 0.6, f: 0.5 });
  light(0, 22, 6, '5cc8c0', { i: 0.35, f: 0.2 });
  decals.push({ t: 'sheen', x: -8, z: 22, r: 4 }, { t: 'sheen', x: 12, z: 24, r: 3 });
  for (let n = 0; n < 18; n++) decals.push({ t: 'ripple', x: R.range(-23, 23), z: R.range(17.5, 27.5), r: R.range(0.6, 1.4) });

  // ---- side streets and the lower road ----
  prop('car.sunk', -31.2, -12, { rot: 1.5 }); prop('car.sunk', 31, -10, { rot: 1.75 }); prop('sandbags', 30, 24); prop('sandbags', 32.2, 24.1); prop('car.sunk', -30.6, 22, { rot: 1.4 });
  prop('van.sunk', 18, 35.6, { rot: -0.05 }); prop('car.sunk', -22, 35, { rot: 0.1 }); prop('car.sunk', -48, 36, { rot: 3 }); prop('shelter', 46, 31.6);
  for (let x = -56; x <= 58; x += 15) prop('lampD', x, 31.4, { variant: (x & 1) });
  for (let x = -62; x <= 62; x += 2) if (R.chance(0.75) && Math.abs(Math.abs(x) - 31) > 3) prop('railing', x, 41, { shape: { hx: 1, hy: 1, hz: 0.1 }, solid: true, stage: R.chance(0.25) ? 2 : 0 });
  for (let x = -60; x <= 60; x += 11) prop(R.pick(['mooring', 'buoy', 'weedheap']), x + R.range(-2, 2), 43 + R.range(0, 2));

  // ---- seeded litter on the dry paving ----
  const clear = (x, z, r) => zone.breakables.every((b) => !b.solid || b.y > 1 || Math.abs(b.x - x) > b.shape.hx + r || Math.abs(b.z - z) > b.shape.hz + r);
  const strips = [[-62, 11.6, 62, 13], [-62, 3, 62, 4.6], [-62, -21.5, 62, -20.4], [-62, 30.8, 62, 32.8], [-35.6, -18, -34, 28], [34, -18, 35.6, 28]];
  const litter = ['papers', 'weedheap', 'boxes', 'rubble.algae1', 'rubble.slate0', 'tyre', 'papers', 'fishcrates', 'crate', 'rubble.pier2', 'weedheap', 'pots'];
  for (let n = 0; n < 110; n++) {
    const s = R.pick(strips), x = R.range(s[0], s[2]), z = R.range(s[1], s[3]);
    if (Math.abs(x) < 12 && z > -8 && z < 14) continue;
    if (clear(x, z, 0.6)) prop(R.pick(litter), x, z, { solid: false });
  }
  for (let n = 0; n < 30; n++) decals.push({ t: 'algae', x: R.range(-62, 62), z: R.pick([R.range(1, 4.5), R.range(11.5, 15), R.range(-30, -26), R.range(-21.5, -20), R.range(30, 33)]), r: R.range(0.8, 2.4) });
  for (let n = 0; n < 26; n++) decals.push({ t: 'puddle', x: R.range(-60, 60), z: R.pick([R.range(2.6, 4.5), R.range(11.4, 14.5), R.range(-30, -26.4), R.range(39, 41)]), r: R.range(0.6, 1.8) });
  for (let n = 0; n < 40; n++) decals.push({ t: 'ripple', x: R.range(-64, 64), z: R.pick([R.range(5.6, 10.8), R.range(-25, -22.5), R.range(34, 37.5)]), r: R.range(0.5, 1.2) });
  for (let n = 0; n < 8; n++) decals.push({ t: 'sheen', x: R.range(-60, 60), z: R.pick([R.range(6, 10), R.range(34, 37)]), r: R.range(1.2, 2.6) });
  for (let n = 0; n < 40; n++) decals.push({ t: 'crack', x: R.range(-60, 60), z: R.range(-40, 40), r: R.range(1.5, 4) });
  for (const [x0, x1, z] of [[-64, 64, 4.75], [-64, 64, 11.45], [-64, 64, -21.6], [-64, 64, 32.9], [-24, 24, 16.6]]) decals.push({ t: 'flotsam', x0, x1, z });
  for (const [x0, x1, z] of [[-64, 64, 2.9], [-64, 64, 13.9], [-64, 64, -27], [-64, 64, 30.6]]) decals.push({ t: 'tidemark', x0, x1, z });
  for (let x = -60; x < 60; x += 13) decals.push({ t: 'drain', x: x + R.range(0, 4), z: 4.6 });

  for (const [x, z] of [[10.3, 5.2], [-44.2, 4.2], [53.6, 3.6], [-4.4, -26.4], [49.2, 27.6], [-12.4, -12.2]]) prop('canister', x, z, { explosive: 2.8, hp: 10 });
  prop('fuel', -15.2, 12.6, { explosive: 4.4, hp: 16 });
  const RING = { 'car.sunk': 2.6, 'van.sunk': 2.9, rowboat: 2.4, buoy: 0.9, shelter: 2.2, mooring: 0.6 };
  for (const b of zone.breakables) if (RING[b.kind]) decals.push({ t: 'ripple', x: b.x, z: b.z + 0.2, r: RING[b.kind] });
}
