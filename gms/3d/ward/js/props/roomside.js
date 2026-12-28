import { compact, rbox, box, plate, roundPoly, rect, tube, bends, spline, coil, lathe, cyl, ball, surf, quad, wrap, shade, noise, smooth, clamp, lerp, geom } from './geo.js';
import { once } from './kit.js';
import { region } from './textures.js';
import { C, castor, panel, handleBar } from './parts.js';
import { flower, book } from './bayside.js';

const { sin, cos, PI, abs, max } = Math;
const pr = n => region('print', n), brd = n => region('board', n);
const X90 = [PI / 2, 0, 0], FLAT = [-PI / 2, 0, 0];

function disc(r, R, seg = 32) {
  const p = [0, 0, 0], n = [0, 0, 1], u = [(R[0] + R[2]) / 2, (R[1] + R[3]) / 2], ix = [];
  for (let i = 0; i <= seg; i++) { const a = i / seg * 2 * PI, c = cos(a), s = sin(a); p.push(c * r, s * r, 0); n.push(0, 0, 1); u.push(u[0] + c * (R[2] - R[0]) / 2, u[1] + s * (R[3] - R[1]) / 2); if (i) ix.push(0, i, i + 1); }
  return geom(p, n, u, ix);
}
// Closed loft through superellipse rings [halfW, halfD, y, centreZ].
function basin(rings, seg = 28, pow = 3.2) {
  if (compact()) { seg = pow > 4 ? 8 : 12; if(rings.length>8) rings = rings.filter((_,i)=>i%2===0 || i===7 || i===rings.length-1); }
  const n = rings.length - 1, f = (u, w) => {
    const q = clamp(w, 0, 1) * n, i = Math.min(n - 1, Math.floor(q)), t = q - i, R = rings[i].map((a, j) => lerp(a, rings[i + 1][j], t)), a = u * 2 * PI, c = cos(a), s = sin(a), e = 2 / pow;
    return [Math.sign(c) * abs(c) ** e * R[0], R[2], R[3] - Math.sign(s) * abs(s) ** e * R[1]];
  };
  const g = surf(f, seg, n, { grid: { u: Array.from({ length: seg + 1 }, (_, i) => i / seg), v: rings.map((_, i) => i / n) } });
  if (compact() && rings[n][0] === 0) {
    // A closed lid has a single pole with an upward normal.
    for (let i=n*(seg+1); i<g.attributes.normal.count; i++) g.attributes.normal.setXYZ(i,0,1,0);
  }
  return g;
}

function sink(k) {
  k.add('plastic', panel(0.66, 1.16, 0.016, 0.02, 0.005), '#e3eae8', [0, 0.68, 0.009]);
  for (const x of [-0.29, 0.29]) for (const y of [0.16, 1.2]) k.add('steel', cyl(0.007, 0.003, 0.001, 8), C.steel, [x, y, 0.0165], X90);
  const zc = 0.255;
  k.add('gloss', shade(basin([[0.03, 0.03, 0.665, 0.2], [0.13, 0.1, 0.675, 0.2], [0.22, 0.17, 0.72, 0.235], [0.268, 0.21, 0.8, zc], [0.278, 0.222, 0.845, zc], [0.276, 0.22, 0.858, zc], [0.268, 0.212, 0.864, zc], [0.25, 0.17, 0.864, 0.28], [0.242, 0.162, 0.858, 0.28], [0.232, 0.152, 0.83, 0.28], [0.205, 0.13, 0.76, 0.275], [0.15, 0.09, 0.738, 0.27], [0.03, 0.025, 0.73, 0.265]], 32), (x, y, z, nx, ny) => y < 0.8 && ny > 0.2 ? 0.86 : 1), '#fbfcfb');
  k.add('gloss', rbox(0.548, 0.05, 0.07, 0.014, 2), '#fbfcfb', [0, 0.838, 0.05]);
  k.add('steel', lathe([[0, 0], [0.024, 0], [0.026, 0.003], [0.018, 0.005], [0.016, 0.001], [0, 0.001]], 16), C.steel, [0, 0.732, 0.265]);
  k.add('gloss', shade(rbox(0.2, 0.36, 0.17, 0.05, 3), (x, y) => 0.86 + 0.14 * smooth(0.18, -0.1, y)), '#f4f6f5', [0, 0.52, 0.1]);
  // wall mixer with elbow levers
  k.add('steel', cyl(0.024, 0.15, 0.006, 16), C.steel, [-0.075, 1.02, 0.062], [0, 0, -PI / 2]);
  for (const s of [-1, 1]) {
    k.add('steel', lathe([[0.012, 0], [0.028, 0], [0.026, 0.008], [0.014, 0.012], [0.014, 0.045]], 16), C.steel, [s * 0.052, 1.02, 0.017], X90); k.add('steel', cyl(0.021, 0.028, 0.004, 16), C.steel, [s * 0.078, 1.02, 0.062], [0, 0, -s * PI / 2]);
    k.add('steel', tube(bends([[s * 0.1, 1.02, 0.062], [s * 0.115, 1.035, 0.09], [s * 0.15, 1.04, 0.215]], 0.03, 4), t => 0.0065 + 0.002 * t, { radial: 8 }), C.steel); k.add('plastic', cyl(0.0055, 0.003, 0.001, 8), s < 0 ? C.red : C.blue, [s * 0.107, 1.02, 0.062], [0, 0, -s * PI / 2]);
  }
  k.add('steel', tube(bends([[0, 1.02, 0.07], [0, 1.09, 0.1], [0, 1.09, 0.235], [0, 1.0, 0.25]], 0.05, 6), 0.0105, { radial: 12, cap: false }), C.steel); k.add('steel', lathe([[0.006, 0], [0.012, 0], [0.012, 0.018], [0.0105, 0.02]], 12), '#b7bec0', [0, 0.99, 0.2515]);
  // mirror
  k.add('steel', plate(rect(0.48, 0.64, 0.02, 4), 0.016, 0.004), '#cfd5d6', [0, 1.62, 0.009]); k.add('mirror', plate(rect(0.462, 0.622, 0.016, 4), 0.003, 0.001, { s: 1 }), '#e9efef', [0, 1.62, 0.0172]);
  // soap and gel pumps, towel dispenser, poster
  [['soap', -0.4], ['gel', -0.55]].forEach(([n, x]) => k.at([x, 1.24, 0], null, () => {
    k.add('plastic', plate(roundPoly([[-0.055, -0.1], [0.055, -0.1], [0.06, 0.13], [-0.06, 0.13]], 0.02, 4), 0.09, 0.016, { s: 3 }), '#f6f8f7', [0, 0, 0.047]); k.add('print', quad(0.072, 0.096, pr(n)), '#fff', [0, 0.045, 0.0926]);
    k.add('plastic', rbox(0.09, 0.045, 0.03, 0.012, 2), n === 'soap' ? '#e2a3b5' : '#7ba6cb', [0, -0.068, 0.088], [-0.15, 0, 0]); k.add('plastic', cyl(0.008, 0.02, 0.002, 8), '#d6dcdc', [0, -0.117, 0.06]);
  }));
  k.at([0.5, 1.42, 0], null, () => {
    k.add('plastic', plate(roundPoly([[-0.14, -0.17], [0.14, -0.17], [0.14, 0.18], [-0.14, 0.18]], 0.03, 4), 0.11, 0.022, { s: 3 }), '#f4f6f5', [0, 0, 0.057]); k.add('plastic', plate(rect(0.05, 0.13, 0.02, 4), 0.004, 0.001), '#57707a', [0, 0.05, 0.1125]); k.add('print', quad(0.14, 0.04, pr('towels')), '#fff', [0, -0.07, 0.1126]);
    k.add('matte', rbox(0.2, 0.01, 0.05, 0.004), '#2b3336', [0, -0.168, 0.06]); k.add('linen', surf((u, w) => [(u - 0.5) * (0.17 - 0.01 * w), -0.165 - w * 0.075, 0.06 + 0.012 * sin(w * 2.5) + 0.006 * abs(u - 0.5) * 2 * w], 6, 4), '#dfe9dd');
  });
  k.add('board', quad(0.26, 0.362, brd('wash')), '#fff', [-0.475, 1.68, 0.0065]); k.add('plastic', rbox(0.272, 0.374, 0.005, 0.002), '#dfe4e4', [-0.475, 1.68, 0.003]);
}

function bins(k) {
  [[-0.2, '#e07a2f', 'binClin', '#eceeed'], [0.2, '#3a4247', 'binGen', '#eceeed']].forEach(([x, lid, lab, body]) => k.at([x, 0, 0], null, () => {
    const o = (s, w, d) => rect(w, d, 0.045, 4);
    k.add('gloss', shade(basin([[0.12, 0.1, 0.03, 0], [0.158, 0.148, 0.03, 0], [0.164, 0.154, 0.04, 0], [0.172, 0.162, 0.6, 0], [0.174, 0.164, 0.615, 0], [0.12, 0.12, 0.618, 0]], 32, 6), (X, y) => 0.82 + 0.18 * smooth(0.03, 0.25, y)), body);
    k.add('plastic', plate(rect(0.35, 0.33, 0.045, 4), 0.02, 0.008), '#cfd5d5', [0, 0.62, 0], X90);
    k.at([0, 0.633, 0], [-0.02, 0, 0], () => { k.add('plastic', compact() ? basin([[.17,.16,.004,0],[.153,.143,.039,0],[0,0,.049,0]],12,6) : surf((u, w) => { const a = u * 2 * PI, c = cos(a), s = sin(a), e = 0.33, r = Math.sin(w * PI / 2), h = cos(w * PI / 2) ** 0.7; return [Math.sign(c) * abs(c) ** e * 0.17 * r, 0.004 + 0.045 * h, -Math.sign(s) * abs(s) ** e * 0.16 * r]; }, 28, 7, { flip: true }), lid); k.add('plastic', plate(rect(0.352, 0.332, 0.045, 4), 0.014, 0.006), lid, [0, 0.004, 0], X90); k.add('plastic', rbox(0.1, 0.012, 0.02, 0.005), lid, [0, 0.004, 0.17]); });
    k.add('print', quad(0.22, 0.077, pr(lab)), '#fff', [0, 0.5, 0.1712], [0.014, 0, 0]);
    k.add('steel', tube(bends([[-0.05, 0.028, 0.13], [-0.05, 0.028, 0.2], [0.05, 0.028, 0.2], [0.05, 0.028, 0.13]], 0.012, 3), 0.006, { radial: 7 }), C.steel); k.add('matte', rbox(0.105, 0.012, 0.035, 0.005), '#2b3134', [0, 0.03, 0.2]);
    k.add('matte', plate(rect(0.31, 0.29, 0.04, 3), 0.03, 0.004), '#3b4245', [0, 0.016, 0], X90); k.add('steel', rbox(0.2, 0.02, 0.012, 0.004), C.steel, [0, 0.625, -0.168]);
  }));
}

function glovebox(k) {
  const w = 0.25, h = 0.115, d = 0.085;
  k.add('plastic', panel(0.29, 0.46, 0.01, 0.015, 0.003), '#eef1f0', [0, 1.46, 0.006]);
  ['S', 'M', 'L'].forEach((s, i) => { const y = 1.6 - i * 0.14, col = ['#4f9a63', '#2d6fa8', '#7a4f9a'][i];
    k.add('matte', rbox(w, h, d, 0.0025), '#f2f5f6', [0, y, 0.057]); k.add('print', quad(w - 0.004, h - 0.004, pr('glove' + s)), '#fff', [0, y, 0.1002]);
    for (const q of [-1, 1]) k.add('steel', tube(bends([[q * 0.131, y + 0.02, 0.01], [q * 0.131, y + 0.02, 0.105], [q * 0.131, y - 0.062, 0.105], [q * 0.131, y - 0.062, 0.01]], 0.012, 2), 0.0028, { radial: 5 }), C.steel);
    k.add('steel', tube([[-0.131, y - 0.0625, 0.105], [0.131, y - 0.0625, 0.105]], 0.0028, { radial: 5 }), C.steel); k.add('steel', tube([[-0.131, y - 0.0625, 0.04], [0.131, y - 0.0625, 0.04]], 0.0028, { radial: 5 }), C.steel);
    k.add('matte', plate(rect(0.1, 0.042, 0.021, 5), 0.0012, 0.0004, { s: 1 }), '#46555c', [-0.025, y - 0.004, 0.1007]);
    k.add('vinyl', shade(surf((u, v) => { const a = (u - 0.5), r = sin(PI * u) ** 0.5; return [-0.025 + a * (0.075 - 0.02 * v) + 0.008 * sin(v * 3 + i), y - 0.012 + r * 0.02 - v * (0.034 + 0.012 * sin(u * 14 + i)), 0.103 + sin(v * 2.2) * 0.026 + 0.005 * sin(u * 19)]; }, 14, 5, { flip: true }), (X, Y, Z) => 0.75 + (Z - 0.1) * 11), i === 2 ? '#8fa9d8' : '#6f94cf');
  });
  k.at([0, 1.1, 0], null, () => { // apron roll
    k.add('plastic', plate(rect(0.29, 0.13, 0.03, 4), 0.1, 0.014, { s: 3 }), '#f2f5f4', [0, 0, 0.052]); k.add('print', quad(0.17, 0.068, pr('apron')), '#fff', [0, 0.008, 0.1026]); k.add('matte', rbox(0.24, 0.006, 0.03, 0.002), '#2b3336', [0, -0.064, 0.05]);
    k.add('linen', shade(surf((u, v) => [(u - 0.5) * (0.21 - 0.05 * v) + 0.006 * sin(v * 6), -0.064 - v * (0.26 + 0.02 * sin(u * 9)), 0.05 + 0.012 * sin(u * 24) * (0.3 + v) + 0.01 * v], 24, 4), (x, y, z) => 0.85 + (z - 0.05) * 7), '#e6f1f6');
  });
}

function whiteboard(k) {
  const w = 1.2, h = 0.72, y = 1.52, z = 0.014;
  k.add('board', quad(w - 0.03, h - 0.03, brd('whiteboard')), '#fff', [0, y, z + 0.004]); k.add('plastic', rbox(w - 0.02, h - 0.02, 0.012, 0.002), '#e8ecec', [0, y, 0.008]);
  for (const s of [-1, 1]) { k.add('steel', rbox(w - 0.03, 0.022, 0.022, 0.005, 2), '#dfe3e4', [0, y + s * (h / 2 - 0.008), z]); k.add('steel', rbox(0.022, h - 0.03, 0.022, 0.005, 2), '#dfe3e4', [s * (w / 2 - 0.008), y, z]); for (const q of [-1, 1]) k.add('plastic', rbox(0.036, 0.036, 0.027, 0.009, 2), '#8f9b9f', [s * (w / 2 - 0.012), y + q * (h / 2 - 0.012), z]); }
  const ty = y - h / 2 - 0.012; k.add('steel', rbox(0.6, 0.006, 0.07, 0.002), '#dfe3e4', [0, ty, 0.045]); k.add('steel', rbox(0.6, 0.016, 0.005, 0.002), '#dfe3e4', [0, ty + 0.006, 0.079]);
  [['#1f5f96', -0.2, 0.05], ['#b5372c', -0.05, -0.04], ['#1d7a4c', 0.08, 0.03]].forEach(([c, x, a]) => k.at([x, ty + 0.0115, 0.05], [0, a, 0], () => { k.add('plastic', cyl(0.008, 0.085, 0.002, 10), '#f4f5f4', [-0.045, 0, 0], [0, 0, -PI / 2]); k.add('plastic', cyl(0.0088, 0.042, 0.003, 10), c, [0.04, 0, 0], [0, 0, -PI / 2]); }));
  k.add('matte', rbox(0.11, 0.018, 0.045, 0.004), '#3a4a52', [0.22, ty + 0.012, 0.045]); k.add('plastic', rbox(0.11, 0.016, 0.047, 0.006), C.teal, [0.22, ty + 0.028, 0.045]);
  [[0.3, 0.27, C.red], [0.36, 0.27, C.yellow], [0.42, 0.27, C.blue]].forEach(([x, dy, c]) => k.add('plastic', cyl(0.013, 0.009, 0.003, 14), c, [x, y + dy, z + 0.004], X90));
}

function trolley(k) {
  const w = 0.54, d = 0.42;
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) castor(k, x * 0.225, z * 0.165, { r: 0.05, w: 0.018, yaw: x * 0.6 + z * 0.9, seg: 14, hood: '#59666b', brake: z > 0 ? C.red : null });
  k.add('plastic', rbox(w + 0.02, 0.045, d + 0.02, 0.02, 2), '#7d8a8f', [0, 0.155, 0]);
  k.add('gloss', rbox(w, 0.72, d - 0.02, 0.014), '#eceeed', [0, 0.53, -0.008]);
  k.add('matte', quad(w - 0.05, 0.69), '#7b878b', [0, 0.52, d / 2 - 0.0172]);
  let y = 0.865; [[0.09, '#2f8f8b'], [0.09, '#2f8f8b'], [0.13, '#5f93b8'], [0.16, '#5f93b8'], [0.19, '#8d999e']].forEach(([h, c], i) => { y -= h / 2 + 0.002; k.add('plastic', rbox(w - 0.045, h - 0.008, 0.022, 0.008), '#f8f9f8', [0, y, d / 2 - 0.012]); k.add('plastic', rbox(w - 0.05, 0.022, 0.024, 0.008), c, [0, y + h / 2 - 0.018, d / 2 + 0.002]); k.add('print', quad(0.075, 0.021, pr('drawer')), '#fff', [-0.16, y - 0.008, d / 2 - 0.0003]); y -= h / 2 + 0.002; });
  k.add('plastic', rbox(w + 0.03, 0.03, d + 0.03, 0.014, 2), '#dfe4e4', [0, 0.905, 0]);
  k.add('steel', tube(bends([[0.27, 0.92, 0.2], [0.27, 0.975, 0.2], [0.27, 0.975, -0.2], [-0.27, 0.975, -0.2], [-0.27, 0.975, 0.2], [-0.27, 0.92, 0.2]], 0.03, 4), 0.006, { radial: 8 }), C.steel); for (const x of [-0.27, 0.27]) k.add('steel', cyl(0.005, 0.055, 0.001, 8), C.steel, [x, 0.92, -0.17]);
  k.add('steel', tube(bends([[0.27, 0.82, 0.12], [0.325, 0.82, 0.12], [0.325, 0.82, -0.12], [0.27, 0.82, -0.12]], 0.025, 4), 0.0095, { radial: 9 }), C.steel);
  // on top: sharps bin, glove box, folded cloths, kidney bowl, cuff
  const T = 0.921;
  k.at([-0.17, T, -0.08], null, () => { k.add('plastic', basin([[0.02, 0.02, 0.001, 0], [0.066, 0.052, 0.001, 0], [0.069, 0.055, 0.008, 0], [0.078, 0.063, 0.15, 0], [0.02, 0.02, 0.152, 0]], 24, 5), '#f0c22d'); k.add('plastic', plate(rect(0.166, 0.136, 0.03, 4), 0.022, 0.008), '#c8342a', [0, 0.16, 0], X90); k.add('plastic', rbox(0.07, 0.014, 0.045, 0.005), '#a82a22', [0, 0.176, 0.01]); k.add('print', quad(0.11, 0.08, pr('sharps')), '#fff', [0, 0.078, 0.0602], [0.056, 0, 0]); });
  k.add('matte', rbox(0.23, 0.075, 0.12, 0.003), '#f2f5f6', [0.1, T + 0.0375, -0.1]); k.add('print', quad(0.224, 0.071, pr('gloveM')), '#fff', [0.1, T + 0.0375, -0.0392]); k.add('matte', plate(rect(0.1, 0.03, 0.015, 4), 0.0012, 0.0004, { s: 1 }), '#46555c', [0.1, T + 0.0757, -0.1], FLAT);
  for (let i = 0; i < 4; i++) k.add('blanket', rbox(0.17 - i * 0.002, 0.018, 0.13, 0.008), i % 2 ? '#e9eeee' : '#dbe6e6', [0.13 + 0.003 * sin(i * 3), T + 0.009 + i * 0.0175, 0.085], [0, 0.03 * sin(i * 5), 0]);
  k.add('steel', lathe([[0, 0], [0.05, 0], [0.066, 0.034], [0.07, 0.035], [0.064, 0.037], [0.048, 0.004], [0, 0.003]], 20), '#cfd5d7', [-0.03, T, 0.1], null, [1.25, 1, 0.75]);
  k.add('matte', rbox(0.1, 0.035, 0.07, 0.014, 2), '#37566e', [-0.19, T + 0.018, 0.095], [0, 0.3, 0]); k.add('matte', tube(spline([[-0.15, T + 0.02, 0.1], [-0.1, T + 0.008, 0.15], [-0.13, T + 0.006, 0.03], [-0.21, T + 0.006, 0.02], [-0.24, T + 0.006, 0.09], [-0.2, T + 0.006, 0.16]], 24), 0.004, { radial: 5 }), '#2b3134');
}

function wheelchair(k) {
  const F = '#5d6f7c', S = '#2e3b45';
  const wheel = once('wcwheel', q => { // axle along x
    if (compact()) {
      q.add('matte',lathe([[.268,-.01],[.303,-.01],[.303,.01],[.268,.01],[.268,-.01]],32),'#3f4548',null,[0,0,PI/2]);
    } else {
    q.add('matte', lathe([[0.281, -0.012], [0.294, -0.013], [0.303, -0.004], [0.303, 0.004], [0.294, 0.013], [0.281, 0.012]], 32), '#3f4548', null, [0, 0, PI / 2]); q.add('steel', lathe([[0.268, 0.009], [0.268, -0.009], [0.282, -0.011], [0.282, 0.011], [0.268, 0.009]], 32), C.steel, null, [0, 0, PI / 2]);
    }
    const spokes = compact() ? 12 : 20;
    for (let i = 0; i < spokes; i++) { const a = i * 2 * PI / spokes, b = a + (i % 2 ? 0.45 : -0.45); q.add('steel', tube([[i % 4 < 2 ? 0.018 : -0.018, sin(b) * 0.026, cos(b) * 0.026], [0, sin(a) * 0.27, cos(a) * 0.27]], 0.0013, { radial: 3, cap: false }), '#dfe4e5'); }
    q.add('steel', cyl(0.028, 0.012, 0.003, 14), C.steel, [0.02, 0, 0], [0, 0, PI / 2]); q.add('steel', cyl(0.02, 0.05, 0.003, 12), C.steel, [0.025, 0, 0], [0, 0, PI / 2]); });
  const hoop = lathe(compact() ? [[.246,0],[.252,-.006],[.258,0],[.246,0]] : [[0.246, 0], [0.252, 0.006], [0.258, 0], [0.252, -0.006], [0.246, 0]].reverse(), 28, { crease: 120 });
  for (const s of [-1, 1]) {
    const X = s * 0.268, x = s * 0.215;
    for (const [m, g] of wheel) { const c = g.clone(); k.at([X, 0.303, -0.14], [0, s < 0 ? PI : 0, 0], () => { const col = c.attributes.color; k.add(m, c); const l = k.parts[m]; l[l.length - 1].setAttribute('color', col); }); }
    k.add('steel', hoop, '#dfe4e5', [X + s * 0.03, 0.303, -0.14], [0, 0, PI / 2]); for (let i = 0; i < 5; i++) { const a = i * PI / 2.5 + 0.2; k.add('steel', tube([[X + s * 0.008, 0.303 + sin(a) * 0.272, -0.14 + cos(a) * 0.272], [X + s * 0.03, 0.303 + sin(a) * 0.252, -0.14 + cos(a) * 0.252]], 0.003, { radial: 5 }), C.steel); }
    const T = (pts, R = 0.05, r = 0.0115) => k.add('gloss', tube(bends(pts, R, 4), r, { radial: 7 }), F);
    T([[x, 0.17, -0.3], [x, 0.17, 0.24], [x, 0.47, 0.24], [x, 0.485, -0.24]], 0.05); T([[x, 0.17, -0.27], [x, 0.88, -0.27], [x, 0.93, -0.3], [x, 0.93, -0.43]], 0.04); T([[x, 0.47, 0.2], [x, 0.46, 0.33], [x, 0.14, 0.43]], 0.05, 0.0105); T([[x, 0.48, 0.2], [x, 0.695, 0.17], [x, 0.7, -0.27]], 0.05, 0.0105);
    k.add('matte', tube([[x, 0.93, -0.335], [x, 0.93, -0.445]], 0.0165, { radial: 10 }), '#23282b'); k.add('matte', tube(spline([[x, 0.905, -0.37], [x, 0.86, -0.34], [x + s * 0.02, 0.6, -0.29], [x + s * 0.02, 0.45, -0.1]], 10), 0.003, { radial: 5 }), '#23282b');
    k.add('steel', tube([[x, 0.9, -0.36], [x, 0.885, -0.43]], 0.004, { radial: 6 }), C.steel); k.add('vinyl', rbox(0.05, 0.032, 0.32, 0.013, 2), S, [x, 0.722, -0.02]);
    k.add('plastic', plate(roundPoly([[-0.17, 0.5], [0.15, 0.5], [0.14, 0.68], [-0.17, 0.68]], 0.02, 3), 0.004, 0.001), '#8796a0', [x + s * 0.003, 0, -0.05], [0, -PI / 2, 0]);
    k.at([x, 0, 0.26], null, () => { castor(k, 0, 0, { r: 0.07, w: 0.02, yaw: s * 0.3 + 2.9, seg: 16, hood: '#59666b' }); k.add('gloss', cyl(0.016, 0.06, 0.003, 10), F, [0, 0.145, -0.012]); });
    k.add('plastic', plate(roundPoly([[-0.075, -0.07], [0.075, -0.07], [0.075, 0.06], [-0.075, 0.08]], 0.02, 3), 0.014, 0.005), '#3a4247', [s * 0.115, 0.115, 0.475], [PI / 2 - 0.2, 0, 0]); k.add('gloss', tube([[x, 0.145, 0.43], [x - s * 0.08, 0.118, 0.455]], 0.009, { radial: 7 }), F);
    k.add('steel', tube([[x + s * 0.02, 0.45, 0.13], [x + s * 0.045, 0.53, 0.16]], 0.005, { radial: 6 }), C.steel); k.add('matte', ball(0.011, 0.011, 0.011, 8), C.red, [x + s * 0.045, 0.535, 0.162]);
  }
  for (const s of [-1, 1]) k.add('gloss', tube([[s * 0.2, 0.19, -0.02 + s * 0.012], [-s * 0.2, 0.46, -0.02 + s * 0.012]], 0.0095, { radial: 8 }), F);
  const sling = (f, nu, nv) => surf(f, nu, nv, { uv: (u, v) => [u * 0.4, v * 0.4] });
  k.add('vinyl', rbox(0.41, 0.045, 0.42, 0.018, 3), S, [0, 0.505, -0.02]); if (!compact()) k.add('vinyl', tube([...rect(0.405, 0.415, 0.03, 3), rect(0.405, 0.415, 0.03, 3)[0]].map(p => [p[0], 0.52, p[1] - 0.02]), 0.004, { radial: 5, closed: true }), '#4b5f6d');
  for (const o of [0, 0.012]) k.add('vinyl', sling((u, v) => [(o ? -1 : 1) * (u - 0.5) * 0.42, 0.5 + v * 0.38, -0.27 - o - 0.03 * sin(PI * u)], 10, 4), S);
  k.add('vinyl', tube(spline([[-0.21, 0.88, -0.276], [-0.1, 0.88, -0.3], [0, 0.88, -0.306], [0.1, 0.88, -0.3], [0.21, 0.88, -0.276]], 10), 0.0085, { radial: 6 }), '#4b5f6d'); for (const y of [0.6, 0.74]) k.add('vinyl', tube(spline([[-0.2, y, -0.272], [-0.1, y, -0.292], [0, y, -0.2985], [0.1, y, -0.292], [0.2, y, -0.272]], 10), 0.0022, { radial: 4 }), '#4b5f6d');
}

function tv(k) {
  k.add('steel', rbox(0.3, 0.3, 0.02, 0.005), '#5d686d', [0, 3.36, 0.011]); for (const s of [-1, 1]) { k.add('plastic', rbox(0.03, 0.36, 0.02, 0.006), C.dark, [s * 0.12, 3.36, 0.055], [0.12, 0, 0]); k.add('steel', rbox(0.02, 0.03, 0.08, 0.004), C.steel, [s * 0.12, 3.46, 0.045]); }
  k.at([0, 3.36, 0.1], [0.13, 0, 0], () => {
    k.add('plastic', plate(rect(1.14, 0.665, 0.014, 4), 0.022, 0.006), '#1b2023'); k.add('plastic', plate(rect(0.7, 0.42, 0.04, 4), 0.03, 0.01), '#23282b', [0, -0.03, -0.022]);
    k.add('gloss', plate(rect(1.122, 0.645, 0.008, 3), 0.004, 0.0015), '#0c0f11', [0, 0, 0.0105]); k.add('screen', quad(1.1, 0.619, region('screen', 'tv')), '#fff', [0, 0.004, 0.0132]);
    k.add('screen', quad(0.006, 0.003, region('screen', 'green')), '#fff', [0.52, -0.3145, 0.0132]);
  });
  k.add('matte', tube(spline([[0.2, 3.2, 0.06], [0.22, 3.05, 0.03], [0.22, 2.98, 0.012]], 8), 0.004, { radial: 5 }), '#e3e6e5');
}

function clock(k) {
  const y = 2.6;
  k.add('plastic', lathe(compact() ? [[0,0],[.175,0],[.175,.038],[.15,.038]] : [[0, 0], [0.165, 0], [0.175, 0.008], [0.175, 0.028], [0.168, 0.038], [0.158, 0.038], [0.155, 0.03], [0, 0.03]], 40), '#e6e9e8', [0, y, 0.002], X90); k.add('board', disc(0.154, brd('clock'), compact() ? 20 : 40), '#fff', [0, y, 0.0328]);
  const h = (a, l, w, z, c, t = 0.03) => k.at([0, y, z], [0, 0, -a], () => k.add('plastic', compact() ? quad(w,l+t) : rbox(w, l + t, 0.0022, 0.0008), c, [0, (l - t) / 2, 0])); h((10 + 9 / 60) * PI / 6, 0.078, 0.009, 0.0355, '#1c2326'); h(9 * PI / 30, 0.12, 0.006, 0.0382, '#1c2326'); h(32 * PI / 30, 0.125, 0.0022, 0.0405, '#c8342a', 0.035);
  k.add('plastic', cyl(0.007, 0.009, 0.002, 12), '#c8342a', [0, y, 0.0335], X90);
}

function radiator(k) {
  const L = 3.2, y0 = 0.17, H = 0.56, n = 58;
  if (compact()) {
    // Vertex colours describe the ridges on the broad front panel.
    k.add('gloss', shade(surf((u,v)=>[(u-.5)*(L-.06),y0+v*H,.108],2*n,1,{grid:{}}),
      x=>.87+.13*cos((x/(L-.06)+.5)*n*2*PI)), '#f3f5f4');
  } else {
  const g = []; for (let i = 0; i <= n; i++) for (const [q, z] of [[0.0, 0], [0.18, 0], [0.3, 1], [0.7, 1], [0.82, 0]]) if (i < n || !q) g.push([(i + q) / n, z]);
  const prof = u => { u = clamp(u); let lo = 0; const N = g.length - 1; lo = Math.min(N - 1, Math.max(0, Math.floor(u * N) - 6)); while (lo < N - 1 && g[lo + 1][0] < u) lo++; const a = g[lo], b = g[lo + 1]; return lerp(a[1], b[1], (u - a[0]) / (b[0] - a[0] || 1)); };
  k.add('gloss', shade(surf((u, v) => { const e = smooth(0, 0.07, v) * smooth(1, 0.93, v); return [(u - 0.5) * (L - 0.06), y0 + v * H, 0.104 + 0.009 * prof(u) * e]; }, g.length - 1, 4, { grid: { u: g.map(a => a[0]), v: [0, 0.07, 0.5, 0.93, 1] } }), (x, y, z) => 0.8 + 0.2 * smooth(0.103, 0.111, z)), '#f3f5f4');
  }
  k.add('gloss', rbox(L - 0.03, H - 0.01, 0.012, 0.004), '#e6e9e8', [0, y0 + H / 2, 0.036]); k.add('matte', rbox(L - 0.1, H - 0.04, 0.03, 0.002), '#7b8588', [0, y0 + H / 2, 0.07]);
  for (const s of [-1, 1]) k.add('gloss', plate(rect(0.086, H + 0.02, 0.012, 3), 0.02, 0.006), '#f3f5f4', [s * (L / 2 - 0.02), y0 + H / 2, 0.073], [0, PI / 2, 0]);
  k.add('gloss', rbox(L - 0.03, 0.014, 0.082, 0.005), '#f3f5f4', [0, y0 + H + 0.004, 0.073]); for (let i = 0; i < 74; i++) k.add('matte', quad(0.03, 0.05), '#4b5558', [(i - 36.5) * 0.042, y0 + H + 0.0116, 0.073], FLAT);
  for (const x of [-1.3, 0, 1.3]) k.add('gloss', box(0.05, 0.46, 0.03), '#dfe3e2', [x, y0 + H / 2, 0.016]);
  for (const s of [-1, 1]) { k.add('steel', tube(bends([[s * (L / 2 - 0.02), y0 + 0.04, 0.07], [s * (L / 2 + 0.05), y0 + 0.04, 0.07], [s * (L / 2 + 0.05), 0.006, 0.07]], 0.014, 3), 0.0085, { radial: 8 }), '#e4e7e6'); k.add('steel', cyl(0.02, 0.004, 0.001, 12), '#e4e7e6', [s * (L / 2 + 0.05), 0, 0.07]); k.add('steel', rbox(0.03, 0.032, 0.03, 0.008, 2), C.steel, [s * (L / 2 + 0.045), y0 + 0.04, 0.07]); }
  k.add('plastic', lathe([[0, 0], [0.02, 0], [0.024, 0.008], [0.024, 0.045], [0.019, 0.062], [0, 0.066]], 16), '#fafbfa', [L / 2 + 0.05, y0 + 0.055, 0.07]);
}

function plant(k) {
  k.add('plastic', shade(lathe(compact() ? [[0,0],[.13,0],[.172,.325],[.15,.325],[.148,.28]] : [[0, 0], [0.12, 0], [0.13, 0.008], [0.165, 0.3], [0.172, 0.305], [0.172, 0.325], [0.16, 0.328], [0.152, 0.32], [0.148, 0.28], [0, 0.28]], 28), (x, y, z, nx, ny) => y < 0.29 && ny > 0.5 ? 0.6 : 0.85 + 0.15 * smooth(0, 0.12, y)), '#e4e0d6');
  k.add('matte', shade(surf((u, v) => { const a = u * 2 * PI, r = v * 0.15; return [cos(a) * r, 0.292 + 0.012 * noise(cos(a) * r * 40, sin(a) * r * 40), sin(a) * r]; }, 16, 4), (x, y, z) => 0.8 + 0.3 * noise(x * 90, z * 90)), '#4a382b');
  // A folded strip with pointed ends, instead of the rectangular surface grid.
  const blade = (L,W) => {
    const pos=[0,0,.03], idx=[], uv=[.5,0];
    for(const t of [.32,.67])for(const side of [-1,0,1]){
      pos.push(side*W*sin(PI*t)**.75,.018*abs(side)-.35*t*t*L,.03+t*L*(1-.12*t));
      uv.push(.5+side*.5,t);
    }
    pos.push(0,-.35*L,.03+.88*L); uv.push(.5,1);
    idx.push(0,2,1,0,3,2,1,2,5,1,5,4,2,3,6,2,6,5,4,5,7,5,6,7);
    const g=geom(pos,pos.map(()=>0),uv,idx);
    g.computeVertexNormals();
    return g;
  };
  const leaf = (p, az, el, L, W, c, s) => k.at(p, [0, az, 0], () => k.at([0, 0, 0], [-el, 0, 0], () => k.add('leaf', shade(compact() ? blade(L,W) : surf((u, v) => { const x = u * 2 - 1, w = W * sin(PI * clamp(v) ** 0.8) ** 0.75 * (1 + 0.05 * sin(v * 22)), b = -0.5 * v * v * L; return [x * w, 0.02 * Math.abs(x) * 1.2 * w / W + b * 0.7 + 0.006 * sin(v * 16 + s) * abs(x), 0.03 + v * L * (1 - 0.12 * v)]; }, 4, 6), (x, y, z) => 0.8 + 0.2 * smooth(0, 0.012, abs(x)) + 0.12 * noise(z * 20, s)), c)));
  [[0.02, 0.0, 1.32, 0.12], [-0.05, 0.03, 1.02, 2.4], [0.04, -0.05, 0.82, 4.3]].forEach(([x, z, h, a0], j) => {
    const top = [x * 1.6, h, z * 1.6], pts = spline([[x, 0.27, z], [x * 1.5 + 0.02, h * 0.55, z * 1.4 - 0.015], top], 8); k.add('matte', tube(pts, t => 0.012 - 0.006 * t, { radial: 6 }), '#7b6148');
    const n = [16, 11, 8][j]; for (let i = 0; i < n; i++) { const t = 0.38 + 0.62 * (i + 0.5) / n, q = pts[Math.round(t * (pts.length-1))], a = a0 + i * 2.4, up = 0.1 + 0.9 * t * t, L = (0.24 - 0.07 * t) * (0.9 + 0.2 * abs(noise(i, j))); leaf([q.x, lerp(0.27, h, t), q.z], a, up, L, L * 0.32, ['#3f7a45', '#4c8a4b', '#336b3f', '#5c9a54'][(i + j) % 4], i); }
    leaf(top, a0, 1.35, 0.13, 0.03, '#79b565', 3);
  });
}

function sidetable(k) {
  const H = 0.58;
  k.add('wood', plate(rect(0.48, 0.48, 0.05, 5), 0.024, 0.009, { s: 3 }), '#d2b088', [0, H - 0.012, 0], X90); k.add('wood', plate(rect(0.4, 0.4, 0.04, 4), 0.016, 0.005), '#c4a077', [0, 0.2, 0], X90);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.add('wood', lathe([[0, 0], [0.012, 0], [0.014, 0.004], [0.02, H - 0.024], [0, H - 0.024]], 12), '#c4a077', [x * 0.185, 0, z * 0.185]);
  k.add('wood', rbox(0.36, 0.05, 0.018, 0.004), '#c4a077', [0, H - 0.05, 0.185]); k.add('wood', rbox(0.018, 0.05, 0.36, 0.004), '#c4a077', [0.185, H - 0.05, 0]);
  const vx = -0.08, vz = -0.07; k.add('gloss', shade(lathe([[0, 0], [0.04, 0], [0.046, 0.004], [0.064, 0.06], [0.06, 0.12], [0.036, 0.17], [0.034, 0.19], [0.042, 0.205], [0.038, 0.206], [0.03, 0.19], [0.032, 0.16], [0, 0.15]], 24), (x, y) => 0.9 + 0.1 * smooth(0, 0.08, y)), '#5f9fa6', [vx, H, vz]);
  const col = ['#f3c5c9', '#f7f0df', '#e98a7c', '#f2cf6a', '#f7f0df', '#d98fb5', '#f3c5c9', '#f2cf6a', '#e98a7c']; for (let i = 0; i < 9; i++) flower(k, vx, H + 0.15, vz, 0.17 + 0.05 * abs(noise(i * 2.7, 1)) + (i % 3) * 0.028, col[i], i * 2.4, i);
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3; k.at([vx, H + 0.2, vz], [0, a, 0], () => k.add('leaf', shade(surf((u, v) => [(u * 2 - 1) * 0.013 * sin(PI * clamp(v * 0.95 + 0.05)), v * 0.12 - v * v * 0.04, v * (0.05 + 0.03 * (i % 3))], 2, 5), (x, y) => 0.7 + y * 3), i % 2 ? '#5c8f4c' : '#74a55e')); }
  book(k, 0.1, H, 0.1, 0.15, 0.21, 0.03, '#4e7a56', 'book3', 0.35); book(k, 0.105, H + 0.03, 0.1, 0.13, 0.19, 0.024, '#9c3f45', 'book2', 0.1); book(k, 0.1, H + 0.054, 0.095, 0.12, 0.18, 0.018, '#23415f', 'book1', 0.5); book(k, -0.05, 0.209, 0.03, 0.2, 0.27, 0.012, '#d9dde0', null, 0.1); book(k, -0.045, 0.221, 0.03, 0.2, 0.27, 0.008, '#7f9fb0', null, -0.08);
}

const one = (fn, colliders, interactive) => { const key = fn.name; return () => ({ baked: once(key, fn), colliders, interactive }); };
export const props = {
  sink: one(sink, [{ x: 0, z: 0.24, w: 0.58, d: 0.48 }], 'sink'),
  bins: one(bins, [{ x: 0, z: 0, w: 0.76, d: 0.38 }], 'bins'),
  glovebox: one(glovebox, []), whiteboard: one(whiteboard, [], 'whiteboard'),
  obs_trolley: one(trolley, [{ x: 0.02, z: 0, w: 0.62, d: 0.45 }], 'obs_trolley'),
  wheelchair: one(wheelchair, [{ x: 0, z: 0.05, w: 0.62, d: 1.0 }], 'wheelchair'),
  tv: one(tv, [], 'tv'), clock: one(clock, []),
  radiator: one(radiator, [{ x: 0, z: 0.06, w: 3.36, d: 0.13 }]),
  plant: one(plant, [{ x: 0, z: 0, w: 0.36, d: 0.36 }]),
  sidetable: one(sidetable, [{ x: 0, z: 0, w: 0.48, d: 0.48 }], 'sidetable'),
};
