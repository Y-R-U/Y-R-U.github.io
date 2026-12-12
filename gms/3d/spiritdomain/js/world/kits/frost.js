import { buildBuilding } from '../building.js';

// Dimension 5, Last Platform. A railway terminus frozen at midnight. The ticket hall closes the concourse to the north;
// the platforms run east-west south of the station road, two trains locked in ice at the buffers.
export const meta = {
  id: 5, kit: 'frost', name: 'Last Platform',
  size: { w: 144, d: 108 }, anchor: { x: 0, z: 2.5 }, edge: { a: 66, b: 50, n: 4.5 },
  radii: [9, 14, 20, 27, 36, 48, 95],
};

const SOLID = {
  lampS: [0.2, 0.2], bench: [0.85, 0.35], bin: [0.35, 0.3], loco: [4.6, 1.25], coach: [4.6, 1.2], iceblock: [0.7, 0.55], buffer: [1, 0.45], signal: [0.2, 0.2],
  ltrolley: [0.9, 0.45], cases: [0.6, 0.4], clockpost: [0.25, 0.25], ticketmac: [0.45, 0.3], deptboard: [2.4, 0.3], drift: [1.1, 0.5], mailbags: [0.7, 0.45], canopy: [0.2, 0.2],
  'car.blue': [2.1, 0.95], 'car.red': [2.1, 0.95], bus: [5.4, 1.35], skip: [1.4, 0.7], crate: [0.5, 0.45], barrel: [0.35, 0.3], railing: [1, 0.1], phonebox: [0.55, 0.45],
  anchor: [0.8, 0.65], bollard: [0.15, 0.15], canister: [0.28, 0.28], fuel: [0.75, 0.45], postbox: [0.35, 0.3],
};
const FLAM = new Set(['bench', 'crate', 'boxes', 'papers', 'cases', 'mailbags', 'ltrolley', 'coach']);
const TOUGH = { loco: 400, coach: 260, iceblock: 70, buffer: 200, deptboard: 80, clockpost: 90, bus: 220, 'car.red': 90, 'car.blue': 90, anchor: 1e9, skip: 120, canopy: 140 };
const SODIUM = 'ff9a3c', ICE = 'a8d8ff';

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
  const lamp = (x, z, lit = true, r = 5) => { prop('lampS', x, z, { variant: lit ? 0 : 1 }); if (lit) light(x, z + 0.5, r, SODIUM, { i: 0.7, f: 0.12 }); };
  const B = (s) => buildBuilding(zone, s);

  // ---- ground ----
  rect('ballast', -72, -54, 72, 54);
  rect('pave', -66, -30, 66, -20); rect('pave', -66, 2.5, 66, 15); rect('pave', -66, 30, 66, 41.25);
  rect('pave', -36.25, -54, -26.25, 54); rect('pave', 26.25, -54, 36.25, 54);
  rect('alley', -14, -20, -10, -7.5); rect('alley', 10, -20, 14, -7.5);
  road(-72, -25.625, 72, -21.875, 'x'); road(-72, 5, 72, 11.25, 'x'); road(-72, 33.125, 72, 38.125, 'x');
  road(-33.75, -54, -28.75, 54, 'z'); road(28.75, -54, 33.75, 54, 'z');
  rect('concourse', -14, -7.5, 14, 4.4); rect('concourse', -13, 12, 13, 13.6);
  // the platforms: two roads of track with an island platform between and a side platform each side
  rect('platform', -26.5, 15, 26.5, 17.4); rect('track', -26.5, 17.4, 26.5, 20.6); rect('platform', -26.5, 20.6, 26.5, 24.4);
  rect('track', -26.5, 24.4, 26.5, 27.6); rect('platform', -26.5, 27.6, 26.5, 30);
  for (const [x0, z0, x1, z1] of [[-26, -19, -16, -11.5], [16, -19, 25, -12], [-57, -19, -40, -12], [39, -18, 58, -11], [-57, 15.8, -37, 18.8], [38, 15.8, 58, 18.8]]) rect('yard', x0, z0, x1, z1);
  decals.push({ t: 'compass', x: 0, z: -1.6, r: 4 });
  for (const z of [17.4, 20.6, 24.4, 27.6]) decals.push({ t: 'edge', x0: -26.5, x1: 26.5, z, up: z === 20.6 || z === 27.6 });

  // ---- the ticket hall closes the concourse ----
  B({ name: 'Ticket Hall', x0: -10, zFront: -7.5, w: 10, d: 5, F: 3, style: 'terra', roof: 'flatF', crack: 0.3, hollow: 1,
    front: ['psspdddpss', 'pwwwpppwww', 'wwwwpppwww'], paper: ['tile', 'tile', 'bare'], floor: ['marble', 'marble', 'marble'],
    bites: [{ i: 0.6, j: 0.4, r: 1.1, h: 0.6, k: 0.8 }, { i: 8, j: 3, r: 2.2, h: 2, k: 1.1 }], burnt: 0.03,
    furniture: [['counter', 1.5, 2.6, 0], ['counter', 3.5, 2.6, 0], ['bench', 6.5, 1.8, 0], ['bench', 6.5, 3.4, 0], ['ticketmac', 8.6, 1.2, 0], ['cases', 2.5, 1.2, 0]],
    signs: [['sign.terminus', 4.5, 2.05, { shape: { hx: 4, hy: 1.5, hz: 0.5 } }], ['sign.clockF', 4.5, 1.15, { shape: { hx: 1, hy: 1, hz: 0.5 } }]] });
  light(0, -5.6, 7.5, 'ffc078', { i: 0.55, f: 0.1 }); light(0, -6.4, 3.2, 'ffb040', { i: 0.75, f: 0.5 });

  // ---- north side of Station Approach ----
  B({ name: 'Platform Papers', x0: -28, zFront: 2.5, w: 4, d: 4, F: 2, style: 'enamel', front: ['sdss', 'wwbw'], roof: 'flatF', paper: ['stripe', 'bare'], floor: ['lino', 'boards'],
    bites: [{ i: 3.3, j: 2.2, r: 0.9, h: 1, k: 0.9 }], furniture: [['shelf.b', 0.6, 2.6], ['counter', 2.4, 1.2], ['papers', 1.4, 0.8]],
    signs: [['sign.papers', 1.5, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  light(-24, 3.2, 4.5, SODIUM, { i: 0.45, f: 0.3 });
  B({ name: 'Porters Lodge', x0: -20, zFront: 2.5, w: 3, d: 4, F: 2, style: 'stock', front: ['wdb', 'bwb'], roof: 'tilesF', paper: ['bare', 'stripe'], floor: ['boards'],
    bites: [{ i: 0, j: 1.4, r: 0.6, h: 1.1, k: 1 }], furniture: [['ltrolley', 1, 2.2]] });
  B({ name: 'The Buffet', x0: 14, zFront: 2.5, w: 4, d: 4, F: 2, style: 'enamel', front: ['ssds', 'wwbw'], roof: 'flatF', paper: ['mint', 'bare'], floor: ['checkbw', 'boards'], crack: 0.25,
    bites: [{ i: 0, j: 2.4, r: 0.8, h: 1.05, k: 0.9 }], furniture: [['urn', 1, 2.5], ['counter', 2.4, 2.4], ['table', 1, 1], ['stool', 2, 0.9], ['table', 3, 1], ['bed', 2.2, 0.5, 1]],
    signs: [['sign.buffet', 1.5, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  light(18, 3.4, 5.5, 'ffcc80', { i: 0.55, f: 0.35 });
  B({ name: 'Left Luggage', x0: 22, zFront: 2.5, w: 3, d: 5, F: 2, style: 'iron', front: ['sds', 'wbw'], roof: 'flatF', paper: ['bare', 'bare'], floor: ['lino', 'boards'],
    bites: [{ i: 2.4, j: 3.2, r: 0.8, h: 0.7, k: 0.9 }], furniture: [['racks', 1, 2.6], ['cases', 0.6, 1], ['cases', 2.2, 1.4], ['counter', 1.5, 0.5]],
    signs: [['sign.luggage', 1, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  prop('clockpost', 27.4, 3.4); light(27.4, 3.7, 3.5, 'fff0c8', { i: 0.5, f: 0.1 }); prop('cases', 23, 3.9); prop('ltrolley', 25.4, 4.2, { rot: 0.3 });

  B({ name: 'Terminus Hotel', x0: -60, zFront: 2.5, w: 5, d: 5, F: 3, style: 'stucco', front: ['pwdwp', 'wwwww', 'wbwbw'], roof: 'tilesF', paper: ['damask', 'floral', 'floral'], floor: ['carpet', 'carpet', 'boards'],
    bites: [{ i: 4.4, j: 1, r: 0.8, h: 0.5, k: 0.8 }, { i: 1, j: 3, r: 1, h: 2.2, k: 1 }], rooms: [{ s: 1, j: 2, from: 0, to: 4, paper: 'floral' }],
    furniture: [['counter', 2, 1.2], ['armchair', 3.6, 2.2], ['bed', 1, 0.6, 1], ['bed', 3, 0.6, 1], ['wardrobe', 4, 3, 1]], signs: [['sign.hotel', 2, 2.05, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  B({ name: 'Lost Property', x0: -50, zFront: 2.5, w: 4, d: 4, F: 2, style: 'stock', front: ['sdsp', 'wwbw'], roof: 'tilesF', paper: ['bare', 'bare'], floor: ['boards', 'boards'],
    bites: [{ i: 2.6, j: 1.6, r: 0.9, h: 1.05, k: 0.9 }], furniture: [['racks', 1, 2.4], ['cases', 2.6, 2.2], ['bookcase', 3, 1.8, 1], ['umbrellas', 2.4, 0.8]],
    signs: [['sign.lost', 1.5, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  B({ name: 'The Signalman', x0: -42, zFront: 2.5, w: 4, d: 4, F: 2, style: 'stock', front: ['sdsp', 'wwww'], roof: 'tilesF', paper: ['green', 'bare'], floor: ['boards', 'boards'],
    bites: [{ i: 0.2, j: 0.2, r: 0.5, h: 0.7, k: 0.7 }], burnt: 0.1, furniture: [['counter', 1.5, 1], ['table', 3, 1.5], ['stool', 2, 0.6], ['bed', 2, 2, 1]],
    signs: [['sign.pub', 1.5, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  light(-40, 3.2, 4.5, SODIUM, { i: 0.45, f: 0.25 });
  B({ name: 'Railway Terrace', x0: 36, zFront: 2.5, w: 7, d: 4, F: 3, style: 'stock', front: ['wdwbpwd', 'wwbwpww', 'bwwwpbw'], roof: 'tilesF', paper: ['floral', 'stripe', 'bare'], floor: ['boards', 'boards', 'carpetblue'],
    bites: [{ i: 0, j: 0, r: 1.4, h: 0.6, k: 0.62 }, { i: 5, j: 2.5, r: 0.6, h: 2.1, k: 1 }],
    rooms: [{ s: 1, j: 1, from: 1, to: 6, paper: 'bare' }, { s: 2, j: 2, from: 2, to: 6, paper: 'stripe' }],
    furniture: [['sofa', 1.7, 0.6, 1], ['tv', 2.7, 0.7, 1], ['bed', 3, 1.3, 2], ['wardrobe', 4, 1.5, 2], ['bath', 5, 2.8, 2], ['bed', 1.5, 2.5, 1]] });
  B({ name: 'Parcels Office', x0: 50, zFront: 2.5, w: 5, d: 4, F: 2, style: 'iron', front: ['gdggs', 'wwbww'], roof: 'flatF', paper: ['bare', 'bare'], floor: ['lino', 'boards'],
    bites: [{ i: 4.5, j: 1, r: 1, h: 0.4, k: 0.8 }], furniture: [['mailbags', 1.2, 1.4], ['mailbags', 2.6, 2.2], ['desk', 3.4, 0.6, 1], ['crate', 3.6, 2.4]] });

  // ---- Goods Lane, north row ----
  const lane = (o) => B({ zFront: -27.5, d: 4, roof: 'tilesF', paper: ['bare', 'stripe', 'bare'], floor: ['boards', 'boards', 'boards'], ...o });
  lane({ name: 'Goods Lane 1', x0: -58, w: 4, F: 2, style: 'stock', front: ['wdww', 'wwbw'], bites: [{ i: 3, j: 1, r: 0.6, h: 0.8, k: 0.8 }], furniture: [['bed', 1.6, 2, 1]] });
  lane({ name: 'Goods Lane 3', x0: -50, w: 3, F: 2, style: 'stucco', front: ['wdw', 'bwb'], bites: [{ i: 1, j: 2.4, r: 0.5, h: 1.1, k: 1 }], furniture: [['sofa', 1, 2.4, 1]] });
  lane({ name: 'Goods Lane 5', x0: -44, w: 3, F: 1, style: 'stock', front: ['wdw'], bites: [{ i: 2, j: 1, r: 0.9, h: 0.2, k: 0.6 }] });
  lane({ name: 'Signal Box', x0: -26, w: 4, F: 2, style: 'signal', roof: 'tilesF', front: ['pdpp', 'wwww'], bites: [{ i: 3.6, j: 1, r: 0.6, h: 0.7, k: 0.75 }], furniture: [['levers', 2, 1.4, 1], ['desk', 0.8, 0.6, 1], ['levers', 2, 2.2, 1]] });
  lane({ name: 'Goods Flats', x0: -16, w: 5, F: 2, style: 'stock', roof: 'flatF', front: ['wdwwd', 'wwwbw'], bites: [{ i: 0.4, j: 0, r: 0.5, h: 0.6, k: 0.8 }, { i: 3, j: 2.5, r: 0.5, h: 1.05, k: 1 }], furniture: [['bed', 1.2, 0.5, 1], ['sofa', 3, 2.4, 1]] });
  lane({ name: 'Engine Shed', x0: -5, w: 5, F: 1, style: 'iron', roof: 'flatF', front: ['ggdgg'], paper: ['bare'], floor: ['lino'], bites: [{ i: 3.5, j: 2, r: 1, h: 0.3, k: 0.8 }], furniture: [['iceblock', 1.6, 2], ['barrel', 3.6, 2.6]] });
  lane({ name: 'Goods Lane 9', x0: 6, w: 4, F: 2, style: 'stucco', front: ['wdww', 'wwbw'], bites: [{ i: 3.4, j: 0.4, r: 0.8, h: 0.5, k: 0.75 }], furniture: [['bed', 2, 0.55, 1]] });
  lane({ name: 'Goods Lane 11', x0: 15, w: 5, F: 2, style: 'stock', front: ['wdwwb', 'wwbww'], bites: [{ i: 1, j: 1.5, r: 0.8, h: 0.9, k: 0.9 }] });
  lane({ name: 'Waiting Room', x0: 36, w: 5, F: 1, style: 'terra', roof: 'flatF', front: ['pwdwp'], bites: [{ i: 4, j: 2, r: 0.9, h: 0.6, k: 0.8 }], furniture: [['bench', 1.2, 1.4], ['bench', 3.4, 1.4], ['bench', 1.2, 2.6]] });
  lane({ name: 'Goods Lane 21', x0: 47, w: 4, F: 2, style: 'stock', front: ['wdww', 'wwbw'], bites: [{ i: 0.5, j: 0, r: 0.5, h: 0.7, k: 0.8 }], furniture: [['wardrobe', 1.5, 0.7, 1]] });

  // ---- south of the platforms: low railway sheds ----
  const south = (o) => B({ zFront: 30, d: 4, F: 1, paper: ['bare'], floor: ['boards'], roof: 'flatF', ...o });
  south({ name: 'Stationmaster', x0: -58, w: 5, style: 'stucco', front: ['pwdwp'], floor: ['carpetblue'], bites: [{ i: 1.5, j: 2.2, r: 0.9, h: 0.5, k: 0.5 }], furniture: [['desk', 2, 1.5], ['papers', 3, 2], ['bookcase', 1, 2.8]] });
  south({ name: 'Lamp Room', x0: -44, w: 3, style: 'stock', front: ['pdp'], bites: [{ i: 2.6, j: 1, r: 0.5, h: 0.5, k: 0.9 }], furniture: [['barrel', 1, 1.5], ['crate', 2, 2.4]] });
  south({ name: 'Coal Stage', x0: 37, w: 4, style: 'iron', front: ['ggdg'], bites: [{ i: 0.5, j: 1, r: 1.2, h: 0.3, k: 0.7 }], furniture: [['barrel', 2, 1.2], ['crate', 2, 2.6]] });
  south({ name: 'Cold Store', x0: 47, w: 6, style: 'terra', front: ['gspgsp'], floor: ['checkteal'], bites: [{ i: 4, j: 1, r: 1.4, h: 0.3, k: 0.7 }], furniture: [['freezer', 1.5, 1.5], ['iceblock', 1.5, 2.8], ['cases', 4.2, 2.4]] });

  // ---- the concourse ----
  prop('anchor', 0, 2.5);
  prop('deptboard', 0, -4.6); light(0, -4, 4.5, 'ffb040', { i: 0.6, f: 0.6 });
  for (const [x, z] of [[-9.5, -4], [9.5, -4], [-9.5, 12.6], [9.5, 12.6]]) lamp(x, z, true, 5.5);
  prop('bench', -6, -2.2); prop('bench', 6, -2.2); prop('bin', -7.4, -2.1); prop('phonebox', -12, -5.2); prop('ticketmac', 12.2, -5); prop('ticketmac', 11.4, -5);
  prop('drift', -11.8, 1); prop('drift', 11.8, 0.6); prop('cases', -11.6, 4); prop('ltrolley', 6.2, 6.4, { rot: 0.5 }); prop('iceblock', -3.2, -3.4);
  for (const x of [-4, -2, 2, 4]) prop('bollard', x, 13.4);

  // ---- Station Approach (the high street) ----
  prop('car.red', -22.5, 8.4, { rot: 0.07 }); prop('car.blue', -18, 6.8, { rot: 3.3 }); prop('drift', -17.4, 10.6);
  prop('car.blue', 26.2, 6.6, { rot: -0.2 }); prop('car.red', 12.6, 8.2, { rot: 0.35 }); prop('car.blue', 43, 9.2, { rot: 0.12 }); prop('car.red', -43, 7, { rot: -0.3 }); prop('car.blue', 56, 7, { rot: 2.9 });
  for (const [x, z] of [[24.6, 8.2], [42, 10.6], [-44.6, 8.4]]) prop('drift', x, z);
  prop('clockpost', -27.4, 4.4); prop('signal', 27, 12.6, { variant: 1 }); prop('signal', -35, 12.4);
  for (let x = -58; x <= 60; x += 14.5) if (Math.abs(x) > 13) lamp(x + 6, 3.9, R.chance(0.6));
  prop('drift', -30.5, 12.2); prop('drift', -32.6, 12.6); prop('drift', 30.5, 4.2);
  prop('cases', -16, 3.6); prop('mailbags', -46.5, 3.8);

  // ---- yards behind the north row ----
  prop('skip', -12, -15.6); prop('bin', -11, -11); prop('barrel', 12, -12); prop('crate', 13.2, -9); prop('mailbags', 13.1, -16.5); prop('drift', 10.8, -17);
  for (const [a, b] of [[-28, -14], [14, 28], [-60, -36], [36, 60]]) for (let x = a + 1; x < b; x += 2) if (R.chance(0.6)) prop('railing', x, -16.5, { shape: { hx: 1, hy: 1, hz: 0.1 }, solid: true, stage: R.chance(0.3) ? 2 : 0 });
  for (const [x, z] of [[-21, -14], [21, -13.5], [-46, -14], [48, -14]]) prop(R.pick(['iceblock', 'drift', 'cases']), x, z);
  prop('car.red', -20, -23.8, { rot: 3.1 }); prop('car.blue', 4, -23.5, { rot: 0.2 });
  for (let x = -54; x <= 58; x += 16) lamp(x, -20.8, R.chance(0.5));
  for (const [x0, z0, x1, z1] of [[-26, -19, -16, -11.5], [16, -19, 25, -12], [-57, -19, -40, -12], [39, -18, 58, -11], [-57, 15.8, -37, 18.8], [38, 15.8, 58, 18.8]])
    for (let n = 0; n < 4; n++) { const x = R.range(x0, x1), z = R.range(z0, z1); if (zone.breakables.every((b) => Math.abs(b.x - x) > 1.3 || Math.abs(b.z - z) > 1.2)) prop(R.pick(['drift', 'tyre', 'crate', 'cases', 'rubble.stock0', 'iceblock', 'mailbags', 'boxes', 'rubble.iron1', 'barrel']), x, z); }

  // ---- the platforms: two trains frozen at the buffers, gaps between the carriages to cross ----
  const train = (z, xs, v) => xs.forEach(([x, kind], i) => prop(kind, x, z, { variant: (v + i) % 3, rot: 0.01 * (i - 1) }));
  train(19, [[-20.5, 'loco'], [-8.5, 'coach'], [6.5, 'coach']], 0);
  train(26, [[-12, 'coach'], [2.4, 'coach'], [14.2, 'loco']], 1);
  prop('buffer', 24.6, 19); prop('buffer', -24.6, 26);
  for (const [x, z] of [[12.6, 19], [21.6, 26], [-18.3, 26], [-26, 19.2]]) prop('iceblock', x, z);
  for (const x of [-22, -12, -2, 8, 18]) { prop('canopy', x, 22.5); if (x % 4) lamp(x + 2, 23.6, x !== 8, 4.5); }
  for (const [x, z] of [[-16, 22.2], [0, 22.8], [14, 22.2]]) prop('bench', x, z);
  prop('deptboard', -6, 15.6); prop('ltrolley', 19.4, 16.2, { rot: 0.2 }); prop('cases', -20, 16.4); prop('mailbags', 21, 28.6); prop('ltrolley', -9, 28.8, { rot: -0.4 });
  prop('signal', -25.6, 17.2); prop('signal', 25.6, 28); light(-25.6, 17.4, 2.5, 'ff3c30', { i: 0.7, f: 0.4 }); light(25.6, 28.2, 2.5, '50ff80', { i: 0.6, f: 0.4 });
  for (const [x, z] of [[-20.5, 19], [14.2, 26]]) light(x + 4, z + 1.4, 3, ICE, { i: 0.4, f: 0.2 });
  for (let n = 0; n < 14; n++) decals.push({ t: 'ice', x: R.range(-24, 24), z: R.pick([19, 26]), r: R.range(1, 2.6) });

  // ---- side streets and the lower road ----
  prop('car.blue', -31.2, -12, { rot: 1.5 }); prop('car.red', 31, -10, { rot: 1.75 }); prop('drift', 30, 24); prop('drift', 32.2, 24.1); prop('car.red', -30.6, 22, { rot: 1.4 });
  prop('car.blue', 18, 35.6, { rot: -0.05 }); prop('drift', 22, 36.4); prop('car.blue', -22, 35, { rot: 0.1 }); prop('car.red', -48, 36, { rot: 3 }); prop('drift', 46, 31.6);
  for (let x = -56; x <= 58; x += 15) lamp(x, 31.4, (x & 1) === 0);
  for (let x = -62; x <= 62; x += 2) if (R.chance(0.7) && Math.abs(Math.abs(x) - 31) > 3) prop('railing', x, 41, { shape: { hx: 1, hy: 1, hz: 0.1 }, solid: true, stage: R.chance(0.25) ? 2 : 0 });
  for (let x = -60; x <= 60; x += 10) prop(R.pick(['drift', 'iceblock', 'signal']), x + R.range(-2, 2), 43 + R.range(0, 2));

  const clear = (x, z, r) => zone.breakables.every((b) => !b.solid || b.y > 1 || Math.abs(b.x - x) > b.shape.hx + r || Math.abs(b.z - z) > b.shape.hz + r);
  const strips = [[-62, 11.6, 62, 13], [-62, 3, 62, 4.6], [-62, -21.5, 62, -20.4], [-62, 30.8, 62, 32.8], [-35.6, -18, -34, 28], [34, -18, 35.6, 28]];
  const litter = ['papers', 'drift', 'boxes', 'rubble.stock1', 'rubble.terra0', 'tyre', 'papers', 'cases', 'crate', 'rubble.iron2', 'drift', 'mailbags'];
  for (let n = 0; n < 100; n++) {
    const s = R.pick(strips), x = R.range(s[0], s[2]), z = R.range(s[1], s[3]);
    if (Math.abs(x) < 12 && z > -8 && z < 14) continue;
    if (clear(x, z, 0.6)) prop(R.pick(litter), x, z, { solid: false });
  }
  for (let n = 0; n < 22; n++) decals.push({ t: 'snow', x: R.range(-64, 64), z: R.range(-44, 44), r: R.range(1, 3.2) });
  for (let n = 0; n < 34; n++) decals.push({ t: 'ice', x: R.range(-60, 60), z: R.pick([R.range(5.4, 11), R.range(5.4, 11), R.range(-25, -22.5), R.range(33.5, 37.5), R.range(2.8, 4.4)]), r: R.range(0.9, 2.4) });
  for (let n = 0; n < 44; n++) decals.push({ t: 'crack', x: R.range(-60, 60), z: R.range(-40, 40), r: R.range(1.5, 4.5) });
  for (let n = 0; n < 16; n++) decals.push({ t: 'crack', x: R.range(-13, 13), z: R.range(-7, 4), r: R.range(2, 5) });
  for (let n = 0; n < 12; n++) decals.push({ t: 'grit', x: R.range(-60, 60), z: R.pick([R.range(6, 10), R.range(34, 37)]), r: R.range(1.5, 3) });

  for (const [x, z] of [[10.3, 5.2], [-44.2, 4.2], [53.6, 3.6], [-4.4, -26.4], [49.2, 27.6], [-12.4, -12.2]]) prop('canister', x, z, { explosive: 2.8, hp: 10 });
  prop('fuel', -15.2, 12.6, { explosive: 4.4, hp: 16 }); prop('fuel', 20.2, 16.4, { explosive: 4.4, hp: 16 });
}
