import * as THREE from 'three';
// core, light, mid, ink; then ink width (share of the shape's height) and how much inner detail shows, then how far it dims in the dark (things that do not glow)
const P = {
  ember:  ['#fff8cf', '#ffc62b', '#ff4f12', '#6d0d1c', 0.17, 0.55],
  flame:  ['#fffbe0', '#ffd83a', '#ff8412', '#a3200f', 0.13, 0.5],
  smoke:  ['#d8c8cf', '#a28f9f', '#6d5a72', '#2a1b38', 0.16, 1.1, 0.95],
  frost:  ['#ffffff', '#a8f0ff', '#27a4f2', '#0f2f74', 0.17, 0.6, 0.12],
  snow:   ['#ffffff', '#eafaff', '#a5d8f5', '#3a78b4', 0.2, 0.8, 0.3],
  strike: ['#ffffff', '#ffd9ee', '#ff2f92', '#43083a', 0.2, 0.7],
  dust:   ['#fff4e0', '#ecd3aa', '#c09664', '#573a26', 0.2, 1.0, 0.9],
  ward:   ['#ffffff', '#dcc4ff', '#8450ff', '#29106e', 0.18, 0.6],
  thorn:  ['#efffa8', '#93dc3f', '#23923c', '#0c3423', 0.2, 0.7, 0.5],
  heal:   ['#fffff0', '#c6ff6b', '#1fcf83', '#07524a', 0.17, 0.6],
  gold:   ['#fffde6', '#ffe06a', '#f59c12', '#6e3206', 0.18, 0.6],
  will:   ['#ffffff', '#d59aff', '#5f2df0', '#130842', 0.22, 0.8],
  cyan:   ['#ffffff', '#8bfaff', '#14b4e6', '#082a62', 0.2, 0.6],
  goo:    ['#f4fff6', '#83f7d3', '#12b8a4', '#073f4c', 0.18, 0.6],
  petal:  ['#ffffff', '#ffd0e4', '#ff6aa6', '#7d174c', 0.18, 0.7, 0.35],
  rock:   ['#efe2d0', '#b5a398', '#77666a', '#2b2130', 0.2, 0.8, 0.9],
  bark:   ['#cfe07a', '#7da244', '#4c5f2c', '#1d2616', 0.2, 0.8, 0.7],
};
export const PAL = {}; export const PAL_NAMES = Object.keys(P);
export const PAL_COLORS = [], PAL_META = [];
const c = new THREE.Color();
PAL_NAMES.forEach((k, i) => {
  PAL[k] = i; const p = P[k];
  for (let j = 0; j < 4; j++) { c.set(p[j]); PAL_COLORS.push(new THREE.Vector3(c.r, c.g, c.b)); }
  PAL_META.push(new THREE.Vector4(p[4], p[5], p[6] || 0, 0));
});
export const paletteColor = (name, j = 2) => PAL_COLORS[PAL[name] * 4 + j];
