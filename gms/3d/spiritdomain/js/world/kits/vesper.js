import { buildBuilding } from '../building.js';

// Dimension 7, Saint Vesper's. A hospital that grew into its own cathedral. The Cathedral Ward closes the forecourt to
// the north, its glass throwing colour on the flags; south of Infirmary Road lie the cloister garth and the graves.
export const meta = {
  id: 7, kit: 'vesper', name: "Saint Vesper's",
  size: { w: 144, d: 108 }, anchor: { x: 0, z: 2.5 }, edge: { a: 66, b: 50, n: 4.5 },
  radii: [9, 14, 20, 27, 36, 48, 95],
};

const SOLID = {
  lampG: [0.2, 0.2], bench: [0.85, 0.35], bin: [0.35, 0.3], wheelchair: [0.45, 0.4], gurney: [1, 0.4], ambulance: [2.6, 1.05], candles: [0.4, 0.3], ivstand: [0.2, 0.2],
  saint: [0.7, 0.6], clinbin: [0.35, 0.3], medcart: [0.5, 0.35], cloister: [0.3, 0.3], grave: [0.45, 0.18], postA: [0.2, 0.2], bedW: [1, 0.5], screen: [0.9, 0.1],
  skip: [1.4, 0.7], crate: [0.5, 0.45], barrel: [0.35, 0.3], railing: [1, 0.1], phonebox: [0.55, 0.45], anchor: [0.8, 0.65], bollard: [0.15, 0.15], canister: [0.28, 0.28], fuel: [0.75, 0.45],
  'car.blue': [2.1, 0.95], 'car.burnt': [2.1, 0.95],
};
const FLAM = new Set(['bench', 'crate', 'boxes', 'papers', 'gurney', 'bedW', 'screen', 'candles']);
const TOUGH = { ambulance: 110, saint: 260, cloister: 220, grave: 90, gurney: 30, wheelchair: 30, anchor: 1e9, skip: 120, 'car.blue': 90, 'car.burnt': 60 };
const CANDLE = 'ffc860', GLASS = ['ff3c5c', '4c6cff', '8c4cff', '3cd890', 'ffb030'];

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
  const candles = (x, z, o = {}) => { prop('candles', x, z, o); light(x, z + 0.3, 2.6, CANDLE, { i: 0.7, f: 0.6 }); };
  const lamp = (x, z, lit = true, r = 4.5) => { prop('lampG', x, z, { variant: lit ? 0 : 1 }); if (lit) light(x, z + 0.4, r, 'e8d0ff', { i: 0.5, f: 0.2 }); };
  const B = (s) => buildBuilding(zone, s);

  // ---- ground ----
  rect('lawn', -72, -54, 72, 54);
  rect('pave', -66, -30, 66, -20); rect('pave', -66, 2.5, 66, 15); rect('pave', -66, 30, 66, 41.25);
  rect('pave', -36.25, -54, -26.25, 54); rect('pave', 26.25, -54, 36.25, 54);
  rect('alley', -14, -20, -10, -7.5); rect('alley', 10, -20, 14, -7.5);
  road(-72, -25.625, 72, -21.875, 'x'); road(-72, 5, 72, 11.25, 'x'); road(-72, 33.125, 72, 38.125, 'x');
  road(-33.75, -54, -28.75, 54, 'z'); road(28.75, -54, 33.75, 54, 'z');
  rect('flags', -14, -7.5, 14, 4.4); rect('flags', -13, 12, 13, 13.6);
  rect('cloister', -26.5, 15, 26.5, 17); rect('cloister', -26.5, 28, 26.5, 30); rect('cloister', -26.5, 15, -24.5, 30); rect('cloister', 24.5, 15, 26.5, 30);
  rect('garth', -24.5, 17, 24.5, 28);
  for (const [x0, z0, x1, z1] of [[-26, -19, -16, -11.5], [16, -19, 25, -12], [-57, -19, -40, -12], [39, -18, 58, -11], [-57, 15.8, -37, 18.8], [38, 15.8, 58, 18.8]]) rect('yard', x0, z0, x1, z1);
  decals.push({ t: 'maze', x: 0, z: -1.6, r: 4.2 });
  decals.push({ t: 'bay', x0: 36, x1: 60, z0: 5.4, z1: 10.8 });

  // ---- the Cathedral Ward closes the forecourt ----
  B({ name: 'Cathedral Ward', x0: -10, zFront: -7.5, w: 10, d: 5, F: 3, style: 'nave', roof: 'tilesV', crack: 0.3, hollow: 1,
    front: ['plplpdplpl', 'plllpllllp', 'pllpppplpl'], paper: ['wardP', 'wardP', 'wardP'], floor: ['marble', 'boards', 'boards'],
    bites: [{ i: 0.5, j: 0.5, r: 1.2, h: 0.6, k: 0.8 }, { i: 8.2, j: 3.2, r: 2.2, h: 2, k: 1.1 }], burnt: 0.04,
    furniture: [['altar', 4.5, 4.2, 0], ['bedW', 1.5, 1.6, 0], ['pew', 1.5, 2.8, 0], ['bedW', 7.5, 1.6, 0], ['pew', 7.5, 2.8, 0], ['bedW', 3, 2.2, 0], ['pew', 6, 2.2, 0], ['candles', 3.4, 4, 0], ['candles', 5.6, 4, 0], ['ivstand', 2.2, 1.2, 0], ['screen', 8.6, 3.6, 0]],
    signs: [['sign.rose', 4.5, 2.1, { shape: { hx: 2, hy: 1.5, hz: 0.5 } }], ['sign.ward', 4.5, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  for (let i = 1; i < 10; i += 2) if (i !== 5) light(-9 + i * 2, -4.6, 3.8, GLASS[i % 5], { i: 1.5, f: 0.12 });
  light(0, -5.2, 3.6, GLASS[2], { i: 0.8, f: 0.1 });
  light(0, -10, 6, CANDLE, { i: 0.6, f: 0.5 });

  // ---- north side of Infirmary Road ----
  B({ name: 'Chapel Pharmacy', x0: -28, zFront: 2.5, w: 4, d: 4, F: 2, style: 'nave', front: ['sdss', 'lwlw'], roof: 'tilesV', paper: ['wardP', 'bare'], floor: ['checkbw', 'boards'],
    bites: [{ i: 3.3, j: 2.2, r: 0.9, h: 1, k: 0.9 }], furniture: [['shelf.b', 0.6, 2.6], ['counter', 2.4, 1.2], ['candles', 1.4, 2.4], ['medcart', 3.2, 2.4]],
    signs: [['sign.pharm', 1.5, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }], ['sign.crossV', 3.5, 1.4]] });
  light(-24, 3.2, 4.5, '70ffb0', { i: 0.45, f: 0.35 });
  B({ name: 'Porters', x0: -20, zFront: 2.5, w: 3, d: 4, F: 2, style: 'infirm', front: ['wdb', 'bwb'], roof: 'tilesV', paper: ['bare', 'bare'], floor: ['lino'],
    bites: [{ i: 0, j: 1.4, r: 0.6, h: 1.1, k: 1 }], furniture: [['wheelchair', 1, 2.2]] });
  B({ name: "St Vesper's Gifts", x0: 14, zFront: 2.5, w: 4, d: 4, F: 2, style: 'ward', front: ['ssds', 'wwbw'], roof: 'flatV', paper: ['mint', 'bare'], floor: ['checkpink', 'boards'], crack: 0.25,
    bites: [{ i: 0, j: 2.4, r: 0.8, h: 1.05, k: 0.9 }], furniture: [['giftrack', 1, 2.5], ['giftrack', 2.4, 2.5], ['counter', 3, 1.2], ['flowers', 1, 0.8], ['bed', 2.2, 0.5, 1]],
    signs: [['sign.gifts', 1.5, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  light(18, 3.4, 5, 'ffc8e0', { i: 0.5, f: 0.4 });
  B({ name: 'Outpatients', x0: 22, zFront: 2.5, w: 3, d: 5, F: 2, style: 'block', front: ['sds', 'wbw'], roof: 'flatV', paper: ['mint', 'bare'], floor: ['lino', 'lino'],
    bites: [{ i: 2.4, j: 3.2, r: 0.8, h: 0.7, k: 0.9 }], furniture: [['seat', 1, 2.6], ['seat', 2, 2.6], ['wheelchair', 0.6, 1.2], ['desk', 1.5, 0.5]],
    signs: [['sign.outp', 1, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  prop('postA', 27.4, 3.4); prop('wheelchair', 23, 3.9, { rot: 0.6 }); prop('clinbin', 25.6, 4.2);

  B({ name: 'Nurses Home', x0: -60, zFront: 2.5, w: 5, d: 5, F: 3, style: 'infirm', front: ['pwdwp', 'wwwww', 'wbwbw'], roof: 'tilesV', paper: ['stripe', 'floral', 'floral'], floor: ['lino', 'boards', 'boards'],
    bites: [{ i: 4.4, j: 1, r: 0.8, h: 0.5, k: 0.8 }, { i: 1, j: 3, r: 1, h: 2.2, k: 1 }], rooms: [{ s: 1, j: 2, from: 0, to: 4, paper: 'floral' }],
    furniture: [['desk', 2, 1.2], ['armchair', 3.6, 2.2], ['bed', 1, 0.6, 1], ['bed', 3, 0.6, 1], ['wardrobe', 4, 3, 1]] });
  B({ name: 'Chaplaincy', x0: -50, zFront: 2.5, w: 4, d: 4, F: 2, style: 'nave', front: ['pdlp', 'lwlw'], roof: 'tilesV', paper: ['damask', 'bare'], floor: ['carpet', 'boards'],
    bites: [{ i: 2.6, j: 1.6, r: 0.9, h: 1.05, k: 0.9 }], furniture: [['pew', 1.4, 1.6], ['candles', 3, 2.6], ['bookcase', 3, 1.8, 1], ['altar', 2, 3]] });
  light(-47, 2.4, 3, CANDLE, { i: 0.55, f: 0.6 });
  B({ name: 'The Last Rites', x0: -42, zFront: 2.5, w: 4, d: 4, F: 2, style: 'infirm', front: ['sdsp', 'wwww'], roof: 'tilesV', paper: ['damask', 'bare'], floor: ['boards', 'boards'],
    bites: [{ i: 0.2, j: 0.2, r: 0.5, h: 0.7, k: 0.7 }], burnt: 0.1, furniture: [['counter', 1.5, 1], ['table', 3, 1.5], ['stool', 2, 0.6], ['bed', 2, 2, 1]],
    signs: [['sign.rites', 1.5, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  light(-40, 3.2, 4.5, CANDLE, { i: 0.45, f: 0.3 });
  B({ name: 'A&E', x0: 36, zFront: 2.5, w: 7, d: 4, F: 2, style: 'block', front: ['wgggwdw', 'wwbwpww'], roof: 'flatV', paper: ['mint', 'mint'], floor: ['lino', 'lino'],
    bites: [{ i: 0, j: 0, r: 1.4, h: 0.6, k: 0.62 }, { i: 5, j: 2.5, r: 0.6, h: 1.4, k: 1 }],
    rooms: [{ s: 1, j: 1, from: 1, to: 6, paper: 'mint' }], furniture: [['gurney', 2.5, 1.4], ['gurney', 4.2, 2.4, 0, { rot: 0.4 }], ['screen', 1.2, 2.6], ['bedW', 3, 1.3, 1], ['bedW', 5.5, 2.5, 1]],
    signs: [['sign.ae', 2, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  light(40, 3.2, 4, 'ff4040', { i: 0.55, f: 0.7 });
  B({ name: 'Records', x0: 50, zFront: 2.5, w: 5, d: 4, F: 2, style: 'block', front: ['wdwwb', 'wwbww'], roof: 'flatV', paper: ['bare', 'bare'], floor: ['lino', 'lino'],
    bites: [{ i: 4.5, j: 1, r: 1, h: 0.4, k: 0.8 }], furniture: [['bookcase', 1, 2.6], ['bookcase', 2, 2.6], ['papers', 3, 1.5], ['desk', 3.4, 0.6, 1]] });

  // ---- Almshouse Lane, north row ----
  const lane = (o) => B({ zFront: -27.5, d: 4, roof: 'tilesV', paper: ['bare', 'floral', 'bare'], floor: ['boards', 'boards', 'boards'], ...o });
  lane({ name: 'Almshouse 1', x0: -58, w: 4, F: 2, style: 'alms', front: ['wdww', 'wwbw'], bites: [{ i: 3, j: 1, r: 0.6, h: 0.8, k: 0.8 }], furniture: [['bed', 1.6, 2, 1]] });
  lane({ name: 'Almshouse 3', x0: -50, w: 3, F: 2, style: 'alms', front: ['wdw', 'bwb'], bites: [{ i: 1, j: 2.4, r: 0.5, h: 1.1, k: 1 }], furniture: [['sofa', 1, 2.4, 1]] });
  lane({ name: 'Almshouse 5', x0: -44, w: 3, F: 1, style: 'alms', front: ['wdw'], bites: [{ i: 2, j: 1, r: 0.9, h: 0.2, k: 0.6 }] });
  lane({ name: 'Pathology', x0: -26, w: 5, F: 2, style: 'block', roof: 'flatV', front: ['wwdww', 'wwbww'], paper: ['mint', 'mint'], floor: ['lino', 'lino'], bites: [{ i: 4.6, j: 1, r: 0.6, h: 0.7, k: 0.75 }], furniture: [['medcart', 1.5, 1.2], ['desk', 3.2, 2.4], ['screen', 2.4, 1.8]] });
  lane({ name: 'Ward Flats', x0: -16, w: 5, F: 2, style: 'infirm', roof: 'flatV', front: ['wdwwd', 'wwwbw'], bites: [{ i: 0.4, j: 0, r: 0.5, h: 0.6, k: 0.8 }, { i: 3, j: 2.5, r: 0.5, h: 1.05, k: 1 }], furniture: [['bed', 1.2, 0.5, 1], ['sofa', 3, 2.4, 1]] });
  lane({ name: 'Laundry', x0: -5, w: 5, F: 1, style: 'ward', roof: 'flatV', front: ['ggdgg'], paper: ['tile'], floor: ['lino'], bites: [{ i: 3.5, j: 2, r: 1, h: 0.3, k: 0.8 }], furniture: [['washer', 1.6, 2], ['washer', 2.4, 2], ['clothesline', 3.6, 2.4]] });
  lane({ name: 'Almshouse 9', x0: 6, w: 4, F: 2, style: 'alms', front: ['wdww', 'wwbw'], bites: [{ i: 3.4, j: 0.4, r: 0.8, h: 0.5, k: 0.75 }], furniture: [['bed', 2, 0.55, 1]] });
  lane({ name: 'Almshouse 11', x0: 15, w: 5, F: 2, style: 'infirm', front: ['wdwwb', 'wwbww'], bites: [{ i: 1, j: 1.5, r: 0.8, h: 0.9, k: 0.9 }] });
  lane({ name: 'Lady Chapel', x0: 36, w: 5, F: 2, style: 'lancet', roof: 'tilesV', front: ['plpdp', 'plplp'], bites: [{ i: 4, j: 2, r: 0.9, h: 0.6, k: 0.8 }], furniture: [['pew', 1.2, 1.4], ['pew', 3.4, 1.4], ['candles', 2.4, 2.8]] });
  lane({ name: 'Almshouse 21', x0: 47, w: 4, F: 2, style: 'alms', front: ['wdww', 'wwbw'], bites: [{ i: 0.5, j: 0, r: 0.5, h: 0.7, k: 0.8 }], furniture: [['wardrobe', 1.5, 0.7, 1]] });
  light(38, -27.2, 3, GLASS[2], { i: 0.5, f: 0.2 }); light(42, -27.2, 3, GLASS[0], { i: 0.5, f: 0.2 });

  // ---- south: the morgue and outbuildings ----
  const south = (o) => B({ zFront: 30, d: 4, F: 1, paper: ['mint'], floor: ['lino'], roof: 'flatV', ...o });
  south({ name: 'Morgue', x0: -58, w: 5, style: 'block', front: ['pwdwp'], bites: [{ i: 1.5, j: 2.2, r: 0.9, h: 0.5, k: 0.5 }], furniture: [['morgue', 2.6, 2.8], ['slab', 1.4, 1.6], ['slab', 3.4, 1.6], ['ivstand', 4.4, 1]] });
  light(-55.5, 26, 3, '8cffd8', { i: 0.4, f: 0.7 });
  south({ name: 'Boiler House', x0: -44, w: 3, style: 'infirm', front: ['pdp'], bites: [{ i: 2.6, j: 1, r: 0.5, h: 0.5, k: 0.9 }], furniture: [['barrel', 1, 1.5], ['crate', 2, 2.4]] });
  south({ name: 'Mortuary Chapel', x0: 37, w: 4, style: 'nave', front: ['pdlp'], bites: [{ i: 0.5, j: 1, r: 1.2, h: 0.3, k: 0.7 }], furniture: [['altar', 2, 2.6], ['candles', 1, 1.4], ['candles', 3, 1.4]] });
  south({ name: 'Ambulance Garage', x0: 47, w: 6, style: 'block', front: ['gggdgg'], bites: [{ i: 4, j: 1, r: 1.4, h: 0.3, k: 0.7 }], furniture: [['gurney', 1.5, 1.8], ['clinbin', 4.2, 2.4], ['canister', 5, 1.2]] });

  // ---- the forecourt ----
  prop('anchor', 0, 2.5);
  for (const [x, z] of [[-9.5, -4], [9.5, -4], [-9.5, 12.6], [9.5, 12.6]]) lamp(x, z, true, 5);
  prop('bench', -6, -4.6); prop('bench', 6, -4.6); prop('bin', -7.4, -4.4); prop('phonebox', -12, -5.2); prop('clinbin', 12.2, -4.8);
  candles(-3.6, -5.6); candles(3.6, -5.6); prop('wheelchair', -11.6, 1.4, { rot: 2.2 }); prop('gurney', 11.2, 0.6, { rot: 1.4 }); prop('ivstand', 12.4, 1.6); prop('wheelchair', 6.2, 6.4, { rot: -0.7 }); prop('screen', -3.4, -3.4, { rot: 0.4, solid: false });
  for (const x of [-4, -2, 2, 4]) prop('bollard', x, 13.4);

  // ---- Infirmary Road ----
  prop('ambulance', -21.5, 8.4, { rot: 0.07 }); prop('ambulance', 42, 8.2, { rot: -0.15, burnt: 1 }); prop('ambulance', 54, 8.6, { rot: 2.9 });
  prop('car.blue', 24.6, 6.8, { rot: -0.2 }); prop('car.burnt', 12.6, 8.2, { rot: 0.35, burnt: 1 }); prop('car.blue', -43, 7, { rot: -0.3 });
  prop('postA', -27.4, 4.4, { variant: 1 }); prop('gurney', 27, 12.2, { rot: 0.4 }); prop('wheelchair', -35, 12.4, { rot: 1 });
  for (let x = -58; x <= 60; x += 14.5) if (Math.abs(x) > 13) lamp(x + 6, 3.9, R.chance(0.5));
  prop('clinbin', -16, 3.6); prop('medcart', -46.5, 3.8); candles(-15.6, 13.2); candles(19.4, 13.2);

  // ---- yards behind the north row ----
  prop('skip', -12, -15.6); prop('clinbin', -11, -11); prop('barrel', 12, -12); prop('crate', 13.2, -9); prop('gurney', 13.1, -16.5, { rot: 1.3 }); prop('wheelchair', 10.8, -17);
  for (const [a, b] of [[-28, -14], [14, 28], [-60, -36], [36, 60]]) for (let x = a + 1; x < b; x += 2) if (R.chance(0.6)) prop('railing', x, -16.5, { shape: { hx: 1, hy: 1, hz: 0.1 }, solid: true, stage: R.chance(0.3) ? 2 : 0 });
  for (const [x, z] of [[-21, -14], [21, -13.5], [-46, -14], [48, -14]]) prop(R.pick(['grave', 'gurney', 'wheelchair']), x, z, { variant: R.int(0, 2) });
  prop('ambulance', -20, -23.8, { rot: 3.1 }); prop('car.blue', 4, -23.5, { rot: 0.2 }); prop('car.burnt', 40, -23.6, { burnt: 1 });
  for (let x = -54; x <= 58; x += 16) lamp(x, -20.8, R.chance(0.5));
  for (const [x0, z0, x1, z1] of [[-26, -19, -16, -11.5], [16, -19, 25, -12], [-57, -19, -40, -12], [39, -18, 58, -11], [-57, 15.8, -37, 18.8], [38, 15.8, 58, 18.8]])
    for (let n = 0; n < 4; n++) { const x = R.range(x0, x1), z = R.range(z0, z1); if (zone.breakables.every((b) => Math.abs(b.x - x) > 1.3 || Math.abs(b.z - z) > 1.2)) prop(R.pick(['grave', 'tyre', 'crate', 'clinbin', 'rubble.nave0', 'wheelchair', 'boxes', 'rubble.infirm1', 'barrel', 'grave']), x, z, { variant: R.int(0, 2) }); }

  // ---- the cloister garth: arcades on all four sides, graves and the saint in the middle ----
  for (let x = -24; x <= 24; x += 4) { prop('cloister', x, 16.2); prop('cloister', x, 28.8); }
  for (let z = 20; z <= 26; z += 3) { prop('cloister', -25.5, z, { rot: Math.PI / 2 }); prop('cloister', 25.5, z, { rot: Math.PI / 2 }); }
  prop('saint', 0, 22.4); light(0, 23.2, 5, CANDLE, { i: 0.5, f: 0.4 }); candles(-1.6, 23.8); candles(1.6, 23.8);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const x = -21 + i * 3.2 + (r & 1) * 1.6, z = 19 + r * 3; if (Math.abs(x) > 4) prop('grave', x, z, { variant: (i + r) % 3, rot: (h(i, r) - 0.5) * 0.3 }); }
  for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) prop('grave', 7 + i * 3.4 + (r & 1) * 1.4, 19 + r * 3, { variant: (i * 2 + r) % 3, rot: (h(i + 9, r) - 0.5) * 0.3 });
  prop('wheelchair', -6, 26, { rot: 0.4 }); prop('gurney', 9.4, 26.4, { rot: -0.2 }); candles(-12, 20.4); candles(14, 23.4);
  for (let n = 0; n < 6; n++) decals.push({ t: 'wax', x: R.range(-22, 22), z: R.range(18, 27), r: R.range(0.5, 1.1) });

  // ---- side streets and the lower road ----
  prop('car.blue', -31.2, -12, { rot: 1.5 }); prop('ambulance', 31, -10, { rot: 1.75, burnt: 1 }); prop('gurney', 30, 24, { rot: 1.4 }); prop('wheelchair', 32.2, 24.1); prop('car.burnt', -30.6, 22, { rot: 1.4, burnt: 1 });
  prop('ambulance', 18, 35.6, { rot: -0.05 }); prop('car.blue', -22, 35, { rot: 0.1 }); prop('car.burnt', -48, 36, { rot: 3, burnt: 1 }); prop('bench', 46, 31.6);
  for (let x = -56; x <= 58; x += 15) lamp(x, 31.4, (x & 1) === 0);
  for (let x = -62; x <= 62; x += 2) if (R.chance(0.7) && Math.abs(Math.abs(x) - 31) > 3) prop('railing', x, 41, { shape: { hx: 1, hy: 1, hz: 0.1 }, solid: true, stage: R.chance(0.25) ? 2 : 0 });
  for (let x = -60; x <= 60; x += 4) if (Math.abs(Math.abs(x) - 31) > 3) prop('grave', x + R.range(-1, 1), 43.5 + R.range(0, 3), { variant: R.int(0, 2) });

  const clear = (x, z, r) => zone.breakables.every((b) => !b.solid || b.y > 1 || Math.abs(b.x - x) > b.shape.hx + r || Math.abs(b.z - z) > b.shape.hz + r);
  const strips = [[-62, 11.6, 62, 13], [-62, 3, 62, 4.6], [-62, -21.5, 62, -20.4], [-62, 30.8, 62, 32.8], [-35.6, -18, -34, 28], [34, -18, 35.6, 28]];
  const litter = ['papers', 'petals', 'boxes', 'rubble.nave1', 'rubble.block0', 'tyre', 'papers', 'clinbin', 'crate', 'rubble.infirm2', 'petals', 'pills'];
  for (let n = 0; n < 100; n++) {
    const s = R.pick(strips), x = R.range(s[0], s[2]), z = R.range(s[1], s[3]);
    if (Math.abs(x) < 12 && z > -8 && z < 14) continue;
    if (clear(x, z, 0.6)) prop(R.pick(litter), x, z, { solid: false });
  }
  for (let n = 0; n < 30; n++) decals.push({ t: 'wax', x: R.range(-62, 62), z: R.pick([R.range(1, 4.5), R.range(11.5, 15), R.range(-30, -26), R.range(30, 33)]), r: R.range(0.4, 1) });
  for (let n = 0; n < 24; n++) decals.push({ t: 'stain', x: R.range(-60, 60), z: R.range(-40, 40), r: R.range(0.8, 2) });
  for (let n = 0; n < 50; n++) decals.push({ t: 'crack', x: R.range(-60, 60), z: R.range(-40, 40), r: R.range(1.5, 4) });
  for (let n = 0; n < 8; n++) decals.push({ t: 'puddle', x: R.range(-60, 60), z: R.pick([R.range(5.6, 10.8), R.range(-25, -22.5), R.range(34, 37.5)]), r: R.range(0.7, 1.5) });
  for (const [x0, x1, z] of [[-64, 64, 8.1]]) decals.push({ t: 'redline', x0, x1, z });

  for (const [x, z] of [[10.3, 5.2], [-44.2, 4.2], [53.6, 3.6], [-4.4, -26.4], [49.2, 27.6], [-12.4, -12.2], [24.6, 3.5]]) prop('canister', x, z, { explosive: 2.8, hp: 10, variant: 1 });
  prop('fuel', -15.2, 12.6, { explosive: 4.4, hp: 16 });
}
const h = (a, b) => ((Math.sin(a * 127.1 + b * 311.7) * 43758.5453) % 1 + 1) % 1;
