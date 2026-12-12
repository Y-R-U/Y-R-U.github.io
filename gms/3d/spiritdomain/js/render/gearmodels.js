import { Voxels, emis } from './model.js';

// Voxel looks for gear, the Sanctum's people and props. Pure builders: they return { vox, pivot } and never touch three,
// so the UI can paint item icons from the very same voxels (js/ui/itemart.js).
// Weapons: grip at the pivot, blade along +y (like the starter sword). Helms and chests fit over the hero's hood and torso.
const mix = (a, b, t) => { const p = (h, i) => parseInt(h.slice(i, i + 2), 16); return [0, 2, 4].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, '0')).join(''); };
export const ramp = ([m, s, g = 'ffffff']) => ({ l: mix(m, 'ffffff', 0.4), b: m, s, d: mix(s, '0c0618', 0.45), g });
const STEEL = ['b8c8e0', '5c6c90', 'f4fcff'], WOOD = ['9c6c44', '5c3c2c', 'd8a870'], LEATHER = ['8c5c3c', '4c3028', 'c89068'], GOLD = ['f0b848', 'a86c30', 'fff0a8'];
export const DEFAULT_PAL = {
  sword: STEEL, sabre: STEEL, bone: ['ece4d0', '9c8c70', 'ffffff'], broad: STEEL, great: STEEL, cleaver: ['a8b4c8', '4c5470', 'e8f0ff'], dagger: STEEL, kris: ['c8c0a0', '6c6448', 'fff8d8'],
  spear: STEEL, halberd: STEEL, trident: ['a8c0c8', '4c6c78', 'e8fcff'], mallet: WOOD, maul: ['8c8ca0', '44445c', 'd8d8f0'], scythe: STEEL, sickle: STEEL, staff: WOOD, lantern: WOOD, crook: WOOD,
  cap: LEATHER, iron: ['9ca8bc', '4c5468', 'e0e8f8'], horn: ['8c94a8', '44485c', 'f0e8d0'], crown: GOLD, mask: ['f4f0e8', 'a89cb0', 'ffffff'], visor: ['a8b0c0', '50586c', 'eef4ff'], antler: ['c8a878', '6c5034', 'f0e0b0'],
  jerkin: LEATHER, mail: ['a0a8b8', '50586c', 'e0e8f8'], plate: ['c8d4e8', '5c6c8c', 'ffffff'], robe: ['6c4c8c', '342450', 'ffe9a0'], brig: ['5c3c3c', '2c1c20', 'd8b070'], ward: ['2c3050', '161828', '8ce8ff'], apron: ['8c5c3c', '4c3028', 'e0b080'],
};
const V = (w, h, d) => new Voxels(w, h, d);
function grip(v, x, y0, y1, z, p) { for (let y = y0; y < y1; y++) v.set(x, y, z, y % 2 ? p.s : p.d); }
// A straight blade from y0 to y1, `half` voxels either side of centre x, with a lit edge and a dark one.
function blade(v, cx, half, y0, y1, z, p, tip = 2) {
  for (let y = y0; y < y1; y++) { const t = y >= y1 - tip ? Math.max(0, half - (y - (y1 - tip)) - 1) : half; for (let x = cx - t; x <= cx + t; x++) v.set(x, y, z, x < cx ? p.l : x === cx && t ? p.b : x > cx ? p.s : p.l); }
  v.set(cx, y1, z, p.l);
}
export const WEAPON = {
  sword(p, a) { const v = V(7, 26, 3); grip(v, 3, 0, 5, 1, a); v.box(1, 5, 0, 5, 1, 3, p.s).box(2, 5, 1, 3, 1, 1, p.l); blade(v, 3, 1, 6, 24, 1, p); return { vox: v, pivot: [3, 2, 1] }; },
  sabre(p, a) { const v = V(9, 26, 3); grip(v, 3, 0, 5, 1, a); v.box(1, 5, 1, 5, 1, 1, p.s); for (let y = 6; y < 25; y++) { const off = Math.round(((y - 6) / 19) ** 2 * 3); v.set(3 + off, y, 1, p.l); v.set(4 + off, y, 1, y > 22 ? p.l : p.s); } v.set(1, 4, 1, p.s).set(1, 3, 1, p.s); return { vox: v, pivot: [3, 2, 1] }; },
  bone(p, a) { const v = V(7, 26, 3); grip(v, 3, 0, 5, 1, a); v.box(1, 5, 0, 5, 2, 3, p.s); for (let y = 7; y < 24; y++) { const k = (y % 4 === 0) ? 2 : 1; for (let x = 3 - k; x <= 3 + k; x++) v.set(x, y, 1, x < 3 ? p.l : x > 3 ? p.s : p.b); } v.set(3, 24, 1, p.l); v.set(2, 12, 1, p.d).set(4, 18, 1, p.d); return { vox: v, pivot: [3, 2, 1] }; },
  broad(p, a) { const v = V(9, 26, 3); grip(v, 4, 0, 5, 1, a); v.box(0, 5, 0, 9, 1, 3, p.s).box(1, 5, 1, 7, 1, 1, p.l); blade(v, 4, 2, 6, 24, 1, p, 3); for (let y = 8; y < 20; y++) v.set(4, y, 1, p.d); v.set(4, 6, 1, p.g); return { vox: v, pivot: [4, 2, 1] }; },
  great(p, a) { const v = V(11, 36, 3); grip(v, 5, 0, 8, 1, a); v.box(0, 8, 0, 11, 2, 3, p.s).box(1, 8, 1, 9, 1, 1, p.l); blade(v, 5, 2, 10, 34, 1, p, 3); for (let y = 12; y < 28; y++) v.set(5, y, 1, p.d); v.set(5, 0, 1, p.g); return { vox: v, pivot: [5, 3, 1] }; },
  cleaver(p, a) { const v = V(11, 30, 3); grip(v, 3, 0, 8, 1, a); v.box(2, 8, 0, 3, 1, 3, p.s); for (let y = 9; y < 29; y++) for (let x = 2; x < 10; x++) v.set(x, y, 1, x === 9 ? p.l : y > 26 ? p.l : x < 4 ? p.d : (x + y) % 7 ? p.b : p.s); v.set(4, 26, 1, p.d).set(5, 26, 1, p.d); return { vox: v, pivot: [3, 3, 1] }; },
  dagger(p, a) { const v = V(5, 16, 3); grip(v, 2, 0, 4, 1, a); v.box(0, 4, 1, 5, 1, 1, p.s); blade(v, 2, 1, 5, 15, 1, p); return { vox: v, pivot: [2, 2, 1] }; },
  kris(p, a) { const v = V(7, 18, 3); grip(v, 3, 0, 4, 1, a); v.box(1, 4, 1, 5, 1, 1, p.g); for (let y = 5; y < 17; y++) { const o = Math.round(Math.sin(y * 0.9)); v.set(3 + o, y, 1, p.l); v.set(4 + o, y, 1, p.s); } return { vox: v, pivot: [3, 2, 1] }; },
  spear(p, a) { const v = V(7, 42, 3); grip(v, 3, 0, 34, 1, a); for (let y = 0; y < 34; y += 6) v.set(3, y, 1, a.b); v.box(2, 33, 1, 3, 1, 1, p.s); blade(v, 3, 1, 34, 41, 1, p, 3); return { vox: v, pivot: [3, 8, 1] }; },
  halberd(p, a) { const v = V(11, 42, 3); grip(v, 4, 0, 36, 1, a); for (let y = 28; y < 36; y++) for (let x = 5; x < 10; x++) if (x - 5 < 4 - Math.abs(y - 32) * 0.5 + 1) v.set(x, y, 1, x === 9 || x - 5 >= 4 - Math.abs(y - 32) * 0.5 ? p.l : p.b); v.box(1, 31, 1, 3, 2, 1, p.s); blade(v, 4, 0, 36, 41, 1, p, 2); return { vox: v, pivot: [4, 8, 1] }; },
  trident(p, a) { const v = V(9, 40, 3); grip(v, 4, 0, 32, 1, a); v.box(1, 32, 1, 7, 1, 1, p.s); for (const x of [1, 4, 7]) for (let y = 33; y < (x === 4 ? 39 : 37); y++) v.set(x, y, 1, y > 35 ? p.l : p.b); return { vox: v, pivot: [4, 8, 1] }; },
  mallet(p, a) { const v = V(11, 26, 7); grip(v, 5, 0, 19, 3, a); v.box(1, 19, 1, 9, 6, 5, p.b).box(1, 24, 1, 9, 1, 5, p.l).box(1, 19, 1, 1, 6, 5, p.l).box(9, 19, 1, 1, 6, 5, p.s); v.box(0, 20, 2, 11, 4, 3, p.s); return { vox: v, pivot: [5, 3, 3] }; },
  maul(p, a) { const v = V(13, 30, 9); grip(v, 6, 0, 21, 4, a); v.box(1, 21, 1, 11, 8, 7, p.b).box(1, 28, 1, 11, 1, 7, p.l).box(1, 21, 1, 1, 8, 7, p.l).box(11, 21, 1, 1, 8, 7, p.d); for (const x of [3, 6, 9]) v.set(x, 25, 8, p.g); v.box(0, 23, 3, 13, 4, 3, p.s); return { vox: v, pivot: [6, 3, 4] }; },
  scythe(p, a) { const v = V(17, 38, 3); grip(v, 3, 0, 36, 1, a); for (let i = 0; i < 14; i++) { const x = 4 + i, y = 35 - Math.round((i / 13) ** 1.6 * 9); v.set(x, y, 1, p.l); v.set(x, y - 1, 1, i < 11 ? p.b : p.l); if (i < 8) v.set(x, y - 2, 1, p.s); } v.box(2, 35, 1, 3, 2, 1, a.l); return { vox: v, pivot: [3, 8, 1] }; },
  sickle(p, a) { const v = V(13, 30, 3); grip(v, 3, 0, 22, 1, a); for (let t = 0; t < 22; t++) { const ang = t / 21 * 3.3, x = Math.round(7 + Math.cos(ang) * 5), y = Math.round(23 + Math.sin(ang) * 5); v.set(x, y, 1, t > 18 ? p.l : t % 2 ? p.b : p.l); } return { vox: v, pivot: [3, 4, 1] }; },
  staff(p, a) { const v = V(7, 38, 5); grip(v, 3, 0, 33, 2, a); v.box(2, 32, 1, 3, 1, 3, p.s); v.ball(3.5, 35, 2.5, 2.2, 2.6, 2.2, emis(p.g), 2.5); return { vox: v, pivot: [3, 6, 2] }; },
  lantern(p, a) { const v = V(9, 38, 7); grip(v, 4, 0, 30, 3, a); v.box(2, 29, 2, 5, 1, 3, p.s); v.box(2, 30, 2, 5, 6, 3, p.d); v.box(3, 31, 2, 3, 4, 3, emis(p.g)); v.box(2, 36, 2, 5, 1, 3, p.s); v.box(4, 37, 3, 1, 1, 1, p.l); return { vox: v, pivot: [4, 6, 3] }; },
  crook(p, a) { const v = V(11, 38, 3); grip(v, 3, 0, 32, 1, a); for (let t = 0; t < 14; t++) { const ang = Math.PI - t / 13 * 3.6, x = Math.round(6 + Math.cos(ang) * 3), y = Math.round(33 + Math.sin(ang) * 3); v.set(x, y, 1, a.b); v.set(x, y + 1, 1, a.l); } v.set(8, 31, 1, emis(p.g)); return { vox: v, pivot: [3, 6, 1] }; },
};
const GRIP = ramp(LEATHER);

// Helms sit over the hood (hero.hair). Head origin is (13, 4, 13) in these grids; the hood's dome is centred near (13, 13, 12.6).
const hv = () => V(26, 30, 26), HP = [13, 4, 13];
const dome = (v, p, y0, rx = 10.8, ry = 10.4, rz = 10.6) => v.ball(13, 13, 12.6, rx, ry, rz, (x, y, z, n) => (y < y0 ? undefined : n > 0.6 ? p.l : x < 11 ? p.b : x > 17 ? p.s : p.b), 2.4);
const hollow = (v, r = 9.6) => { for (let y = 0; y < 30; y++) for (let z = 0; z < 26; z++) for (let x = 0; x < 26; x++) if (((x - 13) / r) ** 2 + ((y - 13) / r) ** 2 + ((z - 12.6) / r) ** 2 < 1) v.set(x, y, z, null); };
export const HELM = {
  cap(p) { const v = hv(); dome(v, p, 15); hollow(v); for (let x = 0; x < 26; x++) for (let z = 0; z < 26; z++) if (v.get(x, 15, z) >= 0) v.set(x, 15, z, p.d); v.set(13, 24, 12, p.l); return { vox: v, pivot: HP }; },
  iron(p) { const v = hv(); dome(v, p, 13); hollow(v); for (let x = 0; x < 26; x++) for (let z = 0; z < 26; z++) if (v.get(x, 13, z) >= 0) v.set(x, 13, z, p.s); for (let y = 8; y < 16; y++) v.set(13, y, 23, y < 10 ? p.s : p.l); for (const [x, z] of [[4, 12], [22, 12], [13, 3]]) v.set(x, 15, z, p.g); for (let y = 14; y < 24; y++) for (let z = 0; z < 26; z++) if (v.get(13, y, z) >= 0) { v.set(13, y, z, p.l); } return { vox: v, pivot: HP }; },
  horn(p) { const v = hv(); dome(v, p, 13); hollow(v); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const x = 13 + s * (10 + Math.round(i * 0.5)), y = 17 + i, z = 12 - Math.round(i * 0.4); v.set(x, y, z, i > 6 ? p.g : mix(p.g, p.s, 0.5)); v.set(x - s, y, z, i > 6 ? p.g : mix(p.g, p.s, 0.3)); } return { vox: v, pivot: HP }; },
  crown(p) { const v = hv(); for (let a = 0; a < 64; a++) { const t = a / 64 * 6.283, x = Math.round(13 + Math.cos(t) * 10), z = Math.round(12.6 + Math.sin(t) * 10); v.set(x, 19, z, p.b); v.set(x, 20, z, p.s); if (a % 8 === 0) { v.set(x, 21, z, p.l); v.set(x, 22, z, p.l); } } for (const [x, z] of [[13, 23], [5, 18], [21, 18]]) v.set(x, 20, z, emis(p.g)); return { vox: v, pivot: HP }; },
  mask(p) { const v = hv(); for (let y = 5; y < 16; y++) for (let x = 6; x < 21; x++) { const ex = ((x - 13.5) / 7.5) ** 2 + ((y - 10) / 6) ** 2; if (ex < 1) v.set(x, y, 23 - Math.round(ex * 2), (y === 11 && (x === 9 || x === 10 || x === 16 || x === 17)) ? '1a1028' : y < 7 ? p.s : x < 10 ? p.l : p.b); } v.set(13, 7, 23, p.s).set(13, 8, 23, p.s); return { vox: v, pivot: HP }; },
  visor(p) { const v = hv(); v.ball(13, 13, 12.6, 11.2, 12, 11, (x, y, z, n) => (y < 3 ? undefined : n > 0.7 ? p.l : x < 10 ? p.b : x > 17 ? p.s : p.b), 3.2); hollow(v, 9.8); for (let x = 6; x < 21; x++) v.set(x, 12, 23, '120a1c'); for (let y = 4; y < 12; y++) for (let x = 11; x < 16; x += 2) v.set(x, y, 23, p.d); v.box(12, 24, 10, 3, 2, 6, p.g); return { vox: v, pivot: HP }; },
  antler(p) { const v = hv(); for (let a = 0; a < 48; a++) { const t = a / 48 * 6.283; v.set(Math.round(13 + Math.cos(t) * 10), 18, Math.round(12.6 + Math.sin(t) * 10), p.s); } for (const s of [-1, 1]) { for (let i = 0; i < 10; i++) v.set(13 + s * (7 + Math.round(i * 0.4)), 19 + i, 10, p.b); for (let i = 0; i < 4; i++) { v.set(13 + s * (8 + i), 24 + i, 10, p.l); v.set(13 + s * (5 - Math.floor(i / 2)), 23 + i, 10, p.b); } v.set(13 + s * 11, 29, 10, emis(p.g)); } return { vox: v, pivot: HP }; },
};
// Chest pieces: a shell over the torso (torso origin = (9, 0, 7) here).
const cv = () => V(18, 13, 14), CP = [9, 0, 7];
const shell = (v, p, fill) => { v.ball(9, 5, 7, 6.2, 6.3, 4.9, (x, y, z, n) => fill(x, y, z, n), 3.2); for (let y = 0; y < 13; y++) for (let z = 0; z < 14; z++) for (let x = 0; x < 18; x++) if (((x - 9) / 5) ** 2 + ((y - 5) / 6) ** 2 + ((z - 7) / 3.8) ** 2 < 1) v.set(x, y, z, null); for (let x = 0; x < 18; x++) for (let z = 0; z < 14; z++) if (((x - 9) / 4) ** 2 + ((z - 7) / 3) ** 2 < 1) v.set(x, 11, z, null); };
export const CHEST = {
  jerkin(p) { const v = cv(); shell(v, p, (x, y) => (y < 2 ? p.s : x < 7 ? p.l : x > 12 ? p.s : p.b)); for (let y = 3; y < 10; y += 2) { v.set(8, y, 12, p.g); v.set(10, y, 12, p.g); } return { vox: v, pivot: CP }; },
  mail(p) { const v = cv(); shell(v, p, (x, y, z) => ((x + y + z) % 2 ? p.b : y > 8 ? p.l : p.s)); return { vox: v, pivot: CP }; },
  plate(p) { const v = cv(); shell(v, p, (x, y) => (y === 4 || y === 8 ? p.d : x < 7 ? p.l : x > 12 ? p.s : p.b)); v.set(9, 6, 12, p.g); return { vox: v, pivot: CP }; },
  robe(p) { const v = cv(); shell(v, p, (x, y) => (Math.abs(x - 9) < 1.2 && y > 2 ? p.g : x < 7 ? p.l : p.b)); for (let x = 2; x < 16; x++) for (let z = 2; z < 12; z++) if (v.get(x, 2, z) >= 0) v.set(x, 2, z, p.s); for (let x = 3; x < 15; x++) for (let z = 3; z < 12; z++) if (v.get(x, 0, z) < 0 && ((x - 9) / 6) ** 2 + ((z - 7) / 4.5) ** 2 < 1 && ((x - 9) / 5) ** 2 + ((z - 7) / 3.5) ** 2 > 1) v.set(x, 0, z, p.b); return { vox: v, pivot: CP }; },
  brig(p) { const v = cv(); shell(v, p, (x, y, z) => ((x % 3 === 0 && y % 3 === 1) ? p.g : x < 7 ? p.b : p.s)); return { vox: v, pivot: CP }; },
  ward(p) { const v = cv(); shell(v, p, (x, y) => (x < 7 ? p.b : p.s)); for (const [x, y] of [[9, 3], [9, 4], [8, 5], [10, 5], [9, 6], [9, 8], [7, 7], [11, 7]]) for (let z = 13; z > 5; z--) if (v.get(x, y, z) >= 0) { v.set(x, y, z, emis(p.g)); break; } return { vox: v, pivot: CP }; },
  apron(p) { const v = cv(); for (let y = 0; y < 11; y++) for (let x = 4; x < 14; x++) if (Math.abs(x - 9) < 3 + (10 - y) * 0.25) v.set(x, y, 12, y > 8 ? p.s : x < 7 ? p.l : p.b); v.box(4, 10, 3, 1, 1, 9, p.d).box(13, 10, 3, 1, 1, 9, p.d); v.set(9, 4, 13, p.g).set(8, 4, 13, p.g); return { vox: v, pivot: CP }; },
};
// The hood (hero.hair) and cloak recoloured and reshaped by the cloak slot. The default is Aaron's: black, a faint glint.
export function hood(pal) {
  const p = ramp(pal), HD = { l: p.l, b: p.b, s: p.s, d: p.d }, lip = mix(pal[1], 'ffffff', 0.35), lip2 = mix(pal[1], 'ffffff', 0.55), HB = { l: '40465e', b: '1e1e2a', s: '121218' };
  const r = V(26, 26, 24);
  r.ball(13, 12.6, 9.6, 10.2, 9.8, 9.8, (x, y, z, n) => (n < -0.5 ? HD.d : x < 9 && y > 12 ? HD.l : n < 0 ? HD.s : HD.b), 2.6);
  r.ball(13, 19.6, 2.4, 2.6, 2.4, 2.2, (x, y) => (y > 20 ? HD.l : HD.b), 2);
  for (let y = 0; y < 26; y++) for (let x = 0; x < 26; x++) for (let z = 0; z < 24; z++) { if (r.get(x, y, z) < 0) continue; const X = Math.abs(x - 13), inner = ((x - 13) / 8.6) ** 2 + ((y - 12.4) / 8.4) ** 2 + ((z - 10) / 8.2) ** 2 < 1; if (inner || (z > 12 && X < 7.5 - Math.max(0, y - 13) * 0.45 && y < 18.5 && y > 3) || (y < 5 && z > 7) || y < 2) r.set(x, y, z, null); }
  for (let y = 4; y < 22; y++) { const tail = y < 13, w = tail ? 1 + (y - 4) * 0.3 : 0.5; for (let x = 0; x < 26; x++) { if (Math.abs(x - 13) > w) continue; for (let z = 0; z < 12; z++) if (r.get(x, y, z) >= 0) { r.set(x, y, z, x === 13 ? HD.d : tail ? ((x + y) % 3 ? HD.l : HD.b) : HD.s); break; } } }
  for (let y = 3; y < 21; y++) for (let x = 0; x < 26; x++) for (let z = 23; z > 9; z--) { if (r.get(x, y, z) < 0) continue; const X = Math.abs(x - 13); if (X < 10 && (y > 17 || X > 6)) r.set(x, y, z, (x + y) % 5 ? lip : lip2); break; }
  for (let x = 7; x < 20; x++) { const k = [1, 2, 1, 3, 2, 1, 2, 3, 1, 2, 1, 2, 1][x - 7]; for (let i = 0; i < k; i++) for (let z = 15; z < 18; z++) r.set(x, 17 - i, z, i === 0 && x < 12 ? HB.l : (x + i) % 3 ? HB.b : HB.s); }
  return { vox: r, pivot: [13, 4, 10] };
}
const GL = [[[3, 6], [10, 11], [6, 13], [12, 3]], [[9, 4], [4, 10], [11, 7], [1, 3]], [[6, 8], [2, 13], [8, 2], [12, 11]]];
export function cloak(shape, pal, g = -1) {
  const p = ramp(pal), CK = { l: p.l, b: p.b, s: p.s, d: p.d }, c = V(16, 16, 5), glint = g >= 0 ? (shape === 'starry' ? [...GL[g], ...GL[(g + 1) % 3]] : GL[g]) : [];
  for (let y = 0; y < 16; y++) {
    const w = (shape === 'long' ? 5.6 : 5) + (15 - y) * 0.2; for (let x = 0; x < 16; x++) if (Math.abs(x - 7.5) < w) {
      if (y === 0 && x % 3 === 1) continue; if (shape === 'tattered' && y < 4 && (x * 7 + y * 3) % 5 < y % 3 + 1) continue; if (shape === 'feather' && y < 3 && (x + y) % 2) continue;
      const fold = (x + (y >> 3)) % 4; let col = y < 2 ? CK.l : fold === 0 ? CK.s : fold === 2 ? CK.l : CK.b;
      if (shape === 'mantle' && y > 11) col = (x + y) % 2 ? mix(pal[2], 'ffffff', 0.2) : pal[2]; if (shape === 'feather' && y % 3 === 0) col = CK.l;
      c.set(x, y, 2 - (fold === 0 ? 1 : 0), col); c.set(x, y, 2, y < 2 ? CK.s : fold === 0 ? CK.d : col); if (shape === 'mantle' && y > 11) c.set(x, y, 0, col);
    }
  }
  for (const [x, y] of glint) for (const [gx, gy, hex] of [[x + 1, y, shape === 'hooded' && pal[0] === '23243a' ? 'c8d4ff' : mix(pal[2], 'ffffff', 0.5)], [x + 1, y + 1, shape === 'hooded' && pal[0] === '23243a' ? '7884c0' : pal[2]]]) for (let z = 0; z < 5; z++) if (c.get(gx, gy, z) >= 0) { c.set(gx, gy, z, emis(hex)); break; }
  return { vox: c, pivot: [0, 0, 0] };
}
// Ascension rank: a ring of light floating over the head.
export function halo(color) { const v = V(22, 3, 22); for (let a = 0; a < 56; a++) { const t = a / 56 * 6.283; v.set(Math.round(11 + Math.cos(t) * 9), 1, Math.round(11 + Math.sin(t) * 9), emis(a % 7 ? color : 'ffffff')); } return { vox: v, pivot: [11, 1, 11] }; }
export { GRIP };

// ---- loot: a beam of light in the rarity colour ----
export function beam(color) { const v = V(5, 64, 5); for (let y = 0; y < 64; y++) for (let x = 0; x < 5; x++) for (let z = 0; z < 5; z++) { const e = Math.abs(x - 2) + Math.abs(z - 2); if (e > 2 - (y > 48 ? 1 : 0) || (e === 2 && (y + x) % 3)) continue; v.set(x, y, z, emis(e === 0 ? mix(color, 'ffffff', 0.6) : color)); } return { vox: v, pivot: [2, 0, 2] }; }

// ---- the Sanctum ----
const box = (v, x, y, z, w, h, d, c) => v.box(x, y, z, w, h, d, c);
export function anvil() { const v = V(20, 12, 12), I = ramp(['6c7088', '30344c', 'c8d0e8']), W = ramp(WOOD); box(v, 3, 0, 2, 14, 5, 8, W.s); box(v, 3, 4, 2, 14, 1, 8, W.b); box(v, 6, 5, 4, 8, 2, 4, I.s); box(v, 4, 7, 3, 12, 3, 6, I.b); box(v, 4, 9, 3, 12, 1, 6, I.l); box(v, 0, 8, 4, 4, 2, 4, I.b); box(v, 0, 9, 4, 4, 1, 4, I.l); box(v, 16, 8, 4, 3, 2, 4, I.s); v.set(9, 10, 5, emis('ffb060')); return { vox: v, pivot: [10, 0, 6] }; }
export function forge() { const v = V(16, 18, 12), S = ramp(['8c7c78', '4c4040', 'c8b8b0']); box(v, 0, 0, 0, 16, 10, 12, S.s); box(v, 0, 9, 0, 16, 1, 12, S.l); for (let x = 1; x < 15; x += 3) box(v, x, 1, 11, 2, 2, 1, S.d); box(v, 4, 3, 11, 8, 5, 1, '1a0c10'); box(v, 5, 3, 11, 6, 3, 1, emis('ff8c3c')); box(v, 6, 3, 11, 4, 1, 1, emis('ffe090')); box(v, 5, 10, 3, 6, 8, 6, S.b); box(v, 5, 17, 3, 6, 1, 6, S.l); return { vox: v, pivot: [8, 0, 6] }; }
export function stall() {
  const v = V(30, 28, 16), W = ramp(WOOD), A1 = 'd8504c', A2 = 'f4e6c4';
  box(v, 1, 0, 1, 2, 22, 2, W.s); box(v, 27, 0, 1, 2, 22, 2, W.s); box(v, 1, 0, 12, 2, 20, 2, W.b); box(v, 27, 0, 12, 2, 20, 2, W.b);
  box(v, 2, 0, 9, 26, 9, 6, W.b); box(v, 2, 8, 9, 26, 1, 6, W.l); for (let x = 3; x < 27; x += 4) box(v, x, 1, 15, 1, 7, 1, W.s);
  for (let x = 0; x < 30; x++) for (let k = 0; k < 6; k++) v.set(x, 22 + Math.round(k * 0.6), 15 - k * 2.4 | 0, ((x >> 2) & 1) ? A1 : A2), v.set(x, 22 + Math.round(k * 0.6), 14 - k * 2.4 | 0, ((x >> 2) & 1) ? A1 : A2);
  for (let x = 0; x < 30; x += 2) v.set(x, 21, 15, ((x >> 2) & 1) ? A1 : A2);
  const goods = [['8ce87c', '3c8c44'], ['ff8c98', '8c2c40'], ['ffe27a', 'a8743c'], ['9ce8ff', '3c74a8']]; goods.forEach(([a, b], i) => { box(v, 4 + i * 6, 9, 11, 3, 3, 2, b); box(v, 4 + i * 6, 11, 11, 3, 1, 2, a); v.set(5 + i * 6, 12, 11, emis(a)); });
  return { vox: v, pivot: [15, 0, 8] };
}
export function seerStone() { const v = V(14, 30, 14), S = ramp(['585478', '2a2440', 'c8a0ff']); box(v, 2, 0, 2, 10, 3, 10, S.s); box(v, 3, 3, 3, 8, 2, 8, S.b); for (let y = 5; y < 26; y++) { const r = 3.4 - Math.abs(y - 15) * 0.12; for (let x = 0; x < 14; x++) for (let z = 0; z < 14; z++) if (Math.abs(x - 6.5) + Math.abs(z - 6.5) < r) v.set(x, y, z, (y + x) % 5 === 0 ? emis('e0c8ff') : y > 22 ? S.l : x < 6 ? S.b : S.s); } v.set(6, 27, 6, emis('ffffff')).set(7, 28, 7, emis('e0c8ff')); return { vox: v, pivot: [7, 0, 7] }; }
export function crate(c = 'a87850') { const v = V(10, 9, 10), W = ramp([c, mix(c, '201010', 0.5), 'ffe0b0']); box(v, 0, 0, 0, 10, 9, 10, W.b); box(v, 0, 8, 0, 10, 1, 10, W.l); for (const x of [0, 9]) box(v, x, 0, 9, 1, 9, 1, W.s); box(v, 0, 4, 9, 10, 1, 1, W.s); return { vox: v, pivot: [5, 0, 5] }; }
export function brazier() { const v = V(8, 14, 8), I = ramp(['5c5c70', '2c2c3c', 'c8c8e0']); box(v, 3, 0, 3, 2, 8, 2, I.s); box(v, 1, 8, 1, 6, 2, 6, I.b); box(v, 2, 10, 2, 4, 2, 4, emis('ff9c40')); box(v, 3, 12, 3, 2, 2, 2, emis('ffe090')); return { vox: v, pivot: [4, 0, 4] }; }
// Survivors: the hero's body with someone else's head, hair and clothes.
const SKIN = [['ffdcb4', 'f4b888', 'd08468'], ['e8b48c', 'c88c64', '9c6448'], ['a87454', '8c5c40', '6c4030'], ['f4d0c0', 'e0a890', 'b8786c']];
export function survivorHead(skin, hair, style) {
  const [L, B, Sd] = SKIN[skin % 4], h = V(20, 22, 18);
  h.ball(10, 8, 9, 8, 7.6, 7, (x, y, z, n) => (n < -0.72 ? Sd : x < 6 && n > -0.2 ? L : B), 3);
  const F = (x, y, c) => { for (let z = 17; z > 7; z--) if (h.get(x, y, z) >= 0) { h.set(x, y, z, c); return; } };
  for (const x0 of [5, 12]) { F(x0, 7, '2a1c30'); F(x0 + 1, 7, '2a1c30'); F(x0, 6, 'fffaf0'); F(x0 + 1, 6, '3c2c48'); F(x0 + 1, 5, '3c2c48'); F(x0, 5, 'fffaf0'); }
  F(9, 3, Sd); F(10, 3, Sd); F(4, 4, 'f09078'); F(15, 4, 'f09078');
  const hr = ramp([hair, mix(hair, '100818', 0.5), 'ffffff']);
  h.ball(10, 11, 8.5, 8.6, 6.5, 7.8, (x, y, z) => (y < 10 && z > 11 ? undefined : y > 14 ? hr.l : x < 8 ? hr.b : hr.s), 2.4);
  if (style === 1) h.ball(10, 15, 3, 4, 4, 3, hr.b, 2);            // bun
  if (style === 2) for (let y = 2; y < 11; y++) { h.set(2, y, 6, hr.s); h.set(17, y, 6, hr.s); h.set(2, y, 7, hr.b); h.set(17, y, 7, hr.b); }   // long
  if (style === 3) for (let x = 6; x < 15; x++) h.set(x, 17, 9, hr.l);   // flat top
  return { vox: h, pivot: [10, 0, 9] };
}
export function survivorTorso(cloth, trim) {
  const t = V(14, 12, 10), c = ramp([cloth, mix(cloth, '100818', 0.45), 'ffffff']);
  t.ball(7, 4.5, 5, 5.2, 5.6, 3.9, (x, y) => (y < 2 ? c.s : x < 5 ? c.l : x > 9 ? c.s : c.b), 3.4);
  for (let x = 0; x < 14; x++) for (let z = 5; z < 10; z++) t.paint(x, 2, z, trim);
  return { vox: t, pivot: [7, 0, 5] };
}
export function survivorArm(cloth, skin) { const [, B] = SKIN[skin % 4], c = ramp([cloth, mix(cloth, '100818', 0.45), 'ffffff']), a = V(5, 9, 5); a.ball(2.5, 4.5, 2.5, 2.4, 4.6, 2.4, (x, y) => (y < 2 ? B : x < 2 ? c.l : c.b), 3); a.box(1, 0, 1, 3, 2, 3, B); return { vox: a, pivot: [2.5, 8, 2.5] }; }
export function survivorLeg(c) { const l = V(6, 8, 7); l.box(1, 3, 1, 4, 5, 4, c); l.box(1, 3, 1, 1, 5, 4, mix(c, 'ffffff', 0.25)); l.box(1, 0, 1, 4, 4, 5, '4c3028'); l.box(1, 0, 1, 4, 1, 6, '2a1c1c'); return { vox: l, pivot: [3, 7, 3] }; }
export { mix };
