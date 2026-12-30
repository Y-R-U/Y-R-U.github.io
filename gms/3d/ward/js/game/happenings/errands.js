// What is to be seen and done on the two visits one makes of one's own accord: a slipper with somebody in it at the station (slipper.js), an egg that is late in the garden of the unit (egg.js). One mesh each, colours in the vertices.
import * as THREE from 'three';
import { rbox, box, lathe, cyl, tube, ball, spline } from '../../props/geo.js';
import { join, borrow, night } from './shapes.js';
const { sin, cos, PI } = Math, WOOL = '#8a3d3d', FLEECE = '#e9dfc8', arc = (r0, r1, a0, a1, y, n = 9) => spline(Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / (n - 1); return [sin(a) * r0, y(a), cos(a) * r1]; }), 22);
export function kit(scene) {
  const mats = { real: borrow(scene, 'solid'), night: night() }, extra = [mats.night], keep = o => { extra.push(o); return o; };
  const mesh = (l, m, name) => { const o = new THREE.Mesh(keep(join(l)), m); o.name = name; o.visible = false; o.castShadow = false; for (const k of ['dynamic', 'noOcclude', 'noMerge']) o.userData[k] = true; return o; };
  const card = (w, h, px, draw) => { const c = document.createElement('canvas'); [c.width, c.height] = px; draw(c.getContext('2d'), ...px); const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = keep(new THREE.MeshBasicMaterial({ map: t, color: '#b4afa4', side: THREE.DoubleSide })); m.name = 'errand-card'; const o = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, h)), m); o.name = 'errand-card'; return o; };
  return {
    mats, card,
    // toe towards +z, open at the back
    slipper(dark = false) {
      const l = [[ball(0.060, 0.012, 0.155, 14), '#4a3326', [0, 0.012, 0]], [ball(0.058, 0.010, 0.150, 14), WOOL, [0, 0.024, 0]], [ball(0.062, 0.062, 0.096, 14), WOOL, [0, 0.032, 0.052]], [tube(arc(0.052, 0.140, 0.62 * PI, 1.38 * PI, a => 0.044 + 0.012 * Math.abs(cos(a))), 0.017, { radial: 8 }), WOOL], [tube(arc(0.049, 0.139, 0.56 * PI, 1.44 * PI, a => 0.066 + 0.010 * Math.abs(cos(a))), 0.0125, { radial: 8 }), FLEECE], [tube(spline([[-0.054, 0.060, -0.018], [-0.036, 0.086, 0.002], [0, 0.097, 0.012], [0.036, 0.086, 0.002], [0.054, 0.060, -0.018]], 18), 0.0135, { radial: 8 }), FLEECE]];
      for (const z of [0.045, 0.085, 0.118]) l.push([tube(arc(0.0635 * Math.sqrt(1 - ((z - 0.052) / 0.097) ** 2), 0, 0, 1, () => 0, 2).map((_, i, a) => { const t = -1 + 2 * i / (a.length - 1), r = Math.sqrt(1 - ((z - 0.052) / 0.097) ** 2); return [sin(t * 1.45) * 0.0625 * r, 0.032 + cos(t * 1.45) * 0.0625 * r, z]; }), 0.0022, { radial: 4 }), '#d9b25a']);
      if (!dark) return mesh(l, mats.real, 'slipper');
      // over there somebody has put in a door, a step and a chimney
      l.push([rbox(0.036, 0.052, 0.008, 0.004), '#4d6f8c', [0, 0.040, 0.146], [-0.16, 0, 0]], [ball(0.0035, 0.0035, 0.0035, 6), '#f0c860', [0.011, 0.038, 0.153]], [rbox(0.050, 0.008, 0.022, 0.003), '#8a8478', [0, 0.004, 0.166]], [cyl(0.010, 0.045, 0.002, 8), '#7a5240', [-0.026, 0.080, 0.036]], [cyl(0.013, 0.008, 0.002, 8), '#5c3c30', [-0.026, 0.122, 0.036]], [rbox(0.026, 0.020, 0.004, 0.002), '#d9cba0', [0.050, 0.016, 0.158], [0, 0.3, 0]], [cyl(0.002, 0.016, 0, 5), '#6b4a30', [0.050, 0, 0.157]]); return mesh(l, mats.night, 'slipper-night');
    },
    // who has moved in: asleep with his head in, or out and about. toe towards +z like the slipper
    lodger() {
      const S = '#6b5a34', D = '#4c4026', K = '#8b8a56', l = [[ball(0.050, 0.036, 0.060, 14), S, [0, 0.030, 0]], [ball(0.054, 0.012, 0.064, 14), '#a08c56', [0, 0.018, 0]], [ball(0.017, 0.015, 0.024, 10), K, [0, 0.030, 0.076], [0.1, 0, 0]], [cyl(0.004, 0.022, 0, 5), K, [0, 0.014, -0.058], [-1.9, 0, 0]]];
      for (const [x, z] of [[0, 0], [0, 0.034], [0, -0.034], [0.029, 0.018], [-0.029, 0.018], [0.029, -0.018], [-0.029, -0.018]]) { const y = 0.030 + 0.036 * Math.sqrt(Math.max(0, 1 - (x / 0.050) ** 2 - (z / 0.060) ** 2)); l.push([ball(0.0125, 0.0045, 0.0125, 6), D, [x * 1.02, y, z * 1.02], [z * 14, 0, -x * 16]]); }
      for (const [x, z] of [[0.042, 0.042], [-0.042, 0.042], [0.040, -0.042], [-0.040, -0.042]]) l.push([ball(0.014, 0.010, 0.017, 8), K, [x, 0.010, z], [0, x > 0 ? 0.7 : -0.7, 0]]); for (const s of [-1, 1]) l.push([ball(0.0026, 0.0026, 0.0026, 5), '#15110a', [s * 0.0125, 0.034, 0.088]]);
      return mesh(l, mats.real, 'lodger');
    },
    // what shines out of it: two windows and the crack under the door
    windows() { const m = keep(new THREE.MeshBasicMaterial({ color: '#ffd27a', toneMapped: false })); m.name = 'slipper-light'; const o = mesh([[box(0.004, 0.020, 0.024), '#fff', [0.0585, 0.052, 0.060], [0, 0, 0.36]], [box(0.004, 0.020, 0.024), '#fff', [-0.0585, 0.052, 0.060], [0, 0, -0.36]], [box(0.013, 0.012, 0.004), '#fff', [0.027, 0.062, 0.132], [-0.5, 0.35, 0]], [box(0.030, 0.0035, 0.004), '#fff', [0, 0.0135, 0.154]]], m, 'slipper-light'); return o; },
    // a pot with straw in it. with: what lies on top: egg, chick, or nothing but the shell
    pot(what) {
      const l = [[lathe([[0, 0], [0.070, 0], [0.095, 0.130], [0.104, 0.130], [0.106, 0.156], [0.096, 0.156], [0.090, 0.135], [0, 0.128]], 18), '#b4673f']], S = ['#d9b95c', '#c9a548', '#e3ca7a'];
      for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.030 + 0.040 * ((i * 7) % 5) / 5; const b = a + 1.6 + (i % 4) * 0.25, d = 0.032; l.push([cyl(0.0024, 0.064, 0, 4), S[i % 3], [sin(a) * r + cos(b) * d, 0.143 + 0.009 * (i % 3), cos(a) * r - sin(b) * d], [0, b, PI / 2 - 0.12]]); }
      if (what === 'egg') l.push([ball(0.026, 0.026, 0.034, 12), '#d8ab80', [0, 0.166, 0], [0.35, 0.6, 0]]);
      if (what === 'chick') { const Y = '#f2cf4e'; for (const [x, z, r] of [[-0.046, 0.030, 0.4], [0.050, -0.030, 2.2]]) l.push([lathe([[0.004, 0], [0.018, 0.006], [0.025, 0.022], [0.026, 0.030], [0.024, 0.030], [0.016, 0.010], [0.002, 0.003]], 9), '#e3bd94', [x, 0.150, z], [0.5, r, 0.3]]); l.push([ball(0.032, 0.029, 0.036, 12), Y, [0, 0.180, -0.004]], [ball(0.022, 0.021, 0.021, 12), Y, [0, 0.216, 0.018]], [lathe([[0.0065, 0], [0.004, 0.006], [0, 0.013]], 6), '#e08a3a', [0, 0.213, 0.037], [PI / 2, 0, 0]]); for (const s of [-1, 1]) l.push([ball(0.0036, 0.0036, 0.0030, 6), '#17120c', [s * 0.0135, 0.221, 0.0335]], [ball(0.008, 0.017, 0.024, 8), '#e8bf3a', [s * 0.030, 0.182, -0.008]]); }
      return mesh(l, mats.real, 'pot-' + what);
    },
    // over there: the same pot, and an egg nobody could lose. glow: 0..1, crack: 0..1
    egg() {
      const P = mesh([[lathe([[0, 0], [0.070, 0], [0.095, 0.130], [0.104, 0.130], [0.106, 0.156], [0.096, 0.156], [0.090, 0.135], [0, 0.128]], 18), '#8f5a44'], ...Array.from({ length: 18 }, (_, i) => [ball(0.030, 0.012, 0.060, 6), i % 2 ? '#5f8a4a' : '#7d9c55', [sin(i * 2.4) * 0.080, 0.150 + 0.008 * (i % 3), cos(i * 2.4) * 0.080], [0.3, i * 2.4, 0.1]])], mats.night, 'egg-nest');
      const m = keep(new THREE.ShaderMaterial({ name: 'egg-light', uniforms: { glow: { value: 0.3 }, crack: { value: 0 }, dim: { value: 1 } }, vertexShader: 'varying vec3 vP, vN, vE; void main() { vP = position; vec4 w = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vE = normalize(-w.xyz); gl_Position = projectionMatrix * w; }',
        fragmentShader: 'uniform float glow, crack, dim; varying vec3 vP, vN, vE; float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } void main() { float f = max(0.0, dot(vN, vE)), a = atan(vP.x, vP.z), y = vP.y * 34.0; vec2 c = floor(vec2(a * 4.0, y * 1.6)); float spot = step(0.80, h(c)) * smoothstep(0.5, 0.2, length(fract(vec2(a * 4.0, y * 1.6)) - 0.5)); vec3 shell = mix(vec3(0.20, 0.23, 0.27), vec3(0.11, 0.12, 0.17), spot) * (0.55 + 0.45 * vN.y); float zig = abs(y - 1.0 - 0.9 * abs(fract(a * 1.6) * 2.0 - 1.0) - 0.4 * abs(fract(a * 3.7) * 2.0 - 1.0)), line = smoothstep(0.16, 0.03, zig) * step(0.001, crack) * smoothstep(1.0 - crack, 1.05 - crack, abs(sin(a * 0.5 + 0.4)) + 0.05); vec3 inner = vec3(1.0, 0.62, 0.25) * (0.15 + 0.85 * f * f) * glow; gl_FragColor = vec4(shell * dim + inner * (1.0 - 0.55 * spot) + vec3(1.0, 0.82, 0.5) * line * (0.6 + glow), 1.0);\n#include <colorspace_fragment>\n }' })), e = new THREE.Mesh(keep(new THREE.SphereGeometry(0.1, 26, 20)), m); e.name = 'egg-light'; { const p = e.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 - 0.16 * Math.max(0, y / 0.1); p.setXYZ(i, p.getX(i) * k, y * 1.28, p.getZ(i) * k); } e.geometry.computeVertexNormals(); }
      e.position.y = 0.255; e.userData.dynamic = e.userData.noOcclude = true; P.add(e); return { o: P, e, u: m.uniforms };
    },
    dispose() { extra.forEach(o => o.dispose()); },
  };
}
