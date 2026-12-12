import { buildBuilding } from '../building.js';

// Dimension 10, The Folded Throne. Every earlier city folded into one palace of black gold. The throne room is the
// old square: a red runner from the anchor to Cho'roch's dais. South of the Processional lies the Fold, a floor stitched
// from nine cities with seams of gold.
export const meta = {
  id: 10, kit: 'throne', name: 'The Folded Throne',
  size: { w: 144, d: 108 }, anchor: { x: 0, z: 2.5 }, edge: { a: 66, b: 50, n: 4.5 },
  radii: [9, 14, 20, 27, 36, 48, 95],
};

const SOLID = {
  throne: [3, 1.5], column: [0.55, 0.45], brazier: [0.4, 0.35], seam: [0.25, 0.3], carstair: [4.2, 1.1], obelisk: [0.6, 0.5], urnG: [0.35, 0.35], candelabra: [0.3, 0.3], stairT: [1.5, 0.8], bannerT: [0.2, 0.1], goldpile: [0.85, 0.6],
  'car.sunk': [2.1, 0.95], buoy: [0.35, 0.35], coffin: [1.4, 0.5], cabinet: [0.45, 0.4], mtree: [0.4, 0.4], fungus: [0.6, 0.4], ladle: [1.4, 1.1], ingots: [0.8, 0.5], saint: [0.7, 0.6], candles: [0.4, 0.3], grave: [0.45, 0.18],
  bus: [5.4, 1.35], phonebox: [0.55, 0.45], horse: [0.9, 0.3], teacup: [1.1, 0.95], funletter: [0.9, 0.3], revolve: [0.85, 0.75], loco: [4.6, 1.25], hearse: [2.2, 0.95], deptboard: [2.4, 0.3], statue: [0.8, 0.6],
  'car.burnt': [2.1, 0.95], skip: [1.4, 0.7], crate: [0.5, 0.45], barrel: [0.35, 0.3], railing: [1, 0.1], anchor: [0.8, 0.65], canister: [0.28, 0.28], fuel: [0.75, 0.45], bench: [0.85, 0.35],
};
const FLAM = new Set(['bench', 'crate', 'boxes', 'papers', 'bannerT', 'coffin', 'horse', 'mtree', 'candles']);
const TOUGH = { throne: 1e9, column: 300, carstair: 600, obelisk: 300, seam: 1e9, stairT: 400, loco: 400, bus: 220, ladle: 300, saint: 260, anchor: 1e9, skip: 120, 'car.sunk': 90, hearse: 100, statue: 300 };
const FIRE = 'ff9040', GOLD = 'ffd070', RED = 'ff3020';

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
  const brazier = (x, z, r = 4) => { prop('brazier', x, z); light(x, z + 0.3, r, FIRE, { i: 0.75, f: 0.6 }); };
  const candel = (x, z, lit = true) => { prop('candelabra', x, z, { variant: lit ? 0 : 1 }); if (lit) light(x, z + 0.3, 3.4, GOLD, { i: 0.55, f: 0.45 }); };
  const B = (s) => buildBuilding(zone, s);
  const seam = (x, z) => { prop('seam', x, z); light(x, z + 0.4, 1.8, GOLD, { i: 0.4, f: 0.3 }); };

  // ---- ground ----
  rect('base', -72, -54, 72, 54);
  rect('pave', -66, -30, 66, -20); rect('pave', -66, 2.5, 66, 15); rect('pave', -66, 30, 66, 41.25);
  rect('pave', -36.25, -54, -26.25, 54); rect('pave', 26.25, -54, 36.25, 54);
  rect('alley', -14, -20, -10, -7.5); rect('alley', 10, -20, 14, -7.5);
  road(-72, -25.625, 72, -21.875, 'x'); road(-72, 5, 72, 11.25, 'x'); road(-72, 33.125, 72, 38.125, 'x');
  road(-33.75, -54, -28.75, 54, 'z'); road(28.75, -54, 33.75, 54, 'z');
  rect('hall', -14, -7.5, 14, 4.4); rect('hall', -13, 12, 13, 15.4);
  rect('carpet', -1.9, -4, 1.9, 4.4); rect('carpet', -1.9, 5, 1.9, 11.25); rect('carpet', -1.9, 12, 1.9, 15.4);
  // the Fold: nine cities' floors stitched together
  const FOLDS = [['fAsh', -26.5, 15.6, -9, 22], ['fFrost', -26.5, 22, -9, 29.6], ['fNeon', -9, 15.6, 0, 21], ['fCarnival', -9, 21, 4, 29.6], ['fMoss', 0, 15.6, 9, 21],
    ['fWater', 4, 21, 14, 29.6], ['fSlag', 9, 15.6, 18, 21], ['fVesper', 14, 21, 26.5, 29.6], ['fLedger', 18, 15.6, 26.5, 21]];
  for (const [t, x0, z0, x1, z1] of FOLDS) rect(t, x0, z0, x1, z1);
  for (const [x0, z0, x1, z1] of [[-26, -19, -16, -11.5], [16, -19, 25, -12], [-57, -19, -40, -12], [39, -18, 58, -11], [-57, 15.8, -37, 18.8], [38, 15.8, 58, 18.8]]) rect('yard', x0, z0, x1, z1);
  decals.push({ t: 'sigil', x: 0, z: 1.8, r: 5.4 });

  // ---- the Throne Hall, and the throne before it ----
  B({ name: 'Throne Hall', x0: -10, zFront: -7.5, w: 10, d: 5, F: 3, style: 'obsidian', roof: 'tilesT', crack: 0.25, hollow: 1,
    front: ['pwpwpppwpw', 'pwwwpppwwp', 'pwppgppppw'], paper: ['damask', 'damask', 'bare'], floor: ['marble', 'carpet', 'carpet'],
    bites: [{ i: 0.4, j: 0.5, r: 1, h: 0.7, k: 0.8 }, { i: 8.6, j: 3, r: 2, h: 2, k: 1.1 }], burnt: 0.02,
    furniture: [['goldpile', 2, 2.4, 0], ['goldpile', 7, 2.6, 0, { variant: 1 }], ['urnG', 1, 1.4, 0], ['urnG', 8, 1.4, 0], ['stairT', 4.5, 3.6, 0]] });
  prop('throne', 0, -5.6); light(0, -5.2, 6.5, RED, { i: 0.65, f: 0.25 }); light(0, -4.4, 3, GOLD, { i: 0.5, f: 0.2 });
  for (const x of [-4.2, 4.2]) brazier(x, -4.3, 4.5);
  for (const x of [-7, -10, -13]) { prop('column', x, -4.6); prop('column', -x, -4.6, { variant: x === -13 ? 1 : 0 }); }
  for (const x of [-8.5, 8.5]) prop('bannerT', x, -6.8, { solid: false });
  for (const x of [-4, -8.5, -12.6, 4, 8.5, 12.6]) prop('column', x, 14.7, { variant: x === 8.5 ? 1 : 0 });
  for (const x of [-11, 11]) brazier(x, 13.4, 4);
  light(0, -1, 9, 'ffc070', { i: 0.25, f: 0.1 });
  for (let n = 0; n < 5; n++) { const a = -Math.PI / 2 + (n - 2) * 0.7; decals.push({ t: 'vein', x: Math.cos(a) * 6.4, z: 1.8 + Math.sin(a) * 4.8, r: 2.4 }); }

  // ---- the folded north row: each building a piece of another city, fused with seams of gold ----
  B({ name: 'Suds & Tides (folded)', x0: -28, zFront: 2.5, w: 4, d: 4, F: 2, style: 'laund', front: ['ssds', 'wwbw'], roof: 'flatW', paper: ['tile', 'bare'], floor: ['lino', 'boards'],
    bites: [{ i: 0.4, j: 2.2, r: 0.9, h: 1, k: 0.9 }], furniture: [['washer', 0.8, 2.6], ['washer', 1.8, 2.6], ['washer', 2.8, 2.6]] });
  B({ name: 'Cathedral Wall (folded)', x0: -20, zFront: 2.5, w: 3, d: 4, F: 3, style: 'nave', front: ['ldl', 'lll', 'plp'], roof: 'tilesV', paper: ['bare', 'bare', 'bare'], floor: ['marble', 'boards', 'boards'],
    bites: [{ i: 2, j: 3, r: 0.8, h: 1.6, k: 1 }], furniture: [['pew', 1, 1.4], ['altar', 1.5, 2.8], ['candles', 2.4, 1.2]] });
  seam(-20, 2.7); light(-18.5, 3.4, 3, 'c080ff', { i: 0.5, f: 0.2 });
  B({ name: 'Ice Cream (folded)', x0: 14, zFront: 2.5, w: 4, d: 4, F: 2, style: 'candy', front: ['ssds', 'wwbw'], roof: 'flatT', paper: ['floral', 'bare'], floor: ['checkpink', 'boards'],
    bites: [{ i: 3.6, j: 2.4, r: 0.8, h: 1.05, k: 0.9 }], furniture: [['counterIce', 1.5, 1.2], ['table', 2.6, 2.4], ['stool', 3.2, 1.6]] });
  B({ name: 'Club (folded)', x0: 22, zFront: 2.5, w: 3, d: 5, F: 2, style: 'onyx', front: ['pds', 'wbw'], roof: 'flatN', paper: ['bare', 'bare'], floor: ['carpet', 'boards'],
    bites: [{ i: 2.4, j: 3.2, r: 0.8, h: 0.7, k: 0.9 }], furniture: [['coffin', 1.4, 2.2], ['candles', 1, 3.2], ['speakers', 2.2, 1]] });
  seam(22, 2.7); light(23.5, 3.4, 3, 'ff40c0', { i: 0.45, f: 0.5 });

  B({ name: 'Ticket Hall (folded)', x0: -60, zFront: 2.5, w: 5, d: 5, F: 3, style: 'terra', front: ['pwdwp', 'wwwww', 'wbwbw'], roof: 'tilesF', paper: ['tile', 'tile', 'bare'], floor: ['marble', 'marble', 'boards'],
    bites: [{ i: 4.4, j: 1, r: 0.8, h: 0.5, k: 0.8 }, { i: 1, j: 3, r: 1, h: 2.2, k: 1 }], rooms: [{ s: 1, j: 2, from: 0, to: 4, paper: 'bare' }], furniture: [['counter', 2, 1.2], ['bench', 3.6, 2.2], ['bed', 1, 0.6, 1]] });
  B({ name: 'Bingo (folded)', x0: -50, zFront: 2.5, w: 4, d: 4, F: 2, style: 'gilt', front: ['sdss', 'wwbw'], roof: 'tilesC', paper: ['damask', 'bare'], floor: ['carpet', 'boards'],
    bites: [{ i: 2.6, j: 1.6, r: 0.9, h: 1.05, k: 0.9 }], furniture: [['prizes', 1, 2.6], ['counter', 2, 1.2]] });
  seam(-50, 2.7);
  B({ name: 'Glasshouse (folded)', x0: -42, zFront: 2.5, w: 4, d: 4, F: 2, style: 'glasshouse', front: ['wdww', 'wwww'], roof: 'tilesG', paper: ['bare', 'bare'], floor: ['boards', 'boards'],
    bites: [{ i: 0.2, j: 0.2, r: 0.5, h: 0.7, k: 0.7 }], furniture: [['mtree', 2, 2], ['fungus', 3, 1.2]] });
  seam(-42, 2.7);
  B({ name: 'Hung Tower (folded)', x0: 36, zFront: 2.5, w: 7, d: 4, F: 3, style: 'granite', front: ['wdwbpwd', 'wwbwpww', 'bwwwpbw'], roof: 'flatH', paper: ['bare', 'stripe', 'bare'], floor: ['carpetblue', 'boards', 'carpetblue'],
    bites: [{ i: 0, j: 0, r: 1.4, h: 0.6, k: 0.62 }, { i: 5, j: 2.5, r: 0.6, h: 2.1, k: 1 }], rooms: [{ s: 1, j: 1, from: 1, to: 6, paper: 'bare' }],
    furniture: [['desk', 1.7, 0.6, 1], ['filing', 2.7, 0.7, 1], ['desk', 3, 1.3, 2], ['desk', 1.5, 2.5, 1]] });
  B({ name: 'Smelter (folded)', x0: 50, zFront: 2.5, w: 5, d: 4, F: 2, style: 'soot', front: ['gdggs', 'wwbww'], roof: 'flatS', paper: ['bare', 'bare'], floor: ['lino', 'boards'],
    bites: [{ i: 4.5, j: 1, r: 1, h: 0.4, k: 0.8 }], furniture: [['ingots', 1.2, 1.4], ['ladle', 2.6, 2.2]] });
  seam(50, 2.7); light(53, 3.4, 3.5, 'ff7020', { i: 0.5, f: 0.5 });

  // ---- the palace's own north range ----
  const lane = (o) => B({ zFront: -27.5, d: 4, roof: 'flatT', paper: ['damask', 'bare', 'bare'], floor: ['marble', 'carpet', 'boards'], ...o });
  lane({ name: 'North Range 1', x0: -58, w: 4, F: 2, style: 'basalt', roof: 'tilesT', front: ['wdww', 'wwbw'], bites: [{ i: 3, j: 1, r: 0.6, h: 0.8, k: 0.8 }], furniture: [['bed', 1.6, 2, 1]] });
  lane({ name: 'North Range 3', x0: -50, w: 3, F: 2, style: 'jet', front: ['wdw', 'bwb'], bites: [{ i: 1, j: 2.4, r: 0.5, h: 1.1, k: 1 }], furniture: [['urnG', 1, 2.4, 1]] });
  lane({ name: 'Ossuary', x0: -44, w: 3, F: 1, style: 'porphyry', front: ['gdg'], bites: [{ i: 2, j: 1, r: 0.9, h: 0.2, k: 0.6 }], furniture: [['grave', 1, 2], ['grave', 2, 1.2]] });
  lane({ name: 'Treasury', x0: -26, w: 4, F: 2, style: 'gilded', front: ['pdps', 'wwww'], bites: [{ i: 3.6, j: 1, r: 0.6, h: 0.7, k: 0.75 }], furniture: [['goldpile', 1, 1.2], ['goldpile', 2.6, 2.2, 0, { variant: 1 }], ['urnG', 3, 1.4]] });
  lane({ name: 'Robing Room', x0: -16, w: 5, F: 2, style: 'porphyry', roof: 'tilesT', front: ['wdwwd', 'wwwbw'], bites: [{ i: 0.4, j: 0, r: 0.5, h: 0.6, k: 0.8 }, { i: 3, j: 2.5, r: 0.5, h: 1.05, k: 1 }], furniture: [['wardrobe', 1.2, 0.5, 1], ['bannerT', 3, 2.4]] });
  lane({ name: 'Sigil Vault', x0: -5, w: 5, F: 1, style: 'sigil', front: ['pgdgp'], paper: ['bare'], floor: ['marble'], bites: [{ i: 3.5, j: 2, r: 1, h: 0.3, k: 0.8 }], furniture: [['obelisk', 1.6, 2], ['candelabra', 3.6, 2.6]] });
  lane({ name: 'North Range 9', x0: 6, w: 4, F: 2, style: 'obsidian', front: ['wdww', 'wwbw'], bites: [{ i: 3.4, j: 0.4, r: 0.8, h: 0.5, k: 0.75 }], furniture: [['bed', 2, 0.55, 1]] });
  lane({ name: 'North Range 11', x0: 15, w: 5, F: 2, style: 'basalt', roof: 'tilesT', front: ['wdwwb', 'wwbww'], bites: [{ i: 1, j: 1.5, r: 0.8, h: 0.9, k: 0.9 }] });
  lane({ name: 'Chapel of the Fold', x0: 36, w: 5, F: 1, style: 'gilded', front: ['pwdwp'], bites: [{ i: 4, j: 2, r: 0.9, h: 0.6, k: 0.8 }], furniture: [['pew', 1.2, 1.4], ['altar', 2.5, 2.8], ['pew', 3.4, 1.4]] });
  lane({ name: 'North Range 21', x0: 47, w: 4, F: 2, style: 'jet', front: ['wdww', 'wwbw'], bites: [{ i: 0.5, j: 0, r: 0.5, h: 0.7, k: 0.8 }], furniture: [['wardrobe', 1.5, 0.7, 1]] });

  // ---- south range ----
  const south = (o) => B({ zFront: 30, d: 4, F: 1, paper: ['bare'], floor: ['marble'], roof: 'flatT', ...o });
  south({ name: 'Undercroft', x0: -58, w: 5, style: 'basalt', front: ['pwdwp'], bites: [{ i: 1.5, j: 2.2, r: 0.9, h: 0.5, k: 0.5 }], furniture: [['urnG', 2, 1.5], ['goldpile', 3, 2]] });
  south({ name: 'Lamp Store (folded)', x0: -44, w: 3, style: 'stock', front: ['pdp'], roof: 'tilesF', bites: [{ i: 2.6, j: 1, r: 0.5, h: 0.5, k: 0.9 }], furniture: [['barrel', 1, 1.5], ['crate', 2, 2.4]] });
  south({ name: 'Mortuary (folded)', x0: 37, w: 4, style: 'infirm', front: ['psdp'], roof: 'tilesV', bites: [{ i: 0.5, j: 1, r: 1.2, h: 0.3, k: 0.7 }], furniture: [['slab', 2, 1.2], ['morgue', 2, 2.6]] });
  south({ name: 'Reliquary', x0: 47, w: 6, style: 'sigil', front: ['gspgsp'], bites: [{ i: 4, j: 1, r: 1.4, h: 0.3, k: 0.7 }], furniture: [['obelisk', 1.5, 1.5], ['urnG', 1.5, 2.8], ['goldpile', 4.2, 2.4]] });

  // ---- the throne room floor ----
  prop('anchor', 0, 2.5);
  for (const [x, z] of [[-9.5, -1.4], [9.5, -1.4], [-9.5, 2.6], [9.5, 2.6]]) candel(x, z, x * z < 0 || z > 0);
  for (const [x, z] of [[-12.4, 0.6], [12.4, 0.6]]) prop('urnG', x, z);
  for (let n = 0; n < 4; n++) decals.push({ t: 'blood', x: R.range(-12, 12), z: R.range(-3, 4), r: R.range(0.4, 0.9) });

  // ---- the Processional (the high street) ----
  prop('hearse', -22.5, 8.4, { rot: 0.07 }); prop('car.sunk', -18, 6.8, { rot: 3.3 });
  prop('car.burnt', 26.2, 6.6, { rot: -0.2 }); prop('statue', 16, 12.6); prop('loco', 47, 8.6, { rot: 0.12, variant: 1 }); prop('bus', -48, 7.6, { rot: -0.1, burnt: 0.6 }); prop('hearse', 58, 7, { rot: 2.9 });
  for (let x = -58; x <= 60; x += 14.5) if (Math.abs(x) > 13) R.chance(0.6) ? brazier(x + 6, 3.9, 4) : candel(x + 6, 3.9, R.chance(0.5));
  prop('phonebox', -27.4, 4.4); prop('deptboard', 27.4, 13.6);
  for (const x of [-26, -18, 18, 26]) prop('column', x, 13.6, { variant: x === -18 ? 1 : 0 });

  // ---- yards behind the north row ----
  prop('skip', -12, -15.6); prop('urnG', -11, -11); prop('goldpile', 12, -12); prop('crate', 13.2, -9); prop('coffin', 13.1, -16.5, { rot: 1 });
  for (const [a, b] of [[-28, -14], [14, 28], [-60, -36], [36, 60]]) for (let x = a + 1; x < b; x += 2) if (R.chance(0.6)) prop('railing', x, -16.5, { shape: { hx: 1, hy: 1, hz: 0.1 }, solid: true, stage: R.chance(0.3) ? 2 : 0 });
  for (const [x, z] of [[-21, -14], [21, -13.5], [-46, -14], [48, -14]]) prop(R.pick(['obelisk', 'saint', 'statue', 'mtree']), x, z);
  prop('car.sunk', -20, -23.8, { rot: 3.1 }); prop('hearse', 4, -23.5, { rot: 0.2 });
  for (let x = -54; x <= 58; x += 16) R.chance(0.5) ? brazier(x, -20.8, 4) : candel(x, -20.8, false);
  for (const [x0, z0, x1, z1] of [[-26, -19, -16, -11.5], [16, -19, 25, -12], [-57, -19, -40, -12], [39, -18, 58, -11], [-57, 15.8, -37, 18.8], [38, 15.8, 58, 18.8]])
    for (let n = 0; n < 4; n++) { const x = R.range(x0, x1), z = R.range(z0, z1); if (zone.breakables.every((b) => Math.abs(b.x - x) > 1.3 || Math.abs(b.z - z) > 1.2)) prop(R.pick(['goldpile', 'urnG', 'crate', 'rubble.obsidian0', 'grave', 'coffin', 'rubble.jet1', 'candles', 'paperpile', 'ingots']), x, z); }

  // ---- the Fold: one piece of each city on its own patch of floor ----
  prop('carstair', -17.6, 26, { rot: 0 }); light(-12, 25.4, 3, GOLD, { i: 0.45, f: 0.3 });
  prop('bus', -17.4, 18.6, { rot: 0.05, burnt: 0.8 }); prop('phonebox', -10.6, 21);
  prop('coffin', -4.6, 18.2, { rot: 0.3 }); prop('cabinet', -1.4, 17, { variant: 1 }); light(-4, 18.4, 3, 'c040ff', { i: 0.55, f: 0.6 });
  prop('horse', -5.4, 24.6, { rot: 0.6 }); prop('teacup', 0.4, 26.6); prop('funletter', -6.4, 28.4, { variant: 0 });
  prop('mtree', 4.4, 18); prop('fungus', 7, 19.6); light(6, 19, 3, '80ff90', { i: 0.45, f: 0.4 });
  prop('car.sunk', 8.6, 25.4, { rot: -0.4 }); prop('buoy', 5.6, 27.8);
  prop('ladle', 13.6, 18.4); prop('ingots', 16.4, 19.6); light(13.6, 18.8, 3.4, 'ff7020', { i: 0.6, f: 0.5 });
  prop('saint', 20.4, 25); for (const [x, z] of [[17.2, 23.6], [23.4, 27.4]]) { prop('candles', x, z); light(x, z + 0.3, 2.4, 'ffc860', { i: 0.6, f: 0.6 }); }
  prop('slabF', 22.2, 18.2, { variant: 1, solid: false, shape: { hx: 1.7, hy: 0.4, hz: 1.4 } }); prop('revolve', 24.6, 17.6);
  for (const x of [-9, 0, 4, 9, 14, 18]) seam(x, x === 4 || x === 14 ? 25.2 : 16.2);
  for (const [x, z] of [[-24, 16.4], [-0.2, 29.2], [12, 29.2]]) brazier(x, z, 3.5);

  // ---- side streets and the lower road ----
  prop('hearse', -31.2, -12, { rot: 1.5 }); prop('car.sunk', 31, -10, { rot: 1.75 }); prop('car.burnt', -30.6, 22, { rot: 1.4 });
  prop('car.sunk', 18, 35.6, { rot: -0.05 }); prop('hearse', -22, 35, { rot: 0.1 }); prop('car.burnt', -48, 36, { rot: 3 }); prop('obelisk', 46, 31.6);
  for (let x = -56; x <= 58; x += 15) (x & 1) === 0 ? brazier(x, 31.4, 4) : candel(x, 31.4, false);
  for (let x = -62; x <= 62; x += 2) if (R.chance(0.7) && Math.abs(Math.abs(x) - 31) > 3) prop('railing', x, 41, { shape: { hx: 1, hy: 1, hz: 0.1 }, solid: true, stage: R.chance(0.25) ? 2 : 0 });
  for (let x = -60; x <= 60; x += 10) prop(R.pick(['obelisk', 'column', 'saint', 'grave', 'urnG']), x + R.range(-2, 2), 43 + R.range(0, 2));

  const clear = (x, z, r) => zone.breakables.every((b) => !b.solid || b.y > 1 || Math.abs(b.x - x) > b.shape.hx + r || Math.abs(b.z - z) > b.shape.hz + r);
  const strips = [[-62, 11.6, 62, 13], [-62, 3, 62, 4.6], [-62, -21.5, 62, -20.4], [-62, 30.8, 62, 32.8], [-35.6, -18, -34, 28], [34, -18, 35.6, 28]];
  const litter = ['rubble.obsidian1', 'rubble.jet0', 'goldpile', 'papers', 'rubble.gilded2', 'candles', 'rubble.basalt0', 'urnG', 'crate', 'paperpile', 'boxes'];
  for (let n = 0; n < 100; n++) {
    const s = R.pick(strips), x = R.range(s[0], s[2]), z = R.range(s[1], s[3]);
    if (Math.abs(x) < 14 && z > -8 && z < 15.5) continue;
    if (clear(x, z, 0.6)) prop(R.pick(litter), x, z, { solid: false, variant: R.chance(0.5) ? 1 : 0 });
  }
  for (let n = 0; n < 18; n++) decals.push({ t: 'vein', x: R.range(-64, 64), z: R.range(-44, 44), r: R.range(2, 6) });
  for (let n = 0; n < 40; n++) decals.push({ t: 'crack', x: R.range(-60, 60), z: R.range(-40, 40), r: R.range(1.5, 4.5) });
  for (let n = 0; n < 20; n++) decals.push({ t: 'dust', x: R.range(-60, 60), z: R.range(-40, 40), r: R.range(1, 3) });

  for (const [x, z] of [[10.3, 5.6], [-44.2, 4.2], [53.6, 3.6], [-4.4, -26.4], [49.2, 27.6], [-12.4, -12.2]]) prop('canister', x, z, { explosive: 2.8, hp: 10 });
  prop('fuel', -15.2, 12.6, { explosive: 4.4, hp: 16 }); prop('fuel', -54, 26.6, { explosive: 4.4, hp: 16 });
}
