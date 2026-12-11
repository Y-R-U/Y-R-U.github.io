// Builds assets/spirit.ttf, the game's pixel font, from 5x7 column bitmaps. node tools/font.mjs
// 1 px = 100 units, 10 px to the em: crisp whenever font-size is a multiple of 10 device pixels.
import fs from 'node:fs';
const HEX = `0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649562050 0000030000 001C224100 0041221C00 14083E0814 08083E0808 0080600000 0808080808 0060600000 2010080402 3E4141413E 00427F4000 6251494946 2241494936 1814127F10 2745454539 3C4A494930 0171090503 3649494936 064949291E 0036360000 0080760000 0814224100 1414141414 0041221408 0201510906 3E415D551E 7E1111117E 7F49494936 3E41414122 7F4141413E 7F49494941 7F09090901 3E4149497A 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F020C027F 7F0408107F 3E4141413E 7F09090906 3E4151215E 7F09192946 2649494932 01017F0101 3F4040403F 1F2040201F 3F4038403F 6314081463 0708700807 6151494543 007F414100 0204081020 0041417F00 0402010204 4040404040 0001020400 2054545478 7F48444438 3844444428 384444487F 3854545458 00087E0902 18A4A4A47C 7F08040478 00447D4000 4080847D00 7F10284400 00417F4000 7C04180478 7C08040478 3844444438 FC24242418 18242418FC 7C08040408 4854545424 043F444020 3C4040207C 1C2040201C 3C4030403C 4428102844 1CA0A0A07C 4464544C44 0008364100 00007F0000 0041360800 0804080408`.split(/\s+/);
const EXTRA = { 0x2019: '0000030000', 0x2014: '0808080808', 0xd7: '0028102800', 0x2026: '4000400040', 0xb7: '0000180000', 0x2192: '08082A1C08' };
const chars = HEX.map((h, i) => [32 + i, h]).concat(Object.entries(EXTRA).map(([c, h]) => [+c, h])).sort((a, b) => a[0] - b[0]);
const U = 100, ASC = 800, DESC = -200;
const glyphs = [{ adv: 600, rects: [[0, 0, 4, 7]] }];
for (const [code, h] of chars) {
  const cols = h.match(/../g).map((x) => parseInt(x, 16)); let a = 0, b = 4; if (code !== 32) { while (a < 4 && !cols[a]) a++; while (b > a && !cols[b]) b--; } else b = 2;
  if (code >= 48 && code <= 57) { a = 0; b = 4; }
  const rects = []; for (let x = a; x <= b; x++) for (let y = 0; y < 8;) { if (!(cols[x] >> y & 1)) { y++; continue; } let n = 1; while (y + n < 8 && cols[x] >> (y + n) & 1) n++; rects.push([x - a, 7 - y - n, 1, n]); y += n; }
  // merge equal runs sideways, so strokes are single boxes
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) if (rects[j][0] === rects[i][0] + rects[i][2] && rects[j][1] === rects[i][1] && rects[j][3] === rects[i][3]) { rects[i][2] += rects[j][2]; rects.splice(j, 1); j = i; }
  glyphs.push({ code, adv: (b - a + 2) * U, rects });
}
const u16 = (v) => [(v >> 8) & 255, v & 255], u32 = (v) => [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255], flat = (a) => a.flat(9);
const glyf = [], loca = [0];
for (const g of glyphs) {
  if (g.rects.length) {
    const R = g.rects, x1 = Math.max(...R.map((r) => r[0] + r[2])) * U, y0 = Math.min(...R.map((r) => r[1])) * U, y1 = Math.max(...R.map((r) => r[1] + r[3])) * U; g.box = [0, y0, x1, y1];
    const pts = R.flatMap(([x, y, w, h]) => [[x, y], [x, y + h], [x + w, y + h], [x + w, y]].map((p) => p.map((v) => v * U))); let px = 0, py = 0; const dx = [], dy = []; for (const [x, y] of pts) { dx.push(u16((x - px) & 65535)); dy.push(u16((y - py) & 65535)); px = x; py = y; }
    const b = flat([u16(R.length), u16(0), u16(y0 & 65535), u16(x1), u16(y1), R.map((_, i) => u16(i * 4 + 3)), u16(0), pts.map(() => 1), dx, dy]); while (b.length % 4) b.push(0); glyf.push(...b);
  } loca.push(glyf.length);
}
const segs = []; for (let i = 1; i < glyphs.length; i++) { const c = glyphs[i].code, s = segs.at(-1); if (s && c === s.e + 1) s.e = c; else segs.push({ s: c, e: c, g: i }); } segs.push({ s: 65535, e: 65535, g: 0 });
const n = segs.length, sr = 2 * 2 ** Math.floor(Math.log2(n)), sub = flat([u16(4), u16(16 + n * 8), u16(0), u16(n * 2), u16(sr), u16(Math.log2(sr / 2)), u16(n * 2 - sr), segs.map((s) => u16(s.e)), u16(0), segs.map((s) => u16(s.s)), segs.map((s) => u16(s.s === 65535 ? 1 : (s.g - s.s) & 65535)), segs.map(() => u16(0))]);
const names = [[1, 'Spirit Pixel'], [2, 'Regular'], [3, 'SpiritPixel1'], [4, 'Spirit Pixel'], [5, 'Version 1.0'], [6, 'SpiritPixel']]; let off = 0; const recs = [], strs = []; for (const [id, s] of names) { const b = [...s].flatMap((c) => u16(c.charCodeAt(0))); recs.push(u16(3), u16(1), u16(0x409), u16(id), u16(b.length), u16(off)); strs.push(b); off += b.length; }
const maxA = Math.max(...glyphs.map((g) => g.adv)), maxP = Math.max(...glyphs.map((g) => g.rects.length * 4));
const T = {
  'OS/2': flat([u16(4), u16(500), u16(400), u16(5), u16(0), u16(650), u16(700), u16(0), u16(140), u16(650), u16(700), u16(0), u16(480), u16(50), u16(300), u16(0), Array(10).fill(0), u32(1), u32(0), u32(0), u32(0), [83, 80, 73, 82], u16(64), u16(32), u16(0x2192), u16(ASC), u16(DESC & 65535), u16(0), u16(ASC), u16(-DESC), u32(1), u32(0), u16(500), u16(700), u16(0), u16(32), u16(1)]),
  cmap: flat([u16(0), u16(1), u16(3), u16(1), u32(12), sub]), glyf, head: flat([u32(0x10000), u32(0x10000), u32(0), u32(0x5f0f3cf5), u16(3), u16(1000), Array(16).fill(0), u16(0), u16(DESC & 65535), u16(maxA), u16(ASC), u16(0), u16(8), u16(2), u16(1), u16(0)]),
  hhea: flat([u32(0x10000), u16(ASC), u16(DESC & 65535), u16(0), u16(maxA), Array(22).fill(0), u16(0), u16(glyphs.length)]), hmtx: flat(glyphs.map((g) => [u16(g.adv), u16(0)])), loca: flat(loca.map(u32)),
  maxp: flat([u32(0x10000), u16(glyphs.length), u16(maxP), u16(maxP / 4), u16(0), u16(0), u16(1), u16(0), u16(0), u16(0), u16(0), u16(0), u16(0), u16(0), u16(0)]), name: flat([u16(0), u16(names.length), u16(6 + names.length * 12), recs, strs]), post: flat([u32(0x30000), u32(0), u16(0), u16(0), u32(0), u32(0), u32(0), u32(0), u32(0)]),
};
T.hhea = flat([u32(0x10000), u16(ASC), u16(DESC & 65535), u16(0), u16(maxA), u16(0), u16(0), u16(maxA), u16(1), u16(0), u16(0), Array(8).fill(0), u16(0), u16(glyphs.length)]);
const sum = (b) => { let s = 0; for (let i = 0; i < b.length; i += 4) s = (s + (((b[i] || 0) << 24) | ((b[i + 1] || 0) << 16) | ((b[i + 2] || 0) << 8) | (b[i + 3] || 0))) >>> 0; return s; };
const tags = Object.keys(T).sort(), nt = tags.length, es = Math.floor(Math.log2(nt)); let pos = 12 + nt * 16; const dir = [], body = [];
for (const t of tags) { const b = T[t]; dir.push([...t].map((c) => c.charCodeAt(0)), u32(sum(b)), u32(pos), u32(b.length)); const p = b.slice(); while (p.length % 4) p.push(0); body.push(p); pos += p.length; }
const file = flat([u32(0x10000), u16(nt), u16(16 * 2 ** es), u16(es), u16(nt * 16 - 16 * 2 ** es), dir, body]), adj = (0xb1b0afba - sum(file)) >>> 0; const hp = 12 + tags.indexOf('head') * 16 + 8, ho = (file[hp] << 24) | (file[hp + 1] << 16) | (file[hp + 2] << 8) | file[hp + 3]; u32(adj).forEach((v, i) => { file[ho + 8 + i] = v; });
const out = new URL('../assets/spirit.ttf', import.meta.url).pathname; fs.writeFileSync(out, Buffer.from(file)); console.log(out, file.length, 'bytes', glyphs.length, 'glyphs');
