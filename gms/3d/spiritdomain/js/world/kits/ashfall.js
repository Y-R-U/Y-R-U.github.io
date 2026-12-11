import { buildBuilding } from '../building.js';

// Dimension 1, Ashfall Row. A high street runs across the map with a square in the middle; the cinema closes the view to
// the north, a memorial garden opens it to the south. Street-facing fronts always look at the camera (+Z).
export const meta = {
  id: 1, kit: 'ashfall', name: 'Ashfall Row',
  size: { w: 144, d: 108 }, anchor: { x: 0, z: 2.5 }, edge: { a: 66, b: 50, n: 4.5 },
  radii: [9, 14, 20, 27, 36, 48, 95],
};

const SOLID = {
  lamp: [0.2, 0.2], bench: [0.85, 0.35], bin: [0.35, 0.3], phonebox: [0.55, 0.45], hydrant: [0.25, 0.22], postbox: [0.35, 0.3], bus: [5.4, 1.35],
  'car.red': [2.1, 0.95], 'car.blue': [2.1, 0.95], 'car.burnt': [2.1, 0.95], 'van.ice': [2.4, 1.05], barricade: [1, 0.25], trolley: [0.45, 0.35], crate: [0.5, 0.45], tree: [0.3, 0.3], barrel: [0.35, 0.3],
  sandbags: [1, 0.4], planter: [0.8, 0.4], skip: [1.4, 0.7], table: [0.5, 0.4], tramPole: [0.18, 0.18], grave: [0.4, 0.2], statue: [0.8, 0.6], fence: [1, 0.12],
  trafficlight: [0.18, 0.18], anchor: [0.8, 0.65], bollard: [0.15, 0.15], kiosk: [1.1, 0.8], canister: [0.28, 0.28], fuel: [0.75, 0.45],
};
const FLAM = new Set(['bench', 'barricade', 'crate', 'tree', 'table', 'planter', 'kiosk', 'boxes', 'papers', 'fence']);
const TOUGH = { bus: 220, 'car.red': 90, 'car.blue': 90, 'car.burnt': 60, 'van.ice': 110, anchor: 1e9, statue: 160, skip: 120, phonebox: 50 };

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
  const fire = (x, z, s = 1, y = 0) => { zone.fires.push({ x, y, z, s }); decals.push({ t: 'scorch', x, z, r: 1.3 * s + 0.4 }); };
  const light = (x, z, r, color, o = {}) => zone.lights.push({ x, z, r, color, ...o });

  // ---- ground plan (painted in this order) ----
  rect('dirt', -72, -54, 72, 54);
  rect('pave', -66, -30, 66, -20); rect('pave', -66, 2.5, 66, 15); rect('pave', -66, 30, 66, 41.25);
  rect('pave', -36.25, -54, -26.25, 54); rect('pave', 26.25, -54, 36.25, 54);
  rect('pave', -14, -7.5, 14, 2.5); rect('alley', -14, -20, -10, -7.5); rect('alley', 10, -20, 14, -7.5);
  road(-72, -25.625, 72, -21.875, 'x'); road(-72, 5, 72, 11.25, 'x'); road(-72, 33.125, 72, 38.125, 'x');
  road(-33.75, -54, -28.75, 54, 'z'); road(28.75, -54, 33.75, 54, 'z');
  rect('square', -13, -6.25, 13, 13.125);
  rect('grass', -14, 16.25, 14, 28.75); rect('path', -1.5, 13.125, 1.5, 30); rect('path', -12, 21.25, 12, 23.125);
  decals.push({ t: 'inlay', x0: -13, z0: -6.25, x1: 13, z1: 13.125 });
  decals.push({ t: 'medallion', x: 0, z: 2.5, r: 5 });
  decals.push({ t: 'zebra', x: -17.5, z: 8.125, w: 3, d: 5.6 }, { t: 'zebra', x: 17.5, z: 8.125, w: 3, d: 5.6 });

  const B = (s) => buildBuilding(zone, s);

  // ---- the square: cinema ----
  B({ name: 'The Majestic', x0: -10, zFront: -7.5, w: 10, d: 5, F: 3, style: 'deco', roof: 'flat', crack: 0.25,
    front: ['pssdddsssp', 'pwwppppwwp', 'pwwppppwwp'], paper: ['damask', 'damask', 'damask'], floor: ['carpet', 'carpet', 'carpet'],
    bites: [{ i: 9.5, j: 0.5, r: 0.9, h: 0.5, k: 0.75 }, { i: 5.2, j: 2.9, r: 2.1, h: 2.4, k: 1.2 }], burnt: 0.08, hollow: 1,
    rooms: [{ s: 1, j: 1, from: 5, to: 9, paper: 'damask' }],
    furniture: [...[1.3, 2.15, 3].flatMap((j, r) => [1, 2.1, 3.2, 4.3, 5.4, 6.5, 7.6, 8.5].filter((_, k) => (k * 3 + r * 5) % 7 !== 2).map((i) => ['seat', i, j, 0])), ['screen', 4.5, 4.35, 0, { solid: false, shape: { hx: 4.4, hy: 6, hz: 0.3 } }], ['rubble.deco2', 6.2, 3.5, 0], ['rubble.deco1', 2.6, 3.7, 0], ['counter', 2.1, 0.55, 0], ['projector', 7, 0.6, 2]],
    signs: [['sign.marquee', 4.5, 1.02, { shape: { hx: 5, hy: 1.4, hz: 1 } }], ['sign.cinema', 4.5, 2.0, { shape: { hx: 4, hy: 2, hz: 0.5 } }], ['poster.a', 0, 0.14], ['poster.b', 9, 0.14]] });
  light(0, -5.5, 7.5, 'ffb35a', { i: 0.75, f: 0.12 }); light(0, -6.5, 5, 'ff3b4e', { i: 0.7, f: 0.3 });

  // ---- north side of the high street ----
  B({ name: 'SuperSava', x0: -28, zFront: 2.5, w: 7, d: 5, F: 1, style: 'concrete', front: ['sssgsdp'], roof: 'flat', paper: ['tile'], floor: ['lino'],
    bites: [{ i: 2.2, j: 1.6, r: 1.5, h: 0.3, k: 0.9 }, { i: 5.5, j: 4.5, r: 0.6, h: 0.3, k: 1 }], burnt: 0.06,
    furniture: [['shelf.a', 1, 1.1], ['shelf.b', 2, 1.1], ['shelf.c', 3, 1.1], ['shelf.b', 1, 2.1], ['shelf.a', 2, 2.1], ['shelf.b', 3.1, 2.1], ['shelf.c', 1.4, 3.1], ['shelf.a', 2.4, 3.1], ['shelf.b', 4.8, 1.5], ['shelf.a', 5.6, 2.9], ['freezer', 4.5, 3.6], ['checkout', 2.8, 0.1], ['checkout', 4.6, 0.3], ['trolley', 1.3, 0.35]],
    signs: [['sign.super', 3, 1.0, { shape: { hx: 5, hy: 1.4, hz: 0.5 } }], ['awning.orange', 0, 0.6], ['awning.orange', 1, 0.6], ['awning.orange', 2, 0.6], ['awning.orange', 5, 0.6]] });
  light(-21, 0.5, 6, 'ffc27a', { i: 0.55, f: 0.2 });

  B({ name: 'Polar Parlour', x0: 14, zFront: 2.5, w: 4, d: 4, F: 2, style: 'candy', front: ['sdss', 'wwbw'], roof: 'flat', paper: ['mint', 'stripe'], floor: ['checkpink', 'boards'], crack: 0.2,
    bites: [{ i: 0, j: 2.2, r: 0.8, h: 1.1, k: 0.9 }, { i: 3.5, j: 0, r: 0.2, h: 1.3, k: 0.9 }],
    rooms: [{ s: 0, j: 1, from: 0, to: 3, paper: 'mint' }, { s: 1, j: 1, from: 1, to: 3, paper: 'stripe' }],
    furniture: [['counterIce', 2.2, 0.5], ['stool', 0.2, 0.3], ['bed', 2.2, 0.5, 1], ['wardrobe', 3, 0.7, 1], ['sofa', 0.4, 2.6, 1]],
    signs: [['sign.icecream', 1.5, 1.0, { shape: { hx: 4, hy: 1, hz: 0.5 } }], ['awning.pink', 0, 0.6], ['awning.pink', 2, 0.6], ['awning.pink', 3, 0.6]] });
  light(18, 3.2, 6, 'ff9ac0', { i: 0.75, f: 0.1 });
  prop('sign.cone', 13.1, 3.9, { solid: true, hp: 70, shape: { hx: 0.8, hy: 5, hz: 0.6 } });

  B({ name: 'Wren Pharmacy', x0: 22, zFront: 2.5, w: 3, d: 5, F: 2, style: 'tile', front: ['sds', 'wbw'], roof: 'flat', paper: ['tile', 'green'], floor: ['lino', 'boards'],
    bites: [{ i: 1.2, j: 3.2, r: 0.7, h: 0.6, k: 0.9 }],
    furniture: [['shelf.c', 0.2, 0.75], ['shelf.c', 2, 0.75], ['bath', 1, 2.6, 1], ['bookcase', 0.4, 3.6, 1]],
    signs: [['sign.pharm', 1, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }], ['sign.cross', 2.42, 1.45]] });
  light(27, 3.4, 5.5, '5dffa0', { i: 0.7, f: 0.45 });

  B({ name: 'Ashfall Savings', x0: -60, zFront: 2.5, w: 5, d: 5, F: 2, style: 'stone', front: ['pspsp', 'pwpwp'], roof: 'flat', paper: ['green', 'green'], floor: ['marble', 'boards'],
    bites: [{ i: 4.4, j: 1, r: 0.7, h: 0.5, k: 0.8 }], furniture: [['vault', 3.4, 1.2], ['desk', 3.4, 0.6, 1], ['papers', 4, 0.2], ['counter', 2, 1]],
    signs: [['sign.bank', 2, 1.0, { shape: { hx: 4, hy: 1, hz: 0.5 } }]] });
  B({ name: 'Cafe Cinder', x0: -50, zFront: 2.5, w: 4, d: 4, F: 2, style: 'wood', front: ['sdsp', 'wwww'], roof: 'tilesR', paper: ['stripe', 'floral'], floor: ['checkbw', 'boards'],
    bites: [{ i: 2.6, j: 1.6, r: 0.9, h: 1.05, k: 0.9 }], burnt: 0.22,
    rooms: [{ s: 1, j: 2, from: 1, to: 3, paper: 'floral' }], furniture: [['bed', 2.2, 1.4, 1], ['bookcase', 3, 1.8, 1], ['counter', 1.4, 0.7]],
    signs: [['sign.cafe', 1.5, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }], ['awning.green', 0, 0.6], ['awning.green', 2, 0.6]] });
  B({ name: 'Bubbles Launderette', x0: -42, zFront: 2.5, w: 3, d: 4, F: 2, style: 'teal', front: ['ssd', 'wbw'], roof: 'flat', paper: ['tile', 'bare'], floor: ['checkteal', 'boards'],
    bites: [{ i: 0.2, j: 0.2, r: 0.4, h: 0.7, k: 0.7 }], rooms: [{ s: 0, j: 1, from: 0, to: 2, paper: 'tile' }],
    furniture: [['washer', 0, 0.62], ['washer', 0.5, 0.62], ['washer', 1, 0.62], ['washer', 1.5, 0.62], ['washer', 2, 0.62], ['sofa', 1.2, 1.8, 1]],
    signs: [['sign.laund', 1, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  light(-39, 2, 5, '7fe8ff', { i: 0.5, f: 0.5 });

  B({ name: 'Corbel Court', x0: 36, zFront: 2.5, w: 7, d: 4, F: 3, style: 'brick', front: ['wdwwpwd', 'wwwwpww', 'wwbwpww'], roof: 'flat', paper: ['bare', 'floral', 'stripe'], floor: ['boards', 'boards', 'carpetblue'],
    bites: [{ i: 0, j: 0, r: 1.4, h: 0.6, k: 0.62 }, { i: 5, j: 2.5, r: 0.5, h: 2.1, k: 1 }], burnt: 0.1,
    rooms: [{ s: 1, j: 1, from: 1, to: 6, paper: 'floral' }, { s: 2, j: 2, from: 2, to: 6, paper: 'stripe' }, { s: 0, j: 1, from: 0, to: 3, paper: 'green' }],
    furniture: [['sofa', 1.7, 0.6, 1], ['tv', 2.7, 0.7, 1], ['bed', 3, 1.3, 2], ['wardrobe', 4, 1.5, 2], ['bath', 5, 2.8, 2], ['bookcase', 0.8, 0.7, 0], ['bed', 1.5, 2.5, 1]],
    signs: [] });
  light(41, 2, 4, 'ffb060', { i: 0.5 });
  B({ name: 'The Lamplighter', x0: 50, zFront: 2.5, w: 5, d: 4, F: 2, style: 'wood', front: ['sdssp', 'wwwww'], roof: 'tilesB', paper: ['green', 'damask'], floor: ['boards', 'boards'],
    bites: [{ i: 4.5, j: 1, r: 1, h: 0.4, k: 0.8 }], burnt: 0.35, furniture: [['counter', 1.5, 1], ['table', 3, 1], ['stool', 2, 0.6], ['bed', 3, 2, 1]],
    signs: [['sign.pub', 1.5, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });

  // ---- Cinder Lane, north row ----
  const lane = (o) => B({ zFront: -27.5, d: 4, paper: ['bare', 'floral', 'stripe'], floor: ['boards', 'boards', 'carpetblue'], ...o });
  lane({ name: 'Tannery Row', x0: -58, w: 4, F: 2, style: 'brick', roof: 'tilesB', front: ['wdww', 'wwbw'], bites: [{ i: 3, j: 1, r: 0.6, h: 0.8, k: 0.8 }], furniture: [['bed', 1.6, 2, 1]] });
  lane({ name: 'Number 12', x0: -50, w: 3, F: 2, style: 'plaster', roof: 'tilesR', front: ['wdw', 'wbw'], bites: [{ i: 1, j: 2.4, r: 0.5, h: 1.1, k: 1 }], furniture: [['sofa', 1, 2.4, 1]] });
  lane({ name: 'Number 14', x0: -44, w: 3, F: 1, style: 'wood', roof: 'tilesR', front: ['wdw'], burnt: 0.8, bites: [{ i: 2, j: 1, r: 0.9, h: 0.2, k: 0.6 }], furniture: [['bed', 1, 2]] });
  lane({ name: 'Quill & Sons', x0: -26, w: 5, F: 3, style: 'teal', roof: 'flat', front: ['sdssp', 'wwwww', 'wbwww'], bites: [{ i: 4.6, j: 1, r: 0.6, h: 0.7, k: 0.75 }], rooms: [{ s: 1, j: 1, from: 2, to: 4, paper: 'floral' }, { s: 2, j: 2, from: 1, to: 3, paper: 'green' }], furniture: [['desk', 3.4, 0.6, 1], ['bookcase', 2.6, 0.7, 1]] });
  lane({ name: 'Arcadia Flats', x0: -16, w: 5, F: 2, style: 'plaster', roof: 'flat', front: ['wdwwd', 'wwwbw'], bites: [{ i: 0.4, j: 0, r: 0.5, h: 0.6, k: 0.8 }, { i: 3, j: 2.5, r: 0.5, h: 1.05, k: 1 }], rooms: [{ s: 1, j: 1, from: 0, to: 2, paper: 'stripe' }], furniture: [['bed', 1.2, 0.5, 1], ['sofa', 3, 2.4, 1]] });
  lane({ name: 'Hollis Garage', x0: -5, w: 5, F: 1, style: 'concrete', roof: 'flat', front: ['ggdgg'], paper: ['bare'], floor: ['lino'], bites: [{ i: 3.5, j: 2, r: 1, h: 0.3, k: 0.8 }], furniture: [['crate', 0.2, 2.4], ['barrel', 1, 2.6]] });
  lane({ name: 'Pell Street 3', x0: 6, w: 4, F: 2, style: 'brick', roof: 'tilesR', front: ['wdww', 'wwww'], bites: [{ i: 3.4, j: 0.4, r: 0.8, h: 0.5, k: 0.75 }], rooms: [{ s: 1, j: 1, from: 1, to: 3, paper: 'floral' }], furniture: [['bed', 2, 0.55, 1]] });
  lane({ name: 'Pell Street 5', x0: 15, w: 5, F: 2, style: 'wood', roof: 'tilesB', front: ['wdwws', 'wwbww'], burnt: 0.3, bites: [{ i: 1, j: 1.5, r: 0.8, h: 0.9, k: 0.9 }] });
  lane({ name: 'St Orrin Hall', x0: 36, w: 5, F: 2, style: 'stone', roof: 'tilesB', front: ['pwdwp', 'pwwwp'], bites: [{ i: 4, j: 2, r: 0.9, h: 0.6, k: 0.8 }] });
  lane({ name: 'Number 31', x0: 47, w: 4, F: 2, style: 'candy', roof: 'tilesR', front: ['wdww', 'wwbw'], bites: [{ i: 0.5, j: 0, r: 0.5, h: 0.7, k: 0.8 }], rooms: [{ s: 1, j: 1, from: 0, to: 2, paper: 'stripe' }], furniture: [['wardrobe', 1.5, 0.7, 1]] });

  // ---- south row: low, opened up, so it never hides the high street ----
  const south = (o) => B({ zFront: 30, d: 4, F: 1, paper: ['bare'], floor: ['boards'], roof: 'flat', ...o });
  B({ name: 'St Orrin', x0: -58, zFront: 30, w: 6, d: 4, F: 1, style: 'stone', roof: 'none', cornice: false, front: ['pwddwp'], paper: ['bare'], floor: ['marble'],
    bites: [{ i: 1.5, j: 2.2, r: 0.9, h: 0.5, k: 0.5 }, { i: 5, j: 0, r: 0.4, h: 0.7, k: 0.8 }], furniture: [['pew', 1.2, 1.2], ['pew', 3.6, 1.2], ['pew', 1.2, 1.9], ['pew', 3.7, 1.9], ['pew', 3.6, 2.6], ['altar', 2.5, 3.2]] });
  B({ name: 'Clock tower', x0: -44, zFront: 28.75, w: 2, d: 2, F: 3, style: 'stone', roof: 'none', cornice: false, front: ['dp', 'pp', 'ww'], paper: ['bare'], bites: [{ i: 1.6, j: 0.5, r: 0.2, h: 2.2, k: 0.8 }],
    signs: [['sign.clock', 0.5, 1.5, { shape: { hx: 1, hy: 2, hz: 0.3 } }]] });
  south({ name: 'Fishmonger', x0: -26, w: 4, style: 'tile', front: ['sdss'], floor: ['checkteal'], bites: [{ i: 1, j: 2, r: 1.3, h: 0.4, k: 0.8 }], furniture: [['counter', 1.5, 1.6], ['freezer', 2.6, 2.4], ['shelf.b', 0.6, 2.8]] });
  south({ name: 'Toy shop', x0: 17, w: 4, style: 'candy', front: ['sdsp'], floor: ['checkbw'], bites: [{ i: 2.4, j: 1.8, r: 1.2, h: 0.3, k: 0.8 }], furniture: [['shelf.a', 1, 1.8], ['shelf.c', 2, 1.8], ['shelf.b', 1.4, 2.8], ['boxes', 3, 1]] });
  south({ name: 'Tailor', x0: 37, w: 4, style: 'brick', front: ['sdsw'], bites: [{ i: 0.5, j: 1, r: 1.2, h: 0.3, k: 0.7 }], furniture: [['counter', 2, 1.2], ['bookcase', 2, 2.6], ['sofa', 1, 2]] });
  south({ name: 'Depot', x0: 47, w: 6, style: 'concrete', front: ['gspgsp'], floor: ['lino'], bites: [{ i: 4, j: 1, r: 1.4, h: 0.3, k: 0.7 }], furniture: [['crate', 1, 2], ['crate', 1.5, 2.1], ['crate', 1.2, 2.6], ['barrel', 3, 2.4]] });

  // ---- the square ----
  prop('anchor', 0, 2.5);
  for (const [x, z] of [[-9.5, -4], [9.5, -4], [-9.5, 11.4], [9.5, 11.4]]) { prop('lamp', x, z); light(x, z + 0.4, 5.5, 'ffc56e', { i: 0.8, f: 0.06 }); }
  prop('bench', -6, -4.2); prop('bench', 6, -4.2); prop('bench', -5, 11.6); prop('planter', -11.6, 1); prop('planter', 11.6, 1); prop('planter', -11.6, 5); prop('planter', 4.5, 11.9);
  prop('bin', -7.4, -4.1); prop('bin', 8, 11.6); prop('phonebox', -12, -5.2); prop('postbox', 12.4, -4.6); prop('kiosk', 8.4, 5.2); prop('papers', 6.2, 6.4); prop('papers', -3.2, -3);
  light(8.4, 6, 4, 'ffb35a', { i: 0.5, f: 0.1 });
  for (const x of [-4, -2, 2, 4]) prop('bollard', x, 12.6);

  // ---- high street ----
  prop('bus', -21.5, 8.6, { rot: 0.07 });
  prop('car.red', 26.2, 6.6, { rot: -0.2 }); prop('car.burnt', 12.6, 8.2, { rot: 0.35, burnt: 1 }); fire(12.9, 8, 1, 0.9);
  prop('van.ice', 20.6, 9.7, { rot: 0.06 }); prop('car.blue', 43, 9.2, { rot: 0.12 }); prop('car.burnt', -43, 7, { rot: -0.3, burnt: 1 }); fire(-43.4, 7, 1, 0.9);
  prop('car.red', 56, 7, { rot: 2.9 }); prop('barricade', -31, 4.4); prop('barricade', -33, 4.5); prop('barricade', -29, 4.4); prop('sandbags', -30.5, 12.2); prop('sandbags', -32.6, 12.2);
  prop('cone', -27.4, 5.4); prop('cone', -27, 6.6); prop('cone', 25.8, 10); prop('cone', 26.4, 8.8);
  for (let x = -58; x <= 60; x += 14.5) if (Math.abs(x) > 13) {
    prop('tramPole', x, 13.1);
    prop('lamp', x + 6, 3.9, { variant: R.chance(0.4) ? 1 : 0 });
    if (R.chance(0.55)) light(x + 6, 4.6, 5.5, 'ffc56e', { i: 0.7, f: 0.15 });
  }
  prop('trolley', -15.6, 4.2, { rot: 0.5 }); prop('trolley', -17, 12.3, { rot: -0.3 }); prop('trolley', -24.6, 3.8, { rot: 1.2 });
  prop('hydrant', 15.2, 12.2); prop('hydrant', -37, 3.8); prop('postbox', 35, 13); prop('phonebox', 46, 12.6); prop('bench', -46.5, 3.8); prop('table', -45, 4); prop('table', -48, 4); prop('stool', -44, 4.1); prop('stool', -47, 4.1);
  prop('trafficlight', -27, 3.6); prop('trafficlight', 27, 12.4); prop('trafficlight', -35, 12.4); prop('trafficlight', 37.4, 12.4);
  prop('bin', 22.4, 3.4); prop('bin', -28.6, 12.6); prop('crate', -14.8, -3); prop('boxes', -16, 3.5); prop('papers', 24, 3.8); prop('boxes', 21.6, 3.2);

  // ---- alleys, yards ----
  prop('skip', -12, -15.6); prop('bin', -11, -11); prop('boxes', -13.2, -10); prop('barrel', 12, -12); fire(12, -12, 0.75, 1.05); prop('crate', 13.2, -9); prop('crate', 13.1, -16.5); prop('boxes', 10.8, -17);
  for (const [a, b] of [[-28, -14], [14, 28], [-60, -36], [36, 60]]) for (let x = a + 1; x < b; x += 2) if (R.chance(0.68)) prop('fence', x, -16.5, { stage: R.chance(0.25) ? 2 : 0 });
  for (const [x, z] of [[-24, -13.5], [-17, -18.5], [18, -18], [25, -14], [-52, -18.4], [42, -13], [55, -18.6], [-40, -13]]) prop('tree', x, z, { variant: R.int(0, 1) });
  for (const [x, z] of [[-21, -14], [21, -13.5], [-46, -14], [48, -14]]) prop('clothesline', x, z);
  prop('barrel', -20, -18.4); fire(-20, -18.4, 0.75, 1.05); prop('skip', 24, -18.5); prop('car.blue', -20, -23.8, { rot: 3.1 }); prop('car.burnt', 4, -23.5, { rot: 0.2, burnt: 1 }); prop('car.red', 40, -23.6);
  for (let x = -54; x <= 58; x += 16) { prop('lamp', x, -20.8); if (R.chance(0.5)) light(x, -20.2, 5, 'ffc56e', { i: 0.6, f: 0.3 }); }

  // Back lots: grass patches and dumped furniture so no yard is a bare rectangle.
  for (const [x0, z0, x1, z1] of [[-26, -19, -17, -11.5], [16, -19, 24, -12], [-57, -19, -40, -12], [39, -18, 58, -11], [-27, 15.6, -16, 18.6], [17, 15.6, 26, 18.6], [-57, 15.8, -37, 18.8], [38, 15.8, 58, 18.8]]) {
    decals.push({ t: 'weeds', x0, z0, x1, z1 });
    for (let n = 0; n < 4; n++) { const x = R.range(x0, x1), z = R.range(z0, z1); if (zone.breakables.every((b) => Math.abs(b.x - x) > 1.3 || Math.abs(b.z - z) > 1.2)) prop(R.pick(['armchair', 'tyre', 'crate', 'boxes', 'rubble.brick0', 'tv', 'washer', 'trolley', 'bath', 'tyre', 'planter', 'papers', 'rubble.wood1']), x, z); }
  }

  // ---- memorial garden ----
  prop('statue', 0, 22.2); light(0, 23, 4.5, 'ffd9a0', { i: 0.45 });
  for (const [x, z] of [[-11, 18], [-6, 26.5], [11.5, 19], [7, 27], [-11.5, 26], [12, 26]]) prop('tree', x, z, { variant: (x > 0) | 0 });
  for (const [x, z] of [[-8, 19], [-6, 19], [-4, 19], [4, 19], [6, 19], [8, 19], [-8, 25.4], [-4, 25.4], [4, 25.4], [8, 25.4]]) if (R.chance(0.85)) prop('grave', x, z, { stage: R.chance(0.3) ? 2 : 0 });
  prop('bench', -3.6, 17.2); prop('bench', 3.6, 17.2);
  for (let x = -13; x <= 13; x += 2) if (Math.abs(x) > 2) prop('fence', x, 15.6, { variant: 1, kind: 'railing', stage: R.chance(0.15) ? 2 : 0, shape: { hx: 1, hy: 1, hz: 0.1 }, solid: true });

  // ---- side streets and lower street ----
  prop('car.blue', -31.2, -12, { rot: 1.5 }); prop('car.burnt', 31, -10, { rot: 1.75, burnt: 1 }); fire(31, -10.4, 1, 0.9); prop('barricade', 30, 24); prop('barricade', 32.2, 24.1); prop('car.red', -30.6, 22, { rot: 1.4 });
  prop('bus', 18, 35.6, { rot: -0.05 }); prop('car.red', -22, 35, { rot: 0.1 }); prop('car.burnt', -48, 36, { rot: 3, burnt: 1 }); prop('van.ice', 46, 35.8);
  for (let x = -56; x <= 58; x += 15) prop('lamp', x, 31.4);
  for (let x = -62; x <= 62; x += 2) if (R.chance(0.8) && Math.abs(Math.abs(x) - 31) > 3) prop('railing', x, 41, { shape: { hx: 1, hy: 1, hz: 0.1 }, solid: true, stage: R.chance(0.2) ? 2 : 0 });
  for (let x = -60; x <= 60; x += 9) prop('tree', x + R.range(-2, 2), 43 + R.range(0, 2), { variant: R.int(0, 1) });

  // ---- seeded litter: only on paving, never in a doorway line ----
  const clear = (x, z, r) => zone.breakables.every((b) => !b.solid || b.y > 1 || Math.abs(b.x - x) > b.shape.hx + r || Math.abs(b.z - z) > b.shape.hz + r);
  const strips = [[-62, 11.6, 62, 13], [-62, 3, 62, 4.6], [-62, -21.5, 62, -20.4], [-62, 30.8, 62, 32.8], [-35.6, -18, -34, 28], [34, -18, 35.6, 28]];
  const litter = ['papers', 'papers', 'boxes', 'rubble.brick1', 'rubble.concrete0', 'tyre', 'papers', 'cone', 'crate', 'rubble.plaster2', 'papers', 'boxes', 'rubble.stone0'];
  for (let n = 0; n < 120; n++) {
    const s = R.pick(strips), x = R.range(s[0], s[2]), z = R.range(s[1], s[3]);
    if (Math.abs(x) < 12 && z > -8 && z < 14) continue;
    if (clear(x, z, 0.6)) prop(R.pick(litter), x, z, { solid: false });
  }
  for (let n = 0; n < 34; n++) decals.push({ t: 'puddle', x: R.range(-60, 60), z: R.pick([R.range(4, 12), R.range(-26, -20), R.range(32, 39)]), r: R.range(0.7, 2) });
  decals.push({ t: 'puddle', x: 5.6, z: 8.8, r: 1.9 }, { t: 'puddle', x: -6.2, z: 7.4, r: 1.3 }, { t: 'puddle', x: -3.5, z: -5, r: 1.1 }, { t: 'puddle', x: 18, z: 7.4, r: 1.6 });
  for (let n = 0; n < 34; n++) decals.push({ t: 'ash', x: R.range(-62, 62), z: R.range(-42, 44), r: R.range(0.8, 2.6) });
  for (let n = 0; n < 26; n++) decals.push({ t: 'pothole', x: R.range(-60, 60), z: R.pick([R.range(5.6, 10.8), R.range(-25, -22.5), R.range(34, 37.5)]), r: R.range(0.4, 1) });
  for (let n = 0; n < 46; n++) decals.push({ t: 'crack', x: R.range(-60, 60), z: R.range(-40, 40), r: R.range(1.5, 4) });

  // ---- things that go bang: gas bottles by kitchens and yards, spilt fuel cans at the bus ----
  for (const [x, z] of [[10.3, 5.7], [-44.2, 4.6], [53.6, 3.6], [-4.4, -26.4], [49.2, 27.6], [-12.4, -12.2], [24.6, 3.5], [-55.4, 3.5]]) prop('canister', x, z, { explosive: 2.8, hp: 10 });
  for (const [x, z] of [[-15.2, 9.9], [-27.4, 7.2]]) prop('fuel', x, z, { explosive: 4.4, hp: 16 });
  decals.push({ t: 'puddle', x: -15.6, z: 10.4, r: 1.2 }, { t: 'puddle', x: -27.6, z: 7.8, r: 1.1 });
}
