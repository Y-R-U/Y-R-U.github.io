// node pack.mjs <dir> <assets dir>   lays the flipbooks out in one 2560x2048 sheet and saves every channel as its own grey webp
import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
const [dir, out] = process.argv.slice(2), raw = n => fs.readFileSync(`${dir}/${n}.raw`); fs.mkdirSync(out, { recursive: true });
const save = (name, d, W, H, q) => [0, 1, 2, 3].forEach(c => { const g = Buffer.alloc(W * H * 3); for (let i = 0; i < W * H; i++) g[i * 3] = g[i * 3 + 1] = g[i * 3 + 2] = d[i * 4 + c]; const f = `${dir}/${name}${c}.ppm`; fs.writeFileSync(f, Buffer.concat([Buffer.from(`P6\n${W} ${H}\n255\n`), g])); execFileSync('cwebp', ['-quiet', '-q', String(q[c]), '-m', '6', f, '-o', `${out}/${name}${c}.webp`]); fs.unlinkSync(f); });
const W = 2560, H = 2048, S = Buffer.alloc(W * H * 4), put = (d, w, h, sx, sy, sw, dx, dy) => { for (let y = 0; y < h; y++) d.copy(S, ((dy + y) * W + dx) * 4, ((sy + y) * sw + sx) * 4, ((sy + y) * sw + sx + w) * 4); };
const strip = (d, w, h, n, cols, x, y) => { for (let f = 0; f < n; f++) put(d.subarray(f * w * h * 4), w, h, 0, 0, w, x + (f % cols) * w, y + Math.floor(f / cols) * h); };
strip(raw('boom'), 256, 256, 36, 6, 0, 0); strip(raw('puff'), 128, 128, 36, 12, 0, 1536); put(raw('leaf'), 1536, 128, 0, 0, 1536, 0, 1920); strip(raw('flame'), 128, 256, 64, 8, 1536, 0);
save('sheet', S, W, H, [82, 82, 60, 60]); save('frost', raw('frost'), 1024, 1024, [70, 60, 70, 70]); save('crack', raw('crack'), 1024, 1024, [80, 50, 70, 50]);
