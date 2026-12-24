// The noise and the wood grain of the rooms as plain numbers, 512 x 512. Knows nothing of three.js: it runs in the worker (js/engine/paint.js).
export function rng(seed) { return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function valueNoise(size, cells, r, cy = cells) {
  const g = Array.from({ length: cells * cy }, r), out = new Float32Array(size * size);
  const f = t => t * t * (3 - 2 * t);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size * cells, v = y / size * cy, i = u | 0, j = v | 0, a = f(u - i), b = f(v - j);
    const i1 = (i + 1) % cells, j1 = (j + 1) % cy;
    out[y * size + x] = (g[j * cells + i] * (1 - a) + g[j * cells + i1] * a) * (1 - b) + (g[j1 * cells + i] * (1 - a) + g[j1 * cells + i1] * a) * b;
  }
  return out;
}
const fbm = (size, base, oct, r) => {
  const o = new Float32Array(size * size); let amp = 1, sum = 0;
  for (let k = 0; k < oct; k++) { const n = valueNoise(size, base << k, r); for (let i = 0; i < o.length; i++) o[i] += n[i] * amp; sum += amp; amp *= 0.5; }
  for (let i = 0; i < o.length; i++) o[i] /= sum;
  return o;
};

// r: vinyl chips, g: roller-stipple height, b: broad smudges, a: fine smudges
export function noise() {
  const S = 512, r = rng(7), d = new Uint8Array(S * S * 4), chips = new Float32Array(S * S).fill(0.5);
  for (let k = 0; k < 15000; k++) {
    const cx = r() * S, cy = r() * S, a = 0.6 + r() * 1.7, b = 0.5 + r() * 1.0, th = r() * 3.14, v = r() < 0.55 ? 0.5 - r() * 0.38 : 0.5 + r() * 0.45;
    const c = Math.cos(th), s = Math.sin(th);
    for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) {
      const px = Math.floor(cx) + x, py = Math.floor(cy) + y, dx = px - cx, dy = py - cy;
      const e = Math.hypot((dx * c + dy * s) / a, (-dx * s + dy * c) / b), w = Math.max(0, Math.min(1, 1.5 - e));
      if (w) { const i = ((py + S) % S) * S + ((px + S) % S); chips[i] += (v - chips[i]) * w; }
    }
  }
  const stip = fbm(S, 32, 3, r), broad = fbm(S, 3, 5, r), fine = fbm(S, 12, 4, r);
  for (let i = 0; i < S * S; i++) d.set([chips[i] * 255, stip[i] * 255, broad[i] * 255, fine[i] * 255], i * 4);
  return d;
}

export function planks() {
  const S = 512, r = rng(21), d = new Uint8Array(S * S * 4);
  const warp = fbm(S, 2, 3, r), tone = fbm(S, 3, 3, r), line = valueNoise(S, 128, r, 5), line2 = valueNoise(S, 40, r, 3);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, sx = (x + Math.round((warp[i] - 0.5) * 34) + S) % S;
    // long straight fibres: noise columns stretched along v
    const f = line[y * S + sx] * 0.6 + line2[y * S + sx] * 0.4;
    const v = 1 - 0.15 * (f - 0.4) - 0.10 * (tone[i] - 0.5) - 0.05 * Math.pow(0.5 + 0.5 * Math.sin((x / S * 7 + warp[i] * 1.6) * 6.283), 4);
    d.set([Math.min(255, 240 * v), Math.min(255, 236 * Math.pow(v, 1.5)), Math.min(255, 230 * Math.pow(v, 2.1)), 255], i * 4);
  }
  return d;
}
