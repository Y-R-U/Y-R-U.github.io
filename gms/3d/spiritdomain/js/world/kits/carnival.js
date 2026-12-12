import { buildBuilding } from '../building.js';

// Dimension 8, The Carnival That Stayed. The Hall of Mirrors closes the sawdust midway to the north; south of the
// promenade the rides still stand in the mud: the big wheel (a quarter of it gone), the carousel, dodgems, helter-skelter.
export const meta = {
  id: 8, kit: 'carnival', name: 'The Carnival That Stayed',
  size: { w: 144, d: 108 }, anchor: { x: 0, z: 2.5 }, edge: { a: 66, b: 50, n: 4.5 },
  radii: [9, 14, 20, 27, 36, 48, 95],
};

const SOLID = {
  bulbpole: [0.2, 0.2], bench: [0.85, 0.35], bin: [0.35, 0.3], clownbin: [0.4, 0.35], bigwheel: [6.8, 0.6], carousel: [3.4, 2.9], helter: [1.3, 1.2], dodgem: [0.85, 0.7], dodgerail: [1, 0.25],
  ghostcar: [0.95, 0.6], coconut: [1.5, 0.9], popcorn: [0.8, 0.6], floss: [0.8, 0.6], ducks: [1.4, 1], strength: [0.5, 0.45], booth: [0.7, 0.6], funletter: [0.9, 0.3], teacup: [1.1, 0.95],
  mirrorS: [0.6, 0.2], caravanP: [2, 0.95], prizes: [1.1, 0.4], horse: [0.9, 0.3],
  'car.red': [2.1, 0.95], 'car.blue': [2.1, 0.95], skip: [1.4, 0.7], crate: [0.5, 0.45], barrel: [0.35, 0.3], railing: [1, 0.1], anchor: [0.8, 0.65], canister: [0.28, 0.28], fuel: [0.75, 0.45], fence: [1, 0.1],
};
const FLAM = new Set(['bench', 'crate', 'boxes', 'papers', 'coconut', 'popcorn', 'floss', 'booth', 'prizes', 'horse', 'caravanP', 'dodgerail', 'ghostcar', 'balloons']);
const TOUGH = { bigwheel: 900, carousel: 500, helter: 420, dodgem: 70, caravanP: 160, funletter: 120, strength: 90, teacup: 110, anchor: 1e9, skip: 120, 'car.red': 90, 'car.blue': 90, coconut: 60 };
const BULB = 'ffd070', RED = 'ff6048';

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
  const lamp = (x, z, lit = true, r = 4.5) => { prop('bulbpole', x, z, { variant: lit ? 0 : 1 }); if (lit) light(x, z + 0.4, r, BULB, { i: 0.6, f: 0.35 }); };
  const B = (s) => buildBuilding(zone, s);

  // ---- ground ----
  rect('field', -72, -54, 72, 54);
  rect('pave', -66, -30, 66, -20); rect('pave', -66, 2.5, 66, 15); rect('pave', -66, 30, 66, 41.25);
  rect('pave', -36.25, -54, -26.25, 54); rect('pave', 26.25, -54, 36.25, 54);
  rect('alley', -14, -20, -10, -7.5); rect('alley', 10, -20, 14, -7.5);
  road(-72, -25.625, 72, -21.875, 'x'); road(-72, 5, 72, 11.25, 'x'); road(-72, 33.125, 72, 38.125, 'x');
  road(-33.75, -54, -28.75, 54, 'z'); road(28.75, -54, 33.75, 54, 'z');
  rect('midway', -14, -7.5, 14, 4.4); rect('midway', -13, 12, 13, 13.6);
  rect('field', -26.5, 15, 26.5, 30); rect('midway', -26.5, 15, 26.5, 16.4); rect('dodgem', 10, 18, 23.5, 28);
  for (const [x0, z0, x1, z1] of [[-26, -19, -16, -11.5], [16, -19, 25, -12], [-57, -19, -40, -12], [39, -18, 58, -11], [-57, 15.8, -37, 18.8], [38, 15.8, 58, 18.8]]) rect('yard', x0, z0, x1, z1);
  decals.push({ t: 'ring', x: 0, z: -1.2, r: 5 });

  // ---- the Hall of Mirrors closes the midway ----
  B({ name: 'Hall of Mirrors', x0: -10, zFront: -7.5, w: 10, d: 5, F: 3, style: 'mirror', roof: 'tilesC', crack: 0.3, hollow: 1,
    front: ['gpwpdpdpwg', 'pwwwpwwwpp', 'gpwwpwwpgp'], paper: ['bare', 'bare', 'bare'], floor: ['carpet', 'boards', 'boards'],
    bites: [{ i: 0.4, j: 0.4, r: 1.2, h: 0.6, k: 0.8 }, { i: 8.4, j: 3.2, r: 2.2, h: 1.8, k: 1.1 }], burnt: 0.03,
    furniture: [['mirrorS', 1.5, 1.6, 0], ['mirrorS', 3, 2.6, 0, { variant: 1 }], ['mirrorS', 6, 2.6, 0], ['mirrorS', 7.5, 1.6, 0, { variant: 1 }], ['mirrorS', 4.5, 3.8, 0], ['booth', 4.5, 1.2, 0]],
    signs: [['sign.mirrors', 4.5, 2.1, { shape: { hx: 4, hy: 1.5, hz: 0.5 } }]] });
  light(0, -5.6, 7, 'e0e4ff', { i: 0.55, f: 0.15 }); light(-4, -6.2, 3, BULB, { i: 0.7, f: 0.6 }); light(4, -6.2, 3, RED, { i: 0.6, f: 0.7 });

  // ---- north side of the Promenade ----
  B({ name: 'Ghost Train', x0: -28, zFront: 2.5, w: 4, d: 4, F: 2, style: 'ghost', front: ['dpdp', 'pwbp'], roof: 'flatC', paper: ['bare', 'bare'], floor: ['lino', 'boards'], hollow: 1,
    bites: [{ i: 3.3, j: 2.2, r: 0.9, h: 1, k: 0.9 }], furniture: [['ghostcar', 1.2, 2, 0], ['ghostcar', 2.6, 3, 0, { variant: 1 }]],
    signs: [['sign.ghost', 1.5, 1.05, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  light(-24, 3.4, 4, '8cf080', { i: 0.5, f: 0.8 });
  prop('ghostcar', -26.4, 4.2, { rot: 0.2 }); prop('ghostcar', -22, 4.6, { rot: -0.3, variant: 1 });
  B({ name: 'Candyfloss', x0: -20, zFront: 2.5, w: 3, d: 4, F: 2, style: 'caravan', front: ['sds', 'wbw'], roof: 'tilesY', paper: ['floral', 'bare'], floor: ['lino'],
    bites: [{ i: 0, j: 1.4, r: 0.6, h: 1.1, k: 1 }], furniture: [['floss', 1, 2.2], ['counter', 1.5, 0.8]], signs: [['sign.floss', 1, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  B({ name: 'Penny Arcade', x0: 14, zFront: 2.5, w: 4, d: 4, F: 2, style: 'gilt', front: ['ssds', 'wwbw'], roof: 'flatC', paper: ['damask', 'bare'], floor: ['carpet', 'boards'], crack: 0.25,
    bites: [{ i: 0, j: 2.4, r: 0.8, h: 1.05, k: 0.9 }], furniture: [['pennyfall', 1, 2.5], ['pennyfall', 2, 2.5], ['pennyfall', 3, 2.5], ['counter', 2.4, 1]],
    signs: [['sign.arcade', 1.5, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  light(18, 3.4, 5, BULB, { i: 0.6, f: 0.5 });
  B({ name: 'Madame Zola', x0: 22, zFront: 2.5, w: 3, d: 5, F: 2, style: 'caravan', front: ['pds', 'wbw'], roof: 'tilesC', paper: ['damask', 'bare'], floor: ['carpetblue', 'boards'],
    bites: [{ i: 2.4, j: 3.2, r: 0.8, h: 0.7, k: 0.9 }], furniture: [['table', 1.4, 2], ['armchair', 1.4, 2.8], ['lampFloor', 2.2, 1]],
    signs: [['sign.zola', 1, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }], ['sign.eye', 1, 1.55, { shape: { hx: 1, hy: 1, hz: 0.4 } }]] });
  light(23, 3.4, 3, 'b080ff', { i: 0.6, f: 0.4 });
  prop('strength', 27.6, 4.2); prop('balloons', 12.8, 4, { variant: 1 });

  B({ name: 'Winter Quarters', x0: -60, zFront: 2.5, w: 5, d: 5, F: 3, style: 'caravan', front: ['pwdwp', 'wwwww', 'wbwbw'], roof: 'tilesC', paper: ['floral', 'stripe', 'floral'], floor: ['carpet', 'carpet', 'boards'],
    bites: [{ i: 4.4, j: 1, r: 0.8, h: 0.5, k: 0.8 }, { i: 1, j: 3, r: 1, h: 2.2, k: 1 }], rooms: [{ s: 1, j: 2, from: 0, to: 4, paper: 'floral' }],
    furniture: [['counter', 2, 1.2], ['armchair', 3.6, 2.2], ['bed', 1, 0.6, 1], ['bed', 3, 0.6, 1], ['wardrobe', 4, 3, 1]] });
  B({ name: 'Prize Bingo', x0: -50, zFront: 2.5, w: 4, d: 4, F: 2, style: 'gilt', front: ['sdss', 'wwbw'], roof: 'flatC', paper: ['damask', 'bare'], floor: ['carpet', 'boards'],
    bites: [{ i: 2.6, j: 1.6, r: 0.9, h: 1.05, k: 0.9 }], furniture: [['prizes', 1, 2.6], ['prizes', 3, 2.6], ['counter', 2, 1.2]],
    signs: [['sign.bingo', 1.5, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  B({ name: 'Big Top Bar', x0: -42, zFront: 2.5, w: 4, d: 4, F: 2, style: 'canvas', front: ['sdsp', 'wwww'], roof: 'tilesC', paper: ['green', 'bare'], floor: ['boards', 'boards'],
    bites: [{ i: 0.2, j: 0.2, r: 0.5, h: 0.7, k: 0.7 }], burnt: 0.1, furniture: [['counter', 1.5, 1], ['table', 3, 1.5], ['stool', 2, 0.6], ['bed', 2, 2, 1]],
    signs: [['sign.bigtop', 1.5, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  light(-40, 3.2, 4.5, BULB, { i: 0.5, f: 0.3 });
  B({ name: 'Showmens Terrace', x0: 36, zFront: 2.5, w: 7, d: 4, F: 3, style: 'hoard', front: ['wdwbpwd', 'wwbwpww', 'bwwwpbw'], roof: 'tilesY', paper: ['floral', 'stripe', 'bare'], floor: ['boards', 'boards', 'carpetblue'],
    bites: [{ i: 0, j: 0, r: 1.4, h: 0.6, k: 0.62 }, { i: 5, j: 2.5, r: 0.6, h: 2.1, k: 1 }],
    rooms: [{ s: 1, j: 1, from: 1, to: 6, paper: 'bare' }, { s: 2, j: 2, from: 2, to: 6, paper: 'stripe' }],
    furniture: [['sofa', 1.7, 0.6, 1], ['tv', 2.7, 0.7, 1], ['bed', 3, 1.3, 2], ['wardrobe', 4, 1.5, 2], ['bath', 5, 2.8, 2], ['bed', 1.5, 2.5, 1]] });
  B({ name: 'Coconut Shy', x0: 50, zFront: 2.5, w: 5, d: 4, F: 1, style: 'hoard', front: ['sssds'], roof: 'tilesC', paper: ['bare'], floor: ['boards'],
    bites: [{ i: 4.5, j: 1, r: 1, h: 0.4, k: 0.8 }], furniture: [['coconut', 1.5, 1.6], ['prizes', 3.5, 2.6], ['crate', 3.6, 1.2]], signs: [['sign.shy', 2, 0.95, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });

  // ---- Showmen's Row, north ----
  const lane = (o) => B({ zFront: -27.5, d: 4, roof: 'flatC', paper: ['bare', 'stripe', 'bare'], floor: ['boards', 'boards', 'boards'], ...o });
  lane({ name: 'Showmens Row 1', x0: -58, w: 4, F: 2, style: 'caravan', roof: 'tilesY', front: ['wdww', 'wwbw'], bites: [{ i: 3, j: 1, r: 0.6, h: 0.8, k: 0.8 }], furniture: [['bed', 1.6, 2, 1]] });
  lane({ name: 'Showmens Row 3', x0: -50, w: 3, F: 2, style: 'hoard', front: ['wdw', 'bwb'], bites: [{ i: 1, j: 2.4, r: 0.5, h: 1.1, k: 1 }], furniture: [['sofa', 1, 2.4, 1]] });
  lane({ name: 'Paint Shop', x0: -44, w: 3, F: 1, style: 'hoard', front: ['gdg'], bites: [{ i: 2, j: 1, r: 0.9, h: 0.2, k: 0.6 }], furniture: [['horse', 1, 2, 0, { variant: 1 }], ['barrel', 2, 1.2]] });
  lane({ name: 'Sideshow', x0: -26, w: 4, F: 2, style: 'canvas', roof: 'tilesC', front: ['pdps', 'wwww'], bites: [{ i: 3.6, j: 1, r: 0.6, h: 0.7, k: 0.75 }], furniture: [['booth', 1, 1.2], ['crate', 2.6, 2.2]], signs: [['sign.side', 1.5, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  lane({ name: 'Toffee Apples', x0: -16, w: 5, F: 2, style: 'gilt', front: ['sdssd', 'wwwbw'], bites: [{ i: 0.4, j: 0, r: 0.5, h: 0.6, k: 0.8 }, { i: 3, j: 2.5, r: 0.5, h: 1.05, k: 1 }], furniture: [['counter', 1.5, 1], ['popcorn', 3.5, 2.2], ['bed', 1.2, 0.5, 1]], signs: [['sign.toffee', 2, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  lane({ name: 'Ride Store', x0: -5, w: 5, F: 1, style: 'hoard', front: ['ggdgg'], paper: ['bare'], floor: ['lino'], bites: [{ i: 3.5, j: 2, r: 1, h: 0.3, k: 0.8 }], furniture: [['teacup', 1.5, 2, 0, { variant: 2 }], ['horse', 3.6, 2.6]] });
  lane({ name: 'Showmens Row 9', x0: 6, w: 4, F: 2, style: 'caravan', front: ['wdww', 'wwbw'], bites: [{ i: 3.4, j: 0.4, r: 0.8, h: 0.5, k: 0.75 }], furniture: [['bed', 2, 0.55, 1]] });
  lane({ name: 'Showmens Row 11', x0: 15, w: 5, F: 2, style: 'hoard', roof: 'tilesC', front: ['wdwwb', 'wwbww'], bites: [{ i: 1, j: 1.5, r: 0.8, h: 0.9, k: 0.9 }] });
  lane({ name: 'Lost Children', x0: 36, w: 5, F: 1, style: 'caravan', front: ['pwdwp'], bites: [{ i: 4, j: 2, r: 0.9, h: 0.6, k: 0.8 }], furniture: [['bench', 1.2, 1.4], ['prizes', 3.4, 1.4], ['bench', 1.2, 2.6]], signs: [['sign.lost', 2, 0.95, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  lane({ name: 'Showmens Row 21', x0: 47, w: 4, F: 2, style: 'caravan', roof: 'tilesY', front: ['wdww', 'wwbw'], bites: [{ i: 0.5, j: 0, r: 0.5, h: 0.7, k: 0.8 }], furniture: [['wardrobe', 1.5, 0.7, 1]] });

  // ---- south of the rides: the generator and the sheds ----
  const south = (o) => B({ zFront: 30, d: 4, F: 1, paper: ['bare'], floor: ['boards'], roof: 'flatC', ...o });
  south({ name: 'Generator House', x0: -58, w: 5, style: 'hoard', front: ['pgdgp'], bites: [{ i: 1.5, j: 2.2, r: 0.9, h: 0.5, k: 0.5 }], furniture: [['barrel', 2, 1.5], ['crate', 3, 2], ['barrel', 1, 2.8]] });
  south({ name: 'Costume Store', x0: -44, w: 3, style: 'canvas', roof: 'tilesC', front: ['pdp'], bites: [{ i: 2.6, j: 1, r: 0.5, h: 0.5, k: 0.9 }], furniture: [['wardrobe', 1, 1.5], ['boxes', 2, 2.4]] });
  south({ name: 'Ticket Office', x0: 37, w: 4, style: 'gilt', front: ['psdp'], bites: [{ i: 0.5, j: 1, r: 1.2, h: 0.3, k: 0.7 }], furniture: [['booth', 2, 1.2], ['papers', 2, 2.6]] });
  south({ name: 'Animal Sheds', x0: 47, w: 6, style: 'hoard', front: ['gpdgpg'], floor: ['boards'], bites: [{ i: 4, j: 1, r: 1.4, h: 0.3, k: 0.7 }], furniture: [['crate', 1.5, 1.5], ['barrel', 1.5, 2.8], ['boxes', 4.2, 2.4]] });

  // ---- the midway ----
  prop('anchor', 0, 2.5);
  for (const [x, z] of [[-9.5, -4], [9.5, -4], [-9.5, 12.6], [9.5, 12.6]]) lamp(x, z, true, 5.5);
  prop('popcorn', -11.4, -3.6); light(-11.4, -3.2, 2.6, 'ffe0a0', { i: 0.5, f: 0.3 }); prop('floss', 11.4, -3.8);
  prop('funletter', -2.6, -5.2, { variant: 0 }); prop('funletter', -0.2, -5.2, { variant: 1 }); prop('funletter', 2.4, -5.2, { variant: 2 });
  light(-2.4, -4.6, 3, RED, { i: 0.6, f: 0.8 });
  prop('clownbin', -7.4, -2.1); prop('clownbin', 7.6, -2.2); prop('bench', -6, 12.4); prop('bench', 6, 12.4);
  prop('balloons', 12, 0.8); prop('ducks', -11.4, 0.6); prop('prizes', 11.6, -1.2, { solid: false });
  prop('bunting', 0, -4.1, { solid: false }); prop('bunting', 0, 13.8, { solid: false, variant: 1 });
  for (const [x, z] of [[-3, 3.6], [2.4, -2.8], [-6, 0.6], [5.4, 2.2]]) decals.push({ t: 'tickets', x, z, r: 1.2 });

  // ---- the Promenade (the high street) ----
  prop('car.red', -22.5, 8.4, { rot: 0.07, burnt: 0.6 }); prop('caravanP', -18, 7, { rot: 3.2, variant: 1 });
  prop('car.blue', 26.2, 6.6, { rot: -0.2 }); prop('teacup', 15.6, 7.8, { rot: 0.4 }); prop('caravanP', 43, 8.6, { rot: 0.12 }); prop('car.red', -43, 7, { rot: -0.3 }); prop('caravanP', 56, 7, { rot: 2.9, variant: 1 });
  prop('horse', 24.6, 9.2, { rot: 0.8 }); prop('horse', -15.4, 10.4, { rot: -1.2, variant: 1 });
  for (let x = -58; x <= 60; x += 14.5) if (Math.abs(x) > 13) lamp(x + 6, 3.9, R.chance(0.6));
  prop('booth', -27.4, 4.4); prop('booth', 30.8, 12.6, { rot: 1.57 });

  // ---- yards behind the north row ----
  prop('skip', -12, -15.6); prop('bin', -11, -11); prop('barrel', 12, -12); prop('crate', 13.2, -9); prop('horse', 13.1, -16.5, { rot: 1 });
  for (const [a, b] of [[-28, -14], [14, 28], [-60, -36], [36, 60]]) for (let x = a + 1; x < b; x += 2) if (R.chance(0.6)) prop('fence', x, -16.5, { shape: { hx: 1, hy: 1, hz: 0.1 }, solid: true, stage: R.chance(0.3) ? 2 : 0 });
  for (const [x, z] of [[-21, -14], [21, -13.5], [-46, -14], [48, -14]]) prop(R.pick(['caravanP', 'teacup', 'horse']), x, z, { rot: R.range(-0.4, 0.4) });
  prop('caravanP', -20, -23.8, { rot: 3.1 }); prop('car.blue', 4, -23.5, { rot: 0.2 });
  for (let x = -54; x <= 58; x += 16) lamp(x, -20.8, R.chance(0.5));
  for (const [x0, z0, x1, z1] of [[-26, -19, -16, -11.5], [16, -19, 25, -12], [-57, -19, -40, -12], [39, -18, 58, -11], [-57, 15.8, -37, 18.8], [38, 15.8, 58, 18.8]])
    for (let n = 0; n < 4; n++) { const x = R.range(x0, x1), z = R.range(z0, z1); if (zone.breakables.every((b) => Math.abs(b.x - x) > 1.3 || Math.abs(b.z - z) > 1.2)) prop(R.pick(['crate', 'tyre', 'boxes', 'rubble.hoard0', 'barrel', 'horse', 'rubble.canvas1', 'balloons', 'prizes']), x, z); }

  // ---- the rides ----
  prop('bigwheel', -14.4, 27.8, { variant: 1 }); light(-14.4, 24, 7, BULB, { i: 0.45, f: 0.4 }); light(-19, 22, 3, RED, { i: 0.5, f: 0.9 });
  for (const [x, z] of [[-24.4, 21], [-7, 21.4]]) prop('booth', x, z);
  prop('carousel', 1.5, 22.6); light(1.5, 22, 6, 'ffd890', { i: 0.7, f: 0.35 });
  for (const [x, z, r] of [[-3.6, 18, 0.8], [6.4, 27.6, -0.5]]) prop('horse', x, z, { rot: r });
  for (let x = 11; x < 23.5; x += 2) { prop('dodgerail', x + 1, 18.2, { shape: { hx: 1, hy: 0.6, hz: 0.25 } }); if (x < 15 || x > 18) prop('dodgerail', x + 1, 27.8, { shape: { hx: 1, hy: 0.6, hz: 0.25 } }); }
  for (const [x, z, r, v] of [[13.4, 21.4, 0.6, 0], [18.6, 20.6, 2.4, 1], [15.6, 25, -0.8, 2], [21, 24.8, 1.2, 3]]) prop('dodgem', x, z, { rot: r, variant: v });
  light(16.8, 23, 5.5, '80a0ff', { i: 0.35, f: 0.9 });
  prop('helter', 24.6, 18.4); light(24.6, 19.8, 3.5, BULB, { i: 0.5, f: 0.4 });
  prop('coconut', -22, 18.8); prop('strength', 8.2, 18.2); prop('popcorn', -6.2, 28.2); prop('ducks', 8.6, 27.4);
  for (const [x, z] of [[-24, 16.8], [-6, 16.8], [10, 16.6], [-12, 28.8], [20, 28.8]]) lamp(x, z, x !== -12, 4.5);
  decals.push({ t: 'cable', x0: -55, z0: 27, x1: -16, z1: 24 }, { t: 'cable', x0: -16, z0: 24, x1: 1.5, z1: 22 }, { t: 'cable', x0: 1.5, z0: 22, x1: 16, z1: 23 });

  // ---- side streets and the lower road ----
  prop('car.blue', -31.2, -12, { rot: 1.5 }); prop('caravanP', 31, -10, { rot: 1.65 }); prop('car.red', -30.6, 22, { rot: 1.4 });
  prop('caravanP', 18, 35.6, { rot: -0.05 }); prop('car.blue', -22, 35, { rot: 0.1 }); prop('car.red', -48, 36, { rot: 3 }); prop('teacup', 46, 31.6, { variant: 1 });
  for (let x = -56; x <= 58; x += 15) lamp(x, 31.4, (x & 1) === 0);
  for (let x = -62; x <= 62; x += 2) if (R.chance(0.7) && Math.abs(Math.abs(x) - 31) > 3) prop('fence', x, 41, { shape: { hx: 1, hy: 1, hz: 0.1 }, solid: true, stage: R.chance(0.25) ? 2 : 0 });
  for (let x = -60; x <= 60; x += 10) prop(R.pick(['caravanP', 'teacup', 'balloons', 'horse']), x + R.range(-2, 2), 43 + R.range(0, 2));

  const clear = (x, z, r) => zone.breakables.every((b) => !b.solid || b.y > 1 || Math.abs(b.x - x) > b.shape.hx + r || Math.abs(b.z - z) > b.shape.hz + r);
  const strips = [[-62, 11.6, 62, 13], [-62, 3, 62, 4.6], [-62, -21.5, 62, -20.4], [-62, 30.8, 62, 32.8], [-35.6, -18, -34, 28], [34, -18, 35.6, 28]];
  const litter = ['papers', 'boxes', 'rubble.hoard1', 'rubble.canvas0', 'tyre', 'papers', 'balloons', 'crate', 'rubble.gilt2', 'cable', 'prizes'];
  for (let n = 0; n < 100; n++) {
    const s = R.pick(strips), x = R.range(s[0], s[2]), z = R.range(s[1], s[3]);
    if (Math.abs(x) < 12 && z > -8 && z < 14) continue;
    if (clear(x, z, 0.6)) prop(R.pick(litter), x, z, { solid: false, variant: R.chance(0.5) ? 1 : 0 });
  }
  for (let n = 0; n < 14; n++) decals.push({ t: 'mud', x: R.range(-64, 64), z: R.range(-44, 44), r: R.range(0.7, 1.8) });
  for (let n = 0; n < 5; n++) decals.push({ t: 'mud', x: R.range(-24, 24), z: R.range(17, 29), r: R.range(0.8, 1.8) });
  for (let n = 0; n < 30; n++) decals.push({ t: 'straw', x: R.range(-64, 64), z: R.range(-44, 44), r: R.range(1, 3) });
  for (let n = 0; n < 40; n++) decals.push({ t: 'crack', x: R.range(-60, 60), z: R.range(-40, 40), r: R.range(1.5, 4.5) });
  for (let n = 0; n < 18; n++) decals.push({ t: 'popcorn', x: R.range(-13, 13), z: R.pick([R.range(-7, 4), R.range(15, 29)]), r: R.range(0.6, 1.4) });
  for (let n = 0; n < 16; n++) decals.push({ t: 'confetti', x: R.range(-60, 60), z: R.range(-30, 40), r: R.range(1, 2.5) });

  for (const [x, z] of [[10.3, 5.2], [-44.2, 4.2], [53.6, 3.6], [-4.4, -26.4], [49.2, 27.6], [-12.4, -12.2]]) prop('canister', x, z, { explosive: 2.8, hp: 10 });
  prop('fuel', -15.2, 12.6, { explosive: 4.4, hp: 16 }); prop('fuel', -54, 26.6, { explosive: 4.4, hp: 16 });
}
