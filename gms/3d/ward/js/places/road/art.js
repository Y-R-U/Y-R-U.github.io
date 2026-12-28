import { printSheet } from '../sheets.js';
// Painted textures of the street: signs, bricks, roof tiles, wire mesh. Lawn, gravel, bark and leaves are the park's (js/places/park/art.js).
import * as THREE from 'three';
import { rng } from './plan.js';
export { atlas, lawn, gravel, CELL } from '../park/art.js';
import { freeArt as freePark } from '../park/art.js';
const made = {}, canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const tex = (c, wrap) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
export const SIGN = { closed: [0, 0, 330, 220], detour: [340, 0, 330, 220], works: [680, 0, 260, 260], foot: [0, 230, 330, 200], site: [340, 230, 330, 260], stripes: [0, 440, 330, 64], number: [680, 270, 160, 110], plate: [850, 270, 160, 60], loo: [680, 390, 200, 110], builder: [0, 512, 512, 300], cement: [520, 512, 240, 160], brand: [770, 512, 240, 90], worn: [520, 680, 260, 260] };
export const signUV = k => { const [x, y, w, h] = SIGN[k]; return [(x + 1) / 1024, 1 - (y + h - 1) / 1024, (x + w - 1) / 1024, 1 - (y + 1) / 1024]; };
const F = '"Gill Sans","Avenir Next","Segoe UI",sans-serif';
// the man with the shovel. pose 0 digs, the others are for the other world
export function digger(x, cx, cy, s, pose = 0, col = '#141414') {
  x.save(); x.translate(cx, cy); x.scale(s, s); x.strokeStyle = x.fillStyle = col; x.lineCap = x.lineJoin = 'round'; const l = (w, ...p) => { x.lineWidth = w; x.beginPath(); p.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](...q)); x.stroke(); }, dot = (a, b, r) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
  if (pose === 0) { dot(6, -46, 9); l(15, [0, -30], [-10, -4]); l(10, [-10, -2], [6, 16], [2, 42]); l(10, [-10, -2], [-20, 18], [-30, 42]); l(8, [2, -28], [16, -12], [28, -6]); l(4, [12, -22], [44, 22]); x.beginPath(); x.moveTo(30, 44); x.lineTo(66, 44); x.lineTo(50, 24); x.fill(); }
  if (pose === 1) { dot(0, -52, 9); l(16, [0, -34], [0, -4]); l(10, [-3, -2], [-6, 20], [-6, 44]); l(10, [3, -2], [7, 20], [7, 44]); l(7, [-7, -34], [-13, -14], [-12, 4]); l(7, [7, -34], [13, -14], [12, 4]); l(4, [36, 40], [46, -18]); }                // has put the shovel down and looks at you
  if (pose === 2) { dot(-28, -50, 9); l(15, [-27, -32], [-24, -4]); l(10, [-24, -2], [-12, 18], [-20, 42]); l(10, [-24, -2], [-36, 18], [-48, 38]); l(7, [-28, -30], [-46, -22], [-60, -34]); l(4, [28, 44], [62, 42]); }                                       // on his way out of the picture
  if (pose === 3) { dot(20, 2, 9); l(15, [10, 14], [-10, 26]); l(10, [-10, 28], [8, 40], [24, 44]); l(10, [-10, 28], [-26, 38], [-14, 45]); l(7, [12, 14], [26, 22], [36, 40]); l(7, [8, 16], [18, 30], [22, 42]); }                                              // down on all fours at the edge
  if (pose === 4) { l(4, [-20, 44], [16, -20]); x.beginPath(); x.moveTo(-34, 44); x.lineTo(44, 44); x.lineTo(6, 18); x.fill(); }                                                                                                                             // gone; the shovel is still there
  x.restore();
}
export function works(x, a, b, s, pose, worn = 0) {
  x.save(); x.translate(a + s / 2, b + s / 2); x.rotate(Math.PI / 4); const q = s * 0.335; x.fillStyle = worn ? '#a5753a' : '#f2a31d'; x.fillRect(-q, -q, q * 2, q * 2); x.strokeStyle = '#1b1712'; x.lineWidth = s * 0.022; x.strokeRect(-q * 0.92, -q * 0.92, q * 1.84, q * 1.84); x.restore(); digger(x, a + s / 2 - 4, b + s / 2, s / 210, pose, '#1b1712');
  if (worn) { const R = rng(8); for (let i = 0; i < 150; i++) { x.fillStyle = `rgba(${70 + 40 * R() | 0},${40 + 20 * R() | 0},20,${0.12 + 0.3 * R()})`; x.beginPath(); x.ellipse(a + s * R(), b + s * R(), 1 + 9 * R() * R(), 1 + 6 * R(), R() * 3, 0, 7); x.fill(); } }
}
export function signs() {
  if (made.signs) return made.signs; const c = canvas(1024, 1024), x = c.getContext('2d'); x.fillStyle = '#8b8d8c'; x.fillRect(0, 0, 1024, 1024); x.textBaseline = 'middle'; x.textAlign = 'center';
  const at = (k, bg) => { const [a, b, w, h] = SIGN[k]; x.fillStyle = bg; x.fillRect(a, b, w, h); return [a, b, w, h]; }, text = (s, px, py, z, col, w = 700) => { x.fillStyle = col; x.font = `${w} ${z}px ${F}`; x.fillText(s, px, py); }, edge = (a, b, w, h, col, t = 5) => { x.strokeStyle = col; x.lineWidth = t; x.strokeRect(a + 8, b + 8, w - 16, h - 16); };
  { const [a, b, w, h] = at('closed', '#f3efe6'); edge(a, b, w, h, '#1a1a1a'); text('ROAD', a + w / 2, b + 72, 74, '#1a1a1a', 800); text('CLOSED', a + w / 2, b + 148, 74, '#1a1a1a', 800); }
  { const [a, b, w, h] = at('detour', '#f2a31d'); edge(a, b, w, h, '#1a1a1a'); text('DETOUR', a + w / 2, b + 66, 62, '#1a1a1a', 800); x.strokeStyle = x.fillStyle = '#1a1a1a'; x.lineWidth = 22; x.beginPath(); x.moveTo(a + 70, b + 150); x.lineTo(a + 225, b + 150); x.stroke(); x.beginPath(); x.moveTo(a + 215, b + 112); x.lineTo(a + 268, b + 150); x.lineTo(a + 215, b + 188); x.fill(); }
  { const [a, b, w] = at('works', '#8b8d8c'); works(x, a, b, w, 0); } { const [a, b, w] = at('worn', '#5e4a36'); works(x, a, b, w, 1, 1); }
  { const [a, b, w, h] = at('foot', '#1f5f9a'); edge(a, b, w, h, '#fff', 4); text('FOOTPATH OPEN', a + w / 2, b + 52, 33, '#fff'); text('please keep to', a + w / 2, b + 98, 25, '#fff', 600); text('the planks', a + w / 2, b + 128, 25, '#fff', 600); text('Council Works Dept', a + w / 2, b + 172, 16, '#cfe0ef', 600); }
  { const [a, b, w, h] = at('site', '#f6f4ee'); x.fillStyle = '#d99a1c'; x.fillRect(a, b, w, 62); text('SITE ENTRY', a + w / 2, b + 33, 40, '#1a1a1a', 800); ['Hard hats, please', 'Visitors: ask at the hut', 'Kettle is not for tools'].forEach((s, i) => text(s, a + w / 2, b + 98 + i * 40, 24, '#222', 600)); text('Halloran & Sons', a + w / 2, b + 230, 20, '#8a4a18', 700); void h; }
  { const [a, b, w, h] = at('stripes', '#f4f0e6'); x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); x.fillStyle = '#d8401f'; for (let i = -1; i < 8; i++) { x.beginPath(); x.moveTo(a + i * 55, b + h); x.lineTo(a + i * 55 + 28, b + h); x.lineTo(a + i * 55 + 28 + h * 0.7, b); x.lineTo(a + i * 55 + h * 0.7, b); x.fill(); } x.restore(); }
  { const [a, b] = at('number', '#efe9da'); text('24', a + 80, b + 58, 74, '#2b2b2b', 700); } { const [a, b] = at('plate', '#e8dfb4'); text('BNK·41R', a + 80, b + 32, 34, '#1b3a6a', 800); } { const [a, b] = at('loo', '#2f6f8f'); text('ENGAGED', a + 100, b + 40, 30, '#fff', 800); text('knock anyway', a + 100, b + 76, 19, '#d6e8ee', 600); }
  { const [a, b, w, h] = at('builder', '#23384a'); x.fillStyle = '#d99a1c'; x.fillRect(a, b + h - 62, w, 62); text('HALLORAN & SONS', a + w / 2, b + 62, 42, '#fff', 800); text('Six fine apartments', a + w / 2, b + 122, 32, '#dfe7ec', 600); text('ready last winter', a + w / 2, b + 160, 26, '#dfe7ec', 600); text('Mind the scaffold', a + w / 2, b + h - 30, 30, '#1a1a1a', 800); }
  { const [a, b, w] = at('cement', '#c9c2b2'); x.fillStyle = '#3f6f4a'; x.fillRect(a, b + 44, w, 52); text('CEMENT', a + w / 2, b + 70, 42, '#fff', 800); text('20 kg', a + w / 2, b + 124, 26, '#333', 700); } { const [a, b, w, h] = at('brand', '#d99a1c'); text('HALLORAN', a + w / 2, b + h / 2 + 2, 42, '#1a1a1a', 800); }
  // a little weather over everything
  { const R = rng(5); for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(60,52,42,${0.02 + 0.06 * R()})`; x.fillRect(1024 * R(), 1024 * R(), 1 + 4 * R(), 2 + 16 * R()); } } return made.signs = printSheet(tex(c));
}
// the works sign has a small picture of its own, because over there the man on it moves
export const man = { pose: 0, map: null };
export function repaint(pose) { if (!man.map) { man.pose = 0; return; } if (pose === man.pose) return; man.pose = pose; const c = man.map.image, x = c.getContext('2d'); x.fillStyle = '#8b8d8c'; x.fillRect(0, 0, 256, 256); works(x, 0, 0, 256, pose); man.map.needsUpdate = true; }
export function manSign() { if (made.man) return made.man; const c = canvas(256, 256); made.man = man.map = tex(c); man.pose = -1; repaint(0); return made.man; }
export function bricks() {        // stretcher bond, near white: the colour comes with the wall. One tile = 0.96 m x 0.688 m
  if (made.bricks) return made.bricks; const w = 512, h = 512, c = canvas(w, h), x = c.getContext('2d'), R = rng(11), bw = w / 4, bh = h / 8; x.fillStyle = '#9d978c'; x.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { const g = 178 + 70 * R(), px = i * bw + (j % 2) * bw / 2; for (const o of i < 0 && j % 2 ? [0, w] : [0]) { x.fillStyle = `rgb(${g | 0},${g * (0.93 + 0.05 * R()) | 0},${g * 0.90 | 0})`; x.fillRect(px + 3 + o, j * bh + 3, bw - 6, bh - 7); } x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(px + 3, j * bh + bh - 7, bw - 6, 3); }
  for (let i = 0; i < 5000; i++) { x.fillStyle = R() < 0.6 ? 'rgba(40,20,10,.13)' : 'rgba(255,245,230,.16)'; x.fillRect(w * R(), h * R(), 1 + 2.5 * R(), 1 + 2 * R()); } return made.bricks = tex(c, true);
}
export function tiles() {         // roof tiles in rows. One tile of the picture = 1.2 m x 1.32 m, four rows
  if (made.tiles) return made.tiles; const n = 256, c = canvas(n, n), x = c.getContext('2d'), R = rng(21), tw = n / 5, th = n / 4; for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { const g = 165 + 60 * R(), a = i * tw, b = j * th, q = x.createLinearGradient(a, 0, a + tw, 0); q.addColorStop(0, `rgb(${g * 0.55 | 0},${g * 0.52 | 0},${g * 0.5 | 0})`); q.addColorStop(0.3, `rgb(${g * 1.12 | 0},${g * 1.08 | 0},${g * 1.05 | 0})`); q.addColorStop(0.75, `rgb(${g | 0},${g * 0.97 | 0},${g * 0.95 | 0})`); q.addColorStop(1, `rgb(${g * 0.6 | 0},${g * 0.57 | 0},${g * 0.55 | 0})`); x.fillStyle = q; x.fillRect(a, b, tw + 1, th); x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(a, b + th - 6, tw, 6); x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(a, b, tw, 3); }
  return made.tiles = tex(c, true);
}
export function mesh() {          // temporary fence: upright wires, few cross wires. One tile = 0.32 m x 0.64 m
  if (made.mesh) return made.mesh; const c = canvas(128, 256), x = c.getContext('2d'); x.clearRect(0, 0, 128, 256); x.fillStyle = '#c4c9ca'; for (let i = 0; i < 6; i++) x.fillRect(i * 128 / 6 + 9, 0, 3.2, 256); for (let j = 0; j < 2; j++) x.fillRect(0, j * 128 + 60, 128, 3.2); return made.mesh = tex(c, true);
}
export const freeArt = () => { freePark(); for (const k in made) { made[k].dispose(); if (k !== 'man') delete made[k]; } };      // the kit keeps its materials, so the sign's picture must stay the same one
