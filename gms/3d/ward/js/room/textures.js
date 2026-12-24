import * as THREE from 'three';

import { rng, noise, planks } from './pixels.js';
import { ahead, early } from '../engine/paint.js';

function dataTex(data, size) {
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
const canvas = (w, h, draw) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
};

export const prepareRoomTextures = () => Promise.all([ahead('noise', '../room/pixels.js', 'noise'), ahead('planks', '../room/pixels.js', 'planks')]);
export const noiseTexture = () => dataTex(early('noise') || noise(), 512);
export const woodTexture = () => Object.assign(dataTex(early('planks') || planks(), 512), { colorSpace: THREE.SRGBColorSpace });

export function tileTexture() {
  return Object.assign(canvas(512, 512, (g, S) => {
    const r = rng(5); g.fillStyle = '#f3f3ef'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(90,96,96,${0.05 + r() * 0.16})`; g.beginPath(); g.ellipse(r() * S, r() * S, 0.5 + r() * 1.3, 0.5 + r() * 0.8, r() * 3, 0, 7); g.fill(); }
    // tee bar on the tile edge, shadow gap inside it
    g.fillStyle = '#fbfbf9'; for (const e of [[0, 0, S, 10], [0, S - 10, S, 10], [0, 0, 10, S], [S - 10, 0, 10, S]]) g.fillRect(...e);
    g.strokeStyle = 'rgba(70,82,84,.55)'; g.lineWidth = 4; g.strokeRect(12, 12, S - 24, S - 24);
    g.strokeStyle = 'rgba(70,82,84,.16)'; g.lineWidth = 9; g.strokeRect(18, 18, S - 36, S - 36);
  }), { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, colorSpace: THREE.SRGBColorSpace });
}

// Atlas cells in uv space: [u0, v0, u1, v1]
export const SIGN_UV = { exit: [0, 0.75, 0.75, 1], wc: [0, 0, 0.5, 0.5], vision: [0.5, 0, 0.75, 0.75], grille: [0.75, 0, 1, 0.25], badge: [0, 0.5, 0.5, 0.75] };
export function signTexture() {
  return Object.assign(canvas(512, 512, (g) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512);
    // exit: 384 x 128
    g.fillStyle = '#1d8a55'; g.fillRect(0, 0, 384, 128); g.strokeStyle = '#f2fff7'; g.lineWidth = 4; g.strokeRect(7, 7, 370, 114);
    g.fillStyle = '#f4fff9'; g.font = '700 74px "Helvetica Neue",Arial,sans-serif'; g.textBaseline = 'middle'; g.fillText('EXIT', 24, 68);
    // doorway with a figure stepping through
    g.fillRect(236, 22, 54, 84); g.strokeStyle = '#1d8a55'; g.fillStyle = '#1d8a55'; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 9;
    g.beginPath(); g.arc(268, 38, 7, 0, 7); g.fill();
    const L = (...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
    L(264, 52, 258, 72); g.lineWidth = 7; L(258, 72, 270, 84, 266, 100); L(258, 72, 250, 86, 240, 92); L(264, 54, 276, 62, 284, 58); L(263, 54, 250, 58, 246, 68);
    g.strokeStyle = '#f4fff9'; g.lineWidth = 10; L(308, 64, 356, 64); L(338, 44, 358, 64, 338, 84);
    // accessible WC: 256 x 256 (bottom left)
    g.save(); g.translate(0, 256); g.fillStyle = '#235f96'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = g.fillStyle = '#fff'; g.beginPath(); g.arc(104, 44, 15, 0, 7); g.fill();
    g.lineWidth = 17; L(103, 74, 110, 122, 156, 122, 176, 168, 194, 162); g.lineWidth = 13; L(106, 92, 148, 92);
    g.lineWidth = 14; g.beginPath(); g.arc(114, 148, 46, Math.PI * 1.18, Math.PI * 0.12, true); g.stroke();
    g.font = '600 32px "Helvetica Neue",Arial,sans-serif'; g.textAlign = 'center'; g.fillText('TOILET', 128, 230); g.restore();
    // corridor seen through frosted glass: 128 x 384 (x256, y128)
    g.save(); g.beginPath(); g.rect(256, 128, 128, 384); g.clip();
    let k = g.createLinearGradient(0, 128, 0, 512); k.addColorStop(0, '#f3f1e4'); k.addColorStop(0.3, '#dfe6df'); k.addColorStop(0.62, '#b3c5c2'); k.addColorStop(1, '#8fa5a4');
    g.fillStyle = k; g.fillRect(256, 128, 128, 384); g.filter = 'blur(14px)';
    g.fillStyle = '#fffdf2'; g.fillRect(292, 150, 56, 26); g.fillStyle = 'rgba(70,104,106,.5)'; g.fillRect(338, 250, 70, 200);
    g.fillStyle = 'rgba(255,250,232,.55)'; g.fillRect(280, 400, 46, 120); g.fillStyle = 'rgba(190,150,104,.45)'; g.fillRect(240, 270, 34, 170);
    g.restore();
    // louvred grille: 128 x 128 (bottom right)
    g.fillStyle = '#e9ecea'; g.fillRect(384, 384, 128, 128);
    for (let i = 0; i < 4; i++) { const o = 10 + i * 14; g.strokeStyle = i % 1 ? '' : '#75817f'; g.lineWidth = 5; g.strokeRect(384 + o, 384 + o, 128 - 2 * o, 128 - 2 * o); g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.strokeRect(388 + o, 388 + o, 120 - 2 * o, 120 - 2 * o); }
    // door badge: 256 x 128
    g.fillStyle = '#2f8f8b'; g.fillRect(0, 128, 256, 128); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '600 40px "Helvetica Neue",Arial,sans-serif'; g.fillText('Bay 4', 128, 176); g.font = '400 24px "Helvetica Neue",Arial,sans-serif'; g.fillText('Beds 1 – 4', 128, 218);
  }), { colorSpace: THREE.SRGBColorSpace });
}

export function backdropTexture() {
  return Object.assign(canvas(512, 512, (g) => {
    const k = g.createRadialGradient(256, 250, 30, 256, 256, 380);
    k.addColorStop(0, '#3d5458'); k.addColorStop(0.45, '#263a3f'); k.addColorStop(1, '#121d21');
    g.fillStyle = k; g.fillRect(0, 0, 512, 512);
    const im = g.getImageData(0, 0, 512, 512), r = rng(3);
    for (let i = 0; i < im.data.length; i += 4) { const n = (r() - 0.5) * 3; im.data[i] += n; im.data[i + 1] += n; im.data[i + 2] += n; }
    g.putImageData(im, 0, 0);
  }), { colorSpace: THREE.SRGBColorSpace });
}
