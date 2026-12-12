// A tiny pixel-art raster kit on plain byte buffers. Colours are 'rrggbb' hex. No DOM, so art runs in node too.
import { h2 } from '../sim/rng.js';
const cache = new Map();
export function rgb(hex) {
  let c = cache.get(hex);
  if (!c) { const n = parseInt(hex, 16); c = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; cache.set(hex, c); }
  return c;
}
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const bayer = (x, y) => BAYER[((y & 3) << 2) | (x & 3)];
export const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

export class Surface {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8Array(w * h * 4); }
  set(x, y, c, a = 255) {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const k = (y * this.w + x) * 4, p = rgb(c);
    this.d[k] = p[0]; this.d[k + 1] = p[1]; this.d[k + 2] = p[2]; this.d[k + 3] = a;
  }
  shade(x, y, m, tint) {       // multiply in place; tint is an optional hex to lean towards as it darkens
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const k = (y * this.w + x) * 4, t = tint ? rgb(tint) : null, q = t ? (1 - m) * 0.55 : 0;
    for (let i = 0; i < 3; i++) this.d[k + i] = Math.max(0, Math.min(255, this.d[k + i] * m + (t ? t[i] * q : 0)));
  }
  blend(x, y, c, t) {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const k = (y * this.w + x) * 4, p = rgb(c);
    for (let i = 0; i < 3; i++) this.d[k + i] += (p[i] - this.d[k + i]) * t;
  }
  alpha(x, y, a) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[(y * this.w + x) * 4 + 3] = a; }
  rect(x, y, w, h, c, a = 255) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, c, a); }
  frame(x, y, w, h, c, a = 255) { this.rect(x, y, w, 1, c, a); this.rect(x, y + h - 1, w, 1, c, a); this.rect(x, y, 1, h, c, a); this.rect(x + w - 1, y, 1, h, c, a); }
  line(x0, y0, x1, y1, c, a = 255) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
    for (let i = 0; i <= n; i++) this.set(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), c, a);
  }
  art(x, y, rows, pal, a = 255) { rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = pal[r[i]]; if (c) this.set(x + i, y + j, c, a); } }); }
  blit(src, x, y) {
    for (let j = 0; j < src.h; j++) this.d.set(src.d.subarray(j * src.w * 4, (j + 1) * src.w * 4), ((y + j) * this.w + x) * 4);
  }
  text(str, x, y, c, s = 1, a = 255) {
    for (const ch of str) {
      const g = FONT[ch];
      if (!g) { x += 3 * s; continue; }
      const w = g[0].length;
      g.forEach((r, j) => { for (let i = 0; i < w; i++) if (r[i] === '#') this.rect(x + i * s, y + j * s, s, s, c, a); });
      x += (w + 1) * s;
    }
    return x;
  }
}
export const textW = (str, s = 1) => [...str].reduce((n, ch) => n + (FONT[ch] ? FONT[ch][0].length + 1 : 3) * s, -s);

const F = `A.##.#..######..##..#|B###.#..####.#..####.|C.####...#...#....###|D###.#..##..##..####.|E#####...###.#...####|F#####...###.#...#...|G.####...#.###..#.###|H#..##..######..##..#|I###.#..#..#.###|J..##...#...##..#.##.|K#..##.#.##..#.#.#..#|L#...#...#...#...####|M#...###.###.#.##...##...#|N#..###.##.###..##..#|O.##.#..##..##..#.##.|P###.#..####.#...#...|Q.##.#..##..##.#..#.#|R###.#..####.#.#.#..#|S.####....##....####.|T###.#..#..#..#.|U#..##..##..##..#.##.|V#.##.##.##.#.#.|W#...##...##.#.###.###...#|X#.##.#.#.#.##.#|Y#.##.#.#..#..#.|Z####..#..#..#...####|0.##.#.###..##..#.##.|1##..#..#..#.###|2###...#..##.#...####|3###...#.##...####.|4#..##..#####...#...#|5#####...###....####.|6.##.#...###.#..#.##.|7####...#..#..#...#..|8.##.#..#.##.#..#.##.|9.##.#..#.###...#.##.`;
const FONT = {};
for (const g of F.split('|')) {
  const bits = g.slice(1), w = bits.length / 5;
  FONT[g[0]] = Array.from({ length: 5 }, (_, j) => bits.slice(j * w, (j + 1) * w));
}
FONT['&'] = ['.#..', '#.#.', '.##.', '#.#.', '.###'];
FONT['.'] = ['.', '.', '.', '.', '#']; FONT['-'] = ['...', '...', '###', '...', '...']; FONT["'"] = ['#', '#', '.', '.', '.']; FONT['!'] = ['#', '#', '#', '.', '#']; FONT[':'] = ['.', '#', '.', '#', '.']; FONT['+'] = ['...', '.#.', '###', '.#.', '...'];

// Value noise, only ever used to place shapes (edges of ash, puddles), never as a texture in itself.
export function vnoise(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = h2(xi, yi, s), b = h2(xi + 1, yi, s), c = h2(xi, yi + 1, s), d = h2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
