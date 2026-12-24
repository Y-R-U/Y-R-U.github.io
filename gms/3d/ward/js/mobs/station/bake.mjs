// node js/mobs/station/bake.mjs  ->  mimic.bin, in the format of js/mobs/load.js
import '../../../tools/mobs/three.mjs';
import fs from 'node:fs';
import zlib from 'node:zlib';
const THREE = await import('three'), { rbox, lathe, ball, tube, spline, xf } = await import('../../props/geo.js');
const { sin, cos, PI, abs, max, min } = Math;
// name, parent, rest
const BONES = [['root', -1, [0, 0, 0]], ['body', 0, [0, 0.16, 0]], ['dr0', 1, [0, 1.03, 0]], ['dr1', 1, [0, 0.78, 0]], ['dr2', 1, [0, 0.53, 0]], ['dr3', 1, [0, 0.29, 0]], ['head', 1, [0, 1.17, 0]], ['toeFL', 0, [0.19, 0.08, 0.20]], ['toeFR', 0, [-0.19, 0.08, 0.20]], ['toeBL', 0, [0.19, 0.08, -0.20]], ['toeBR', 0, [-0.19, 0.08, -0.20]], ['tongue', 3, [0, 0.72, 0.10]]];
const id = n => BONES.findIndex(b => b[0] === n), pos = [], nor = [], mix = [], col = [], fx = [], si = [], idx = [], parts = {}, marks = [];
// zone 0..3 = palette, or a colour '#rrggbb'. glow 0..1
function add(bone, g, zone, { p, r, s, shade = 1, shine = 0, fur = 0, glow = 0, ao = null } = {}) {
  g = g.clone(); if (p || r || s) xf(g, p, r, s); if (!g.attributes.normal) g.computeVertexNormals(); const P = g.attributes.position, N = g.attributes.normal, o = pos.length / 3, c = typeof zone === 'string' ? new THREE.Color(zone) : null;
  for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); mix.push(...[0, 1, 2, 3].map(q => q === zone ? 1 : 0)); col.push(...(c ? [c.r, c.g, c.b] : [0.5 * shade, 0.5 * shade, 0.5 * shade]), glow); fx.push(shine, fur, ao ?? min(1, 0.45 + P.getY(i) * 0.7), 0); si.push(id(bone)); }
  const ix = g.index ? [...g.index.array] : Array.from({ length: P.count }, (_, i) => i); idx.push(...ix.map(i => i + o));
}
function eye(bone, x, y, z, r) { const g = ball(r, r, r, 12), P = g.attributes.position, o = pos.length / 3; for (let i = 0; i < P.count; i++) { const v = [P.getX(i) / r, P.getY(i) / r, P.getZ(i) / r]; pos.push(P.getX(i) + x, P.getY(i) + y, P.getZ(i) + z); nor.push(...v); mix.push(...v.map(q => q * 0.5 + 0.5), x > 0 ? 1 : 0); col.push(1, 1, 1, 0); fx.push(1, 0, 1, 0); si.push(id(bone)); } idx.push(...[...g.index.array].map(i => i + o)); marks.push([x > 0 ? 'eyeL' : 'eyeR', bone, [x, y, z], r]); }
const part = (name, fn) => { const s = idx.length; fn(); parts[name] = [s, idx.length - s]; }, slab = (w, h, d, r = 0.02) => rbox(w, h, d, r, 1);
part('body', () => {
  // the case: four posts, back, sides, shelves of darkness behind the drawers
  add('body', slab(0.46, 0.06, 0.58), 1, { p: [0, 0.17, 0] }); for (const s of [-1, 1]) { add('body', slab(0.035, 1.0, 0.54), 0, { p: [s * 0.215, 0.68, 0], fur: 0.5 }); for (const z of [-1, 1]) add('body', lathe([[0.036, 0], [0.036, 0.05], [0.025, 0.08], [0.025, 0.92], [0.036, 0.96], [0.036, 1.0]], 8), 1, { p: [s * 0.215, 0.18, z * 0.26] }); } add('body', slab(0.42, 1.0, 0.03), 0, { p: [0, 0.68, -0.265], fur: 0.5 }); add('body', slab(0.40, 0.98, 0.40, 0.01), '#07050c', { p: [0, 0.68, -0.04], ao: 0.1 });
  // battlements, eyes on top under a brow: the lid is his head
  add('head', slab(0.50, 0.06, 0.62), 1, { p: [0, 1.20, 0] }); for (const [x, z] of [[-0.2, 0.27], [0, 0.27], [0.2, 0.27], [-0.2, -0.27], [0, -0.27], [0.2, -0.27], [-0.215, 0], [0.215, 0]]) add('head', slab(0.10, 0.09, 0.07, 0.012), 1, { p: [x, 1.27, z] }); add('head', lathe([[0.14, 0], [0.12, 0.03], [0, 0.13]], 8), 2, { p: [0, 1.22, -0.02], shine: 0.4 });
  for (const s of [-1, 1]) { eye('dr0', s * 0.095, 1.045, 0.285, 0.060); add('dr0', tube(spline([[s * 0.02, 1.095, 0.33], [s * 0.10, 1.125, 0.345], [s * 0.18, 1.12, 0.30]], 6), 0.018, { radial: 5 }), 1, { fur: 0.4 }); }
  for (let i = 0; i < 4; i++) { const b = 'dr' + i, y = 1.03 - i * 0.247; add(b, slab(0.375, 0.225, 0.50, 0.02), 0, { p: [0, y, 0.005], fur: 0.6, shade: i % 2 ? 1.15 : 0.95 }); add(b, slab(0.32, 0.02, 0.43, 0.004), '#07050c', { p: [0, y + 0.106, 0], ao: 0.1 });
    if (i === 1) { add(b, ball(0.150, 0.062, 0.02, 14), '#180410', { p: [0, y - 0.005, 0.252], ao: 0.3 }); for (let j = 0; j < 7; j++) for (const u of [-1, 1]) add(b, lathe([[0.020, 0], [0.013, 0.035], [0, 0.062]], 5), '#f0e4c4', { p: [-0.125 + j * 0.0417, y - 0.005 + u * 0.062 * (1 - 0.10 * abs(j - 3)), 0.262], r: [u > 0 ? PI + 0.15 : -0.15, 0, 0], shine: 0.4, ao: 0.9 }); }
    else if (i) { add(b, slab(0.15, 0.06, 0.01, 0.003), '#e8d6a8', { p: [0, y + 0.04, 0.258], ao: 1 }); add(b, slab(0.10, 0.010, 0.004, 0.001), '#1b2a5c', { p: [0, y + 0.045, 0.265], ao: 1 }); add(b, tube(spline([[-0.055, y - 0.03, 0.25], [0, y - 0.055, 0.30], [0.055, y - 0.03, 0.25]], 5), 0.011, { radial: 5 }), 2, { shine: 0.6 }); }
    for (let j = 0; j < 3; j++) add(b, slab(0.28, 0.09, 0.008, 0.002), j % 2 ? '#e8d6a8' : '#cbb27e', { p: [0.012 * sin(j * 4 + i), y + 0.085, 0.14 - j * 0.10], r: [0.12, 0, 0.05 * sin(j * 3 + i)], ao: 0.7 }); }
  add('tongue', tube(spline([[0, 0.755, 0.10], [0, 0.745, 0.25], [0, 0.70, 0.36], [0, 0.63, 0.385]], 7), t => 0.045 * (1 - 0.55 * t), { radial: 7 }), 3, { s: [1.3, 1, 1], shine: 0.5 });
  for (const [n, x, z] of [['toeFL', 0.19, 0.20], ['toeFR', -0.19, 0.20], ['toeBL', 0.19, -0.20], ['toeBR', -0.19, -0.20]]) { add(n, lathe([[0.03, 0.17], [0.045, 0.10], [0.055, 0.05], [0.0, 0.03]].reverse(), 8), 2, { p: [x, 0, z], shine: 0.5 }); for (let i = -1; i <= 1; i++) add(n, ball(0.026, 0.022, 0.045, 7), 2, { p: [x + i * 0.035, 0.022, z + 0.045 - 0.01 * abs(i)], shine: 0.5 }); }
});
part('bills', () => { for (let i = 0; i < 4; i++) add('head', slab(0.13 - 0.02 * i, 0.004, 0.17, 0.001), i % 2 ? '#e8d6a8' : '#d9c190', { p: [0.02 * i, 1.245 + 0.012 * i, 0.16 - 0.05 * i], r: [0.2 * sin(i), i * 0.7, 0.15] }); });
part('ribbon', () => { for (const s of [-1, 1]) add('head', ball(0.07, 0.045, 0.03, 8), 3, { p: [s * 0.07, 1.32, 0.29], r: [0, 0, s * 0.4] }); add('head', ball(0.03, 0.03, 0.03, 7), 3, { p: [0, 1.31, 0.30] }); });
marks.push(['mouth', 'dr1', [0, 0.78, 0.30], 0.05]);
const n = pos.length / 3, u8 = l => Uint8Array.from(l, v => Math.round(max(0, min(1, v)) * 255)), arrays = {
  pos: ['Int16Array', Int16Array.from(pos, v => Math.round(v * 12000))], idx: ['Uint16Array', Uint16Array.from(idx)], nor: ['Int8Array', new Int8Array(n * 4)], mix: ['Uint8Array', u8(mix)], col: ['Uint8Array', u8(col)], fx: ['Uint8Array', u8(fx)], si: ['Uint8Array', new Uint8Array(n * 4)], sw: ['Uint8Array', new Uint8Array(n * 4)] };
for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) arrays.nor[1][i * 4 + k] = Math.round(nor[i * 3 + k] * 127); arrays.si[1][i * 4] = si[i]; arrays.sw[1][i * 4] = 255; }
const meta = { bones: BONES, parts, marks, arrays: {} }, bufs = []; let off = 0; for (const [k, [t, a]] of Object.entries(arrays)) { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - b.length % 4) % 4; meta.arrays[k] = [t, off, a.length]; bufs.push(b, Buffer.alloc(pad)); off += b.length + pad; }
let j = JSON.stringify(meta); while ((Buffer.byteLength(j) + 4) % 4) j += ' '; const head = Buffer.alloc(4); head.writeUInt32LE(Buffer.byteLength(j)); const out = zlib.gzipSync(Buffer.concat([head, Buffer.from(j), ...bufs]), { level: 9 }); fs.writeFileSync(new URL('./mimic.bin', import.meta.url), out); console.log(n, 'vertices', idx.length / 3, 'triangles', out.length, 'bytes');
