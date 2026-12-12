import { buildBuilding } from '../building.js';

// Dimension 3, Neon Mortuary. A nightlife strip that became funeral row: the club closes the square to the north, the
// south is the hearse car park. Most of the light here comes from signs that should have died with the street.
export const meta = {
  id: 3, kit: 'neon', name: 'Neon Mortuary',
  size: { w: 144, d: 108 }, anchor: { x: 0, z: 2.5 }, edge: { a: 66, b: 50, n: 4.5 },
  radii: [9, 14, 20, 27, 36, 48, 95],
};

const SOLID = {
  lamp: [0.2, 0.2], bin: [0.35, 0.3], hearse: [2.2, 0.95], taxi: [2.2, 0.95], coffin: [1.4, 0.5], coffinbar: [1.2, 0.8], barstool: [0.3, 0.3], wreath: [0.5, 0.15],
  speakers: [1, 0.45], rope: [1, 0.15], neonarrow: [0.15, 0.15], neonrip: [0.15, 0.15], kebabspit: [0.6, 0.45], cabinet: [0.45, 0.4], atm: [0.5, 0.4], meter: [0.12, 0.12],
  discoball: [0.5, 0.45], skip: [1.4, 0.7], crate: [0.5, 0.45], barrel: [0.35, 0.3], railing: [1, 0.1], phonebox: [0.55, 0.45], anchor: [0.8, 0.65], bollard: [0.15, 0.15], canister: [0.28, 0.28], fuel: [0.75, 0.45],
  trafficlight: [0.18, 0.18], postbox: [0.35, 0.3],
};
const FLAM = new Set(['coffin', 'coffinbar', 'wreath', 'crate', 'boxes', 'papers', 'umbrella', 'rope', 'lilyvase']);
const TOUGH = { hearse: 110, taxi: 90, anchor: 1e9, speakers: 70, skip: 120, atm: 80, coffin: 30 };
const PINK = 'ff4fd8', CYAN = '3cf0ff', GOLD = 'ffd070';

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
  // Neon is a flickering light splat; `f` near 1 stutters, a dead tube is simply missing.
  const light = (x, z, r, color, o = {}) => zone.lights.push({ x, z, r, color, ...o });
  const neon = (x, z, color, r = 4.5, i = 0.65, f = 0.5) => light(x, z, r, color, { i, f });
  const B = (s) => buildBuilding(zone, s);

  rect('lot', -72, -54, 72, 54);
  rect('pave', -66, -30, 66, -20); rect('pave', -66, 2.5, 66, 15); rect('pave', -66, 30, 66, 41.25);
  rect('pave', -36.25, -54, -26.25, 54); rect('pave', 26.25, -54, 36.25, 54);
  rect('pave', -14, -7.5, 14, 2.5); rect('alley', -14, -20, -10, -7.5); rect('alley', 10, -20, 14, -7.5);
  road(-72, -25.625, 72, -21.875, 'x'); road(-72, 5, 72, 11.25, 'x'); road(-72, 33.125, 72, 38.125, 'x');
  road(-33.75, -54, -28.75, 54, 'z'); road(28.75, -54, 33.75, 54, 'z');
  rect('square', -13, -6.25, 13, 13.125);
  rect('carpark', -15, 16.25, 15, 28.75);
  decals.push({ t: 'bays', x0: -14, z0: 16.8, x1: 14, z1: 28 });
  decals.push({ t: 'zebra', x: -17.5, z: 8.125, w: 3, d: 5.6 }, { t: 'zebra', x: 17.5, z: 8.125, w: 3, d: 5.6 });

  // ---- VOID, the dead club, closes the square ----
  B({ name: 'VOID', x0: -10, zFront: -7.5, w: 10, d: 5, F: 3, style: 'chrome', roof: 'flatN', crack: 0.25, hollow: 1,
    front: ['pssdddsssp', 'ppwppppwpp', 'pwppppppwp'], paper: ['mirror', 'flock', 'flock'], floor: ['dance', 'dance', 'dance'],
    bites: [{ i: 9.5, j: 0.5, r: 0.9, h: 0.5, k: 0.75 }, { i: 1.8, j: 3, r: 2, h: 2.3, k: 1.2 }], burnt: 0.05,
    furniture: [['djbooth', 4.5, 3.6, 0], ['speakers', 1.4, 3.8, 0], ['speakers', 7.8, 3.8, 0], ['coffinbar', 2.4, 1.6, 0], ['coffinbar', 6.6, 1.8, 0], ['discoball', 4.5, 2, 0], ['barstool', 3.6, 0.7, 0], ['barstool', 5.4, 0.8, 0]],
    signs: [['sign.void', 4.5, 1.1, { shape: { hx: 3.5, hy: 2, hz: 0.5 } }], ['awning.black', 3, 0.62], ['awning.black', 4, 0.62], ['awning.black', 5, 0.62], ['awning.black', 6, 0.62]] });
  neon(0, -5.6, PINK, 7, 0.75, 0.35); neon(0, -6.4, CYAN, 5, 0.6, 0.6); neon(0, -12, PINK, 6, 0.5, 0.8); neon(-6, -14, CYAN, 4, 0.5, 0.4);
  decals.push({ t: 'runner', x: 0, w: 2.4, z0: -7.4, z1: -4.2 });
  prop('rope', -3, -6.6); prop('rope', 3, -6.6);

  // ---- north side of the strip ----
  B({ name: 'Hallow & Sons', x0: -28, zFront: 2.5, w: 7, d: 5, F: 1, style: 'onyx', front: ['ssdsdss'], roof: 'flatN', paper: ['flock'], floor: ['carpetR'],
    bites: [{ i: 5.6, j: 1.4, r: 1.2, h: 0.4, k: 0.9 }], burnt: 0.04,
    furniture: [['bier', 2, 2.2], ['coffin', 1, 1.2, 0, { variant: 1 }], ['coffin', 3, 1.2], ['coffin', 4.6, 3.4, 0, { variant: 2 }], ['wreath', 1, 3.6], ['wreath', 3.2, 3.6], ['candles', 2, 3.2], ['lilyvase', 4.2, 1.2], ['counter', 6, 2.6]],
    signs: [['sign.hallow', 3, 1.0, { shape: { hx: 4, hy: 1.4, hz: 0.5 } }], ['awning.black', 0, 0.6], ['awning.black', 1, 0.6], ['awning.black', 5, 0.6], ['awning.black', 6, 0.6]] });
  decals.push({ t: 'runner', x: -21, w: 2, z0: 2.5, z1: 4.6 });
  light(-21, 1, 6, 'ffc070', { i: 0.45, f: 0.15 });
  B({ name: 'Kebab Kingdom', x0: 14, zFront: 2.5, w: 4, d: 4, F: 2, style: 'grease', front: ['sdss', 'wwbw'], roof: 'flatN', paper: ['tile', 'bare'], floor: ['lino', 'boards'], crack: 0.2,
    bites: [{ i: 0, j: 2.2, r: 0.8, h: 1.1, k: 0.9 }], rooms: [{ s: 1, j: 1, from: 1, to: 3, paper: 'stripe' }],
    furniture: [['counter', 2.2, 0.6], ['kebabspit', 3, 1.4], ['stool', 0.6, 0.4], ['bed', 2.2, 0.5, 1]],
    signs: [['sign.kebab', 1.5, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  neon(18, 3.2, 'ffc040', 5.5, 0.7, 0.55); neon(15.5, 3, 'ff4040', 3, 0.5, 0.9);
  prop('kebabspit', 13.4, 3.6);
  B({ name: 'Kara-OK!', x0: 22, zFront: 2.5, w: 4, d: 5, F: 2, style: 'stucco', front: ['sdss', 'wbww'], roof: 'flatN', paper: ['mirror', 'flock'], floor: ['dance', 'carpet'],
    bites: [{ i: 1.2, j: 3.2, r: 0.7, h: 0.6, k: 0.9 }], furniture: [['speakers', 0.6, 3.6], ['tv', 2, 3.8], ['sofa', 2, 2.4], ['coffinbar', 3, 1.4], ['sofa', 1.4, 2.4, 1]],
    signs: [['sign.karaoke', 1.5, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  neon(26, 3.4, CYAN, 5.5, 0.75, 0.3); neon(24, 3, PINK, 4, 0.5, 0.8);
  B({ name: 'Chapel of Rest', x0: -60, zFront: 2.5, w: 5, d: 5, F: 2, style: 'velvet', front: ['pwdwp', 'pwpwp'], roof: 'tilesN', paper: ['flock', 'flock'], floor: ['carpetR', 'boards'],
    bites: [{ i: 4.4, j: 1, r: 0.8, h: 0.5, k: 0.8 }], furniture: [['pew', 2.5, 1.2], ['pew', 2.5, 2.2], ['bier', 2.5, 3.6], ['candles', 1, 3.6], ['candles', 4, 3.6]],
    signs: [['sign.chapel', 2, 1.0, { shape: { hx: 4, hy: 1, hz: 0.5 } }]] });
  light(-55, 1.5, 4.5, 'ffc070', { i: 0.5, f: 0.3 });
  B({ name: 'Coin-Op', x0: -50, zFront: 2.5, w: 4, d: 4, F: 2, style: 'chrome', front: ['ssds', 'wwww'], roof: 'flatN', paper: ['mirror', 'bare'], floor: ['dance', 'boards'],
    bites: [{ i: 2.6, j: 1.6, r: 0.9, h: 1.05, k: 0.9 }], burnt: 0.1,
    furniture: [['cabinet', 0.4, 1.2], ['cabinet', 1, 1.2, 0, { variant: 1 }], ['cabinet', 1.6, 1.2, 0, { variant: 2 }], ['cabinet', 0.4, 2.6, 0, { variant: 1 }], ['cabinet', 1.2, 2.6], ['bed', 2.2, 1.4, 1]],
    signs: [['sign.arcade', 1.5, 1.0, { shape: { hx: 3, hy: 1, hz: 0.5 } }]] });
  neon(-48, 3.2, '7cff70', 5, 0.6, 0.6);
  B({ name: 'Lucky Noodle', x0: -42, zFront: 2.5, w: 3, d: 4, F: 2, style: 'velvet', front: ['sds', 'wbw'], roof: 'tilesN', paper: ['flock', 'bare'], floor: ['checkbw', 'boards'],
    bites: [{ i: 0.2, j: 0.2, r: 0.4, h: 0.7, k: 0.7 }], furniture: [['counter', 1.4, 1], ['stool', 0.6, 0.5], ['stool', 2.2, 0.5], ['sofa', 1.2, 1.8, 1]],
    signs: [['sign.noodle', 1, 1.0, { shape: { hx: 2, hy: 1, hz: 0.5 } }]] });
  neon(-39, 3, 'ff5c5c', 4.5, 0.6, 0.5);
  B({ name: 'Mortlake Mansions', x0: 36, zFront: 2.5, w: 7, d: 4, F: 3, style: 'sootbrick', front: ['wdwwpwd', 'wwwwpww', 'wwbwpww'], roof: 'flatN', paper: ['bare', 'flock', 'stripe'], floor: ['boards', 'boards', 'carpetblue'],
    bites: [{ i: 0, j: 0, r: 1.4, h: 0.6, k: 0.62 }, { i: 5, j: 2.5, r: 0.5, h: 2.1, k: 1 }], burnt: 0.12,
    rooms: [{ s: 1, j: 1, from: 1, to: 6, paper: 'flock' }, { s: 2, j: 2, from: 2, to: 6, paper: 'stripe' }],
    furniture: [['sofa', 1.7, 0.6, 1], ['tv', 2.7, 0.7, 1], ['bed', 3, 1.3, 2], ['wardrobe', 4, 1.5, 2], ['coffin', 5, 2.8, 2], ['bed', 1.5, 2.5, 1]] });
  B({ name: 'Last Orders', x0: 50, zFront: 2.5, w: 5, d: 4, F: 2, style: 'onyx', front: ['sdssp', 'wwwww'], roof: 'tilesN', paper: ['flock', 'flock'], floor: ['carpet', 'boards'],
    bites: [{ i: 4.5, j: 1, r: 1, h: 0.4, k: 0.8 }], burnt: 0.2, furniture: [['counter', 1.5, 1], ['coffinbar', 3, 1.4], ['barstool', 2, 0.6], ['bed', 3, 2, 1]],
    signs: [['sign.bar', 1.5, 1.0, { shape: { hx: 2, hy: 1, hz: 0.5 } }]] });
  neon(52, 3.2, PINK, 5, 0.6, 0.65);
  B({ name: 'Number 9', x0: -20, zFront: 2.5, w: 3, d: 4, F: 2, style: 'sootbrick', front: ['wdw', 'bwb'], roof: 'tilesN', paper: ['bare', 'flock'], floor: ['boards'], bites: [{ i: 2.6, j: 1.4, r: 0.6, h: 1.1, k: 1 }], furniture: [['sofa', 1, 2.4, 1]] });

  // ---- Wake Street, north row ----
  const lane = (o) => B({ zFront: -27.5, d: 4, roof: 'tilesN', paper: ['bare', 'flock', 'stripe'], floor: ['boards', 'boards', 'carpetblue'], ...o });
  lane({ name: 'Wake St 2', x0: -58, w: 4, F: 2, style: 'sootbrick', front: ['wdww', 'wwbw'], bites: [{ i: 3, j: 1, r: 0.6, h: 0.8, k: 0.8 }], furniture: [['bed', 1.6, 2, 1]] });
  lane({ name: 'Tattoo', x0: -50, w: 3, F: 2, style: 'stucco', front: ['sds', 'wbw'], bites: [{ i: 1, j: 2.4, r: 0.5, h: 1.1, k: 1 }], furniture: [['armchair', 1, 1.4], ['sofa', 1, 2.4, 1]] });
  lane({ name: 'Wake St 6', x0: -44, w: 3, F: 1, style: 'sootbrick', front: ['wdw'], burnt: 0.7, bites: [{ i: 2, j: 1, r: 0.9, h: 0.2, k: 0.6 }] });
  lane({ name: 'Embalmers', x0: -26, w: 5, F: 3, style: 'onyx', roof: 'flatN', front: ['pdpsp', 'wwwww', 'wbwww'], bites: [{ i: 4.6, j: 1, r: 0.6, h: 0.7, k: 0.75 }], rooms: [{ s: 1, j: 1, from: 2, to: 4, paper: 'flock' }], furniture: [['bath', 1.4, 1.4], ['coffin', 3.2, 2.4], ['coffin', 3.2, 1.2, 0, { variant: 1 }], ['desk', 3.4, 0.6, 1]] });
  lane({ name: 'Wake Flats', x0: -16, w: 5, F: 2, style: 'sootbrick', roof: 'flatN', front: ['wdwwd', 'wwwbw'], bites: [{ i: 0.4, j: 0, r: 0.5, h: 0.6, k: 0.8 }, { i: 3, j: 2.5, r: 0.5, h: 1.05, k: 1 }], furniture: [['bed', 1.2, 0.5, 1], ['sofa', 3, 2.4, 1]] });
  lane({ name: 'Stage Door', x0: -5, w: 5, F: 1, style: 'chrome', roof: 'flatN', front: ['ggdgg'], paper: ['bare'], floor: ['lino'], bites: [{ i: 3.5, j: 2, r: 1, h: 0.3, k: 0.8 }], furniture: [['speakers', 1, 2.4], ['crate', 3.6, 2.6]] });
  lane({ name: 'Wake St 12', x0: 6, w: 4, F: 2, style: 'stucco', front: ['wdww', 'wwww'], bites: [{ i: 3.4, j: 0.4, r: 0.8, h: 0.5, k: 0.75 }], furniture: [['bed', 2, 0.55, 1]] });
  lane({ name: 'Wake St 14', x0: 15, w: 5, F: 2, style: 'sootbrick', front: ['wdwws', 'wwbww'], burnt: 0.3, bites: [{ i: 1, j: 1.5, r: 0.8, h: 0.9, k: 0.9 }] });
  lane({ name: 'Crematorium', x0: 36, w: 5, F: 2, style: 'velvet', roof: 'flatN', front: ['pwdwp', 'pwwwp'], bites: [{ i: 4, j: 2, r: 0.9, h: 0.6, k: 0.8 }], furniture: [['bier', 2.5, 2], ['candles', 1, 3]] });
  lane({ name: 'Wake St 22', x0: 47, w: 4, F: 2, style: 'onyx', front: ['wdww', 'wwbw'], bites: [{ i: 0.5, j: 0, r: 0.5, h: 0.7, k: 0.8 }], furniture: [['wardrobe', 1.5, 0.7, 1]] });
  for (const [x, c] of [[-48.5, PINK], [-23.5, GOLD], [-1, CYAN], [38.5, 'c070ff']]) neon(x, -26.6, c, 4, 0.5, 0.6);

  // ---- south row, low ----
  const south = (o) => B({ zFront: 30, d: 4, F: 1, paper: ['bare'], floor: ['boards'], roof: 'flatN', ...o });
  south({ name: 'Florists', x0: -58, w: 4, style: 'stucco', front: ['sdsp'], bites: [{ i: 1.5, j: 2.2, r: 0.9, h: 0.5, k: 0.5 }], furniture: [['wreath', 1, 1.6], ['wreath', 2, 1.6, 0, { variant: 1 }], ['lilyvase', 3, 2.4], ['counter', 1.5, 2.8]] });
  south({ name: 'Masons', x0: -44, w: 3, style: 'onyx', front: ['pdp'], bites: [{ i: 2.6, j: 1, r: 0.5, h: 0.5, k: 0.9 }], furniture: [['grave', 1, 1.4], ['grave', 2, 1.4], ['grave', 1.5, 2.6]] });
  south({ name: 'Off Licence', x0: -26, w: 4, style: 'grease', front: ['sdss'], floor: ['lino'], bites: [{ i: 1, j: 2, r: 1.3, h: 0.4, k: 0.8 }], furniture: [['shelf.a', 1, 1.8], ['shelf.c', 2, 1.8], ['counter', 3, 1]] });
  south({ name: 'Pawn', x0: 17, w: 4, style: 'sootbrick', front: ['sdsp'], floor: ['checkbw'], bites: [{ i: 2.4, j: 1.8, r: 1.2, h: 0.3, k: 0.8 }], furniture: [['shelf.b', 1, 1.8], ['tv', 2, 2.6], ['boxes', 3, 1]] });
  south({ name: 'Garage', x0: 37, w: 4, style: 'chrome', front: ['ggdg'], bites: [{ i: 0.5, j: 1, r: 1.2, h: 0.3, k: 0.7 }], furniture: [['barrel', 2, 1.2], ['crate', 2, 2.6]] });
  south({ name: 'Taxi Office', x0: 47, w: 6, style: 'stucco', front: ['gspgsp'], floor: ['lino'], bites: [{ i: 4, j: 1, r: 1.4, h: 0.3, k: 0.7 }], furniture: [['desk', 1.5, 1.5], ['sofa', 4.2, 2.4]] });
  neon(-56, 31.2, PINK, 4, 0.5, 0.4); neon(-24, 31.2, 'ffc040', 4, 0.5, 0.7); neon(50, 31.2, 'f0e040', 4, 0.55, 0.3);

  // ---- the square ----
  prop('anchor', 0, 2.5);
  for (const [x, z] of [[-9.5, -4], [9.5, -4], [-9.5, 11.4], [9.5, 11.4]]) { prop('lamp', x, z, { variant: 1 }); }
  neon(-9.5, -3.6, PINK, 5, 0.7, 0.2); neon(9.5, -3.6, CYAN, 5, 0.7, 0.5); neon(-9.5, 11.8, CYAN, 5, 0.6, 0.7); neon(9.5, 11.8, PINK, 5, 0.6, 0.15);
  prop('neonarrow', -11.8, 0.6); prop('neonrip', 11.8, 0.4); prop('coffinbar', -6, -3.4); prop('coffinbar', 6.4, -3.2);
  prop('coffin', -11.5, 5, { rot: 0.2 }); prop('coffin', 11.4, 4.4, { rot: -0.3, variant: 1 }); prop('wreath', -7.4, -4.6); prop('wreath', 7.6, -4.6, { variant: 1 });
  prop('atm', -12, -5.2); prop('phonebox', 12.4, -5.2); prop('umbrella', 6.2, 6.4); prop('candles', -3.2, -3); prop('candles', 3.4, -3.2);
  for (const x of [-4, -2, 2, 4]) prop('bollard', x, 12.6);
  decals.push({ t: 'glitter', x: 1, z: 4, r: 4 }, { t: 'glitter', x: -6, z: 9, r: 2.5 });

  // ---- the strip ----
  prop('hearse', -21.5, 8.6, { rot: 0.07 }); prop('taxi', 26.2, 6.6, { rot: -0.2 }); prop('hearse', 12.6, 8.2, { rot: 0.35, burnt: 1 });
  prop('taxi', 43, 9.2, { rot: 0.12 }); prop('hearse', -43, 7, { rot: -0.3 }); prop('taxi', 56, 7, { rot: 2.9, burnt: 1 });
  for (let x = -58; x <= 60; x += 14.5) if (Math.abs(x) > 13) { prop('meter', x + 2, 12.8); prop('lamp', x + 6, 3.9, { variant: 1 }); if (R.chance(0.6)) neon(x + 6, 4.6, R.pick([PINK, CYAN, 'c070ff']), 5, 0.55, R.range(0.1, 0.8)); }
  prop('trafficlight', -27, 3.6); prop('trafficlight', 27, 12.4); prop('trafficlight', -35, 12.4); prop('trafficlight', 37.4, 12.4);
  prop('neonarrow', 33.6, 3.6); neon(33.6, 4, PINK, 4, 0.6, 0.6); prop('neonrip', -36.4, 13.2); neon(-36.4, 13.5, PINK, 3.5, 0.55, 0.3);
  prop('cabinet', -45.6, 3.6, { variant: 2 }); prop('speakers', 23, 3.9); prop('umbrella', -15.6, 4.2, { variant: 1 }); prop('umbrella', 21, 12.3);
  prop('bin', 22.4, 3.4); prop('bin', -28.6, 12.6); prop('postbox', 35, 13); prop('atm', 46, 12.8);
  for (const [x, z] of [[-30, 12.4], [-26.6, 4.2], [30, 4.1], [44, 4]]) prop('wreath', x, z, { variant: (x > 0) | 0 });

  // ---- yards ----
  prop('skip', -12, -15.6); prop('bin', -11, -11); prop('barrel', 12, -12); prop('crate', 13.2, -9); prop('coffin', 13.1, -16.5, { variant: 2 }); prop('boxes', 10.8, -17);
  for (const [a, b] of [[-28, -14], [14, 28], [-60, -36], [36, 60]]) for (let x = a + 1; x < b; x += 2) if (R.chance(0.7)) prop('railing', x, -16.5, { shape: { hx: 1, hy: 1, hz: 0.1 }, solid: true, stage: R.chance(0.25) ? 2 : 0 });
  for (const [x0, z0, x1, z1] of [[-26, -19, -17, -11.5], [16, -19, 24, -12], [-57, -19, -40, -12], [39, -18, 58, -11], [-27, 15.6, -16, 18.6], [17, 15.6, 26, 18.6], [-57, 15.8, -37, 18.8], [38, 15.8, 58, 18.8]])
    for (let n = 0; n < 4; n++) { const x = R.range(x0, x1), z = R.range(z0, z1); if (zone.breakables.every((b) => Math.abs(b.x - x) > 1.3 || Math.abs(b.z - z) > 1.2)) prop(R.pick(['coffin', 'tyre', 'crate', 'boxes', 'rubble.sootbrick0', 'tv', 'speakers', 'cabinet', 'umbrella', 'barstool', 'papers', 'rubble.chrome1']), x, z); }
  prop('taxi', -20, -23.8, { rot: 3.1 }); prop('hearse', 4, -23.5, { rot: 0.2, burnt: 1 }); prop('taxi', 40, -23.6);
  for (let x = -54; x <= 58; x += 16) { prop('lamp', x, -20.8, { variant: 1 }); if (R.chance(0.5)) neon(x, -20.2, R.pick([PINK, CYAN]), 4.5, 0.5, 0.5); }

  // ---- hearse car park ----
  for (const [x, z, r] of [[-11.4, 19, 1.57], [-6.4, 19.2, 1.5], [3.6, 19.1, 1.62], [8.6, 18.8, 1.57], [-8.8, 26, 1.6], [6, 25.8, 1.5], [11, 26.2, 1.66]]) prop(R.chance(0.6) ? 'hearse' : 'taxi', x, z, { rot: r });
  prop('coffin', -1.4, 23, { rot: 1.4 }); prop('coffin', 1.2, 21.4, { variant: 2, rot: 0.4 }); prop('wreath', -3.4, 26.4); prop('candles', 0.4, 26.2); neon(0, 22.6, 'ffc070', 4, 0.4, 0.3);
  prop('meter', -14.4, 16.6); prop('meter', 14.4, 16.6); for (let x = -13; x <= 13; x += 2) if (Math.abs(x) > 2 && R.chance(0.8)) prop('railing', x, 15.7, { shape: { hx: 1, hy: 1, hz: 0.1 }, solid: true, stage: R.chance(0.15) ? 2 : 0 });
  decals.push({ t: 'outline', x: 2.6, z: 23.8 }, { t: 'outline', x: -18, z: 9 });

  // ---- side streets, lower road ----
  prop('taxi', -31.2, -12, { rot: 1.5 }); prop('hearse', 31, -10, { rot: 1.75, burnt: 1 }); prop('coffin', 30, 24); prop('coffin', 32.2, 24.1, { variant: 1 }); prop('taxi', -30.6, 22, { rot: 1.4 });
  prop('hearse', 18, 35.6, { rot: -0.05 }); prop('taxi', -22, 35, { rot: 0.1 }); prop('hearse', -48, 36, { rot: 3, burnt: 1 }); prop('taxi', 46, 35.8);
  for (let x = -56; x <= 58; x += 15) { prop('lamp', x, 31.4, { variant: 1 }); if (R.chance(0.5)) neon(x, 32, R.pick([PINK, CYAN]), 4, 0.45, 0.6); }
  for (let x = -62; x <= 62; x += 2) if (R.chance(0.8) && Math.abs(Math.abs(x) - 31) > 3) prop('railing', x, 41, { shape: { hx: 1, hy: 1, hz: 0.1 }, solid: true, stage: R.chance(0.2) ? 2 : 0 });
  for (let x = -60; x <= 60; x += 9) prop(R.pick(['grave', 'grave', 'wreath', 'coffin']), x + R.range(-2, 2), 43 + R.range(0, 2));

  const clear = (x, z, r) => zone.breakables.every((b) => !b.solid || b.y > 1 || Math.abs(b.x - x) > b.shape.hx + r || Math.abs(b.z - z) > b.shape.hz + r);
  const strips = [[-62, 11.6, 62, 13], [-62, 3, 62, 4.6], [-62, -21.5, 62, -20.4], [-62, 30.8, 62, 32.8], [-35.6, -18, -34, 28], [34, -18, 35.6, 28]];
  const litter = ['papers', 'papers', 'boxes', 'rubble.sootbrick1', 'rubble.chrome0', 'umbrella', 'papers', 'barstool', 'crate', 'rubble.stucco2', 'candles', 'lilyvase'];
  for (let n = 0; n < 110; n++) {
    const s = R.pick(strips), x = R.range(s[0], s[2]), z = R.range(s[1], s[3]);
    if (Math.abs(x) < 12 && z > -8 && z < 14) continue;
    if (clear(x, z, 0.6)) prop(R.pick(litter), x, z, { solid: false });
  }
  for (let n = 0; n < 22; n++) decals.push({ t: 'puddle', x: R.range(-62, 62), z: R.pick([R.range(4, 12), R.range(-26, -20), R.range(32, 39), R.range(-6, 13)]), r: R.range(0.6, 1.5) });
  for (let n = 0; n < 30; n++) decals.push({ t: 'flyers', x: R.range(-62, 62), z: R.pick([R.range(2.6, 4.6), R.range(11.4, 14.6), R.range(-29.6, -26)]), r: R.range(0.6, 1.4) });
  for (let n = 0; n < 24; n++) decals.push({ t: 'glitter', x: R.range(-62, 62), z: R.pick([R.range(2.6, 4.6), R.range(11.4, 14.6)]), r: R.range(0.6, 1.6) }, { t: 'butts', x: R.range(-62, 62), z: R.range(-40, 40), r: 1 });
  for (let n = 0; n < 12; n++) decals.push({ t: 'skid', x: R.range(-62, 50), z: R.pick([R.range(5.4, 9), R.range(-25, -23), R.range(33.5, 36)]), r: R.range(2, 5) });
  for (let n = 0; n < 40; n++) decals.push({ t: 'crack', x: R.range(-60, 60), z: R.range(-40, 40), r: R.range(1.5, 4) });

  for (const [x, z] of [[10.3, 5.7], [-44.2, 4.6], [53.6, 3.6], [-4.4, -26.4], [49.2, 27.6], [-12.4, -12.2], [24.6, 3.5]]) prop('canister', x, z, { explosive: 2.8, hp: 10 });
  for (const [x, z] of [[-15.2, 9.9], [16.4, 22.6]]) prop('fuel', x, z, { explosive: 4.4, hp: 16 });
}
