// Ink and paper on the counter, the lost property box, and somebody small who is never where he was. Made after the picture has opened, in reality only.
import * as THREE from 'three';
import { box, rbox, cyl, ball, lathe, tube, bends, xf, merge } from '../../props/geo.js';
import { PKit, mat } from '../kit.js';
const { PI, sin, cos } = Math;
const mesh = f => { const k = new PKit(); f(k); const g = new THREE.Group(); for (const [m, l] of Object.entries(k.root)) { const o = new THREE.Mesh(merge(l), mat(m)); o.name = m; g.add(o); } return g; };
// thumbs and a pen: which animal comes next
const BEASTS = [
  (g, x, y) => { for (let i = 0; i < 13; i++) { const a = PI * 1.02 + i * 0.235; line(g, x + cos(a) * 19, y + sin(a) * 14, x + cos(a) * 29, y + sin(a) * 23); } dot(g, x + 24, y + 5, 2.6); dot(g, x + 13, y - 2, 1.7); line(g, x - 9, y + 13, x - 9, y + 19); line(g, x + 7, y + 13, x + 7, y + 19); },
  (g, x, y) => { for (const d of [-13, -6, 7, 14]) line(g, x + d, y + 12, x + d, y + 25); g.beginPath(); g.ellipse(x + 27, y - 9, 8, 6.5, 0.3, 0, 7); g.stroke(); line(g, x + 22, y - 15, x + 19, y - 22); line(g, x + 31, y - 15, x + 35, y - 21); dot(g, x + 28, y - 11, 1.4); line(g, x - 20, y - 2, x - 28, y + 11); },
  (g, x, y) => { line(g, x - 14, y - 11, x - 11, y - 24); line(g, x - 11, y - 24, x - 3, y - 14); line(g, x + 14, y - 11, x + 11, y - 24); line(g, x + 11, y - 24, x + 3, y - 14); for (const s of [-1, 1]) { dot(g, x + s * 7, y - 3, 1.7); for (const d of [-3, 1, 5]) line(g, x + s * 10, y + 3 + d * 0.4, x + s * 27, y + 2 + d); } },
  (g, x, y) => { g.beginPath(); g.ellipse(x + 26, y + 5, 7, 5, 0, 0, 7); g.stroke(); dot(g, x + 28, y + 4, 1.4); for (const d of [-12, 9]) { line(g, x + d, y + 11, x + d - 3, y + 19); line(g, x + d - 3, y + 19, x + d + 4, y + 19); } line(g, x - 20, y + 6, x - 26, y + 9); },
];
const line = (g, a, b, c, d) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }, dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
function thumb(g, x, y, seed) { g.save(); g.beginPath(); g.ellipse(x, y, 20, 14, 0, 0, 7); g.fillStyle = 'rgba(38,46,92,.20)'; g.fill(); g.clip(); g.strokeStyle = 'rgba(30,38,84,.85)'; g.lineWidth = 1.35; for (let r = 2; r < 24; r += 3) { g.beginPath(); for (let i = 0; i <= 26; i++) { const a = i / 26 * 2 * PI; g.lineTo(x + 3 + cos(a) * r * 1.35 + sin(a * 3 + seed) * 0.9, y + 1 + sin(a) * r * 0.95 + cos(a * 2 + seed) * 0.8); } g.stroke(); } g.restore(); }

export function createFinds({ n = 0, boot = true } = {}) {
  const group = new THREE.Group(); group.name = 'finds';
  // on the counter
  const ink = mesh(k => { k.paint(rbox(0.13, 0.018, 0.09, 0.004), '#2c3038', [0, 0.009, 0]); k.matte(box(0.11, 0.004, 0.07), '#20264a', [0, 0.02, 0]); k.paint(rbox(0.13, 0.012, 0.09, 0.004), '#3b414b', [0, 0.05, -0.062], [-1.25, 0, 0]); k.matte(rbox(0.33, 0.006, 0.24, 0.002), '#d9cfb8', [0.27, 0.003, 0.01], [0, 0.06, 0]); k.wood(tube([[0.46, 0.008, -0.06], [0.44, 0.008, 0.08]], 0.004, { radial: 6 }), '#b98a4a'); }); ink.position.set(-1.62, 1.076, 5.5);
  const c = document.createElement('canvas'); c.width = 320; c.height = 224; const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.217).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map, roughness: 0.95 })); sheet.position.set(-1.35, 1.0835, 5.51); sheet.rotation.y = 0.06;
  function draw(m) {
    const g = c.getContext('2d'); g.fillStyle = '#f5f0e2'; g.fillRect(0, 0, 320, 224); g.fillStyle = '#7d8794'; g.fillRect(14, 12, 292, 2); g.fillRect(14, 28, 180, 1.5); g.strokeStyle = '#c3c0b2'; g.lineWidth = 1.5; for (let i = 0; i < 4; i++) g.strokeRect(18 + i * 72, 40, 66, 78);
    for (let i = 0; i < Math.min(m, 8); i++) { const x = 47 + (i % 4) * 72, y = 78 + (i > 3 ? 86 : 0); thumb(g, x, y, i * 2.1); g.strokeStyle = g.fillStyle = '#1c2233'; g.lineWidth = 2; g.lineCap = 'round'; BEASTS[i % 4](g, x, y); } map.needsUpdate = true;
  }
  draw(n);
  // the box by the wall, and the one boot
  const crate = mesh(k => { const W = 0.52, D = 0.36, H = 0.32, c = '#b08a5c'; for (const s of [-1, 1]) { k.matte(box(W, H, 0.008), c, [0, H / 2, s * D / 2]); k.matte(box(0.008, H, D), c, [s * W / 2, H / 2, 0]); k.matte(box(W, 0.006, 0.13), '#bd976a', [0, H + 0.05, s * (D / 2 + 0.04)], [-s * 0.9, 0, 0]); } k.matte(box(W, 0.008, D), '#8d6c45', [0, 0.006, 0]); k.matte(box(0.26, 0.09, 0.003), '#f0e9d6', [0, 0.18, D / 2 + 0.005]); for (let i = 0; i < 3; i++) k.matte(box(0.2 - i * 0.05, 0.009, 0.002), '#4a4f55', [0, 0.203 - i * 0.022, D / 2 + 0.0075]);
    k.fab(xf(ball(0.13, 0.07, 0.11, 20), [-0.1, 0.27, 0.03]), '#9c4238'); k.fab(xf(ball(0.09, 0.06, 0.12, 12), [0.02, 0.28, -0.07]), '#4f7a6c'); k.matte(tube(bends([[0.12, 0.1, 0.1], [0.17, 0.52, 0.12], [0.2, 0.6, 0.12], [0.25, 0.56, 0.12]], 0.03, 4), 0.012, { radial: 7 }), '#3a2b20'); k.fab(lathe([[0.02, 0], [0.034, 0.12], [0.012, 0.34]], 9), '#2f4a6b', [0.13, 0.12, 0.105], [0.05, 0, -0.12]); k.paint(ball(0.055, 0.055, 0.055, 14), '#d8a23c', [-0.18, 0.33, -0.08]); });
  crate.position.set(2.27, 0, 8.05); crate.rotation.y = -PI / 2;
  const left = mesh(k => { k.matte(tube([[0, 0.05, 0], [0.004, 0.14, 0], [0, 0.23, 0]], q => 0.05 + 0.008 * q, { radial: 12 }), '#6b4326'); k.matte(xf(ball(0.047, 0.042, 0.1, 12), [0, 0.045, 0.055]), '#6b4326'); k.matte(rbox(0.095, 0.018, 0.235, 0.006), '#2b2320', [0, 0.009, 0.03]); for (let i = 0; i < 4; i++) k.matte(box(0.05, 0.005, 0.006), '#e6d9b8', [0, 0.08 + i * 0.03, 0.055 - i * 0.004]); }); left.position.set(2.33, 0.21, 7.93); left.rotation.set(0.35, -0.9, 0.25); left.visible = boot;
  // the tortoise: his house, and as much of him as he cares to show
  const shell = mesh(k => { k.matte(xf(lathe([[0.105, 0.0], [0.112, 0.022], [0.1, 0.05], [0.072, 0.078], [0.035, 0.094], [0, 0.098]], 18), [0, 0.022, 0], null, [0.86, 1, 1.12]), '#6f5a2c'); for (let i = 0; i < 6; i++) { const a = i * PI / 3; k.matte(xf(ball(0.03, 0.012, 0.03, 8), [sin(a) * 0.057, 0.094, cos(a) * 0.074], [cos(a) * 0.62, 0, -sin(a) * 0.62]), i % 2 ? '#8f7738' : '#84692f'); } k.matte(xf(ball(0.034, 0.01, 0.04, 8), [0, 0.118, 0]), '#9b8140'); for (const [x, z, r] of [[-1, 1, 0.5], [1, 1, -0.5], [-1, -1, 2.4], [1, -1, -2.4]]) k.matte(xf(ball(0.024, 0.02, 0.042, 8), [x * 0.082, 0.02, z * 0.085], [0, -r, 0]), '#7a7548'); k.matte(xf(ball(0.008, 0.008, 0.025, 6), [0, 0.028, -0.135]), '#7a7548'); });
  const head = mesh(k => { k.matte(tube([[0, 0.04, 0.09], [0, 0.056, 0.135], [0, 0.066, 0.16]], 0.017, { radial: 8 }), '#8a8452'); k.matte(xf(ball(0.021, 0.019, 0.028, 10), [0, 0.07, 0.175]), '#8a8452'); for (const s of [-1, 1]) k.gloss(xf(ball(0.0045, 0.0055, 0.0045, 6), [s * 0.0165, 0.077, 0.183]), '#14110d'); k.matte(box(0.02, 0.0015, 0.004), '#57532f', [0, 0.063, 0.2015]); }); const old = new THREE.Group(); old.add(shell, head); old.name = 'tortoise'; let out = 1;
  group.add(ink, sheet, crate, left, old); let t = 0;
  return { group, draw, sheet, boot: left, old, put(x, z, yaw) { old.position.set(x, 0, z); old.rotation.y = yaw; },
    // near: he draws his head in, then thinks better of it
    update(dt, near) { t += dt; const want = near && t % 9 < 1.6 ? 0.15 : 1; out += (want - out) * (1 - Math.exp(-dt * (want < 1 ? 9 : 1.4))); head.position.z = -0.07 * (1 - out); head.rotation.y = 0.35 * Math.sin(t * 0.5) * out; head.position.y = 0.004 * Math.sin(t * 1.1) - 0.02 * (1 - out); },
    dispose() { group.traverse(o => o.geometry?.dispose()); map.dispose(); sheet.material.dispose(); } };
}
