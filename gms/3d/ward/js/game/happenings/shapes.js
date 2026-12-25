// What the lost things look like, and the box they go in. One mesh each, colours in the vertices.
import * as THREE from 'three';
import { mat } from '../../places/kit.js';
import { rbox, box, lathe, cyl, tube, ball, spline, merge, xf, plate } from '../../props/geo.js';
const { sin, cos, PI } = Math, C = new THREE.Color(), STEEL = '#aab0b3', BRASS = '#c39a45';
function join(l) { return merge(l.map(([g, color, p, r, s]) => { xf(g, p, r, s); C.set(color); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); const u = new Float32Array(n * 2), shiny = color === STEEL || color === BRASS; for (let i = 0; i < n; i++) { u[i * 2] = shiny ? 0.3 : 0.62; u[i * 2 + 1] = shiny ? 0.6 : 0; } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'uv'].includes(k)) g.deleteAttribute(k); return g; })); }
// lying down as it is found; hold: how it is carried by somebody smaller than the hero: height above their feet, how far in front, turned by, and how much bigger so that it can be seen
export const SHAPES = {
  comb: () => [[rbox(0.19, 0.012, 0.022, 0.004), '#b8743c', [0, 0.012, -0.018]], ...Array.from({ length: 17 }, (_, i) => i).filter(i => ![5, 6, 11].includes(i)).map(i => [box(0.0055, 0.007, 0.036), '#c98548', [-0.086 + i * 0.0108, 0.012, 0.010]])],
  bell: () => [[lathe([[0, 0.058], [0.026, 0.053], [0.042, 0.034], [0.046, 0.012], [0.043, 0.012]], 18), STEEL], [ball(0.008, 0.006, 0.008, 8), BRASS, [0, 0.060, 0]], [cyl(0.012, 0.014, 0.002, 8), '#3a3f42'], [rbox(0.042, 0.006, 0.012, 0.002), STEEL, [0.055, 0.022, 0.008], [0, 0.4, 0]]],
  glove: () => [[rbox(0.085, 0.030, 0.10, 0.012), '#8d7748'], ...[-0.031, -0.010, 0.011, 0.031].map((x, i) => [rbox(0.018, 0.022, 0.07 + (i % 3 ? 0.012 : 0), 0.008), '#8d7748', [x, 0, 0.082]]), [rbox(0.02, 0.022, 0.06, 0.008), '#7f6a3e', [-0.056, 0, 0.012], [0, -0.7, 0]], [rbox(0.094, 0.034, 0.045, 0.010), '#4d6b4a', [0, 0, -0.068]]].map(q => [q[0], q[1], [(q[2]?.[0] || 0), 0.016, (q[2]?.[2] || 0)], q[3]]),
  tin: () => [[cyl(0.052, 0.105, 0.004, 18), '#4d7d55'], [cyl(0.0535, 0.012, 0.003, 18), STEEL, [0, 0.098, 0]], [cyl(0.0528, 0.044, 0.001, 18), '#e6dcbc', [0, 0.032, 0]], ...[0, 1, 2].map(i => [ball(0.010, 0.010, 0.003, 7), '#5f9a4c', [sin(i * 0.42 - 0.42) * 0.0535, 0.055, cos(i * 0.42 - 0.42) * 0.0535], [0, i * 0.42 - 0.42, 0]])],
  hose: () => { const p = spline([[-0.12, 0.03, 0.03], [-0.02, 0.022, -0.07], [0.10, 0.020, -0.05], [0.13, 0.020, 0.06], [0.02, 0.022, 0.11], [-0.09, 0.045, 0.07], [-0.10, 0.05, -0.03]], 26); return [[tube(p, 0.013, { radial: 7 }), '#4c8a5a'], [lathe([[0.012, 0], [0.014, 0.03], [0.062, 0.085], [0.064, 0.092], [0.058, 0.088], [0.010, 0.03]], 16), '#d9a441', [-0.10, 0.055, -0.03], [-PI / 2 - 0.15, 0, 0.1]]]; },
  knight: () => [[lathe([[0, 0], [0.024, 0], [0.024, 0.008], [0.016, 0.018], [0.015, 0.026], [0, 0.026]], 14), '#efe6d0'], [plate([[-0.014, 0], [0.014, 0], [0.013, 0.022], [0.005, 0.034], [0.022, 0.032], [0.024, 0.042], [0.008, 0.060], [0.002, 0.066], [-0.003, 0.060], [-0.015, 0.046], [-0.018, 0.022]], 0.018, 0.004), '#efe6d0', [0, 0.024, -0.002]]],
  lid: () => [[lathe([[0, 0.030], [0.05, 0.027], [0.095, 0.014], [0.108, 0.006], [0.112, 0.006], [0.112, 0], [0.106, 0], [0.09, 0.008], [0, 0.022]], 24), STEEL], [cyl(0.006, 0.02, 0.001, 8), '#2b2b2b', [0, 0.028, 0]], [ball(0.020, 0.011, 0.020, 10), '#2b2b2b', [0, 0.052, 0]]],
};
const LIE = { knight: [PI / 2, 0, 0.4], bell: [0.35, 0, 0.2] };
export const HOLD = { comb: { y: 0.80, z: 0.38, s: 1.9, r: [0, 0, 0] }, bell: { y: 0.36, z: 0.36, s: 1.9, r: [0.3, 0, 0] }, tin: { y: 0.62, z: 0.44, s: 1.5, r: [0, 0, 0.4] }, hose: { y: 0.42, z: 0.42, s: 1.7, r: [0.2, 0, 0] }, lid: { y: 0.55, z: 0.40, s: 1.6, r: [1.2, 0, 0] } };
// for the dark: its own faint light from above and a warm one from the lantern, worked out once
const night = () => { const m = new THREE.ShaderMaterial({ name: 'lost-night', side: THREE.DoubleSide, vertexShader: 'attribute vec3 color; varying vec3 vC; void main() { vec3 n = normalize(mat3(modelMatrix) * normal); vC = color * (vec3(0.10, 0.13, 0.17) * (0.7 + 0.5 * n.y) + vec3(0.62, 0.40, 0.19) * max(0.0, 0.25 + 0.75 * n.y)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.0);\n#include <colorspace_fragment>\n }' }); return m; };
// Every place has its own copies of the paints, with its light in them: the one of this name that is already on something here, or the plain one
export function borrow(scene, name) { let m = null; scene.traverse(o => { if (!m && o.isMesh && !Array.isArray(o.material) && o.material.name === name && o.name !== 'day-off' && !o.name.startsWith('lost-')) m = o.material; }); return m || mat(name); }
export function shapes(scene) {
  const geo = {}, mats = { real: borrow(scene, 'solid'), night: night() }, extra = [];
  const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.visible = false; o.castShadow = false; for (const k of ['dynamic', 'noOcclude', 'noMerge']) o.userData[k] = true; return o; }, of = id => geo[id] ||= join(SHAPES[id]());
  return {
    mats, thing: (id, dark = false) => mesh(of(id), dark ? mats.night : mats.real, 'lost-' + id), lie: (o, id) => { const r = LIE[id] || [0, 0, 0]; o.rotation.set(r[0], 0.7 + id.length, r[2]); return id === 'knight' ? 0.024 : id === 'bell' ? 0.012 : 0; },
    // a fruit crate with a label
    crate(dark = false) {
      const W = 0.62, H = 0.26, D = 0.42, l = [], wood = ['#b08c5c', '#a07d50', '#b8966a']; for (let i = 0; i < 2; i++) for (const s of [-1, 1]) { l.push([rbox(W, 0.105, 0.014, 0.003), wood[i], [0, 0.07 + i * 0.125, s * D / 2]]); l.push([rbox(0.014, 0.105, D, 0.003), wood[2 - i], [s * W / 2, 0.07 + i * 0.125, 0]]); } for (const x of [-1, 1]) for (const z of [-1, 1]) l.push([box(0.03, H, 0.03), '#8f6e45', [x * (W / 2 - 0.02), H / 2, z * (D / 2 - 0.02)]]); for (let i = 0; i < 4; i++) l.push([rbox(0.14, 0.010, D - 0.02, 0.002), wood[i % 3], [-0.225 + i * 0.15, 0.018, 0]]);
      geo.crate ||= join(l); const o = mesh(geo.crate, dark ? mats.night : mats.real, 'lost-crate'); if (dark) return o;
      const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#efe7d2'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#2d2a26'; x.textAlign = 'center'; x.font = '700 27px "Bradley Hand","Segoe Print","Comic Sans MS",cursive'; x.fillText('LOST PROPERTY', 128, 30, 236); x.font = '600 17px "Bradley Hand","Segoe Print","Comic Sans MS",cursive'; x.fillText('ask Merv', 128, 53);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.MeshBasicMaterial({ map: t, color: '#a8a49a' }); m.name = 'lost-label'; const g = new THREE.PlaneGeometry(0.46, 0.115), p = mesh(g, m, 'lost-label'); p.visible = true; p.position.set(0, 0.135, D / 2 + 0.0085); o.add(p); extra.push(t, m, g); return o;
    },
    dispose() { for (const k in geo) geo[k].dispose(); mats.night.dispose(); extra.forEach(q => q.dispose()); },
  };
}
// where each lies in the box: x, y, z, turned
export const IN_BOX = { comb: [-0.18, 0.03, 0.10, 0.3], bell: [0.19, 0.03, 0.11, 0], tin: [-0.15, 0.03, -0.09, 0.4], hose: [0.06, 0.03, -0.03, 0.8], lid: [0.16, 0.12, -0.08, 0] };
