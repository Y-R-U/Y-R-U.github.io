// Three small repeating textures the magical stone is drawn from, made once.
//   det    rg slope, b height, a cracks: grain for anything rough
//   wall   irregular blocks, 4.6 x 4.2 m      rg which way the nearest edge lies, b distance to it (up to 0.14 m), a a number per stone
//   floor  crazy paving, 4.6 x 4.6 m          the same
import * as THREE from 'three';

const tex = (data, w, h) => Object.assign(new THREE.DataTexture(data, w, h, THREE.RGBAFormat), { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true });
const hash = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 2147483629); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function noise(x, y, per, s) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), a = i % per, b = (i + 1) % per, c = j % per, d = (j + 1) % per, p = hash(a, c, s), q = hash(b, c, s), r = hash(a, d, s), t = hash(b, d, s); return p + (q - p) * u + (r - p) * v + (p - q - r + t) * u * v; }

function detail(N = 256) {
  const H = new Float32Array(N * N), C = new Float32Array(N * N), out = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, a = noise(u * 6, v * 6, 6, 1), b = noise(u * 13, v * 13, 13, 2), c = noise(u * 29, v * 29, 29, 3), d = noise(u * 64, v * 64, 64, 4), w = noise(u * 9 + a * 1.6 + 9, v * 9 + b * 1.2 + 9, 9, 5), r = 1 - Math.abs(2 * w - 1);
    C[y * N + x] = Math.max(0, r - 0.93) / 0.07 * (a > 0.42 ? 1 : a / 0.42); H[y * N + x] = 0.36 * a + 0.28 * b + 0.2 * c + 0.16 * d - 0.03 * C[y * N + x];
  }
  const at = (x, y) => H[((y + N) % N) * N + (x + N) % N], q = v => Math.max(0, Math.min(255, v * 255));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; out[i] = q(0.5 + (at(x - 1, y) - at(x + 1, y)) * 2.4); out[i + 1] = q(0.5 + (at(x, y - 1) - at(x, y + 1)) * 2.4); out[i + 2] = q((at(x, y) - 0.15) * 1.45); out[i + 3] = q(C[y * N + x]); }
  return tex(out, N, N);
}
const FAR = 0.14;
const put = (o, i, dx, dy, d, id) => { const l = Math.hypot(dx, dy) || 1; o[i] = 127.5 + 127.5 * dx / l; o[i + 1] = 127.5 + 127.5 * dy / l; o[i + 2] = Math.min(255, Math.max(0, d / FAR * 255)); o[i + 3] = id * 255; };

function blocks(N = 512, W = 4.6, H = 4.2) {
  const out = new Uint8Array(N * N * 4), rows = []; let y = 0, n = 0;
  while (y < H - 0.01) { let h = 0.24 + hash(n, 1, 7) * 0.3; if (H - y - h < 0.24) h = H - y; const list = []; let x = 0; const off = hash(n, 2, 7) * W; while (x < W - 0.01) { let w = h * (0.8 + hash(n, list.length, 9) * 1.7); if (W - x - w < 0.3) w = W - x; list.push([x, w, hash(n, list.length, 11)]); x += w; } rows.push({ y, h, off, list }); y += h; n++; }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const px = (i + 0.5) / N * W, wob = 0.022 * Math.sin(px / W * 6.2832 * 3) + 0.012 * Math.sin(px / W * 6.2832 * 7 + 1), py = Math.min(H - 1e-3, Math.max(0, (j + 0.5) / N * H + wob * Math.min(1, j / 40, (N - j) / 40)));
    const r = rows.find(q => py < q.y + q.h) || rows.at(-1), x = (px + r.off + (py - r.y) * 0.05) % W, b = r.list.find(q => x < q[0] + q[1]) || r.list.at(-1);
    let cx = b[0] + b[1] / 2, cy = r.y + r.h / 2, hw = b[1] / 2, hh = r.h / 2, id = b[2];
    if (id > 0.72 && r.h > 0.36) { const up = py > r.y + r.h * 0.47; cy = r.y + r.h * (up ? 0.735 : 0.235); hh = r.h * (up ? 0.265 : 0.235); id = (id * 7 + up * 0.37) % 1; }      // two thin stones instead of one
    const R = 0.05 + 0.03 * id, dx = x - cx, dy = py - cy, qx = Math.abs(dx) - hw + R, qy = Math.abs(dy) - hh + R, d = -(Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - R);
    const c = qx > 0 && qy > 0; put(out, (j * N + i) * 4, c || qx > qy ? Math.sign(dx) * (c ? qx : 1) : 0, c || qx <= qy ? Math.sign(dy) * (c ? qy : 1) : 0, d, id);
  }
  return tex(out, N, N);
}
function paving(N = 512, W = 4.6, K = 7) {
  const out = new Uint8Array(N * N * 4), s = W / K, P = [];
  for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) P.push([(i + 0.5 + (hash(i, j, 21) - 0.5) * 0.84 + (j % 2) * 0.3) * s, (j + 0.5 + (hash(i, j, 22) - 0.5) * 0.84) * s, hash(i, j, 23)]);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i + 0.5) / N * W, y = (j + 0.5) / N * W, gi = Math.floor(x / s), gj = Math.floor(y / s); let a = 9, ax = 0, ay = 0, id = 0, b = 9, bx = 0, by = 0;
    for (let v = gj - 1; v <= gj + 1; v++) for (let u = gi - 2; u <= gi + 1; u++) { const p = P[((v + K) % K) * K + (u + K) % K], qx = p[0] + Math.floor(u / K) * W - x, qy = p[1] + Math.floor(v / K) * W - y, d = qx * qx + qy * qy; if (d < a) { b = a; bx = ax; by = ay; a = d; ax = qx; ay = qy; id = p[2]; } else if (d < b) { b = d; bx = qx; by = qy; } }
    put(out, (j * N + i) * 4, bx - ax, by - ay, (b - a) / (2 * Math.hypot(bx - ax, by - ay)), id);
  }
  return tex(out, N, N);
}
const done = {}, make = { det: detail, wall: blocks, floor: paving };
// painted when first asked for; paint(turn) does it ahead of time, one after the other
export const TEX = { get det() { return done.det ||= detail(); }, get wall() { return done.wall ||= blocks(); }, get floor() { return done.floor ||= paving(); } };
export async function paint(turn) { for (const k in make) { await turn(true); void TEX[k]; } }
