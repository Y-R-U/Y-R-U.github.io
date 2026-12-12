import { buildBuilding } from '../building.js';

// Dimension 9, Inverted Heights. The financial district hangs upside down from a sky that is not there. The First
// Ledger Bank closes the plaza; south of Exchange Street a tower's crown has come down point-first into the atrium.
export const meta = {
  id: 9, kit: 'heights', name: 'Inverted Heights',
  size: { w: 144, d: 108 }, anchor: { x: 0, z: 2.5 }, edge: { a: 66, b: 50, n: 4.5 },
  radii: [9, 14, 20, 27, 36, 48, 95],
};

const SOLID = {
  lampH: [0.2, 0.2], bench: [0.85, 0.35], bin: [0.35, 0.3], ticker: [3.9, 0.25], quoteboard: [2, 0.25], revolve: [0.85, 0.75], reception: [1.9, 0.45], shredder: [0.65, 0.6],
  filing: [0.4, 0.4], tradedesk: [1.75, 0.45], cooler: [0.25, 0.3], cafeT: [0.6, 0.45], espresso: [0.85, 0.45], cashpt: [0.4, 0.3], safedoor: [1.25, 0.3], bull: [1.4, 0.75], crown: [0.6, 0.6], cashvan: [1.9, 0.85],
  'car.blue': [2.1, 0.95], 'car.red': [2.1, 0.95], skip: [1.4, 0.7], crate: [0.5, 0.45], barrel: [0.35, 0.3], railing: [1, 0.1], anchor: [0.8, 0.65], canister: [0.28, 0.28], fuel: [0.75, 0.45], bollard: [0.15, 0.15],
};
const FLAM = new Set(['bench', 'crate', 'boxes', 'papers', 'paperpile', 'filing', 'cafeT', 'ledger', 'shredder', 'tradedesk']);
const TOUGH = { crown: 1e4, bull: 400, safedoor: 600, ticker: 90, quoteboard: 80, revolve: 120, cashvan: 140, slabF: 90, anchor: 1e9, skip: 120, 'car.red': 90, 'car.blue': 90, reception: 80 };
const COLD = 'd8f0d0', BRASS = 'e8c878', GREEN = '6cf080';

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
  const lamp = (x, z, lit = true, r = 4.5) => { prop('lampH', x, z, { variant: lit ? 0 : 1 }); if (lit) light(x, z + 0.4, r, COLD, { i: 0.5, f: 0.15 }); };
  const float = (x, z, v) => prop('slabF', x, z, { variant: v, solid: false, shape: { hx: 1.7, hy: 0.4, hz: 1.4 } });
  const hang = (kind, x, z, v = 0) => prop(kind, x, z, { variant: v, solid: false });
  const B = (s) => buildBuilding(zone, s);
  const sg = (kind, i) => [kind, i, 0.12, { shape: { hx: 3, hy: 1, hz: 0.5 } }];

  // ---- ground ----
  rect('base', -72, -54, 72, 54);
  rect('pave', -66, -30, 66, -20); rect('pave', -66, 2.5, 66, 15); rect('pave', -66, 30, 66, 41.25);
  rect('pave', -36.25, -54, -26.25, 54); rect('pave', 26.25, -54, 36.25, 54);
  rect('alley', -14, -20, -10, -7.5); rect('alley', 10, -20, 14, -7.5);
  road(-72, -25.625, 72, -21.875, 'x'); road(-72, 5, 72, 11.25, 'x'); road(-72, 33.125, 72, 38.125, 'x');
  road(-33.75, -54, -28.75, 54, 'z'); road(28.75, -54, 33.75, 54, 'z');
  rect('plaza', -14, -7.5, 14, 4.4); rect('plaza', -13, 12, 13, 13.6);
  rect('atrium', -26.5, 15, 26.5, 30);
  for (const [x0, z0, x1, z1] of [[-26, -19, -16, -11.5], [16, -19, 25, -12], [-57, -19, -40, -12], [39, -18, 58, -11], [-57, 15.8, -37, 18.8], [38, 15.8, 58, 18.8]]) rect('yard', x0, z0, x1, z1);
  decals.push({ t: 'seal', x: 0, z: -1.4, r: 4.4 });
  decals.push({ t: 'rift', x0: -22, z0: 27, x1: 20, z1: 17, w: 0.5 }, { t: 'rift', x0: 6, z0: 29, x1: 24, z1: 20, w: 0.35 });

  // ---- the bank closes the plaza ----
  B({ name: 'First Ledger Bank', x0: -10, zFront: -7.5, w: 10, d: 5, F: 3, style: 'granite', roof: 'flatH', crack: 0.3, hollow: 1,
    front: ['pwpwdddpwp', 'wwwwwwwwww', 'pwwwppwwwp'], paper: ['bare', 'bare', 'bare'], floor: ['marble', 'marble', 'marble'],
    bites: [{ i: 0.5, j: 0.5, r: 1.1, h: 0.6, k: 0.8 }, { i: 8.4, j: 3, r: 2.2, h: 1.8, k: 1.1 }], burnt: 0.02,
    furniture: [['reception', 4.5, 1.6, 0], ['safedoor', 4.5, 4.2, 0], ['filing', 1.2, 2.6, 0], ['filing', 1.9, 2.6, 0, { variant: 1 }], ['paperpile', 7.4, 2.2, 0], ['cashpt', 8.4, 1.2, 0], ['cooler', 0.8, 1.2, 0]],
    signs: [['sign.bank', 4.5, 0.12, { shape: { hx: 4, hy: 1, hz: 0.5 } }], ['sign.clockH', 4.5, 2.2, { shape: { hx: 1, hy: 1, hz: 0.5 } }]] });
  light(0, -5.6, 7, 'd8f0d0', { i: 0.5, f: 0.1 }); light(0, -10, 3.4, BRASS, { i: 0.6, f: 0.2 });

  // ---- north side of Exchange Street ----
  B({ name: 'Trading Floor', x0: -28, zFront: 2.5, w: 4, d: 4, F: 2, style: 'curtain', front: ['ssds', 'wwww'], roof: 'flatH', paper: ['bare', 'bare'], floor: ['carpetblue', 'boards'], hollow: 1,
    bites: [{ i: 3.3, j: 2.2, r: 0.9, h: 1, k: 0.9 }], furniture: [['tradedesk', 1.5, 1.3, 0], ['tradedesk', 1.5, 2.6, 0, { variant: 1 }], ['quoteboard', 1.6, 3.6, 0]], signs: [sg('sign.trading', 1.5)] });
  light(-24, 3.4, 4, GREEN, { i: 0.4, f: 0.5 });
  B({ name: 'Beancounter', x0: -20, zFront: 2.5, w: 3, d: 4, F: 2, style: 'bean', front: ['sds', 'wbw'], roof: 'flatH', paper: ['mint', 'bare'], floor: ['boards'],
    bites: [{ i: 0, j: 1.4, r: 0.6, h: 1.1, k: 1 }], furniture: [['espresso', 1.5, 2.6], ['cafeT', 0.8, 1.2], ['cafeT', 2.2, 1.4, 0, { variant: 1 }]], signs: [sg('sign.bean', 1)] });
  prop('cafeT', -17.2, 3.8); prop('cafeT', -15, 4.2, { variant: 1 }); light(-17, 3.4, 3.5, 'ffd090', { i: 0.45, f: 0.2 });
  B({ name: 'Shred-All', x0: 14, zFront: 2.5, w: 4, d: 4, F: 2, style: 'clad', front: ['sdss', 'wwbw'], roof: 'flatH', paper: ['bare', 'bare'], floor: ['lino', 'boards'], crack: 0.25,
    bites: [{ i: 0, j: 2.4, r: 0.8, h: 1.05, k: 0.9 }], furniture: [['shredder', 1, 2.5], ['shredder', 2.4, 2.5], ['paperpile', 3, 1.2], ['paperpile', 1.2, 1, 0, { variant: 1 }]], signs: [sg('sign.shred', 1.5)] });
  light(18, 3.4, 4.5, COLD, { i: 0.45, f: 0.3 });
  B({ name: 'Meridian House', x0: 22, zFront: 2.5, w: 3, d: 5, F: 3, style: 'lobby', front: ['pdp', 'www', 'wbw'], roof: 'flatH', paper: ['bare', 'bare', 'bare'], floor: ['marble', 'carpet', 'boards'],
    bites: [{ i: 2.4, j: 3.2, r: 0.8, h: 0.7, k: 0.9 }], furniture: [['reception', 1.4, 1.6], ['revolve', 1, 0.5], ['plantH', 2.4, 3.2]], signs: [sg('sign.meridian', 1)] });
  prop('revolve', 27.4, 3.6, { variant: 1 }); prop('cashpt', 12.6, 3.4);

  B({ name: 'Ledger Tower', x0: -60, zFront: 2.5, w: 5, d: 5, F: 3, style: 'curtain', front: ['pwdwp', 'wwwww', 'wbwbw'], roof: 'flatH', paper: ['bare', 'stripe', 'bare'], floor: ['carpetblue', 'carpetblue', 'boards'],
    bites: [{ i: 4.4, j: 1, r: 0.8, h: 0.5, k: 0.8 }, { i: 1, j: 3, r: 1, h: 2.2, k: 1 }], rooms: [{ s: 1, j: 2, from: 0, to: 4, paper: 'bare' }],
    furniture: [['reception', 2.4, 1.2], ['desk', 1, 0.6, 1], ['desk', 3, 0.6, 1], ['filing', 4, 3, 1]] });
  B({ name: 'Compliance', x0: -50, zFront: 2.5, w: 4, d: 4, F: 2, style: 'portland', front: ['sdsp', 'wwbw'], roof: 'flatH', paper: ['bare', 'bare'], floor: ['boards', 'boards'],
    bites: [{ i: 2.6, j: 1.6, r: 0.9, h: 1.05, k: 0.9 }], furniture: [['filing', 1, 2.4], ['filing', 1.7, 2.4, 0, { variant: 1 }], ['desk', 3, 1.8], ['ledger', 2.4, 0.8]], signs: [sg('sign.compl', 1.5)] });
  B({ name: 'The Liquidity', x0: -42, zFront: 2.5, w: 4, d: 4, F: 2, style: 'granite', front: ['sdsp', 'wwww'], roof: 'flatH', paper: ['green', 'bare'], floor: ['boards', 'boards'],
    bites: [{ i: 0.2, j: 0.2, r: 0.5, h: 0.7, k: 0.7 }], burnt: 0.1, furniture: [['counter', 1.5, 1], ['table', 3, 1.5], ['stool', 2, 0.6], ['bed', 2, 2, 1]], signs: [sg('sign.liquid', 1.5)] });
  light(-40, 3.2, 4, BRASS, { i: 0.45, f: 0.25 });
  B({ name: 'Bonds & Gilts', x0: 36, zFront: 2.5, w: 7, d: 4, F: 3, style: 'portland', front: ['wdwbpwd', 'wwbwpww', 'bwwwpbw'], roof: 'flatH', paper: ['bare', 'stripe', 'bare'], floor: ['carpetblue', 'boards', 'carpetblue'],
    bites: [{ i: 0, j: 0, r: 1.4, h: 0.6, k: 0.62 }, { i: 5, j: 2.5, r: 0.6, h: 2.1, k: 1 }],
    rooms: [{ s: 1, j: 1, from: 1, to: 6, paper: 'bare' }, { s: 2, j: 2, from: 2, to: 6, paper: 'stripe' }],
    furniture: [['desk', 1.7, 0.6, 1], ['filing', 2.7, 0.7, 1], ['desk', 3, 1.3, 2], ['filing', 4, 1.5, 2], ['desk', 5, 2.8, 2], ['desk', 1.5, 2.5, 1]], signs: [sg('sign.bonds', 3)] });
  B({ name: 'Mergers', x0: 50, zFront: 2.5, w: 5, d: 4, F: 2, style: 'clad', front: ['gdggs', 'wwbww'], roof: 'flatH', paper: ['bare', 'bare'], floor: ['lino', 'boards'],
    bites: [{ i: 4.5, j: 1, r: 1, h: 0.4, k: 0.8 }], furniture: [['paperpile', 1.2, 1.4], ['filing', 2.6, 2.2], ['desk', 3.4, 0.6, 1], ['crate', 3.6, 2.4]], signs: [sg('sign.merger', 2)] });

  // ---- Back Office Row, north ----
  const lane = (o) => B({ zFront: -27.5, d: 4, roof: 'flatH', paper: ['bare', 'stripe', 'bare'], floor: ['boards', 'boards', 'boards'], ...o });
  lane({ name: 'Back Office 1', x0: -58, w: 4, F: 2, style: 'clad', front: ['wdww', 'wwbw'], bites: [{ i: 3, j: 1, r: 0.6, h: 0.8, k: 0.8 }], furniture: [['desk', 1.6, 2, 1]] });
  lane({ name: 'Back Office 3', x0: -50, w: 3, F: 2, style: 'portland', front: ['wdw', 'bwb'], bites: [{ i: 1, j: 2.4, r: 0.5, h: 1.1, k: 1 }], furniture: [['filing', 1, 2.4, 1]] });
  lane({ name: 'Archive', x0: -44, w: 3, F: 1, style: 'portland', front: ['gdg'], bites: [{ i: 2, j: 1, r: 0.9, h: 0.2, k: 0.6 }], furniture: [['filing', 1, 2], ['paperpile', 2, 1.2]] });
  lane({ name: 'Audit Office', x0: -26, w: 4, F: 2, style: 'lobby', front: ['pdps', 'wwww'], bites: [{ i: 3.6, j: 1, r: 0.6, h: 0.7, k: 0.75 }], furniture: [['desk', 1, 1.2], ['ledger', 2.6, 2.2], ['filing', 3, 1.4]], signs: [sg('sign.audit', 1.5)] });
  lane({ name: 'Counting House', x0: -16, w: 5, F: 2, style: 'granite', front: ['wdwwd', 'wwwbw'], bites: [{ i: 0.4, j: 0, r: 0.5, h: 0.6, k: 0.8 }, { i: 3, j: 2.5, r: 0.5, h: 1.05, k: 1 }], furniture: [['desk', 1.2, 0.5, 1], ['ledger', 3, 2.4, 1]] });
  lane({ name: 'Post Room', x0: -5, w: 5, F: 1, style: 'clad', front: ['ggdgg'], paper: ['bare'], floor: ['lino'], bites: [{ i: 3.5, j: 2, r: 1, h: 0.3, k: 0.8 }], furniture: [['paperpile', 1.6, 2], ['crate', 3.6, 2.6]] });
  lane({ name: 'Back Office 9', x0: 6, w: 4, F: 2, style: 'curtain', front: ['wdww', 'wwbw'], bites: [{ i: 3.4, j: 0.4, r: 0.8, h: 0.5, k: 0.75 }], furniture: [['desk', 2, 0.55, 1]] });
  lane({ name: 'Back Office 11', x0: 15, w: 5, F: 2, style: 'portland', front: ['wdwwb', 'wwbww'], bites: [{ i: 1, j: 1.5, r: 0.8, h: 0.9, k: 0.9 }] });
  lane({ name: 'Server Room', x0: 36, w: 5, F: 1, style: 'clad', front: ['pwdwp'], bites: [{ i: 4, j: 2, r: 0.9, h: 0.6, k: 0.8 }], furniture: [['filing', 1.2, 1.4], ['tradedesk', 3, 2.4]] });
  lane({ name: 'Back Office 21', x0: 47, w: 4, F: 2, style: 'curtain', front: ['wdww', 'wwbw'], bites: [{ i: 0.5, j: 0, r: 0.5, h: 0.7, k: 0.8 }], furniture: [['filing', 1.5, 0.7, 1]] });

  // ---- south of the atrium ----
  const south = (o) => B({ zFront: 30, d: 4, F: 1, paper: ['bare'], floor: ['boards'], roof: 'flatH', ...o });
  south({ name: 'Shredder Room', x0: -58, w: 5, style: 'clad', front: ['pwdwp'], floor: ['lino'], bites: [{ i: 1.5, j: 2.2, r: 0.9, h: 0.5, k: 0.5 }], furniture: [['shredder', 2, 1.5], ['paperpile', 3, 2.4], ['shredder', 1, 2.8]] });
  south({ name: 'Car Park Kiosk', x0: -44, w: 3, style: 'portland', front: ['pdp'], bites: [{ i: 2.6, j: 1, r: 0.5, h: 0.5, k: 0.9 }], furniture: [['cashpt', 1, 1.5], ['crate', 2, 2.4]] });
  south({ name: 'Loading Bay', x0: 37, w: 4, style: 'clad', front: ['ggdg'], bites: [{ i: 0.5, j: 1, r: 1.2, h: 0.3, k: 0.7 }], furniture: [['crate', 2, 1.2], ['paperpile', 2, 2.6]] });
  south({ name: 'Vault Annex', x0: 47, w: 6, style: 'granite', front: ['gspgsp'], floor: ['marble'], bites: [{ i: 4, j: 1, r: 1.4, h: 0.3, k: 0.7 }], furniture: [['safedoor', 1.5, 2.6], ['ledger', 1.5, 1.2], ['filing', 4.2, 2.4]] });

  // ---- the plaza ----
  prop('anchor', 0, 2.5);
  prop('ticker', 0, -4.6); light(0, -4, 4.5, 'ff6050', { i: 0.45, f: 0.6 });
  for (const [x, z] of [[-9.5, -4], [9.5, -4], [-9.5, 12.6], [9.5, 12.6]]) lamp(x, z, true, 5.5);
  prop('revolve', -6.2, -2.4); prop('revolve', 6.4, -2.2, { variant: 1 }); prop('bench', -6, 12.4); prop('bench', 6, 12.4);
  prop('bin', -7.4, 1.6); prop('paperpile', 11.6, 0.4, { solid: false }); prop('paperpile', -11.8, -1.2, { solid: false, variant: 1 }); prop('ledger', 3.4, 0.4);
  float(-11.6, 2.6, 0); float(11.4, -5.6, 1); hang('hangdesk', -4.4, 12.6, 0); hang('hangdesk', 4.6, 13.2, 1); hang('hangchair', 12.4, 12.8, 1); hang('hanglamp', -12.6, -6.6);
  for (const [x, z] of [[-4, 13.4], [4, 13.4]]) prop('bollard', x, z);

  // ---- Exchange Street (the high street) ----
  prop('cashvan', -22.5, 8.4, { rot: 0.07 }); prop('car.blue', -18, 6.8, { rot: 3.3 });
  prop('car.blue', 26.2, 6.6, { rot: -0.2 }); prop('car.red', 12.6, 8.2, { rot: 0.35, burnt: 0.4 }); prop('car.blue', 43, 9.2, { rot: 0.12 }); prop('cashvan', -43, 7, { rot: -0.3 }); prop('car.red', 56, 7, { rot: 2.9 });
  for (const [x, z, v] of [[24.6, 9.6, 0], [-44.6, 9.6, 2], [42, 4.2, 1]]) float(x, z, v);
  for (const [x, z, k] of [[-28.6, 12.6, 'hangdesk'], [20, 12.8, 'hangchair'], [-38, 12.6, 'hanglamp'], [48, 12.6, 'hangdesk'], [-54, 12.6, 'plantH']]) hang(k, x, z, (x & 1));
  for (let x = -58; x <= 60; x += 14.5) if (Math.abs(x) > 13) lamp(x + 6, 3.9, R.chance(0.6));
  prop('cashpt', -27.4, 4.4); prop('quoteboard', 27, 13.4);

  // ---- yards behind the north row ----
  prop('skip', -12, -15.6); prop('bin', -11, -11); prop('filing', 12, -12); prop('crate', 13.2, -9); prop('paperpile', 13.1, -16.5); prop('paperpile', 10.8, -17, { variant: 1 });
  for (const [a, b] of [[-28, -14], [14, 28], [-60, -36], [36, 60]]) for (let x = a + 1; x < b; x += 2) if (R.chance(0.6)) prop('railing', x, -16.5, { shape: { hx: 1, hy: 1, hz: 0.1 }, solid: true, stage: R.chance(0.3) ? 2 : 0 });
  for (const [x, z] of [[-21, -14], [21, -13.5], [-46, -14], [48, -14]]) float(x, z, (x & 3) % 3);
  prop('car.red', -20, -23.8, { rot: 3.1 }); prop('cashvan', 4, -23.5, { rot: 0.2 });
  for (let x = -54; x <= 58; x += 16) lamp(x, -20.8, R.chance(0.5));
  for (const [x0, z0, x1, z1] of [[-26, -19, -16, -11.5], [16, -19, 25, -12], [-57, -19, -40, -12], [39, -18, 58, -11], [-57, 15.8, -37, 18.8], [38, 15.8, 58, 18.8]])
    for (let n = 0; n < 4; n++) { const x = R.range(x0, x1), z = R.range(z0, z1); if (zone.breakables.every((b) => Math.abs(b.x - x) > 1.3 || Math.abs(b.z - z) > 1.2)) prop(R.pick(['paperpile', 'filing', 'crate', 'rubble.clad0', 'cooler', 'ledger', 'rubble.curtain1', 'boxes', 'tyre']), x, z); }

  // ---- the atrium: a tower's crown has come down point-first, floors float loose around it ----
  prop('crown', 12.6, 23.4); light(12.6, 24.4, 6, COLD, { i: 0.35, f: 0.2 });
  prop('bull', -15.6, 22.6, { rot: 0.3 }); light(-15.6, 23.4, 3, BRASS, { i: 0.4, f: 0.1 });
  for (const [x, z, v] of [[-22, 18.4, 0], [-4, 19, 1], [2, 26.6, 2], [-10.4, 27.4, 0], [22.6, 27.2, 1], [21.4, 17.6, 2], [-23.6, 26.4, 1]]) float(x, z, v);
  for (const [x, z, v] of [[-4.6, 23.4, 0], [3.6, 21.2, 1]]) prop('tradedesk', x, z, { variant: v, rot: v ? 0.25 : -0.15 });
  prop('quoteboard', -0.4, 16.4); light(-0.4, 17, 3.4, GREEN, { i: 0.45, f: 0.6 });
  for (const [x, z] of [[-18, 28.4], [7, 17.4], [18, 20]]) prop('filing', x, z, { variant: (x & 1), rot: R.range(-0.6, 0.6) });
  for (const [x, z] of [[-8, 17.2], [-20, 23.6], [6, 28.8], [16.4, 28.6]]) prop('paperpile', x, z, { solid: false, variant: x & 1 });
  for (const [x, z, k] of [[-12, 16.6, 'hangdesk'], [8.8, 26.4, 'hangchair'], [-1.4, 28.6, 'hanglamp'], [19, 22.4, 'hangdesk'], [-26, 21.6, 'plantH']]) hang(k, x, z, (x & 1));
  for (const [x, z] of [[-24, 16.8], [-6, 16.8], [10, 16.6], [-12, 28.8], [22, 16.2]]) lamp(x, z, x !== -12, 4.5);

  // ---- side streets and the lower road ----
  prop('car.blue', -31.2, -12, { rot: 1.5 }); prop('cashvan', 31, -10, { rot: 1.65 }); prop('car.red', -30.6, 22, { rot: 1.4 });
  prop('car.blue', 18, 35.6, { rot: -0.05 }); prop('cashvan', -22, 35, { rot: 0.1 }); prop('car.red', -48, 36, { rot: 3 }); float(46, 31.6, 1);
  for (let x = -56; x <= 58; x += 15) lamp(x, 31.4, (x & 1) === 0);
  for (let x = -62; x <= 62; x += 2) if (R.chance(0.7) && Math.abs(Math.abs(x) - 31) > 3) prop('railing', x, 41, { shape: { hx: 1, hy: 1, hz: 0.1 }, solid: true, stage: R.chance(0.25) ? 2 : 0 });
  for (let x = -60; x <= 60; x += 10) R.chance(0.5) ? float(x + R.range(-2, 2), 44 + R.range(0, 2), (x & 3) % 3) : prop(R.pick(['paperpile', 'filing', 'cooler']), x + R.range(-2, 2), 43 + R.range(0, 2));

  const clear = (x, z, r) => zone.breakables.every((b) => !b.solid || b.y > 1 || Math.abs(b.x - x) > b.shape.hx + r || Math.abs(b.z - z) > b.shape.hz + r);
  const strips = [[-62, 11.6, 62, 13], [-62, 3, 62, 4.6], [-62, -21.5, 62, -20.4], [-62, 30.8, 62, 32.8], [-35.6, -18, -34, 28], [34, -18, 35.6, 28]];
  const litter = ['papers', 'paperpile', 'boxes', 'rubble.clad1', 'rubble.portland0', 'papers', 'ledger', 'crate', 'rubble.curtain2', 'papers', 'filing'];
  for (let n = 0; n < 100; n++) {
    const s = R.pick(strips), x = R.range(s[0], s[2]), z = R.range(s[1], s[3]);
    if (Math.abs(x) < 12 && z > -8 && z < 14) continue;
    if (clear(x, z, 0.6)) prop(R.pick(litter), x, z, { solid: false, variant: R.chance(0.5) ? 1 : 0 });
  }
  for (let n = 0; n < 34; n++) decals.push({ t: 'paper', x: R.range(-64, 64), z: R.range(-44, 44), r: R.range(0.8, 2.2) });
  for (let n = 0; n < 14; n++) decals.push({ t: 'paper', x: R.range(-13, 13), z: R.range(-7, 4), r: R.range(0.8, 2) });
  for (let n = 0; n < 44; n++) decals.push({ t: 'crack', x: R.range(-60, 60), z: R.range(-40, 40), r: R.range(1.5, 4.5) });
  for (let n = 0; n < 5; n++) { const x = R.range(-60, 60), z = R.range(-44, 44); decals.push({ t: 'rift', x0: x, z0: z, x1: x + R.range(-8, 8), z1: z + R.range(2, 6), w: 0.25 }); }

  for (const [x, z] of [[10.3, 5.2], [-44.2, 4.2], [53.6, 3.6], [-4.4, -26.4], [49.2, 27.6], [-12.4, -12.2]]) prop('canister', x, z, { explosive: 2.8, hp: 10 });
  prop('fuel', -15.2, 12.6, { explosive: 4.4, hp: 16 }); prop('fuel', 20.2, 16.4, { explosive: 4.4, hp: 16 });
}
