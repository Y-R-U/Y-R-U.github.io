import * as THREE from 'three';
import { rng } from './geo.js';
import { ahead, early } from '../engine/paint.js';
import { PAINTED, surface } from './pixels.js';

const HAND = '"Marker Felt","Noteworthy","Bradley Hand","Comic Sans MS","Coming Soon",cursive', SANS = 'Arial,Helvetica,sans-serif';
// Fixed modes are useful for comparisons. The normal game starts at Lite.
const requested = new URLSearchParams(globalThis.location?.search).get('propTextures');
export const textureMode = ['original', 'lite', 'fine'].includes(requested) ? requested : 'auto';
const LITE = .5, FINE = .75;
const sizes = { wood: [128, 64], linenN: [128, 128], grainN: [64, 64], waffle: [64, 64], waffleN: [64, 64], curtain: [256, 512] };
let sharp = 1;
export const setSharpness = s => { sharp = s; };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

const rr = (c, x, y, w, h, r, f, s, lw = 2) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = lw; c.stroke(); } };
const dot = (c, x, y, r, f, s, lw = 2) => { c.beginPath(); c.arc(x, y, r, 0, 7); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = lw; c.stroke(); } };
const txt = (c, t, x, y, px, f = '#223', al = 'left', w = '600', font = SANS) => { c.font = `${w} ${px}px ${font}`; c.textAlign = al; c.textBaseline = 'middle'; c.fillStyle = f; c.fillText(t, x, y); };
const line = (c, pts, s, lw = 2) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.strokeStyle = s; c.lineWidth = lw; c.lineJoin = c.lineCap = 'round'; c.stroke(); };
function hand(c, t, x, y, px, f, seed = 1) {
  const r = rng(seed + t.length); c.font = `500 ${px}px ${HAND}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = f;
  for (const w of t.split(' ')) { c.save(); c.translate(x, y + (r() - 0.5) * px * 0.14); c.rotate((r() - 0.6) * 0.05); c.fillText(w, 0, 0); c.restore(); x += c.measureText(w + ' ').width * (0.97 + r() * 0.07); }
}
const lorem = (c, x, y, w, n, gap, f, lw = 2, seed = 3) => { const r = rng(seed); for (let i = 0; i < n; i++) line(c, [[x, y + i * gap], [x + w * (0.6 + r() * 0.4), y + i * gap]], f, lw); };

// ---------- printed labels ----------
const pin = (c, x, y, w, h) => { rr(c, x - w / 2, y - h / 2, w, h, 1, '#15181a'); };
const socketFace = (c, x, on) => {
  pin(c, x, 34, 7, 14); pin(c, x - 17, 60, 13, 7); pin(c, x + 17, 60, 13, 7);
  rr(c, x - 9, 10, 18, 13, 2, '#fbfbf9', '#b9bfbf', 1.5); if (on) rr(c, x - 7, 11, 14, 4, 1, '#d2452f');
};
const PRINT = {};
const P = (n, w, h, d) => { PRINT[n] = [w, h, d]; };
[1, 2, 3, 4].forEach(n => P('bay' + n, 132, 132, c => { rr(c, 0, 0, 132, 132, 0, '#2f8f8b'); rr(c, 8, 8, 116, 116, 12, null, '#ffffff66', 3); txt(c, 'BED', 66, 30, 20, '#e7f6f4', 'center', '700'); txt(c, String(n), 66, 82, 84, '#fff', 'center', '700'); }));
P('socket', 180, 106, c => { const g = c.createLinearGradient(0, 0, 0, 106); g.addColorStop(0, '#fff'); g.addColorStop(1, '#eceeec'); c.fillStyle = g; c.fillRect(0, 0, 180, 106); rr(c, 2, 2, 176, 102, 6, null, '#c6cccb', 2); socketFace(c, 48, 1); socketFace(c, 132, 0); dot(c, 90, 52, 3.5, '#c9cecd', '#9da4a4', 1); });
P('socketE', 180, 106, c => { c.fillStyle = '#c43a2e'; c.fillRect(0, 0, 180, 106); rr(c, 2, 2, 176, 102, 6, null, '#96281f', 2); socketFace(c, 48, 1); socketFace(c, 132, 1); txt(c, 'ESSENTIAL', 90, 95, 11, '#ffdcd6', 'center'); });
P('data', 90, 106, c => { c.fillStyle = '#f6f7f5'; c.fillRect(0, 0, 90, 106); rr(c, 2, 2, 86, 102, 6, null, '#c6cccb', 2); for (const y of [34, 72]) { rr(c, 26, y - 13, 38, 26, 3, '#dfe3e2', '#aab1b1', 1.5); rr(c, 33, y - 7, 24, 15, 1, '#15191b'); for (let i = 0; i < 6; i++) line(c, [[36 + i * 3.6, y - 7], [36 + i * 3.6, y - 2]], '#c8a24c', 1.4); } });
const gas = (n, t, bg, fg) => P(n, 84, 84, c => { c.fillStyle = bg; c.fillRect(0, 0, 84, 84); if (n === 'gasAir') { c.fillStyle = '#1c1f21'; c.fillRect(42, 21, 42, 63); } dot(c, 42, 44, 22, '#8f979a', '#50585b', 2); dot(c, 42, 44, 11, '#181b1d'); txt(c, t, 42, 11, 13, fg, 'center', '700'); });
gas('gasO2', 'O₂', '#fdfdfd', '#111'); gas('gasAir', 'AIR 4', '#fdfdfd', '#111'); gas('gasVac', 'VAC', '#f0c92c', '#111');
P('call', 74, 176, c => {
  c.fillStyle = '#f4f5f2'; c.fillRect(0, 0, 74, 176); rr(c, 9, 12, 56, 54, 12, '#e0662b', '#b34d1d', 2);
  c.save(); c.translate(37, 38); dot(c, 0, -11, 6, '#fff'); rr(c, -9, -4, 18, 20, 6, '#fff'); c.restore();
  rr(c, 9, 76, 25, 24, 6, '#f7e08a', '#c8b04e', 1.5); dot(c, 21, 88, 5, '#6f6123'); rr(c, 40, 76, 25, 24, 6, '#cfe3ee', '#8fb0c2', 1.5); rr(c, 46, 83, 13, 9, 1, '#2f6076');
  for (const [x, y, t] of [[9, 108, '+'], [40, 108, '–'], [9, 138, '▲'], [40, 138, '▼']]) { rr(c, x, y, 25, 24, 6, '#dfe4e3', '#aab2b1', 1.5); txt(c, t, x + 12.5, y + 13, 14, '#38454a', 'center'); }
});
P('callwall', 120, 106, c => { c.fillStyle = '#f7f8f6'; c.fillRect(0, 0, 120, 106); rr(c, 2, 2, 116, 102, 6, null, '#c6cccb', 2); rr(c, 14, 16, 42, 42, 8, '#d23b30', '#982820', 2); txt(c, 'ASSIST', 35, 37, 9.5, '#fff', 'center', '700'); rr(c, 64, 16, 42, 42, 8, '#4aa866', '#2f7a47', 2); txt(c, 'RESET', 85, 37, 10, '#fff', 'center', '700'); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) dot(c, 40 + i * 10, 74 + j * 8, 2, '#7c8688'); });
const arrow = (c, x, y, up, f) => { c.beginPath(); c.moveTo(x - 8, y + (up ? 5 : -5)); c.lineTo(x + 8, y + (up ? 5 : -5)); c.lineTo(x, y + (up ? -7 : 7)); c.fillStyle = f; c.fill(); };
const bedIcon = (c, x, y, k) => { line(c, [[x - 20, y + 8], [x + 20, y + 8]], '#dcebec', 3); if (k === 0) line(c, [[x + 18, y + 3], [x, y + 3], [x - 15, y - 9]], '#dcebec', 5); if (k === 1) line(c, [[x - 18, y + 3], [x - 4, y + 3], [x + 6, y - 6], [x + 18, y + 3]], '#dcebec', 5); if (k === 2) line(c, [[x - 18, y - 4], [x + 18, y - 4]], '#dcebec', 5); if (k === 3) line(c, [[x - 18, y - 9], [x + 18, y + 2]], '#dcebec', 5); };
P('bedpanel', 280, 92, c => { c.fillStyle = '#2b353a'; c.fillRect(0, 0, 280, 92); rr(c, 3, 3, 274, 86, 8, null, '#5a686e', 2); for (let i = 0; i < 4; i++) { const x = 36 + i * 58; bedIcon(c, x, 24, i); for (const [y, u] of [[49, 1], [74, 0]]) { rr(c, x - 21, y - 10, 42, 20, 5, '#4a595f', '#6c7c82', 1); arrow(c, x, y, u, '#f1f5f5'); } } dot(c, 258, 24, 7, '#53c26b'); rr(c, 246, 42, 24, 40, 5, '#d2452f'); txt(c, 'CPR', 258, 62, 10, '#fff', 'center', '700'); });
P('railpanel', 150, 74, c => { c.fillStyle = '#3f6f78'; c.fillRect(0, 0, 150, 74); for (let i = 0; i < 3; i++) { const x = 28 + i * 47; bedIcon(c, x, 16, i); for (const [y, u] of [[37, 1], [59, 0]]) { rr(c, x - 17, y - 9, 34, 18, 5, '#e9f0f0'); arrow(c, x, y, u, '#2c4e55'); } } });
P('chart', 170, 230, c => {
  c.fillStyle = '#fcfcf8'; c.fillRect(0, 0, 170, 230); c.fillStyle = '#2d6fa8'; c.fillRect(0, 0, 170, 22); txt(c, 'OBSERVATION CHART', 85, 12, 12, '#fff', 'center', '700');
  c.fillStyle = '#fbe3a9'; c.fillRect(24, 62, 140, 14); c.fillRect(24, 118, 140, 12); c.fillStyle = '#f5c5b7'; c.fillRect(24, 48, 140, 14); c.fillRect(24, 130, 140, 10);
  for (let i = 0; i <= 12; i++) line(c, [[24 + i * 11.6, 34], [24 + i * 11.6, 216]], '#b9c4cc', 0.8); for (let i = 0; i <= 14; i++) line(c, [[6, 34 + i * 13], [164, 34 + i * 13]], '#b9c4cc', 0.8);
  const r = rng(4); let a = 95, b = 165; const A = [], B = []; for (let i = 0; i < 9; i++) { A.push([30 + i * 11.6, a += (r() - 0.5) * 16]); B.push([30 + i * 11.6, b += (r() - 0.5) * 14]); } line(c, A, '#1d3f91', 1.6); line(c, B, '#1d3f91', 1.6); [...A, ...B].forEach(p => dot(c, ...p, 2, '#1d3f91'));
});
[1, 2, 3, 4].forEach(n => P('mybed' + n, 232, 150, c => {
  c.fillStyle = '#fbfcfb'; c.fillRect(0, 0, 232, 150); c.fillStyle = '#2f8f8b'; c.fillRect(0, 0, 232, 26); txt(c, 'ABOUT ME', 10, 14, 14, '#fff', 'left', '700'); txt(c, 'Bed ' + n, 222, 14, 14, '#fff', 'right', '700');
  const rows = [['Diet', ['Normal', 'Soft', 'Vegetarian', 'Normal'][n - 1]], ['Moves with', ['no help', '1 person', 'walking frame', 'no help'][n - 1]], ['Matters to me', ['', 'the radio', 'crosswords', 'early nights'][n - 1]]];
  rows.forEach(([a, b], i) => { txt(c, a, 10, 47 + i * 38, 12, '#5a6a6e'); line(c, [[10, 68 + i * 38], [222, 68 + i * 38]], '#ccd5d5', 1); hand(c, b, 98, 53 + i * 38, 21, '#20408f', n + i); });
}));
P('bagL', 120, 190, c => { c.fillStyle = '#f3f8fa'; c.fillRect(0, 0, 120, 190); txt(c, '500 ml', 112, 16, 14, '#223c8a', 'right', '700'); txt(c, 'Sodium', 12, 44, 17, '#223c8a', 'left', '700'); txt(c, 'Chloride 0.9%', 12, 64, 14, '#223c8a', 'left', '700'); txt(c, 'IV infusion', 12, 82, 11, '#223c8a'); lorem(c, 12, 98, 66, 6, 7, '#7d93bd', 1.6); for (let i = 0; i < 6; i++) { line(c, [[92, 50 + i * 22], [112, 50 + i * 22]], '#223c8a', 1.6); txt(c, String((i + 1) * 80), 88, 50 + i * 22, 9, '#223c8a', 'right'); } for (let i = 0; i < 16; i++) { c.fillStyle = '#223c8a'; c.fillRect(12 + i * 4, 158, 1 + (i * 7 % 3), 20); } });
P('bagS', 90, 120, c => { c.fillStyle = '#f7faf4'; c.fillRect(0, 0, 90, 120); c.fillStyle = '#e07a2f'; c.fillRect(0, 18, 90, 16); txt(c, '100 ml', 45, 26, 12, '#fff', 'center', '700'); lorem(c, 10, 48, 66, 6, 9, '#6b7f8f', 1.8, 6); });
P('pump', 130, 170, c => { c.fillStyle = '#dfe5e8'; c.fillRect(0, 0, 130, 170); rr(c, 10, 10, 110, 58, 5, '#1c2326'); [['#4aa866', 'RUN'], ['#d2452f', 'STOP']].forEach(([f, t], i) => { rr(c, 10 + i * 56, 78, 54, 22, 5, f); txt(c, t, 37 + i * 56, 90, 11, '#fff', 'center', '700'); }); for (let i = 0; i < 12; i++) { const x = 10 + (i % 4) * 28, y = 108 + (i / 4 | 0) * 19; rr(c, x, y, 25, 16, 4, '#f7f9fa', '#a9b4b8', 1); txt(c, '123▲456▼7890'[i], x + 12.5, y + 9, 10, '#2c383d', 'center'); } });
P('tissue', 180, 90, c => { const g = c.createLinearGradient(0, 0, 180, 0); g.addColorStop(0, '#a9d4d0'); g.addColorStop(1, '#8fb6d6'); c.fillStyle = g; c.fillRect(0, 0, 180, 90); const r = rng(9); for (let i = 0; i < 26; i++) { c.save(); c.translate(r() * 180, r() * 90); c.rotate(r() * 6); c.globalAlpha = 0.5; c.beginPath(); c.ellipse(0, 0, 13, 5, 0, 0, 7); c.fillStyle = i % 2 ? '#fff' : '#5fa3a6'; c.fill(); c.restore(); } txt(c, 'soft tissues', 90, 45, 19, '#fff', 'center', '700'); });
const cover = (n, bg, draw, t, sub) => P(n, 110, 160, c => { c.fillStyle = bg; c.fillRect(0, 0, 110, 160); draw(c); t.forEach((s, i) => txt(c, s, 55, 26 + i * 20, 17, '#fff', 'center', '700', 'Georgia,serif')); txt(c, sub, 55, 147, 10, '#ffffffcc', 'center'); });
cover('book1', '#23415f', c => { dot(c, 55, 100, 24, '#f0c25e'); c.fillStyle = '#152b40'; c.beginPath(); c.moveTo(0, 160); c.lineTo(0, 118); c.lineTo(32, 98); c.lineTo(66, 122); c.lineTo(110, 92); c.lineTo(110, 160); c.fill(); }, ['The Long', 'Tide'], 'a novel');
cover('book2', '#9c3f45', c => { for (let i = 0; i < 7; i++) line(c, [[8 + i * 16, 130], [20 + i * 12, 68]], '#e9b9a3', 4); }, ['Garden', 'Birds'], 'a pocket guide');
cover('book3', '#4e7a56', c => { for (let i = 0; i < 5; i++) dot(c, 22 + i * 17, 100 + (i % 2) * 14, 11, '#e8d9a6'); }, ['Slow', 'Suppers'], 'recipes');
P('crossword', 150, 200, c => { c.fillStyle = '#f2f0e6'; c.fillRect(0, 0, 150, 200); txt(c, 'DAILY PUZZLES', 75, 16, 15, '#222', 'center', '700', 'Georgia,serif'); const r = rng(12); for (let i = 0; i < 100; i++) { const x = 20 + (i % 10) * 11, y = 32 + (i / 10 | 0) * 11, b = r() < 0.2; c.fillStyle = b ? '#1c1c1c' : '#fff'; c.fillRect(x, y, 11, 11); c.strokeStyle = '#444'; c.lineWidth = 0.7; c.strokeRect(x, y, 11, 11); if (!b && r() < 0.45) txt(c, 'EARTSINOL'[r() * 9 | 0], x + 5.5, y + 6, 8, '#1d3f91', 'center'); } lorem(c, 14, 152, 56, 8, 5.5, '#777', 1.5); lorem(c, 80, 152, 56, 8, 5.5, '#777', 1.5, 8); });
P('menu', 110, 150, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 110, 150); c.fillStyle = '#e8b93b'; c.fillRect(0, 0, 110, 28); txt(c, "Today's menu", 55, 15, 14, '#3a3010', 'center', '700'); for (let i = 0; i < 6; i++) { rr(c, 10, 40 + i * 17, 9, 9, 1, i === 1 || i === 3 ? '#2f8f8b' : '#fff', '#777', 1); line(c, [[26, 45 + i * 17], [70 + (i * 17) % 28, 45 + i * 17]], '#8a9296', 2.4); } });
P('photo', 120, 90, c => { const g = c.createLinearGradient(0, 0, 0, 60); g.addColorStop(0, '#9cc9e6'); g.addColorStop(1, '#e9f1ea'); c.fillStyle = g; c.fillRect(0, 0, 120, 90); c.fillStyle = '#7fa765'; c.fillRect(0, 56, 120, 34); [[42, '#c8553d', 1], [64, '#2f5f8f', 1.1], [84, '#e2b33f', 0.75]].forEach(([x, f, s]) => { rr(c, x - 9 * s, 60 - 20 * s, 18 * s, 34 * s, 6, f); dot(c, x, 34 - (s - 1) * 14 + (1 - s) * 14, 8 * s, '#e3b592'); dot(c, x, 31 - (s - 1) * 14 + (1 - s) * 14, 7.4 * s, '#5b4030'); dot(c, x, 36 - (s - 1) * 14 + (1 - s) * 14, 6.4 * s, '#e3b592'); }); });
P('card', 100, 130, c => { c.fillStyle = '#fdf6ea'; c.fillRect(0, 0, 100, 130); const f = ['#e0707a', '#e8b93b', '#7fa8d8', '#c58ad0']; for (let i = 0; i < 9; i++) { const x = 22 + (i % 3) * 28, y = 22 + (i / 3 | 0) * 22; for (let k = 0; k < 5; k++) dot(c, x + Math.cos(k * 1.257) * 6, y + Math.sin(k * 1.257) * 6, 4.4, f[i % 4]); dot(c, x, y, 3.4, '#fff6c8'); } hand(c, 'Get well soon', 7, 106, 15, '#2f6f6b', 3); });
[['S', '#4f9a63'], ['M', '#2d6fa8'], ['L', '#7a4f9a']].forEach(([s, f]) => P('glove' + s, 190, 96, c => { c.fillStyle = '#f7f9fa'; c.fillRect(0, 0, 190, 96); c.fillStyle = f; c.fillRect(0, 0, 190, 20); c.fillRect(150, 0, 40, 96); txt(c, s, 170, 54, 38, '#fff', 'center', '700'); txt(c, 'nitrile examination gloves', 8, 11, 10, '#fff', 'left', '700'); txt(c, '200', 8, 84, 13, f, 'left', '700'); }));
P('apron', 150, 60, c => { c.fillStyle = '#eef3f6'; c.fillRect(0, 0, 150, 60); txt(c, 'APRONS', 75, 22, 20, '#2d6fa8', 'center', '700'); txt(c, 'pull down to tear', 75, 44, 11, '#557', 'center'); });
P('soap', 90, 120, c => { c.fillStyle = '#fafcfc'; c.fillRect(0, 0, 90, 120); c.fillStyle = '#e98aa6'; c.fillRect(0, 0, 90, 34); txt(c, 'HAND', 45, 12, 13, '#fff', 'center', '700'); txt(c, 'SOAP', 45, 26, 13, '#fff', 'center', '700'); lorem(c, 12, 50, 66, 7, 9, '#99a7ab', 2); });
P('gel', 90, 120, c => { c.fillStyle = '#fafcfc'; c.fillRect(0, 0, 90, 120); c.fillStyle = '#2d6fa8'; c.fillRect(0, 0, 90, 34); txt(c, 'HAND', 45, 12, 13, '#fff', 'center', '700'); txt(c, 'GEL', 45, 26, 13, '#fff', 'center', '700'); lorem(c, 12, 50, 66, 7, 9, '#99a7ab', 2, 7); });
P('towels', 140, 40, c => { c.fillStyle = '#eef1f1'; c.fillRect(0, 0, 140, 40); txt(c, 'paper towels', 70, 21, 17, '#4c6066', 'center'); });
P('binClin', 200, 70, c => { c.fillStyle = '#e07a2f'; c.fillRect(0, 0, 200, 70); txt(c, 'CLINICAL WASTE', 100, 25, 19, '#fff', 'center', '700'); txt(c, 'gloves · dressings · aprons', 100, 50, 13, '#fff', 'center'); });
P('binGen', 200, 70, c => { c.fillStyle = '#30383c'; c.fillRect(0, 0, 200, 70); txt(c, 'GENERAL WASTE', 100, 25, 19, '#fff', 'center', '700'); txt(c, 'packaging · paper towels', 100, 50, 13, '#dfe5e6', 'center'); });
P('sharps', 110, 80, c => { c.fillStyle = '#f2c531'; c.fillRect(0, 0, 110, 80); txt(c, 'SHARPS', 55, 24, 20, '#1b1b1b', 'center', '700'); c.fillStyle = '#c8342a'; c.fillRect(0, 42, 110, 14); txt(c, 'do not fill above line', 55, 49, 9.5, '#fff', 'center', '700'); });
P('drawer', 130, 36, c => { c.fillStyle = '#fdfdfb'; c.fillRect(0, 0, 130, 36); line(c, [[10, 13], [90, 13]], '#5b6b72', 4); line(c, [[10, 25], [62, 25]], '#a6b1b5', 3); });
P('jar', 60, 150, c => { c.fillStyle = '#e9f0f1'; c.fillRect(0, 0, 60, 150); for (let i = 0; i < 12; i++) { line(c, [[8, 12 + i * 12], [i % 2 ? 22 : 34, 12 + i * 12]], '#234', 2); if (!(i % 2)) txt(c, String(2000 - i * 200), 56, 12 + i * 12, 9, '#234', 'right'); } });
P('news', 150, 200, c => { c.fillStyle = '#eceae2'; c.fillRect(0, 0, 150, 200); txt(c, 'The Morning Post Card', 75, 14, 12, '#222', 'center', '700', 'Georgia,serif'); c.fillStyle = '#97a4a8'; c.fillRect(10, 28, 80, 56); lorem(c, 98, 32, 42, 9, 6, '#666', 1.6); lorem(c, 10, 96, 58, 16, 6, '#666', 1.6, 5); lorem(c, 80, 96, 60, 16, 6, '#666', 1.6, 8); });
P('white', 12, 12, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 12, 12); });

// ---------- whiteboard / clock / poster ----------
const BOARD = {
  whiteboard: [1000, 600, c => {
    c.fillStyle = '#fbfcfc'; c.fillRect(0, 0, 1000, 600);
    const r = rng(8); c.globalAlpha = 0.05; for (let i = 0; i < 16; i++) line(c, [[r() * 900, r() * 600], [r() * 1000, r() * 600]], '#56789a', 20 + r() * 30); c.globalAlpha = 1;
    hand(c, 'Bay B  -  Tuesday', 34, 46, 50, '#1f5f96', 4); line(c, [[34, 80], [250, 77], [420, 82]], '#1f5f96', 4);
    const X = [30, 128, 330, 560, 742], H = ['Bed', 'Diet', 'Mobility', 'Obs', 'Plan'];
    H.forEach((h, i) => hand(c, h, X[i] + 10, 122, 31, '#2b2f33', i)); for (let i = 0; i < 5; i++) line(c, [[24, 146 + i * 62], [972, 144 + i * 62]], '#8a959b', 2.5);
    X.slice(1).forEach(x => line(c, [[x, 98], [x + 1, 394]], '#8a959b', 2.5));
    [['1', 'normal', 'on own', '4 hrly', 'home today?', '#1d7a4c'], ['2', 'soft', 'x1 help', '2 hrly', 'physio 11.30', '#2b3f9b'], ['3', 'veg', 'frame', '4 hrly', 'x-ray pm', '#2b3f9b'], ['4', 'normal', 'on own', '4 hrly', 'bloods done ✓', '#1d7a4c']].forEach((q, j) => { for (let i = 0; i < 5; i++) hand(c, q[i], X[i] + (i ? 14 : 30), 178 + j * 62, 33, q[5], j * 5 + i); });
    hand(c, 'Visiting 2 - 4 and 6 - 8', 36, 440, 34, '#b5372c', 2); hand(c, 'Protected mealtimes 12 - 1', 36, 492, 34, '#b5372c', 6); hand(c, 'Please wash your hands :)', 36, 546, 34, '#1d7a4c', 9);
    c.save(); c.translate(850, 490); dot(c, 0, 0, 40, null, '#e0a11f', 5); for (let i = 0; i < 10; i++) { const a = i * 0.628; line(c, [[Math.cos(a) * 52, Math.sin(a) * 52], [Math.cos(a) * 72, Math.sin(a) * 70]], '#e0a11f', 5); } dot(c, -14, -8, 4, '#e0a11f'); dot(c, 14, -8, 4, '#e0a11f'); c.beginPath(); c.arc(0, 4, 20, 0.3, 2.8); c.stroke(); c.restore();
    hand(c, 'good morning!', 560, 470, 36, '#7a3f96', 3);
  }],
  clock: [390, 390, c => { c.fillStyle = '#fdfdfb'; c.fillRect(0, 0, 390, 390); for (let i = 0; i < 60; i++) { const a = i * Math.PI / 30, k = i % 5 ? 170 : 160; line(c, [[195 + Math.sin(a) * k, 195 - Math.cos(a) * k], [195 + Math.sin(a) * 181, 195 - Math.cos(a) * 181]], '#1c2326', i % 5 ? 2.5 : 7); } for (let i = 1; i <= 12; i++) { const a = i * Math.PI / 6; txt(c, String(i), 195 + Math.sin(a) * 130, 197 - Math.cos(a) * 130, 44, '#1c2326', 'center', '700'); } }],
  wash: [280, 390, c => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, 280, 390); c.fillStyle = '#2f8f8b'; c.fillRect(0, 0, 280, 58); txt(c, 'Wash your hands', 140, 30, 27, '#fff', 'center', '700');
    for (let i = 0; i < 6; i++) { const x = 74 + (i % 2) * 132, y = 112 + (i / 2 | 0) * 100; rr(c, x - 58, y - 42, 116, 86, 8, '#e4f1f0'); dot(c, x - 45, y - 29, 10, '#2f8f8b'); txt(c, String(i + 1), x - 45, y - 28, 13, '#fff', 'center', '700'); for (const s of [-1, 1]) { c.save(); c.translate(x + s * (9 + i % 3 * 3), y + 8); c.rotate(s * (0.5 + i * 0.13)); rr(c, -9, -12, 18, 30, 8, '#efc3a4', '#b98363', 1.5); for (let k = 0; k < 4; k++) rr(c, -9 + k * 4.6, -30, 4.2, 22, 2, '#efc3a4', '#b98363', 1); c.restore(); } for (let k = 0; k < 4; k++) dot(c, x - 30 + k * 21, y + 32 - (k % 2) * 8, 4, '#ffffffcc', '#8ec3d8', 1.2); }
    txt(c, '20 seconds, soap and warm water', 140, 372, 14, '#2c4a4a', 'center');
  }],
};
// ---------- emissive screens ----------
const wave = { ecg: p => { p %= 1; return p < 0.1 ? Math.sin(p * 31.4) * 0.12 : p > 0.18 && p < 0.21 ? -0.12 : p >= 0.21 && p < 0.245 ? 1 - Math.abs(p - 0.2275) / 0.0175 * 0.6 : p >= 0.245 && p < 0.28 ? -0.28 : p > 0.42 && p < 0.62 ? Math.sin((p - 0.42) * 15.7) * 0.22 : 0; }, sp: p => { p %= 1; return p < 0.25 ? Math.sin(p * 6.28) : Math.max(0, 0.9 * Math.exp(-(p - 0.25) * 4) + (p > 0.42 && p < 0.6 ? 0.18 * Math.sin((p - 0.42) * 17.4) : 0)); }, rr: p => Math.sin(p * 6.28) * 0.5 + 0.4 };
const vitals = (hr, sp, bp, rs, tp) => c => {
  c.fillStyle = '#04080b'; c.fillRect(0, 0, 330, 230); c.fillStyle = '#12303f'; c.fillRect(0, 0, 330, 18); txt(c, 'ADULT', 6, 10, 11, '#bfe0ee'); txt(c, '10:09', 324, 10, 11, '#bfe0ee', 'right');
  const row = (y, f, fn, n, amp) => { const pts = []; for (let x = 0; x < 212; x += 1) pts.push([4 + x, y - fn(x / 212 * n) * amp]); line(c, pts, f, 1.8); };
  row(62, '#4be36c', wave.ecg, 4.3, 30); row(118, '#48d4ee', wave.sp, 4.3, 26); row(168, '#f0d54a', wave.rr, 2.2, 20);
  const val = (y, l, v, f, px = 36) => { txt(c, l, 224, y - 18, 10, f); txt(c, v, 324, y + 4, px, f, 'right', '700'); line(c, [[220, y + 26], [330, y + 26]], '#1c2c33', 1); };
  val(44, 'HR', hr, '#4be36c', 42); val(98, 'SpO₂ %', sp, '#48d4ee', 40); val(150, 'RESP', rs, '#f0d54a', 34);
  txt(c, 'NIBP', 8, 196, 10, '#f3f6f7'); txt(c, bp, 8, 214, 26, '#f3f6f7', 'left', '700'); txt(c, 'mmHg', 104, 218, 9, '#9fb0b5'); txt(c, 'TEMP', 224, 194, 10, '#f39ac0'); txt(c, tp, 324, 212, 25, '#f39ac0', 'right', '700');
};
const SCREEN = {
  mon1: [330, 230, c => { c.fillStyle = '#04080b'; c.fillRect(0, 0, 330, 230); txt(c, 'STANDBY', 165, 100, 32, '#7fb9cf', 'center', '700'); txt(c, 'touch to start monitoring', 165, 136, 14, '#56798a', 'center'); txt(c, '10:09', 324, 12, 12, '#56798a', 'right'); }],
  mon2: [330, 230, vitals('72', '98', '124/78', '15', '36.8')], mon3: [330, 230, vitals('81', '96', '131/84', '17', '37.2')],
  mon4: [330, 230, vitals('64', '99', '118/72', '13', '36.6')],
  tv: [480, 270, c => {
    const g = c.createLinearGradient(0, 0, 480, 270); g.addColorStop(0, '#1d5f66'); g.addColorStop(1, '#17384f'); c.fillStyle = g; c.fillRect(0, 0, 480, 270); c.globalAlpha = 0.12; dot(c, 430, 40, 120, '#fff'); dot(c, 30, 280, 110, '#fff'); c.globalAlpha = 1;
    txt(c, 'Good morning', 30, 48, 36, '#fff', 'left', '700'); txt(c, '10:09', 450, 46, 34, '#ffffffdd', 'right'); [['Visiting', '2 – 4 pm  ·  6 – 8 pm'], ['Quiet hour', '1 – 2 pm'], ['Lights down', '10 pm']].forEach(([a, b], i) => { rr(c, 30, 88 + i * 52, 420, 42, 8, '#ffffff1c'); txt(c, a, 46, 110 + i * 52, 18, '#bfe6e2'); txt(c, b, 436, 110 + i * 52, 18, '#fff', 'right'); }); txt(c, 'Need anything? Press your call button.', 30, 255, 13, '#cfe6ea');
  }],
  pump: [150, 80, c => { c.fillStyle = '#0c1a16'; c.fillRect(0, 0, 150, 80); txt(c, '83.0', 92, 34, 38, '#8df0a8', 'right', '700'); txt(c, 'ml/h', 98, 42, 14, '#8df0a8'); txt(c, 'VTBI 312 ml', 10, 67, 13, '#8df0a8'); arrow(c, 132, 66, 0, '#8df0a8'); }],
  white: [9, 9, c => { c.fillStyle = '#fff4dc'; c.fillRect(0, 0, 9, 9); }], green: [9, 9, c => { c.fillStyle = '#3fe07a'; c.fillRect(0, 0, 9, 9); }],
  tablet: [6, 9, c => { c.fillStyle = '#0a0d10'; c.fillRect(0, 0, 9, 9); }],
};
const ATLAS = { print: [PRINT, 1024, 1024], board: [BOARD, 1024, 1024], screen: [SCREEN, 1024, 512] };
const built = {};
function atlas(name, scale = textureMode === 'original' ? sharp : textureMode === 'fine' ? FINE : LITE) {
  const key = name + '@' + scale;
  if (built[key]) return built[key];
  const [cells, W, H] = ATLAS[name], cv = canvas(W * scale, H * scale), c = cv.getContext('2d'), R = {}; c.scale(scale, scale);
  let x = 4, y = 4, h = 0; const ks = Object.keys(cells); if (name === 'print') ks.sort((a, b) => cells[b][1] - cells[a][1]);
  for (const k of ks) {
    const [w, ch, draw] = cells[k]; if (x + w + 4 > W) { x = 4; y += h + 6; h = 0; }
    if (y + ch > H) console.error('atlas overflow', name, k);
    c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, ch); c.clip(); draw(c); c.restore();
    R[k] = [(x + 1) / W, 1 - (y + ch - 1) / H, (x + w - 1) / W, 1 - (y + 1) / H]; x += w + 6; h = Math.max(h, ch);
  }
  return built[key] = { cv, R };
}
export const region = (name, cell) => { const r = atlas(name).R[cell]; if (!r) throw new Error('no region ' + name + '/' + cell); return r; };

// ---------- tileable surfaces ----------
const pixels = k => { const d = early(k) || surface(k), n = Math.sqrt(d.length / 4), c = canvas(n, n); c.getContext('2d').putImageData(new ImageData(d, n, n), 0, 0); return c; };
export const prepareSurfaces = () => Promise.all(PAINTED.map(k => tex[propKey(k)] ? null : ahead(k, '../props/pixels.js', 'surface', k)));
const SURF = {
  linenN: [() => pixels('linenN'), 0.55],
  waffleN: [() => pixels('waffleN'), 0.1],
  waffle: [() => pixels('waffle'), 0.1, true],
  grainN: [() => pixels('grainN'), 0.14],
  wood: [() => pixels('wood'), 0.6, true],
  // u spans 0.5 m and repeats; v spans the full curtain drop once: mesh band at the top.
  curtain: [() => {
    const n = 1024, c = canvas(n, n), x = c.getContext('2d'); x.fillStyle = '#eeeeee'; x.fillRect(0, 0, n, n);
    const sprig = (X, Y, a, s) => { x.save(); x.translate(X, Y); x.scale(1, 0.25); x.rotate(a); x.strokeStyle = x.fillStyle = '#ffffff'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, 60 * s); x.quadraticCurveTo(10, 0, 0, -60 * s); x.stroke(); for (let i = -2; i <= 2; i++) for (const d of [-1, 1]) { x.save(); x.translate(2, i * 22 * s); x.rotate(d * 0.9); x.beginPath(); x.ellipse(0, -20 * s, 7 * s, 19 * s, 0, 0, 7); x.fill(); x.restore(); } x.restore(); };
    for (let j = 0; j < 9; j++) for (let i = 0; i < 4; i++) sprig(128 + i * 256 + (j % 2 ? 128 : 0) - (j % 2 && i === 3 ? 1024 : 0), 290 + j * 88, i * 1.3 + j * 0.8, 1.1);
    x.fillStyle = '#d5dbda'; x.fillRect(0, 1008, n, 16);
    x.clearRect(0, 26, n, 190); x.strokeStyle = '#f4f6f5'; x.lineWidth = 5; const w = 16, h = 6;
    for (let k = -40; k < 110; k++) { x.beginPath(); x.moveTo(k * w, 24); x.lineTo(k * w + 190 * w / h / 2, 218); x.moveTo(k * w, 218); x.lineTo(k * w + 190 * w / h / 2, 24); x.stroke(); }
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, n, 26); x.fillRect(0, 214, n, 10); return c;
  }, [0.5, 1], true],
};
const tex = {};
// Other places use the full linen normal via texture(). Keep their cache independent.
const propKey = k => textureMode !== 'original' && sizes[k] ? 'lite/' + k : k;
export const propTexture = k => texture(k, propKey(k));
export function reduce(source, [w, h]) {
  const out = canvas(w, h), ctx = out.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, w, h);
  return out;
}
export function texture(k, key = k) {
  if (tex[key]) return tex[key];
  let t;
  if (ATLAS[k]) { t = new THREE.CanvasTexture(atlas(k).cv); t.colorSpace = THREE.SRGBColorSpace; }
  else { const [mk, s, srgb] = SURF[k]; t = new THREE.CanvasTexture(key === k ? mk() : reduce(mk(), sizes[k])); t.wrapS = t.wrapT = THREE.RepeatWrapping; const [a, b] = Array.isArray(s) ? s : [s, s]; t.repeat.set(1 / a, 1 / b); if (srgb) t.colorSpace = THREE.SRGBColorSpace; }
  t.anisotropy = 8; return tex[key] = t;
}

// Keep the Texture identity shared by the real, cutaway and transition materials.
// A size change requires fresh WebGL storage. Release the previous allocation first.
export function setLabelDetail(name, fine) {
  const t = tex[name];
  const scale = fine ? FINE : LITE;
  if (textureMode !== 'auto' || !t || t.image.width === ATLAS[name][1] * scale) return;
  const next = atlas(name, scale).cv;
  t.dispose();
  t.image = next;
  t.needsUpdate = true;
}

export function resetLabels() {
  if (textureMode !== 'auto') return;
  for (const name of Object.keys(ATLAS)) {
    setLabelDetail(name, false);
    delete built[name + '@' + FINE];
  }
}
