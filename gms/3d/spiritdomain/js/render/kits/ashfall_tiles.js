import { h2 } from '../../sim/rng.js';
import { mix, textW } from '../px.js';

// Wall styles. ramp = [mortar/darkest, shade, base, light, accent]; trim = [shade, base, light]; shop = fascia colour.
export const STYLES = {
  brick:    { pat: 'brick', ramp: ['5b2f3a', '8a4340', 'b05a48', 'cd7a58', '9a4a55'], trim: ['a08a78', 'd8c4a0', 'f4e6c4'], core: '7a3c3c' },
  plaster:  { pat: 'plaster', ramp: ['8a5a4a', 'bf8a58', 'dcae70', 'f0cc90', 'b05a48'], trim: ['6a3f48', '8f5650', 'b87862'], core: '9a5f4c' },
  stone:    { pat: 'ashlar', ramp: ['4c5070', '7a80a0', '9ea4bc', 'c2c8d4', '8a8cb0'], trim: ['7c82a0', 'b8bed0', 'e2e6ea'], core: '6a6e8c' },
  tile:     { pat: 'glazed', ramp: ['7aa09c', 'a8ccc0', 'cde4d4', 'ecf6e6', '8fc4ae'], trim: ['1f6a58', '2f9274', '58bf92'], core: '86a49a' },
  concrete: { pat: 'panel', ramp: ['6a6270', '918894', 'b0a6a8', 'c8c0b8', '9c8fa0'], trim: ['b04a2c', 'e8783a', 'ffa858'], core: '807684' },
  wood:     { pat: 'clap', ramp: ['2f4440', '47675a', '618a70', '84aa84', '54766a'], trim: ['a8946c', 'dcc894', 'f6e8bc'], core: '4a3a3c' },
  deco:     { pat: 'deco', ramp: ['a07858', 'd0a878', 'ecd09c', 'fbeac0', 'dcb888'], trim: ['7c2440', 'b8344c', 'e45860'], core: '9a7058' },
  teal:     { pat: 'brick', ramp: ['1f4858', '2f7078', '3f9494', '62b4a8', '35808a'], trim: ['a89878', 'e4d4a4', 'fbf0cc'], core: '7a4a48' },
  candy:    { pat: 'candy', ramp: ['a84a70', 'd87898', 'f4a0b4', 'ffc8cc', 'fff0d8'], trim: ['c8a890', 'f6e2c0', 'fffaf0'], core: 'a8586c' },
};

const PAT = {
  brick(t, [m, s, b, l, a]) {
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const r = y >> 2, xx = x + (r & 1 ? 4 : 0), bx = (xx >> 3) & 3, ly = y & 3, lx = xx & 7;
      const v = h2(bx, r, 1), base = v < 0.14 ? a : v < 0.3 ? s : b;
      t.set(x, y, ly === 3 || lx === 7 ? m : ly === 0 && v > 0.55 ? l : base);
    }
  },
  plaster(t, [m, s, b, l, a]) {
    t.rect(0, 0, 32, 32, b);
    for (const [x, y, w] of [[3, 5, 7], [18, 3, 9], [10, 14, 8], [23, 18, 6], [2, 22, 9], [15, 27, 10]]) { t.rect(x, y, w, 1, l); t.rect(x + 1, y + 1, w - 3, 1, l); }
    for (const [x, y, w] of [[12, 8, 6], [25, 11, 5], [5, 17, 6], [19, 23, 7]]) t.rect(x, y, w, 1, s);
    t.art(20, 24, ['..mmmmm...', '.maaasaam.', 'maasaaaasm', 'mmmmmmmmmm', 'masaaamaaa', 'maaaamaasa', 'mmmmmmmmmm', 'msaaaaamaa'], { m, a, s: '8a4340' });
  },
  ashlar(t, [m, s, b, l, a]) {
    for (let r = 0; r < 4; r++) for (let i = -1; i < 3; i++) {
      const x = i * 16 + (r & 1 ? 8 : 0), v = h2(((x + 64) & 31) >> 3, r, 2), c = v < 0.25 ? a : v < 0.45 ? s : b;
      for (let y = 0; y < 8; y++) for (let k = 0; k < 16; k++) t.set((x + k + 32) % 32, r * 8 + y, y === 7 || k === 15 ? m : y === 0 || k === 0 ? l : c);
      if (v > 0.6) { t.set((x + 5 + 32) % 32, r * 8 + 4, s); t.set((x + 6 + 32) % 32, r * 8 + 4, s); t.set((x + 10 + 32) % 32, r * 8 + 2, l); }
    }
  },
  glazed(t, [m, s, b, l, a]) {
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const lx = x & 7, ly = y & 7, v = h2(x >> 3, y >> 3, 3);
      t.set(x, y, lx === 7 || ly === 7 ? m : (lx === 1 && ly < 4) || (ly === 1 && lx < 4) ? l : v < 0.2 ? a : v < 0.35 ? s : b);
    }
  },
  panel(t, [m, s, b, l, a]) {
    t.rect(0, 0, 32, 32, b); t.rect(0, 0, 32, 1, l); t.rect(0, 31, 32, 1, m); t.rect(31, 0, 1, 32, m); t.rect(0, 0, 1, 31, l);
    for (const [x, y] of [[4, 4], [27, 4], [4, 27], [27, 27]]) { t.set(x, y, m); t.set(x, y - 1, s); }
    for (const [x, y, h] of [[9, 1, 12], [10, 1, 6], [20, 1, 18], [21, 1, 9], [26, 1, 5]]) t.rect(x, y, 1, h, s);
    t.rect(3, 15, 25, 1, a); t.rect(13, 22, 6, 1, l);
  },
  clap(t, [m, s, b, l, a]) {
    for (let r = 0; r < 8; r++) { const v = h2(r, 1, 4); t.rect(0, r * 4, 32, 4, v < 0.3 ? a : b); t.rect(0, r * 4, 32, 1, l); t.rect(0, r * 4 + 3, 32, 1, m); const j = Math.floor(h2(r, 2, 4) * 28); t.rect(j, r * 4, 1, 3, s); if (r % 3 === 1) t.rect((j + 9) % 26, r * 4 + 2, 5, 1, s); }
  },
  deco(t, [m, s, b, l, a]) {
    t.rect(0, 0, 32, 32, b);
    for (let x = 0; x < 32; x += 8) { t.rect(x, 0, 1, 32, l); t.rect(x + 6, 0, 1, 32, s); t.rect(x + 7, 0, 1, 32, m); }
    t.rect(0, 15, 32, 2, a); t.rect(0, 17, 32, 1, m);
  },
  candy(t, [m, s, b, l, a]) {
    for (let x = 0; x < 32; x++) t.rect(x, 0, 1, 32, (x >> 2) & 1 ? b : a);
    for (let x = 3; x < 32; x += 8) t.rect(x, 0, 1, 32, 'e8c8b8'); for (let x = 7; x < 32; x += 8) t.rect(x, 0, 1, 32, s);
    t.rect(0, 25, 32, 7, s); t.rect(0, 25, 32, 1, l); t.rect(0, 31, 32, 1, m); t.rect(0, 26, 32, 1, m);
  },
};

const FLOORS = {
  boards: (t) => { for (let r = 0; r < 4; r++) { const c = ['9a6448', 'a8704e', '8e5a44', 'a26a4a'][r]; t.rect(0, r * 8, 32, 8, c); t.rect(0, r * 8, 32, 1, 'c08a60'); t.rect(0, r * 8 + 7, 32, 1, '5c3a38'); const j = [10, 25, 4, 18][r]; t.rect(j, r * 8, 1, 7, '5c3a38'); t.rect((j + 8) % 24, r * 8 + 3, 6, 1, '84543f'); t.rect((j + 15) % 22, r * 8 + 5, 8, 1, 'b47c56'); } },
  checkpink: (t) => check(t, 'f7e6d4', 'e88aa4', 'fff8ec', 'c4627e'),
  checkbw: (t) => check(t, 'e4dcd0', '544c68', 'f8f4e8', '3c3650'),
  checkteal: (t) => check(t, 'dceee0', '4a9a98', 'f4fff0', '347a80'),
  lino: (t) => check(t, 'c8bca8', 'b8aa9c', 'dcd2bc', 'a09088'),
  marble: (t) => { check(t, 'c8ccd8', 'b4b8cc', 'e4e8ec', '9498b4'); t.line(3, 4, 12, 11, 'e8ecf0'); t.line(20, 18, 29, 27, 'a4a8c0'); },
  carpet: (t) => carpet(t, '8c3448', '742a42', 'c08848', 'a04454'),
  carpetblue: (t) => carpet(t, '5c5c94', '4c4a80', '8c88c8', '7470b0'),
};
function check(t, a, b, l, d) {
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const o = (i + j) & 1; t.rect(i * 8, j * 8, 8, 8, o ? b : a); t.rect(i * 8, j * 8, 7, 1, o ? mix(b, 'ffffff', 0.22) : l); t.rect(i * 8, j * 8 + 7, 8, 1, d); }
}
function carpet(t, b, s, g, l) {
  t.rect(0, 0, 32, 32, b);
  for (const [ox, oy] of [[0, 0], [16, 16]]) t.art(ox + 3, oy + 3, ['....g....', '...ggg...', '..gslsg..', '.gsllssg.', 'ggslgslgg', '.gssllsg.', '..gslsg..', '...ggg...', '....g....'], { g, s, l });
  for (const [x, y] of [[24, 8], [8, 24], [23, 8], [8, 23]]) t.set(x, y, l);
}

export const PAPERS = {
  bare: (t) => { PAT.plaster(t, ['7a6a78', '9c8c94', 'b8a8a4', 'd0c2b4', '9a5a50']); skirting(t, '7a6468', 'a08a84'); },
  floral: (t) => { t.rect(0, 0, 32, 32, 'd8a868'); for (const [x, y] of [[4, 3], [20, 3], [12, 12], [28, 12], [4, 20], [20, 20]]) t.art(x - 3, y - 2, ['.r.r.', 'rrfrr', '.frf.', '..g..', '.gg..'], { r: 'c84a50', f: 'f8e0a8', g: '5a8058' }); skirting(t, '6c4440', 'f0dcb0'); },
  stripe: (t) => { for (let x = 0; x < 32; x++) t.rect(x, 0, 1, 32, (x & 7) < 4 ? '7aa4b4' : 'e4e0c8'); for (let x = 0; x < 32; x += 8) t.rect(x, 0, 1, 32, '5a8498'); for (const y of [4, 14, 24]) for (let x = 5; x < 32; x += 8) t.rect(x, y, 2, 2, 'd88868'); skirting(t, '5a6478', 'f4f0dc'); },
  damask: (t) => { t.rect(0, 0, 32, 32, '943046'); for (const [x, y] of [[8, 5], [24, 5], [16, 14], [0, 14], [8, 22], [24, 22]]) t.art(x - 3, y - 4, ['...g...', '..ggg..', '.g.g.g.', 'gg.g.gg', '.ggggg.', '..g.g..', '...g...'], { g: 'c85a50' }); skirting(t, '5c2038', 'e0a850'); },
  green: (t) => { t.rect(0, 0, 32, 32, '5c8a68'); for (let x = 0; x < 32; x += 8) { t.rect(x, 0, 1, 18, '4a7460'); t.rect(x + 4, 3, 1, 3, '8ab888'); t.rect(x + 4, 11, 1, 3, '8ab888'); } t.rect(0, 18, 32, 14, '8a5844'); for (let x = 2; x < 32; x += 10) t.frame(x, 21, 8, 8, '6a4038'); t.rect(0, 18, 32, 1, 'c08c60'); skirting(t, '5a3434', 'a87050'); },
  mint: (t) => { t.rect(0, 0, 32, 32, 'b8e4cc'); for (let x = 0; x < 32; x += 4) t.rect(x, 0, 1, 16, '9cd0bc'); t.rect(0, 16, 32, 16, 'fff0dc'); t.rect(0, 16, 32, 2, 'e87890'); for (let y = 18; y < 30; y += 6) for (let x = 0; x < 32; x += 8) t.frame(x, y, 8, 6, 'ecd4c4'); skirting(t, 'b05070', 'f0a0b0'); },
  tile: (t) => { PAT.glazed(t, ['8a9cac', 'b4c8d0', 'd4e2e2', 'f2f8f0', 'b8d4d4']); t.rect(0, 14, 32, 3, '4a8cb0'); t.rect(0, 14, 32, 1, '7cbcd0'); skirting(t, '5a6c84', 'a8bcc8'); },
};
function skirting(t, d, l) { t.rect(0, 28, 32, 4, d); t.rect(0, 28, 32, 1, l); t.rect(0, 31, 32, 1, mix(d, '201828', 0.5)); }

export function paintTiles(a) {
  for (const [k, s] of Object.entries(STYLES)) {
    a.tile('w.' + k, (t) => PAT[s.pat](t, s.ramp));
    a.tile('cap.' + k, (t) => { t.rect(0, 0, 32, 32, s.trim[1]); for (let y = 0; y < 32; y += 8) { t.rect(0, y, 32, 1, s.trim[2]); t.rect(0, y + 7, 32, 1, s.trim[0]); } for (let x = 0; x < 32; x += 16) t.rect(x, 0, 1, 32, s.trim[0]); });
  }
  for (const [k, f] of Object.entries(PAPERS)) a.tile('p.' + k, f);
  for (const [k, f] of Object.entries(FLOORS)) a.tile('f.' + k, f);

  const glass = (t, dark, mid, hi, broken) => {
    t.rect(0, 0, 32, 32, mid);
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const k = (x + y) % 22; if (k < 3 || k === 5) t.set(x, y, hi); else if (k > 13) t.set(x, y, dark); }
    if (broken) t.art(8, 6, ['....kk......', '...kkkk..k..', '.kkkkkkkkk..', 'kkkkkkkkkkk.', '..kkkkkkkkkk', '.kkkkkkkkk..', 'kkkkkkkkkk..', '.kkkkkkkkkk.', '..kk.kkkk...', '......kk....'], { k: '1c1830' });
  };
  a.tile('glass', (t) => glass(t, '2c3458', '3c4a74', '6c88b0'));
  a.tile('glassB', (t) => glass(t, '2c3458', '3c4a74', '6c88b0', true));
  a.tile('glassLit', (t) => { t.rect(0, 0, 32, 32, 'ff9c48', 135); t.rect(0, 0, 32, 12, 'ffbc70', 160); t.rect(0, 24, 32, 8, 'd86a38', 110); t.rect(9, 18, 4, 14, '8a4038', 60); t.rect(19, 12, 1, 20, '8a4038', 60); });
  a.tile('void', (t) => { t.rect(0, 0, 32, 32, '1c1830'); t.rect(4, 20, 9, 12, '282244'); t.rect(20, 14, 7, 18, '241e3c'); });
  // Shop glass: mostly knocked out, shards left round the frame.
  const shards = (t, L, Rr) => {
    for (let x = 0; x < 32; x++) {
      const e = Math.min(x, 31 - x), top = Math.max(0, Math.round(L[x % L.length])), bot = Math.max(0, Math.round(Rr[x % Rr.length]));
      for (let y = 8; y < 26; y++) {
        const on = y - 8 < top || 25 - y < bot || e < 2 - (y % 5 === 0);
        if (on) t.set(x, y, (x + y) % 9 < 2 ? 'c8e4ec' : (x + y) % 9 < 4 ? '88b4cc' : '5c84a8');
      }
    }
  };
  a.tile('shardA', (t) => shards(t, [9, 8, 6, 5, 3, 2, 1, 0, 0, 1, 3, 2, 0, 0, 0, 0, 1, 2, 4, 3, 1, 0, 0, 0, 1, 2, 4, 6, 7, 5, 8, 10], [8, 7, 8, 5, 4, 5, 3, 1, 2, 0, 0, 1, 2, 4, 5, 3, 2, 0, 0, 0, 1, 1, 3, 2, 4, 6, 5, 7, 6, 8, 9, 10]));
  a.tile('shardB', (t) => shards(t, [12, 12, 11, 10, 8, 9, 7, 5, 4, 2, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 2, 1, 0, 0, 1, 2, 3, 2, 4, 5, 5], [2, 3, 2, 1, 0, 0, 0, 0, 1, 2, 3, 1, 0, 0, 0, 2, 3, 5, 4, 6, 7, 6, 8, 9, 8, 10, 11, 10, 12, 12, 13, 12]));

  a.tile('plank', (t) => { t.rect(0, 0, 32, 32, 'b08058'); for (let y = 0; y < 32; y += 4) { t.rect(0, y, 32, 1, 'd0a474'); t.rect(0, y + 3, 32, 1, '6c4840'); } for (const x of [2, 29]) for (let y = 1; y < 32; y += 4) t.set(x, y, '4a3038'); for (const [x, y, w] of [[8, 2, 7], [18, 6, 8], [5, 10, 9], [20, 14, 6], [11, 22, 8]]) t.rect(x, y, w, 1, '8c6048'); });
  a.tile('doorA', (t) => { t.rect(0, 0, 32, 32, '3f5c78'); t.rect(10, 4, 12, 28, '4c7490'); t.frame(12, 6, 8, 9, '2c4058'); t.rect(13, 7, 6, 7, '8cb4c0'); t.frame(12, 18, 8, 10, '2c4058'); t.rect(19, 17, 2, 1, 'f0c860'); });
  a.tile('awnPink', (t) => stripes(t, 'f06c90', 'fff2dc', 'c04870', 'e0c4b4'));
  a.tile('awnOrange', (t) => stripes(t, 'f07a34', 'fbe8c4', 'b84c28', 'dcc0a0'));
  a.tile('awnGreen', (t) => stripes(t, '4a9c6c', 'f4ecc8', '2f6c58', 'd0c4a0'));
  function stripes(t, A, B, a1, b1) { for (let x = 0; x < 32; x++) { const o = (x >> 2) & 1; t.rect(x, 0, 1, 32, o ? A : B); t.rect(x, 12, 1, 3, o ? a1 : b1); t.rect(x, 28, 1, 4, o ? a1 : b1); } t.rect(0, 0, 32, 1, 'ffffff'); }

  // Roofs
  const tar = (t) => {
    t.rect(0, 0, 32, 32, '5c5670');
    for (const [x, y, w, h, c] of [[2, 3, 13, 9, '665f7a'], [17, 14, 13, 12, '544e68'], [5, 20, 9, 8, '625b76']]) { t.rect(x, y, w, h, c); t.rect(x, y, w, 1, '766f88'); t.rect(x, y + h, w, 1, '46405a'); }
    t.rect(0, 0, 32, 1, '726b84'); t.rect(0, 31, 32, 1, '403a54');
    for (const [x, y] of [[20, 5], [25, 8], [9, 15], [28, 29], [3, 17], [15, 30], [22, 10]]) { t.set(x, y, '8a8298'); t.set(x + 1, y + 1, '46405a'); }
  };
  a.tile('tar', tar);
  a.tile('tarAsh', (t) => { tar(t); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const d = 1 - Math.hypot((x - 15) / 15, (y - 18) / 11) + (h2(x >> 2, y >> 1, 6) - 0.5) * 0.35; if (d > 0.5) t.set(x, y, 'a8a0b0'); else if (d > 0.3) t.set(x, y, '8c8498'); else if (d > 0.16) t.set(x, y, '766e84'); } });
  a.tile('tarSeam', (t) => { tar(t); t.rect(14, 0, 3, 32, '4a445e'); t.rect(14, 0, 1, 32, '827a92'); t.rect(0, 9, 32, 2, '4a445e'); t.rect(0, 9, 32, 1, '766f88'); });
  const shingles = (t, [d, s, b, l, a2]) => { for (let r = 0; r < 4; r++) for (let x = 0; x < 32; x++) { const xx = (x + (r & 1 ? 4 : 0)) & 31, k = xx & 7, v = h2(xx >> 3, r, 12), c = v < 0.18 ? a2 : v < 0.42 ? s : b; for (let y = 0; y < 8; y++) t.set(x, r * 8 + y, k === 7 || (y === 7 && k !== 3) ? d : y === 0 || (k === 0 && y < 5) ? l : c); } };
  a.tile('shR', (t) => shingles(t, ['5c2c3c', 'a04a44', 'c0604a', 'e08a5c', '8a4450']));
  a.tile('shB', (t) => shingles(t, ['2c3458', '4c5c88', '5f74a0', '88a0c0', '6a6098']));

  // Posters, dressings
  a.add('poster.a', 12, 18, (t) => { t.rect(0, 0, 12, 18, 'f0dcb0'); t.rect(1, 1, 10, 12, '40306c'); t.art(2, 3, ['..oooo..', '.oyyyyo.', '.oykyko.', '.oyyyyo.', '..oyyo..', '.rrrrrr.', 'rrrrrrrr', 'rr.rr.rr'], { o: 'b84848', y: 'f8d088', k: '201830', r: 'e05a50' }); t.rect(2, 14, 8, 1, 'b8344c'); t.rect(3, 16, 6, 1, '8a5a4a'); });
  a.add('poster.b', 12, 18, (t) => { t.rect(0, 0, 12, 18, 'f4e6c4'); t.rect(1, 1, 10, 11, '2f7078'); t.art(2, 2, ['...ww...', '..wwww..', '..wkkw..', '.wwwwww.', 'w.wwww.w', '..w..w..', '.ww..ww.'], { w: 'ece8d8', k: '183848' }); t.rect(1, 10, 10, 2, 'e8b048'); t.rect(2, 13, 8, 1, '1f4858'); t.rect(2, 15, 5, 1, '1f4858'); });
  a.add('cardArt', 10, 12, (t) => { t.rect(0, 0, 10, 12, 'f8ecc8'); t.rect(1, 1, 8, 4, 'e8586c'); t.rect(2, 7, 6, 1, '58789c'); t.rect(2, 9, 4, 1, '58789c'); });

  const goods = (t, seed, pals) => {
    t.rect(0, 0, 32, 32, '4c4460'); t.frame(0, 0, 32, 32, '8c86a0');
    for (let r = 0; r < 3; r++) {
      const y = 3 + r * 9; let x = 2;
      while (x < 29) { const w = 2 + Math.floor(h2(x, r, seed) * 3), h = 4 + Math.floor(h2(x, r, seed + 1) * 3), c = pals[Math.floor(h2(x, r, seed + 2) * pals.length)]; if (h2(x, r, seed + 3) > 0.2 && x + w < 31) { t.rect(x, y + 7 - h, w, h, c); t.rect(x, y + 7 - h, w, 1, mix(c, 'ffffff', 0.45)); if (w > 2) t.rect(x + 1, y + 9 - h, w - 2, 1, mix(c, '201830', 0.4)); } x += w + 1; }
      t.rect(0, y + 7, 32, 2, 'a8a2b4'); t.rect(0, y + 8, 32, 1, '6c6684');
    }
  };
  a.tile('goodsA', (t) => goods(t, 31, ['e8584c', 'f4b044', '58a870', 'f4e4c0', '4c88c0']));
  a.tile('goodsB', (t) => goods(t, 47, ['78c0d0', 'f08ca8', 'f8d868', 'a878c0', 'fff0d8']));
  a.tile('goodsC', (t) => goods(t, 63, ['ece8d8', '58bf92', 'd84c5c', '88b4d8', 'f4b044']));
  a.tile('books', (t) => { t.rect(0, 0, 32, 32, '6c4440'); for (let r = 0; r < 4; r++) { for (let x = 1; x < 31; x += 2) { const v = h2(x, r, 70); if (v > 0.12) { const h = 4 + (v * 10 & 1); t.rect(x, r * 8 + 7 - h, 2, h, ['b84848', '4c7490', 'd8a850', '5c8a68', '8c5c98', 'e0d0b0'][Math.floor(v * 6)]); t.rect(x + 1, r * 8 + 7 - h, 1, h, '402c38'); } } t.rect(0, r * 8 + 7, 32, 1, 'a87058'); } });

  // Signs
  const board = (name, w, h, bg, edge, paint) => a.add(name, w, h, (t) => { t.rect(0, 0, w, h, bg); t.frame(0, 0, w, h, edge); t.rect(1, 1, w - 2, 1, mix(bg, 'ffffff', 0.3)); t.rect(1, h - 2, w - 2, 1, mix(bg, '201030', 0.35)); paint(t); });
  const centre = (t, s, y, c, k, al = 255, sh = null) => { const x = (t.w - textW(s, k)) >> 1; if (sh) t.text(s, x + 1, y + 1, sh, k); t.text(s, x, y, c, k, al); };
  board('s.super', 160, 16, 'e8702c', '8c3424', (t) => { t.rect(2, 10, 156, 3, 'fbe8c4'); centre(t, 'SUPERSAVA', 3, 'fff8dc', 2, 255, '8c3424'); t.rect(8, 4, 8, 8, 'fbe8c4'); t.rect(10, 6, 4, 4, '58a870'); t.rect(144, 4, 8, 8, 'fbe8c4'); t.rect(146, 6, 4, 4, 'd84c5c'); });
  board('s.ice', 124, 14, '48b4b0', '1f5c70', (t) => { centre(t, 'POLAR ICES', 2, 'fff4e0', 2, 235, '1f5c70'); });
  board('s.pharm', 92, 13, '1f6a58', '10403c', (t) => { centre(t, 'WREN PHARMACY', 4, 'e8ffe8', 1, 255); });
  board('s.bank', 128, 13, '5c6284', '343858', (t) => { centre(t, 'ASHFALL SAVINGS', 4, 'f8d878', 1, 255, '343858'); });
  board('s.cafe', 92, 13, '5c3440', '301c30', (t) => { centre(t, 'CAFE CINDER', 4, 'f8d8a0', 1, 255); t.art(6, 3, ['cccc.', 'cccc.', 'ccccc', 'cccc.', '.cc..'], { c: 'f8ecd0' }); t.art(80, 3, ['cccc.', 'cccc.', 'ccccc', 'cccc.', '.cc..'], { c: 'f8ecd0' }); });
  board('s.laund', 92, 13, 'e4d4a4', '7c6858', (t) => { centre(t, 'BUBBLES', 4, '2f7078', 1, 255); for (const [x, y, r] of [[8, 4, 4], [14, 7, 3], [78, 5, 4], [84, 3, 3]]) t.frame(x, y, r, r, '4ca8b8'); });
  board('s.pub', 92, 13, '2c3458', 'c89848', (t) => centre(t, 'THE LAMPLIGHTER', 4, 'f8d070', 1, 255));
  a.add('s.majestic', 128, 26, (t) => {
    t.rect(0, 0, 128, 26, '7c2440'); t.frame(0, 0, 128, 26, 'e8b850'); t.frame(1, 1, 126, 24, '5c1838');
    for (let x = 3; x < 126; x += 4) { const on = h2(x, 1, 5) > 0.28; t.set(x, 0, on ? 'fff0a8' : '8a6848', on ? 250 : 255); t.set(x, 25, on ? 'fff0a8' : '8a6848', on ? 250 : 255); }
    const s = 'MAJESTIC', k = 3; let x = (128 - textW(s, k)) >> 1;
    [...s].forEach((ch, i) => { const dead = i === 3 || i === 6; t.text(ch, x + 1, 7, '3c1030', k); t.text(ch, x, 6, dead ? '9a4858' : 'ff8468', k, dead ? 255 : 235); x += textW(ch, k) + k; });
  });
  a.add('s.marquee', 160, 14, (t) => { t.rect(0, 0, 160, 14, 'fff0cc', 150); t.frame(0, 0, 160, 14, 'b8344c'); for (let x = 2; x < 158; x += 3) { t.set(x, 0, 'ffe890', 250); t.set(x, 13, 'ffe890', 250); } t.rect(2, 10, 156, 1, 'dcb888', 80); centre(t, 'TONIGHT  THE END OF THE STREET', 4, '40203c', 1, 255); t.rect(118, 3, 5, 7, 'ecd0a0', 60); });
  a.add('s.clock', 32, 32, (t) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const d = Math.hypot(x - 15.5, y - 15.5); t.set(x, y, d < 10.5 ? 'f4e6c4' : d < 12.5 ? 'c89848' : d < 13.5 ? '5c4038' : '8a8cb0', d < 10.5 ? 110 : 255); } for (let k = 0; k < 12; k++) t.set(Math.round(15.5 + Math.cos(k * 0.5236) * 8.5), Math.round(15.5 + Math.sin(k * 0.5236) * 8.5), '5c4038'); t.line(15, 16, 15, 9, '301c30'); t.line(16, 16, 12, 12, '301c30'); t.line(16, 16, 16, 9, '301c30'); });
  a.add('s.cross', 16, 18, (t) => { const c = (x, y, w, h, k, al) => t.rect(x, y, w, h, k, al); c(5, 1, 6, 16, '2f9274', 255); c(0, 6, 16, 6, '2f9274', 255); c(6, 2, 4, 14, '8cffc0', 250); c(1, 7, 14, 4, '8cffc0', 250); c(7, 3, 2, 12, 'e8fff0', 250); });
  // Vehicles
  a.add('busSide', 172, 34, (t) => {
    t.rect(0, 0, 172, 34, 'c83c40'); t.rect(0, 0, 172, 2, 'f07058'); t.rect(0, 17, 172, 2, 'f4e0b4'); t.rect(0, 19, 172, 1, '8c2438'); t.rect(0, 30, 172, 4, '5c2038');
    for (let i = 0; i < 8; i++) { const x = 6 + i * 19; if (i === 5) continue; t.rect(x, 4, 16, 12, '2c3050'); t.frame(x, 4, 16, 12, '7c2438'); const br = h2(i, 3, 9); if (br > 0.45) { for (let k = 0; k < 12; k++) { t.set(x + 2 + k, 14 - k, '6c88b0'); t.set(x + 3 + k, 14 - k, '4c6490'); } } else t.art(x + 3, 5, ['s.....ss', 'ss...s..', 's......s', '........', 's.......', 'ss....ss', 'sss..sss'], { s: '88b4cc' }); }
    t.rect(101, 4, 16, 27, '3c2c44'); t.rect(102, 5, 6, 25, '8c9cb0'); t.rect(110, 5, 6, 25, '1c1830');
    t.text('12 ASHFALL ROW', 22, 22, 'f4e0b4'); t.rect(124, 21, 40, 8, 'f0c050'); t.text('POLAR ICE', 127, 23, 'b03048');
    for (const [x, y, w] of [[30, 28, 14], [60, 12, 4], [140, 18, 12], [9, 26, 8]]) t.rect(x, y, w, 1, '7c2840');
  });
}
export { PAT, FLOORS };
