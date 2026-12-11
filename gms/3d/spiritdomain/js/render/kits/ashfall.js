import { Model, Voxels, heap, emis } from '../model.js';
import { STYLES, PAPERS, FLOORS, paintTiles } from './ashfall_tiles.js';
import { props } from './ashfall_props.js';
import { paintGround } from './ashfall_ground.js';

// The Ashfall Row render kit. See docs/KITS.md for the interface every kit implements.
export const look = {
  // sRGB-ish hex; the pipeline linearises them
  inKey: 'ffe2b0', inKeyI: 1.3, inAmb: '8084d0', inAmbI: 0.62,
  outKey: '8f9cff', outKeyI: 0.36, outAmb: '4a4490', outAmbI: 0.29, outSat: 0.3,
  fog: '3a3470', fogI: 0.5, rim: 'a8b8ff', rimI: 0.5, edgeGlow: 'ffc070',
  clouds: ['120e26', '231a45', '3d2c6c', '6a458c', 'b0668c', 'f0a070', 'ffe0a0'],
  sat: 1.12, contrast: 1.06, tint: 'fff6ee', levels: 30,
  ash: 'b8a8b8', mote: 'ffe0a0', ember: 'ff9a48', ink: '1c1230',
};

const Z0 = -4, D = 4;      // wall body: 4 px thick, front face on z = 0
const trimC = (s, k = 1) => STYLES[s].trim[k];

function wallPieces(m, s) {
  const tile = 'w.' + s, cap = 'cap.' + s;
  return (x, y, w, h) => m.box(x, y, Z0, w, h, D, { tile, top: cap });
}

const walls = {
  plain(s, v) {
    const m = new Model({ core: STYLES[s].core }), W = wallPieces(m, s);
    W(-16, 0, 32, 32);
    m.box(-16, 0, 0, 32, 3, 1, trimC(s, 0));
    if (v === 1) { m.box(9, 0, 0, 3, 32, 2, '5c6078'); m.box(8, 22, 0, 5, 2, 3, '8088a0'); m.box(8, 8, 0, 5, 2, 3, '8088a0'); }
    if (v === 2) { m.box(-8, 14, 0, 12, 8, 3, 'a8a4b0'); for (let i = 0; i < 3; i++) m.box(-7, 15 + i * 2, 3, 10, 1, 0.5, '605c74'); m.box(-7, 12, 0, 2, 2, 2, '605c74'); }
    return m;
  },
  window(s, v) {
    const m = new Model({ core: STYLES[s].core }), W = wallPieces(m, s);
    W(-16, 0, 32, 9); W(-16, 27, 32, 5); W(-16, 9, 6, 18); W(10, 9, 6, 18);
    const g = v === 0 ? 'glassB' : v === 1 ? 'glass' : v === 2 ? 'glassLit' : 'void';
    m.box(-10, 9, -5, 20, 18, 1, { tile: g });
    if (v !== 3) { m.box(-1, 9, -4, 2, 18, 2, trimC(s)); m.box(-10, 18, -4, 20, 1, 2, trimC(s)); } else { m.box(-1, 18, -4, 2, 9, 2, trimC(s)); m.box(-10, 18, -4, 5, 1, 2, trimC(s)); }
    m.box(-12, 7, -1, 24, 2, 3, { c: trimC(s), topC: trimC(s, 2) });
    m.box(-12, 27, -1, 24, 3, 2, { c: trimC(s), topC: trimC(s, 2) });
    if (v === 1 && s !== 'deco') { m.box(-15, 9, 0, 5, 18, 1, { c: trimC(s, 0) }); m.box(10, 9, 0, 5, 18, 1, { c: trimC(s, 0) }); }
    return m;
  },
  boarded(s) {
    const m = walls.window(s, 3);
    m.box(-13, 11, 0, 25, 4, 1, { tile: 'plank', top: 'plank' }); m.box(-11, 17, 0, 24, 4, 1, { tile: 'plank', top: 'plank' }); m.box(-13, 23, 0, 23, 3, 1, { tile: 'plank', top: 'plank' });
    m.box(-6, 8, 1, 4, 20, 1, { tile: 'plank', top: 'plank' });
    return m;
  },
  shop(s, v) {
    const m = new Model({ core: STYLES[s].core }), t = STYLES[s].trim;
    m.box(-16, 0, Z0, 32, 7, D, { c: t[0], topC: t[2] }); m.box(-14, 1, 0, 12, 4, 1, t[1]); m.box(2, 1, 0, 12, 4, 1, t[1]);
    m.box(-16, 26, Z0, 32, 6, D + 1, { c: t[1], topC: t[2] }); m.box(-16, 25, 0, 32, 1, 2, t[2]);
    m.box(-16, 7, Z0, 2, 18, D, { c: t[1], topC: t[2] }); m.box(14, 7, Z0, 2, 18, D, { c: t[1], topC: t[2] });
    m.box(-14, 7, -3, 28, 19, 1, { tile: v ? 'shardB' : 'shardA', topC: '88b4cc' });
    return m;
  },
  door(s) {
    const m = new Model({ core: STYLES[s].core }), W = wallPieces(m, s), t = STYLES[s].trim;
    W(-16, 0, 6, 32); W(10, 0, 6, 32); W(-10, 28, 20, 4);
    m.box(-11, 0, -1, 2, 27, 2, t[1]); m.box(9, 0, -1, 2, 27, 2, t[1]); m.box(-12, 25, -1, 24, 3, 3, { c: t[1], topC: t[2] });
    m.box(-9, 0, -13, 2, 25, 10, { c: '3f5c78', topC: '6c94a8' });
    m.box(-10, 0, 0, 20, 1, 3, { c: 'a09aa8', topC: 'c8c4cc' });
    m.box(-2, 28, 0, 4, 3, 2, { c: 'ffd890', e: 0.5 });
    return m;
  },
};

const slopeRoof = (tile, back) => {
  const m = new Model({ core: '4a3038', mat: 'wood' });
  for (let i = 0; i < 4; i++) {
    const y = i * 2, z = back ? -16 + i * 8 : 8 - i * 8;
    m.box(-16, 0, z, 32, y + 3, 8, { tile, top: tile, c: i % 2 ? 'ffffff' : 'f0e8f0', keepC: true });
  }
  return m;
};

const flatRoof = (v) => {
  const m = new Model({ core: '4a3a44', mat: 'wood' });
  m.box(-16, -2, -16, 32, 4, 32, { c: '50465c', top: v === 1 ? 'tarAsh' : v === 2 || v === 4 ? 'tarSeam' : 'tar' });
  if (v === 2) { m.box(-9, 2, -8, 16, 9, 12, { c: '98a0b0', topC: 'c0c8d0' }); m.box(-7, 11, -6, 12, 1, 8, { c: '40405c', topC: '40405c' }); m.box(-5, 11.5, -3, 8, 1, 2, '8890a8'); for (let i = 0; i < 4; i++) m.box(-8 + i * 4, 4, 4, 2, 5, 0.6, '606880'); }
  if (v === 3) { m.box(-10, 2, -9, 20, 4, 16, { c: '7a7488', topC: 'a8a2b4' }); m.box(-8, 5, -7, 16, 2, 12, { c: '4c6490', topC: '7ca0c0' }); m.box(-1, 7, -7, 2, 1, 12, 'a8a2b4'); m.box(-8, 7, -2, 16, 1, 1, 'a8a2b4'); }
  if (v === 5) { m.box(4, 2, 0, 5, 12, 5, { c: '8c6058', topC: '302434' }); m.box(3, 12, -1, 7, 3, 7, { c: 'b07c64', topC: '302434' }); m.box(-11, 2, -6, 4, 5, 4, { c: '98a0b0', topC: 'c8d0d8' }); }
  return m;
};

// name -> { alts, make(v), mat, full } . `make` draws the intact model; damage states are derived (see render/world.js)
export function models() {
  const M = {};
  const def = (name, mat, make, o = {}) => { M[name] = { mat, make, alts: 1, ...o }; };
  for (const s of Object.keys(STYLES)) {
    def(`${s}.plain`, s, (v) => walls.plain(s, v), { alts: 3 });
    def(`${s}.window`, s, (v) => walls.window(s, v), { alts: 4 });
    def(`${s}.boarded`, s, () => walls.boarded(s));
    def(`${s}.shop`, s, (v) => walls.shop(s, v), { alts: 2 });
    def(`${s}.door`, s, () => walls.door(s));
    def(`side.${s}`, s, () => new Model({ core: STYLES[s].core }).box(-2, 0, -16, 4, 32, 32, { tile: 'w.' + s, top: 'cap.' + s }));
    def(`cornice.${s}`, s, () => {
      const m = new Model({ core: STYLES[s].core }), t = STYLES[s].trim;
      m.box(-16, 0, -4, 32, 5, 5, { c: t[1], top: 'cap.' + s }); m.box(-16, 3, 1, 32, 2, 2, { c: t[2], topC: t[2] });
      for (let x = -15; x < 16; x += 4) m.box(x, 1, 1, 2, 2, 1, t[0]);
      return m;
    });
    const r = STYLES[s].ramp, pal = [r[2], r[1], r[3], STYLES[s].core, '6c6478', r[2]];
    for (let k = 0; k < 3; k++) def(`rubble.${s}${k}`, s, () => heap(pal, 11 + k * 7 + s.length, 22 + k * 5, 9 + k * 2, 15 + k * 3, (m, R) => {
      if (k === 1) m.box(-9, 5, -2, 18, 2, 3, { tile: 'plank', top: 'plank' });
      if (k === 2) { m.box(2, 4, -6, 2, 13, 2, '585068'); m.box(5, 4, -5, 1, 9, 1, '787088'); m.box(-8, 4, 1, 12, 2, 2, '6c4840'); }
    }), { heapPal: pal });
  }
  for (const p of Object.keys(PAPERS)) def(`inner.${p}`, 'plaster', () => {
    const m = new Model({ core: '8a5a54' }).box(-16, 0, -4, 32, 32, 4, { tile: 'p.' + p, topC: 'b08878' });
    m.box(-16, 0, 0, 32, 2, 0.6, p === 'damask' ? 'e0a850' : 'd8c8b4');
    return m;
  });
  for (const f of Object.keys(FLOORS)) def(`slab.${f}`, 'wood', () => new Model({ core: '5c3a38' }).box(-16, -3, -16, 32, 4, 32, { c: '7c5248', top: 'f.' + f }));
  for (const [k, t] of [['tilesR', 'shR'], ['tilesB', 'shB']]) { def(`roof.${k}F`, k === 'tilesR' ? 'brick' : 'stone', () => slopeRoof(t, false)); def(`roof.${k}B`, k === 'tilesR' ? 'brick' : 'stone', () => slopeRoof(t, true)); }
  def('roof.flat', 'concrete', flatRoof, { alts: 9 });

  const awn = (t) => () => { const m = new Model({ core: '40304c', mat: 'cloth' }); for (let i = 0; i < 4; i++) m.box(-16, 10 - i * 2, i * 3, 32, 2, 3, { tile: t, top: t }); m.box(-16, 1, 11, 32, 4, 1, { tile: t }); m.box(-15, 0, 1, 1, 4, 10, '585068'); m.box(14, 0, 1, 1, 4, 10, '585068'); return m; };
  def('awning.pink', 'cloth', awn('awnPink')); def('awning.orange', 'cloth', awn('awnOrange')); def('awning.green', 'cloth', awn('awnGreen'));
  const board = (name, sp, w, h, c, y = 1) => def(name, 'metal', () => new Model({ core: '3c3450' }).box(-w / 2, y, 0, w, h, 3, { fit: sp, c: 'ffffff', topC: c, e: 0 }));
  board('sign.super', 's.super', 160, 16, 'ffa868'); board('sign.icecream', 's.ice', 124, 14, '8ce0d8'); board('sign.pharm', 's.pharm', 92, 13, '58bf92');
  board('sign.bank', 's.bank', 128, 13, '9ca4c4'); board('sign.cafe', 's.cafe', 92, 13, 'a86870'); board('sign.laund', 's.laund', 92, 13, 'fbf0cc'); board('sign.pub', 's.pub', 92, 13, 'f0c870');
  def('sign.marquee', 'metal', () => {
    const m = new Model({ core: '3c2040' });
    m.box(-80, 0, 0, 160, 3, 15, { c: '7c2440', topC: '7c2440' }); m.box(-80, 2, 14, 160, 14, 2, { fit: 's.marquee', topC: 'f4c868' });
    m.box(-80, 13, 0, 160, 3, 14, { c: '7c2440', top: 'cap.deco' }); m.box(-80, 15, 13, 160, 2, 2, { c: 'e8b850', topC: 'ffe8a0' });
    for (let x = -76; x < 78; x += 8) m.box(x, -1, 10, 2, 1, 2, { c: 'ffe0a0', e: 1 });
    return m;
  });
  def('sign.cinema', 'metal', () => {
    const m = new Model({ core: '3c2040' });
    m.box(-64, 8, 0, 128, 26, 4, { fit: 's.majestic', topC: 'f4c868' });
    m.box(-70, 4, 0, 5, 36, 6, { c: 'e8b850', topC: 'ffe8a0' }); m.box(65, 4, 0, 5, 36, 6, { c: 'e8b850', topC: 'ffe8a0' });
    for (let k = 0; k < 4; k++) m.box(-30 + k * 7, 34 + k * 4, 0, 60 - k * 14, 4, 4 - k * 0.5, { c: k & 1 ? 'b8344c' : 'e8b850', topC: 'ffe8a0' });
    return m;
  });
  def('sign.clock', 'stone', () => new Model({ core: STYLES.stone.core }).box(-16, 0, 0, 32, 32, 2, { fit: 's.clock', topC: 'c2c8d4' }));
  def('sign.cross', 'metal', () => new Model({ core: '10403c' }).box(-8, 0, 2, 16, 18, 4, { fit: 's.cross', topC: '8cffc0' }).box(-1, 6, 0, 2, 2, 2, '585068'));
  for (const k of ['a', 'b']) def('poster.' + k, 'paper', () => new Model({ core: '3c2040' }).box(-8, 0, 0, 16, 22, 1, { c: 'e8b850', topC: 'ffe8a0' }).box(-6, 2, 1, 12, 18, 0.5, { fit: 'poster.' + k }));
  Object.assign(M, props({ Model, Voxels, heap, emis }));
  return M;
}

// Rubble left behind per material when something is smashed to stage 3.
export const RUBBLE = {
  ...Object.fromEntries(Object.entries(STYLES).map(([k, s]) => [k, [s.ramp[2], s.ramp[1], s.ramp[3], s.core, '6c6478']])),
  wood: ['b08058', '8c6048', '6c4840', 'd0a474'], metal: ['8890a8', '5c6080', 'a8b0c0', '484460'], cloth: ['c8586c', 'e4c4a4', '8c3c58'],
  glass: ['88b4cc', 'c8e4ec', '5c84a8'], paper: ['f0dcb0', 'd8c0a0', 'b09888'], leaf: ['5c4a50', '7c6058', '403444'],
};
export { paintTiles, paintGround };
