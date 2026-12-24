// The shapes of the realistic set (js/spells/toolreal.js), untouched. The magical world uses toolforms.js.
// Each part names a colour slot, the tier it first appears at and the tier it is outgrown at.
import * as THREE from 'three';
import { withHull } from '../fx/geo.js';
export const SLOT = { shaft: 0, metal: 1, trim: 2, glow: 3, soft: 4 };
const { PI, sin, cos, abs, max, min } = Math, V = new THREE.Vector3(), V2 = (x, y) => new THREE.Vector2(x, y);

const rod = (pts, seg = 10) => new THREE.LatheGeometry((pts[0][1] > pts[pts.length - 1][1] ? [...pts].reverse() : pts).map(([r, y]) => V2(max(r, 1e-4), y)), seg);
const at = (g, x = 0, y = 0, z = 0) => g.translate(x, y, z);
const warp = (g, f) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i); f(V); p.setXYZ(i, V.x, V.y, V.z); } return g; };
// outline in (z, y), thickness along x; thin(z, y) scales the thickness so edges come out sharp
function plate(draw, thick, { bevel = 0.005, thin = null, seg = 7 } = {}) {
  const s = new THREE.Shape(); draw(s);
  const g = new THREE.ExtrudeGeometry(s, { depth: max(0.0005, thick - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: seg });
  g.translate(0, 0, -(thick - bevel * 2) / 2); g.rotateY(-PI / 2); if (thin) warp(g, v => { v.x *= thin(v.z, v.y); }); g.deleteAttribute('uv'); return g;
}
const poly = (...p) => s => { p.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); };
const ring = (r, t, seg = 18, side = 6) => new THREE.TorusGeometry(r, t, side, seg);
const gem = (r, s = 1) => new THREE.OctahedronGeometry(r, 0).scale(1, s, 1);
const curve = (pts, r, seg = 14, side = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, side);
const collar = (r, y, h = 0.016) => at(rod([[r * 0.8, -h], [r * 1.25, -h * 0.7], [r * 1.42, 0], [r * 1.25, h * 0.7], [r * 0.8, h]], 12), 0, y);
const grip = (a, b, r) => { const p = []; const n = 9; for (let i = 0; i <= n; i++) p.push([r * (i % 2 ? 1.17 : 1.0), a + (b - a) * i / n]); return rod([[0, a], ...p, [0, b]], 9); };
const shaft = (a, b, r, sway = 0) => { const n = 14, p = [[0, a]]; for (let i = 0; i <= n; i++) { const k = i / n; p.push([r * (1.18 - 0.3 * sin(k * PI) + (i === 0 ? 0.15 : 0)), a + (b - a) * k]); } p.push([0, b]); return warp(rod(p, 9), v => { v.z += sway * sin((v.y - a) / (b - a) * PI); }); };
const shardsAround = (n, r, y, size, tilt = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI, g = gem(size, 2.1); g.rotateX(tilt); return at(g, cos(a) * r, y + 0.02 * sin(a * 3), sin(a) * r); });
const wing = (s, y, z, k) => plate(q => { const c = (a, b, x, w) => q.quadraticCurveTo(a * k, b * k, x * k, w * k); q.moveTo(0, -0.012 * k); c(0.05, -0.012, 0.092, 0.03); c(0.066, 0.03, 0.058, 0.034); c(0.10, 0.05, 0.132, 0.098); c(0.09, 0.075, 0.074, 0.074); c(0.12, 0.12, 0.142, 0.19); c(0.085, 0.13, 0.04, 0.085); c(0.012, 0.06, 0, 0.045); }, 0.016, { bevel: 0.004, seg: 4 }).rotateY(s < 0 ? PI : 0).translate(0, y, z);
const rune = (z, y, s, x) => plate(poly([0, -s], [s * 0.35, -s * 0.2], [s * 0.1, 0], [s * 0.45, s * 0.45], [0, s], [-s * 0.2, s * 0.1], [-s * 0.05, -s * 0.15], [-s * 0.4, -s * 0.5]), 0.004, { bevel: 0 }).translate(x, y, z);
const both = f => [f(1), f(-1)];

const edge = (z0, z1) => (z) => 1 - 0.86 * min(1, max(0, (z - z0) / (z1 - z0)));
const FORMS = {
  axe: () => {
    const Y = 0.4, blade = (k) => plate(s => { s.moveTo(-0.028, Y - 0.05); s.lineTo(0.03, Y - 0.045); s.bezierCurveTo(0.07, Y - 0.05, 0.10, Y - 0.10, 0.125 * k, Y - 0.145 * k); s.bezierCurveTo(0.185 * k, Y - 0.06, 0.185 * k, Y + 0.05, 0.13 * k, Y + 0.13 * k); s.bezierCurveTo(0.10, Y + 0.08, 0.07, Y + 0.05, 0.03, Y + 0.045); s.lineTo(-0.028, Y + 0.05); s.closePath(); }, 0.046, { bevel: 0.007, thin: edge(0.03, 0.165 * k), seg: 9 });
    return { core: [0, Y + 0.004, -0.0, 0.017], parts: [
      ['shaft', shaft(-0.13, 0.47, 0.0165, 0.012)], ['soft', grip(-0.1, 0.09, 0.0225), 1], ['metal', blade(1)],
      ['trim', plate(s => { s.moveTo(0.035, Y - 0.02); s.lineTo(0.105, Y - 0.075); s.bezierCurveTo(0.13, Y - 0.03, 0.13, Y + 0.03, 0.107, Y + 0.068); s.lineTo(0.035, Y + 0.02); s.closePath(); }, 0.041, { bevel: 0.004, thin: z => 1 - 0.6 * min(1, max(0, (z - 0.03) / 0.13)), seg: 6 }), 2],
      ['trim', collar(0.018, Y - 0.066), 2], ['trim', collar(0.018, Y + 0.062), 2], ['trim', at(rod([[0, -0.02], [0.022, -0.014], [0.026, 0], [0.018, 0.014], [0, 0.018]], 10), 0, -0.135), 2],
      ['metal', plate(s => { s.moveTo(-0.02, Y - 0.03); s.bezierCurveTo(-0.06, Y - 0.02, -0.09, Y + 0.0, -0.12, Y - 0.04); s.bezierCurveTo(-0.10, Y + 0.02, -0.06, Y + 0.035, -0.02, Y + 0.03); }, 0.03, { bevel: 0.005 }), 2],
      ...both(k => ['glow', rune(0.08, Y - 0.002, 0.036, 0.0165 * k), 3]), ...both(k => ['trim', curve([[0, 0.47, 0], [0.02 * k, 0.51, 0.01], [0.045 * k, 0.52, -0.01], [0.04 * k, 0.49, -0.02]], 0.006, 10, 5), 3]),
      ['glow', at(gem(0.02, 1.6), 0, 0.5, 0), 3],
      ['metal', blade(1.16).scale(0.62, 1, 1).translate(0, 0.0, 0.012), 4], ['trim', wing(-1, Y - 0.03, -0.035, 0.95), 4], ...shardsAround(4, 0.075, 0.53, 0.011).map(g => ['glow', g, 4]),
    ] };
  },
  pick: () => {
    const Y = 0.41, tine = (k) => { const g = curve([[0, Y + 0.012, 0], [0, Y + 0.018, k * 0.08], [0, Y - 0.002, k * 0.16], [0, Y - 0.05, k * 0.235]], 0.02, 12, 7); return warp(g, v => { const u = min(1, abs(v.z) / 0.235), c = Y + 0.016 - 0.066 * u ** 2.3, q = (1 - u ** 1.6 * 0.93); v.x *= q * 1.05; v.y = c + (v.y - c) * q * 1.25; }); };
    return { core: [0, Y + 0.014, 0, 0.02], parts: [
      ['shaft', shaft(-0.13, 0.45, 0.0165, -0.008)], ['soft', grip(-0.1, 0.09, 0.0225), 1], ['metal', tine(1)], ['metal', tine(-1)], ['metal', at(new THREE.BoxGeometry(0.052, 0.07, 0.07, 1, 1, 1), 0, Y + 0.008)],
      ['trim', collar(0.019, Y - 0.05), 2], ['trim', at(new THREE.BoxGeometry(0.06, 0.03, 0.05), 0, Y + 0.01), 2], ['trim', at(rod([[0, -0.02], [0.022, -0.014], [0.026, 0], [0.018, 0.014], [0, 0.018]], 10), 0, -0.135), 2],
      ...both(k => ['trim', at(ring(0.0225, 0.005, 14, 5), 0, Y + 0.012, k * 0.085), 2]), ...both(k => ['glow', rune(k * 0.05, Y + 0.012, 0.022, 0.031), 3]), ...both(k => ['glow', rune(k * 0.05, Y + 0.012, 0.022, -0.031), 3]),
      ['trim', at(rod([[0, 0], [0.02, 0.004], [0.012, 0.03], [0.017, 0.04], [0, 0.075]], 8), 0, 0.45), 3], ...both(k => ['trim', wing(k, Y + 0.02, k * 0.04, 0.8), 4]), ...both(k => ['glow', at(gem(0.013, 2.6).rotateX(k * 1.05), 0, Y - 0.03, k * 0.265), 4]), ...shardsAround(4, 0.07, 0.55, 0.01).map(g => ['glow', g, 4]),
    ] };
  },
  hammer: () => {
    const Y = 0.36, head = (r, a, b) => rod([[0, a], [r * 0.86, a], [r, a + 0.012], [r, a + 0.045], [r * 0.8, a + 0.058], [r * 0.8, b - 0.058], [r, b - 0.045], [r, b - 0.012], [r * 0.86, b], [0, b]], 10).rotateX(PI / 2).translate(0, Y, 0);
    return { core: [0, Y + 0.055, 0, 0.02], parts: [
      ['shaft', shaft(-0.13, 0.4, 0.0175)], ['soft', grip(-0.1, 0.09, 0.0235), 1], ['metal', head(0.056, -0.1, 0.1)], ['trim', collar(0.021, Y - 0.062), 2], ...both(k => ['trim', at(ring(0.0575, 0.007, 16, 5), 0, Y, k * 0.072), 2]),
      ['trim', at(rod([[0, -0.022], [0.024, -0.014], [0.03, 0], [0.02, 0.016], [0, 0.018]], 10), 0, -0.135), 2], ...both(k => ['glow', rune(0, Y, 0.026, 0.047 * k), 3]), ...both(k => ['glow', at(rod([[0, 0], [0.032, 0], [0.026, 0.006], [0, 0.006]], 6).rotateX(k * PI / 2), 0, Y, k * 0.099), 3]),
      ['trim', at(rod([[0, 0], [0.024, 0.0], [0.03, 0.012], [0.016, 0.03], [0, 0.034]], 8), 0, Y + 0.045), 3],
      ...both(k => ['metal', head(0.07, -0.022, 0.022).translate(0, 0, k * 0.12), 4]), ...both(k => ['trim', wing(k, Y + 0.045, k * 0.05, 0.75), 4]), ...shardsAround(5, 0.1, Y + 0.13, 0.011).map(g => ['glow', g, 4]),
    ] };
  },
  sword: () => {
    const blade = (w, l, x, y0 = 0.09) => plate(s => { s.moveTo(-w * 0.8, y0); s.lineTo(-w, y0 + 0.06); s.bezierCurveTo(-w * 0.82, y0 + l * 0.4, -w * 0.95, y0 + l * 0.6, -w * 0.8, y0 + l * 0.85); s.lineTo(0, y0 + l); s.lineTo(w * 0.8, y0 + l * 0.85); s.bezierCurveTo(w * 0.95, y0 + l * 0.6, w * 0.82, y0 + l * 0.4, w, y0 + 0.06); s.lineTo(w * 0.8, y0); s.closePath(); }, x, { bevel: 0.004, thin: z => 1.1 - 0.95 * min(1, abs(z) / w), seg: 5 });
    return { core: [0, 0.078, 0, 0.019], parts: [
      ['shaft', shaft(-0.1, 0.07, 0.0155)], ['soft', grip(-0.085, 0.055, 0.02), 1], ['metal', blade(0.032, 0.68, 0.022)], ['trim', plate(poly([-0.1, 0.07], [-0.085, 0.055], [0.085, 0.055], [0.1, 0.07], [0.085, 0.085], [-0.085, 0.085]), 0.03, { bevel: 0.006 })],
      ['metal', at(rod([[0, -0.02], [0.02, -0.014], [0.026, 0], [0.018, 0.014], [0, 0.018]], 10), 0, -0.112)], ['trim', plate(poly([-0.007, 0.1], [0.007, 0.1], [0.005, 0.6], [0, 0.63], [-0.005, 0.6]), 0.0265, { bevel: 0.002 }), 2], ...both(k => ['trim', curve([[0, 0.07, k * 0.09], [0, 0.085, k * 0.115], [0, 0.12, k * 0.12], [0, 0.13, k * 0.1]], 0.008, 10, 6), 2]),
      ...[0.17, 0.27, 0.37, 0.47].flatMap((y, i) => both(k => ['glow', rune(0, y, 0.02 - i * 0.002, 0.0135 * k), 3])), ['glow', at(gem(0.019, 1.3), 0, -0.14, 0), 3],
      ...both(k => ['metal', plate(s => { s.moveTo(k * 0.026, 0.1); s.bezierCurveTo(k * 0.07, 0.12, k * 0.075, 0.2, k * 0.05, 0.27); s.bezierCurveTo(k * 0.056, 0.2, k * 0.045, 0.16, k * 0.026, 0.155); s.closePath(); }, 0.014, { bevel: 0.003 }), 4]), ...both(k => ['trim', wing(k, 0.075, k * 0.075, 0.78), 4]), ...both(k => ['glow', at(gem(0.012, 2.6), 0, 0.5, k * 0.062), 4]), ...both(k => ['glow', at(gem(0.009, 2.4), 0, 0.62, k * 0.048), 4]), ['glow', at(gem(0.013, 2.4), 0, 0.82, 0), 4],
    ] };
  },
  shield: () => {
    const face = (k, d, z, thick) => {
      const g = warp(new THREE.BoxGeometry(2, 1, thick + d * 2, 10, 12, 1), v => { const t = v.y + 0.5, u = abs(v.x), w = 0.222 * k * (1 - (1 - t) ** 2.1) ** 0.72, top = (0.3 - 0.045 * sin(PI * min(1, u * 0.8))) * k, edge = max(u, 1 - t < 0.01 ? 1 : 0, t < 0.01 ? 1 : 0); v.x *= w; v.y = -0.32 * k + (top + 0.32 * k) * t; v.z = v.z * (edge > 0.99 ? 0.45 : 1) + z + thick / 2; });
      bulge(g); g.computeVertexNormals(); g.type = 'LatheGeometry'; return g;
    };
    const bulge = g => warp(g, v => { v.z += 0.055 - 1.0 * v.x * v.x - 0.28 * v.y * v.y; });
    const bar = (w, h, x, y, z) => bulge(new THREE.BoxGeometry(w, h, 0.018, w > 0.1 ? 6 : 1, h > 0.1 ? 7 : 1, 1).translate(x, y, z)); const spokes = [];
    for (let i = 0; i < 5; i++) { const a = PI / 2 + (i - 2) * 0.62, q = new THREE.Shape(); q.moveTo(0, 0); q.lineTo(0.014, 0.05); q.lineTo(0, 0.1); q.lineTo(-0.014, 0.05); const g = new THREE.ExtrudeGeometry(q, { depth: 0.012, bevelEnabled: false }); g.deleteAttribute('uv'); spokes.push(g.rotateZ(a - PI / 2).translate(cos(a) * 0.29, sin(a) * 0.29 - 0.01, 0.0)); }
    return { flat: true, core: [0, 0.01, 0.115, 0.034], parts: [
      ['shaft', curve([[0, -0.075, 0.02], [0, -0.06, -0.01], [0, 0, -0.018], [0, 0.06, -0.01], [0, 0.075, 0.02]], 0.012, 12, 7)], ['shaft', face(1, 0.01, 0.018, 0.012)], ['metal', face(0.88, 0.012, 0.03, 0.012), 1],
      ['trim', bar(0.03, 0.5, 0, -0.015, 0.05), 2], ['trim', bar(0.36, 0.028, 0, 0.06, 0.05), 2], ['metal', at(rod([[0, 0], [0.075, 0], [0.066, 0.016], [0.03, 0.03], [0, 0.034]], 14).rotateX(PI / 2), 0, 0.01, 0.085)],
      ['trim', at(ring(0.076, 0.008, 20, 6), 0, 0.01, 0.09), 2], ...[[0.1, 0.14], [-0.1, 0.14], [0.085, -0.07], [-0.085, -0.07]].map(([x, y]) => ['glow', at(gem(0.024, 1.4).scale(1, 1, 0.5), x, y, 0.055 + 0.074 - x * x - 0.28 * y * y - 0.01), 3]), ...both(k => ['trim', bulge(curve([[k * 0.05, 0.2, 0.05], [k * 0.1, 0.225, 0.052], [k * 0.15, 0.19, 0.05], [k * 0.12, 0.17, 0.05]], 0.006, 10, 5)), 3]),
      ...spokes.map(g => ['trim', g, 4]), ...both(k => ['trim', wing(k, 0.0, 0, 1.0).rotateY(PI / 2).translate(k * 0.2, 0.05, 0.02), 4]), ['glow', at(gem(0.016, 2.6), 0, -0.37, 0.03), 4], ['glow', at(gem(0.016, 2.2), 0, 0.43, 0.01), 4],
    ] };
  },
  rod: () => {
    const L = 1.35, line = curve([[0, L - 0.005, 0.12], [0, L - 0.25, 0.26], [0, L - 0.5, 0.3], [0, L - 0.72, 0.29]], 0.0022, 12, 4);
    const pole = warp(rod([[0, 0.12], [0.0115, 0.12], [0.0095, 0.45], [0.0075, 0.8], [0.0055, 1.1], [0.0038, L], [0, L]], 8), () => {}); const G = new THREE.CylinderGeometry(0.0055, 0.0095, L - 0.12, 7, 9).translate(0, (L + 0.12) / 2, 0);
    const bend = g => warp(g, v => { const k = max(0, (v.y - 0.3) / (L - 0.3)); v.z += 0.12 * k * k; }); pole.dispose();
    return { core: [0, L - 0.735, 0.29, 0.02], flowScale: 1, parts: [
      ['shaft', shaft(-0.22, 0.13, 0.0165)], ['soft', grip(-0.09, 0.09, 0.021), 1], ['shaft', bend(G)], ['soft', line], ['metal', at(rod([[0, -0.012], [0.03, -0.012], [0.034, -0.006], [0.02, 0], [0.034, 0.006], [0.03, 0.012], [0, 0.012]], 12).rotateZ(PI / 2), 0, 0.15, 0.042)], ['metal', curve([[0.012, 0.15, 0.042], [0.032, 0.15, 0.042], [0.034, 0.128, 0.05], [0.05, 0.124, 0.052]], 0.0045, 8, 5)],
      ...[0.35, 0.6, 0.85, 1.1, 1.33].map(y => ['trim', bend(at(ring(0.0125 - y * 0.004, 0.0024, 12, 4).rotateY(PI / 2), 0, y, 0.013)), 1]), ['metal', curve([[0, L - 0.75, 0.29], [0, L - 0.79, 0.288], [0, L - 0.815, 0.302], [0, L - 0.795, 0.318]], 0.003, 10, 4)],
      ['trim', collar(0.017, 0.115), 2], ['trim', at(rod([[0, -0.02], [0.02, -0.014], [0.025, 0], [0.018, 0.014], [0, 0.018]], 10), 0, -0.225), 2], ['trim', bend(at(collar(0.009, 0), 0, 0.5)), 2], ['trim', bend(at(collar(0.007, 0), 0, 0.95)), 2], ...both(k => ['glow', at(gem(0.014, 1.2), 0.015 * k, 0.15, 0.042), 3]), ...both(k => ['trim', curve([[0.012 * k, 0.17, 0], [0.032 * k, 0.21, 0.0], [0.026 * k, 0.25, 0], [0.01 * k, 0.235, 0]], 0.005, 10, 5), 3]),
      ...both(k => ['soft', plate(s => { s.moveTo(0, 0); s.bezierCurveTo(k * 0.03, 0.02, k * 0.055, 0.0, k * 0.065, -0.03); s.bezierCurveTo(k * 0.04, -0.02, k * 0.02, -0.02, 0, -0.012); }, 0.005, { bevel: 0.001 }).translate(0, L - 0.735, 0.29), 3]), ...[0.4, 0.55, 0.72, 0.9].map((y, i) => ['glow', bend(at(gem(0.011, 2.2), 0.03 * (i % 2 ? 1 : -1), y, 0)), 4]), ['trim', bend(wing(1, 0.2, 0.012, 0.6)), 4], ['trim', bend(wing(-1, 0.2, -0.012, 0.6)), 4],
    ] };
  },
  lantern: () => {
    const Y = -0.17, bars = Array.from({ length: 6 }, (_, i) => { const a = i / 6 * 2 * PI; return curve([[cos(a) * 0.05, Y - 0.075, sin(a) * 0.05], [cos(a) * 0.072, Y - 0.02, sin(a) * 0.072], [cos(a) * 0.066, Y + 0.04, sin(a) * 0.066], [cos(a) * 0.04, Y + 0.078, sin(a) * 0.04]], 0.0055, 8, 5); });
    return { core: [0, Y - 0.005, 0, 0.04], glowCore: true, parts: [
      ['shaft', new THREE.TorusGeometry(0.045, 0.011, 7, 18, PI).translate(0, -0.032, 0)], ['shaft', at(rod([[0, -0.012], [0.014, -0.01], [0.014, 0.01], [0, 0.012]], 8).rotateZ(PI / 2), 0, 0.012)], ['metal', at(rod([[0, -0.012], [0.052, -0.012], [0.058, -0.002], [0.05, 0.008], [0.044, 0.014], [0, 0.014]], 12), 0, Y - 0.085)], ['metal', at(rod([[0, 0], [0.062, 0], [0.066, 0.008], [0.044, 0.026], [0.024, 0.038], [0.02, 0.056], [0, 0.062]], 12), 0, Y + 0.074)],
      ...bars.map((g, i) => ['metal', g, i % 2 ? 1 : 0]), ...both(k => ['shaft', curve([[k * 0.045, -0.032, 0], [k * 0.046, -0.06, 0], [k * 0.05, -0.085, 0], [k * 0.045, -0.095, 0]], 0.006, 6, 5)]), ['trim', at(ring(0.067, 0.006, 18, 5).rotateX(PI / 2), 0, Y + 0.078), 2], ['trim', at(ring(0.058, 0.006, 18, 5).rotateX(PI / 2), 0, Y - 0.086), 2], ['trim', at(rod([[0, 0], [0.02, -0.008], [0.012, -0.03], [0.004, -0.046], [0, -0.05]], 8), 0, Y - 0.095), 2],
      ...Array.from({ length: 6 }, (_, i) => { const a = (i + 0.5) / 6 * 2 * PI; return ['trim', at(gem(0.011, 1.8), cos(a) * 0.066, Y + 0.098, sin(a) * 0.066), 3]; }), ...both(k => ['trim', curve([[k * 0.05, Y + 0.085, 0], [k * 0.085, Y + 0.1, 0], [k * 0.095, Y + 0.075, 0], [k * 0.08, Y + 0.068, 0]], 0.0055, 10, 5), 3]), ...shardsAround(6, 0.115, Y, 0.012).map(g => ['glow', g, 4]), ...both(k => ['trim', wing(k, Y + 0.02, 0, 0.8).rotateY(PI / 2).translate(k * 0.07, 0, 0), 4]),
    ] };
  },
  broom: () => {
    const Y = -0.62, tuft = (n, r, len, y, w) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI, k = r * (0.6 + 0.4 * ((i * 7) % 5) / 4); return curve([[cos(a) * 0.012, y, sin(a) * 0.012], [cos(a) * k * 0.7, y - len * 0.35, sin(a) * k * 0.55], [cos(a) * k * 1.05, y - len * 0.7, sin(a) * k * 0.7], [cos(a) * k * 1.0, y - len * (0.94 + 0.09 * (i % 3)), sin(a) * k * 0.62]], w, 5, 5); });
    return { core: [0, 0.685, 0, 0.018], down: true, parts: [
      ['shaft', shaft(Y + 0.02, 0.66, 0.0145, 0.012)], ['soft', grip(-0.09, 0.09, 0.0215), 1], ['soft', at(rod([[0, 0.06], [0.026, 0.05], [0.05, -0.02], [0.082, -0.13], [0.09, -0.2], [0.05, -0.23], [0, -0.21]], 12).scale(1, 1, 0.6), 0, Y)], ...tuft(13, 0.09, 0.3, Y + 0.02, 0.0085).map(g => ['soft', g]), ['trim', at(ring(0.032, 0.0075, 14, 5).rotateX(PI / 2).scale(1, 1, 0.75), 0, Y + 0.028)], ['trim', at(ring(0.048, 0.0075, 14, 5).rotateX(PI / 2).scale(1, 1, 0.68), 0, Y - 0.018), 1], ['trim', collar(0.016, Y + 0.085), 2],
      ['trim', at(rod([[0, 0], [0.018, -0.012], [0.024, 0.004], [0.014, 0.02], [0, 0.024]], 10), 0, 0.655), 2], ...both(k => ['trim', curve([[k * 0.01, Y + 0.1, 0], [k * 0.05, Y + 0.13, 0], [k * 0.055, Y + 0.17, 0], [k * 0.03, Y + 0.165, 0]], 0.006, 10, 5), 3]), ...[0.18, 0.28, 0.38, 0.48].map((y, i) => ['glow', at(gem(0.012, 1.7).scale(1, 1, 0.8), 0, y, 0.016), 3]), ...both(k => ['trim', wing(k, Y + 0.05, 0, 1.0).rotateY(PI / 2).translate(k * 0.03, 0, 0), 4]), ...shardsAround(5, 0.11, Y + 0.12, 0.012).map(g => ['glow', g, 4]), ['metal', at(new THREE.TorusGeometry(0.032, 0.006, 5, 16, PI * 1.45).rotateZ(-0.55 * PI), 0, 0.73, 0), 4],
    ] };
  },
  key: () => {
    const Y = 0.3; return { core: [0, -0.115, 0, 0.022], parts: [
      ['metal', shaft(-0.05, Y + 0.02, 0.0135)], ['metal', at(ring(0.052, 0.0125, 20, 7).rotateY(PI / 2), 0, -0.115)], ['metal', plate(poly([0.004, Y], [0.075, Y], [0.075, Y - 0.026], [0.055, Y - 0.026], [0.055, Y - 0.044], [0.078, Y - 0.044], [0.078, Y - 0.075], [0.004, Y - 0.075]), 0.02, { bevel: 0.003 })], ['trim', collar(0.0145, 0.035), 1], ['trim', collar(0.0145, -0.045), 1], ['trim', collar(0.014, Y - 0.1), 2],
      ...[0, 1, 2].map(i => { const a = PI + (i - 1) * 1.15; return ['trim', at(ring(0.022, 0.0075, 12, 5).rotateY(PI / 2), 0, -0.115 + cos(a) * 0.075, sin(a) * 0.075), 2]; }), ['trim', at(rod([[0, 0], [0.014, 0.002], [0.017, 0.012], [0.007, 0.024], [0, 0.034]], 8), 0, Y + 0.015), 2], ...both(k => ['glow', rune(0.04, Y - 0.013, 0.012, 0.0115 * k), 3]), ...both(k => ['glow', at(gem(0.009, 2), 0.0135 * k, 0.12, 0), 3]), ...both(k => ['trim', curve([[0, 0.05, k * 0.012], [0, 0.075, k * 0.04], [0, 0.11, k * 0.042], [0, 0.1, k * 0.022]], 0.005, 10, 5), 3]),
      ['metal', plate(poly([-0.004, Y], [-0.055, Y], [-0.055, Y - 0.02], [-0.035, Y - 0.03], [-0.05, Y - 0.05], [-0.004, Y - 0.06]), 0.018, { bevel: 0.003 }), 4], ...both(k => ['trim', wing(k, -0.06, k * 0.03, 0.7), 4]), ...shardsAround(4, 0.05, Y + 0.07, 0.009).map(g => ['glow', g, 4]),
    ] };
  },
  lump: () => ({ core: [0, 0, 0, 0.052], parts: [] }),
};
export const FORM_NAMES = Object.keys(FORMS);

const cache = {};
export function formGeometry(name) {
  if (cache[name]) return cache[name];
  const f = FORMS[name](), A = { position: [], normal: [], aHull: [], aInfo: [], aRoot: [], aSoft: [] }, I = []; let reach = 0.05, lo = 0, hi = 0;
  const ROUND = ['TubeGeometry', 'LatheGeometry', 'TorusGeometry'];
  const pieces = f.parts.map(([slot, g, tier = 0]) => ({ g: withHull(g, { flat: !ROUND.includes(g.type) }), slot: SLOT[slot], tier }));
  const c = new THREE.IcosahedronGeometry(1, 4); c.deleteAttribute('uv'); c.setAttribute('normal', c.attributes.position.clone()); const cn = c.attributes.position.count, cg = new THREE.BufferGeometry();
  cg.setAttribute('position', c.attributes.position); cg.setAttribute('normal', c.attributes.normal); cg.setIndex(Array.from({ length: cn }, (_, i) => i)); pieces.push({ g: withHull(cg, { flat: false }), slot: 3, tier: 0, core: true });
  for (const p of pieces) if (!p.core && p.tier < 4) { const q = p.g.attributes.position; for (let i = 0; i < q.count; i++) { V.fromBufferAttribute(q, i); reach = max(reach, abs(V.y) + 0.9 * Math.hypot(V.x, V.z)); lo = min(lo, V.y); hi = max(hi, V.y); } }
  for (const p of pieces) {
    const g = p.g, q = g.attributes.position, o = A.position.length / 3; g.computeBoundingBox(); const m = g.boundingBox.getCenter(new THREE.Vector3());
    for (let i = 0; i < q.count; i++) {
      V.fromBufferAttribute(q, i); const n = g.attributes.normal;
      if (p.core) { A.position.push(V.x * f.core[3], V.y * f.core[3] , V.z * f.core[3]); A.aRoot.push(0, 0, 0); } else { A.position.push(V.x, V.y, V.z); A.aRoot.push(m.x, m.y, m.z); }
      A.normal.push(n.getX(i), n.getY(i), n.getZ(i)); A.aHull.push(g.attributes.aHull.getX(i)); const h = i % (q.count / 2) + q.count / 2; A.aSoft.push(n.getX(h), n.getY(h), n.getZ(h));
      const flow = p.core ? 1 : min(1, (abs(V.y) + 0.9 * Math.hypot(V.x, V.z)) / reach); A.aInfo.push(p.slot, p.tier, flow, p.core ? 1 : 0);
    }
    for (const i of g.index.array) I.push(i + o);
  }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(A.position, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(A.normal, 3)); out.setAttribute('aHull', new THREE.Float32BufferAttribute(A.aHull, 1)); out.setAttribute('aInfo', new THREE.Float32BufferAttribute(A.aInfo, 4)); out.setAttribute('aRoot', new THREE.Float32BufferAttribute(A.aRoot, 3)); out.setAttribute('aSoft', new THREE.Float32BufferAttribute(A.aSoft, 3)); out.setIndex(I);
  out.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, (lo + hi) / 2, 0), reach + 0.4);
  return cache[name] = { geo: out, core: f.core, tip: f.down ? lo : hi, reach, tris: I.length / 3 };
}
