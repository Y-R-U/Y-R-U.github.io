import { compact, rbox, box, plate, roundPoly, rect, tube, bends, spline, coil, lathe, cyl, ball, surf, pillow, pillowSeam, quad, wrap, shade, noise, ridge, smooth, clamp, lerp, xf } from './geo.js';
import { once } from './kit.js';
import { region } from './textures.js';
import { C, castor, panel, handleBar } from './parts.js';
import { ROOM } from '../layout.js';

const { sin, cos, PI, abs, max } = Math;
const pr = n => region('print', n), scr = n => region('screen', n);
// Bays on opposite walls are rotated, not mirrored: +s (toward the door) is local -x on the west wall.
const sideOf = v => v % 2 ? -1 : 1;
const X90 = [PI / 2, 0, 0];

// ---------------- headwall ----------------
function headwall(k, v) {
  const f = sideOf(v), S = s => f * s, y = 1.42, z = 0.07;
  k.add('wood', compact() ? box(2.02,.86,.02) : panel(2.02, 0.86, 0.02, 0.03, 0.006), C.wood, [S(0.2), 0.84, 0.012]);
  for (const h of [0.52, 1.17]) k.add('steel', rbox(1.94, 0.012, 0.006, 0.002), '#d6dadb', [S(0.2), h, 0.024]);
  // trunking: body, two-piece fascia, end caps, light strip
  k.add('plastic', rbox(1.94, 0.2, 0.062, 0.012, 2), '#eef0ee', [S(0.2), y, 0.032]);
  k.add('plastic', rbox(1.9, 0.128, 0.01, 0.004), '#fafbfa', [S(0.2), y + 0.004, 0.066]);
  k.add('plastic', rbox(1.9, 0.014, 0.009, 0.004), C.teal, [S(0.2), y - 0.076, 0.065]);
  k.add('screen', quad(1.5, 0.014, scr('white')), '#fff', [S(0.2), y + 0.0852, 0.0634]);
  for (const s of [-1, 1]) k.add('plastic', rbox(0.02, 0.21, 0.07, 0.008, 2), '#c9d0d1', [S(0.2) + s * 0.975, y, 0.035]);
  const face = (n, s, w = 0.146, h = 0.086) => { k.add('plastic', compact() ? quad(w+.006,h+.006).translate(0,0,.006) : rbox(w + 0.006, h + 0.006, 0.012, 0.004), n === 'socketE' ? '#c43a2e' : '#f4f5f3', [S(s), y + 0.004, z + 0.005]); k.add('print', quad(w, h, pr(n)), '#fff', [S(s), y + 0.004, z + 0.0116]); };
  face('socket', -0.69); face('socketE', -0.52); face('data', -0.375, 0.073); face('callwall', 0.1, 0.0975); face('socket', 0.76); face('socketE', 0.93); face('data', 1.07, 0.073);
  // medical gas outlets
  [['gasO2', 0.27], ['gasAir', 0.4], ['gasVac', 0.53]].forEach(([n, s]) => {
    k.add('plastic', compact() ? quad(.104,.104).translate(0,0,.006) : panel(0.104, 0.104, 0.012, 0.012, 0.003), '#e4e8e8', [S(s), y + 0.004, z + 0.005]); k.add('print', quad(0.092, 0.092, pr(n)), '#fff', [S(s), y + 0.004, z + 0.0116]);
    if (!compact()) k.add('steel', lathe([[0.014, 0], [0.0225, 0], [0.0225, 0.012], [0.019, 0.016], [0.012, 0.016], [0.012, 0.004], [0, 0.004]], 14), '#c9cfd1', [S(s), y + 0.002, z + 0.011], X90);
  });
  // oxygen flowmeter and humidifier bottle
  k.at([S(0.27), y + 0.002, z + 0.025], null, () => {
    k.add('steel', cyl(0.011, 0.04, 0.002, 10), C.steel, [0, 0, 0], X90); k.add('gloss', rbox(0.03, 0.034, 0.03, 0.006, 2), '#f3f4f3', [0, 0, 0.034]);
    k.add('clear', cyl(0.012, 0.115, 0.004, 12), '#e6f3f6', [0, 0.018, 0.036]); if (!compact()) k.add('plastic', lathe([[0, 0], [0.004, 0], [0.004, 0.1], [0, 0.1]], 6), '#5b6b72', [0, 0.02, 0.036]);
    if (!compact()) k.add('gloss', ball(0.0052, 0.0052, 0.0052, 8), '#1c2a30', [0.0045, 0.058, 0.04]); k.add('plastic', cyl(0.013, 0.012, 0.002, 12), '#fdfdfd', [0, 0.13, 0.036]);
    k.add('plastic', lathe([[0, 0], [0.013, 0], [0.015, 0.004], [0.015, 0.02], [0.013, 0.024], [0, 0.024]], 12), '#22a05a', [0, 0, 0.05], X90);
    k.add('plastic', cyl(0.027, 0.018, 0.003, 14), '#3f9a63', [0, -0.05, 0.036]); k.add('steel', cyl(0.005, 0.04, 0.001, 8), C.steel, [0, -0.036, 0.036]);
    k.add('clear', lathe([[0, 0], [0.022, 0], [0.028, 0.006], [0.028, 0.08], [0.024, 0.092], [0, 0.092]], 14), '#dcecf2', [0, -0.142, 0.036]); k.add('clear', cyl(0.0255, 0.045, 0.002, 14), '#8fc3dd', [0, -0.139, 0.036]);
  });
  k.add('gloss', tube(spline([[S(0.297), 1.365, 0.131], [S(0.36), 1.33, 0.15], [S(0.345), 1.23, 0.12], [S(0.4), 1.17, 0.105], [S(0.45), 1.24, 0.1], [S(0.41), 1.31, 0.098], [S(0.375), 1.24, 0.1], [S(0.4), 1.16, 0.095]], 32), 0.003, { radial: 5 }), '#cfe6dc');
  // suction jar on a rail
  k.add('steel', rbox(0.5, 0.025, 0.01, 0.003), C.steel, [S(0.78), 1.255, 0.052]); for (const s of [0.6, 0.96]) k.add('plastic', rbox(0.03, 0.03, 0.045, 0.006), '#9aa5a9', [S(s), 1.255, 0.03]);
  k.at([S(0.6), 1.03, 0.125], null, () => {
    k.add('plastic', rbox(0.05, 0.05, 0.05, 0.008), '#e7ebeb', [0, 0.21, -0.045]);
    k.add('clear', lathe([[0, 0], [0.043, 0], [0.049, 0.006], [0.053, 0.18], [0.053, 0.185]], 18), '#e4f1f4'); k.add('print', wrap(0.0527, 0.13, 0.9, pr('jar'), 6), '#fff', [0, 0.095, 0]);
    k.add('plastic', lathe([[0.05, 0], [0.058, 0], [0.058, 0.016], [0.05, 0.026], [0, 0.03]], 18), C.yellow, [0, 0.182, 0]);
    for (const s of [-1, 1]) k.add('plastic', cyl(0.008, 0.026, 0.002, 8), '#f0f2f1', [s * 0.024, 0.205, 0.01]);
  });
  k.add('gloss', tube(spline([[S(0.53), y, 0.1], [S(0.53), 1.4, 0.15], [S(0.57), 1.31, 0.15], [S(0.59), 1.3, 0.14], [S(0.6 - f * 0.024), 1.255, 0.135]], 18), 0.0046, { radial: 5 }), '#e8d9a0');
  k.add('gloss', tube(spline([[S(0.6 + f * 0.024), 1.255, 0.135], [S(0.76), 1.31, 0.13], [S(0.83), 1.2, 0.09], [S(0.86), 1.1, 0.075], [S(0.91), 1.2, 0.07], [S(0.87), 1.265, 0.07], [S(0.83), 1.16, 0.075], [S(0.87), 1.12, 0.06]], 30), 0.0046, { radial: 5 }), '#d8e4e6');
  // nurse-call handset on its cord
  k.at([S(-0.17), 1.325, 0.075], [0.06, 0, 0.03 * f], () => {
    k.add('plastic', rbox(0.034, 0.03, 0.022, 0.006), C.grey, [0, 0.07, -0.006]);
    k.add('plastic', rbox(0.056, 0.134, 0.022, 0.01, 2), '#f3f4f1', [0, 0, 0.006]); k.add('print', quad(0.046, 0.11, pr('call')), '#fff', [0, 0.002, 0.0178]);
  });
  k.add('matte', tube(spline([[S(-0.17), 1.262, 0.08], [S(-0.165), 1.2, 0.1], [S(-0.1), 1.155, 0.11], [S(-0.03), 1.21, 0.1], [S(0.02), 1.32, 0.09], [S(0.07), y - 0.03, 0.085]], 24), 0.0034, { radial: 5 }), '#e7e9e6');
  // plugs with flex
  for (const [s, to] of [[-0.725, [[-0.76, 1.31, 0.09], [-0.83, 1.25, 0.03], [-0.9, 1.3, 0.02], [-0.93, 1.36, 0.02]]], [0.895, [[0.9, 1.3, 0.1], [0.95, 1.1, 0.05], [1.0, 0.7, 0.035], [0.98, 0.3, 0.035], [0.9, 0.06, 0.04]]]]) {
    k.add('plastic', rbox(0.046, 0.046, 0.03, 0.01, 2), '#23282b', [S(s), y - 0.005, z + 0.026]); k.add('matte', tube(spline([[S(s), y - 0.026, z + 0.03], ...to.map(p => [S(p[0]), p[1], p[2]])], 20), 0.0035, { radial: 5 }), '#2b3134');
  }
  // bay number and "about me" board
  k.add('plastic', panel(0.25, 0.25, 0.014, 0.03, 0.004), '#2f8f8b', [0, 2.0, 0.008]); k.add('print', quad(0.222, 0.222, pr('bay' + v)), '#fff', [0, 2.0, 0.0158]);
  k.add('plastic', panel(0.37, 0.25, 0.014, 0.012, 0.004), '#dfe4e4', [S(0.4), 2.0, 0.008]); k.add('print', quad(0.348, 0.225, pr('mybed' + v)), '#fff', [S(0.4), 2.0, 0.0158]);
  // reading lamp
  const el = [S(1.0), 1.86, 0.2], hd = [[S(0.72), 1.9, 0.46], [S(0.66), 1.86, 0.5], [S(0.74), 1.96, 0.42], [S(0.6), 1.9, 0.48]][v - 1];
  k.add('plastic', rbox(0.07, 0.03, 0.05, 0.01, 2), '#e3e7e7', [S(0.98), y + 0.112, 0.035]); k.add('steel', cyl(0.013, 0.03, 0.003, 12), C.steel, [S(0.98), y + 0.124, 0.035]);
  const arm = (a, b) => { for (const o of compact() ? [0] : [-0.011, 0.011]) k.add('gloss', tube([[a[0], a[1] + o, a[2]], [b[0], b[1] + o, b[2]]], compact() ? .009 : 0.0055, { radial: 6 }), '#eceff0'); };
  arm([S(0.98), y + 0.16, 0.035], el); arm(el, hd); for (const p of [[S(0.98), y + 0.16, 0.035], el, hd]) k.add('plastic', cyl(0.017, 0.034, 0.004, 12), '#59676c', [p[0], p[1] - 0.017, p[2]]);
  k.at([hd[0] - S(0.03), hd[1] - 0.02, hd[2] + 0.045], [0.35, 0, S(0.2)], () => {
    k.add('gloss', lathe([[0.05, 0], [0.056, -0.002], [0.056, 0.006], [0.046, 0.034], [0.028, 0.058], [0.012, 0.064], [0, 0.064]], 18), '#eef1f1'); k.add('plastic', lathe([[0, 0.012], [0.05, 0.004]].reverse(), 18), '#fbfaf4');
    const lit = v === 3; k.add(lit ? 'screen' : 'plastic', quad(0.066, 0.066, lit ? scr('white') : undefined), '#f5f3ea', [0, 0.001, 0], X90);
  });
}

// ---------------- patient monitor ----------------
function monitor(k, v) {
  const f = sideOf(v), hx = -f * 0.12;
  k.add('steel', rbox(0.045, 0.46, 0.016, 0.004), '#d3d8da', [0, 1.46, 0.01]); k.add('matte', rbox(0.014, 0.44, 0.004, 0.001), '#5d686d', [0, 1.46, 0.0175]);
  k.add('plastic', rbox(0.075, 0.1, 0.045, 0.012, 2), '#dfe4e5', [0, 1.46, 0.036]);
  const J = [[0, 1.46, 0.066], [f * 0.045, 1.46, 0.165], [hx, 1.47, 0.225]];
  for (let i = 0; i < 2; i++) { const a = J[i], b = J[i + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]); k.add('plastic', rbox(0.034, 0.045, l + 0.03, 0.014, 2), '#e8ecec', [(a[0] + b[0]) / 2, 1.462, (a[2] + b[2]) / 2], [0, Math.atan2(b[0] - a[0], b[2] - a[2]), 0]); }
  J.forEach(p => k.add('plastic', cyl(0.021, 0.056, 0.004, 14), '#7f8c91', [p[0], p[1] - 0.026, p[2]]));
  k.at([hx, 1.5, 0.27], [0.06, f * 0.22, 0], () => {
    k.add('plastic', plate(rect(0.3, 0.245, 0.024, 4), 0.05, 0.014, { s: 3 }), '#e9edee', [0, 0, 0]);
    k.add('plastic', compact() ? box(.22,.17,.03) : plate(rect(0.22, 0.17, 0.02, 3), 0.03, 0.008), '#c3cbce', [0, 0, -0.034]); for (let i = 0; i < 6; i++) k.add('matte', compact() ? quad(.14,.004).rotateY(PI).translate(0,0,-.001) : box(0.14, 0.004, 0.002), '#6e7a7f', [0, 0.035 - i * 0.012, -0.0495]);
    k.add('gloss', plate(rect(0.284, 0.2, 0.01, 3), 0.004, 0.0015), '#12171a', [0, 0.0145, 0.0245]); k.add('screen', quad(0.266, 0.1855, scr('mon' + v)), '#fff', [0, 0.0145, 0.0272]);
    for (let i = 0; i < 6; i++) k.add('plastic', compact() ? quad(.022,.01).translate(0,0,.003) : box(0.022, 0.01, 0.006), i ? '#8fa0a6' : C.green, [-0.115 + i * 0.03, -0.104, 0.026]);
    k.add('plastic', lathe([[0, 0], [0.013, 0], [0.012, 0.012], [0.01, 0.014], [0, 0.014]], 14), '#4d5b61', [0.11, -0.1, 0.024], X90);
    k.add('plastic', tube(bends([[-0.08, 0.118, -0.01], [-0.08, 0.152, -0.01], [0.08, 0.152, -0.01], [0.08, 0.118, -0.01]], 0.02, 4), 0.009, { radial: 8 }), '#aab5b9');
    if (v > 1) k.add('screen', quad(0.05, 0.005, scr('green')), '#fff', [0, 0.1155, 0.0268]);
    [C.red, '#e8c23b', '#3f8f58', '#2d6fa8'].forEach((c, i) => k.add('plastic', cyl(0.008, 0.012, 0.002, 10), c, [-0.149, 0.06 - i * 0.032, 0], [0, 0, PI / 2]));
    const L = (i, d, c, r) => k.add('gloss', tube(spline([[-0.158, 0.06 - i * 0.032, 0], [-0.178, 0.03 - i * 0.03, 0.004], [-0.165 + d * 0.02, -0.16 - d * 0.12, 0.0], [-0.09 + d * 0.03, -0.24 - d * 0.16, -0.03], [-0.02 + i * 0.008, -0.17, -0.05], [0.0 + i * 0.01, -0.135, -0.03]], compact() ? 28 : 22), r, { radial: i === 2 ? 5 : 4 }), c);
    L(0, 0.1, '#e6eaea', 0.0024); L(1, 0.5, '#4d9ab6', 0.0022); L(2, 0.8, '#4c5960', 0.0042); L(3, 0.3, '#d9dedf', 0.002);
    // finger clip parked on the hook
    k.add('plastic', rbox(0.02, 0.024, 0.05, 0.008, 2), '#3c87a5', [0.03, -0.15, -0.012], [0.9, 0, 0.1]);
    k.add('plastic', rbox(0.1, 0.018, 0.03, 0.006), '#c3cbce', [0.0, -0.132, -0.02]);
  });
}

// ---------------- IV stand ----------------
function ivstand(k, v) {
  const f = sideOf(v);
  k.add('gloss', lathe(compact() ? [[.044,.075],[.044,.11],[.013,.17]] : [[0, 0.075], [0.04, 0.075], [0.046, 0.085], [0.044, 0.115], [0.026, 0.135], [0.018, 0.17], [0, 0.17]], 18), '#dfe4e6');
  for (let i = 0; i < 5; i++) { const a = i * PI * 0.4 + 0.3, x = sin(a), z = cos(a); k.add('gloss', tube(bends([[x * 0.03, 0.1, z * 0.03], [x * 0.17, 0.092, z * 0.17], [x * 0.25, 0.074, z * 0.25]], 0.08, 3), t => 0.0135 - 0.0035 * t, { radial: 8 }), '#dfe4e6'); castor(k, x * 0.25, z * 0.25, { r: 0.026, w: 0.011, yaw: a * 2.3 + 1, seg: 10, hood: '#59666b' }); }
  k.add('steel', compact() ? lathe([[.0125,0],[.0125,1.12]]) : cyl(0.0125, 1.12, 0.002, 14), C.steel, [0, 0.16, 0]); k.add('steel', cyl(0.0085, 0.75, 0.002, 12), '#d4d9da', [0, 1.27, 0]);
  k.add('plastic', lathe(compact() ? [[.018,0],[.018,.056]] : [[0.012, 0], [0.019, 0.003], [0.021, 0.03], [0.017, 0.05], [0.009, 0.056]], 14), C.dark, [0, 1.25, 0]); k.add('plastic', lathe([[0, 0], [0.007, 0], [0.007, 0.012], [0.015, 0.014], [0.015, 0.026], [0, 0.03]], 10), C.dark, [f * 0.015, 1.275, 0], [0, 0, -f * PI / 2]);
  k.add('plastic', cyl(0.014, 0.022, 0.004, 12), C.dark, [0, 2.01, 0]);
  for (let i = 0; i < 4; i++) { const a = i * PI / 2, x = sin(a), z = cos(a); k.add('steel', tube(bends([[0, 2.02, 0], [x * 0.055, 2.025, z * 0.055], [x * 0.085, 1.985, z * 0.085], [x * 0.105, 2.0, z * 0.105], [x * 0.11, 2.03, z * 0.11]], 0.018, 3), 0.0034, { radial: 6 }), C.steel); }
  const bag = (x, z, w, h, lab, fluid, yaw) => k.at([x, 1.985 - h / 2 - 0.03, z], [0, yaw, 0], () => {
    const sh = (W, H, T) => surf((a, b) => { const A = a * 2 * PI, y = (b - 0.5) * H, e = max(0,1 - abs(b * 2 - 1) ** 5) ** 0.5, nx = cos(A), s = Math.sign(nx) * abs(nx) ** 0.6; return [s * W / 2 * (0.9 + 0.1 * e), y, sin(A) * T / 2 * e * (1.25 - 0.5 * b)]; }, 12, 5, { flip: true });
    k.add('clear', sh(w, h, 0.042), '#eef6f8'); k.at([0, -h * 0.5 * (1 - fluid), 0], null, () => k.add('clear', sh(w * 0.93, h * fluid * 0.95, 0.036), '#cfe4ea'));
    k.add('print', quad(w * 0.66, h * 0.7, pr(lab)), '#fff', [0, -0.004, 0.0265]);
    if (compact()) k.add('clear',quad(w*.7,.03),'#eef6f8',[0,h/2+.012,0]);
    else k.add('clear', plate(rect(w * 0.7, 0.03, 0.008, 2), 0.003, 0.001, { s: 1, holes: [rect(0.018, 0.01, 0.004, 2)] }), '#eef6f8', [0, h / 2 + 0.012, 0]);
    for (const s of [-0.014, 0.014]) k.add('plastic', cyl(0.004, 0.024, 0.001, 7), s < 0 ? '#e8f0f2' : C.blue, [s, -h / 2 - 0.022, 0]);
  });
  const line = '#dbe7ea', px = 0, pz = 0.075;
  const drip = (x, z, y0, to) => {
    k.add('clear', lathe([[0, 0], [0.004, 0], [0.0085, 0.01], [0.0085, 0.05], [0.005, 0.058], [0, 0.058]], 10), '#e8f4f6', [x, y0 - 0.075, z]); k.add('plastic', cyl(0.006, 0.014, 0.001, 8), '#f1f5f5', [x, y0 - 0.02, z]);
    k.add('gloss', tube(spline([[x, y0 - 0.075, z], ...to], 18), 0.0019, { radial: 4 }), line); k.add('plastic', rbox(0.014, 0.034, 0.012, 0.004), '#5fa3c6', [x + (to[0][0] - x) * 0.45, y0 - 0.075 - (y0 - 0.075 - to[0][1]) * 0.45, z + (to[0][2] - z) * 0.45]);
  };
  if (v !== 4) k.at([px, 1.1, pz], null, () => { // infusion pump
    k.add('plastic', rbox(0.05, 0.06, 0.06, 0.01), C.dark, [0, 0, -0.062]);
    k.add('plastic', plate(rect(0.145, 0.19, 0.018, 4), 0.09, 0.012, { s: 3 }), '#e3e9ec'); k.add('print', quad(0.13, 0.17, pr('pump')), '#fff', [0, 0, 0.0458]);
    k.add('screen', quad(0.106, 0.054, v === 1 ? scr('tablet') : scr('pump')), '#fff', [0, 0.046, 0.0466]);
    k.add('plastic', rbox(0.014, 0.12, 0.03, 0.006), C.blue, [0.078, -0.01, 0.018]); k.add('plastic', tube(bends([[-0.05, 0.09, 0], [-0.05, 0.12, 0], [0.05, 0.12, 0], [0.05, 0.09, 0]], 0.016, 3), 0.006, { radial: 7 }), '#aab5b9');
    if (v > 1) k.add('screen', quad(0.03, 0.005, scr('green')), '#fff', [0, 0.083, 0.0466]);
  });
  if (v === 2 || v === 3) { bag(0, 0.088, 0.125, 0.2, 'bagL', v === 2 ? 0.8 : 0.5, 0); drip(-0.014, 0.088, 1.733, [[-0.02, 1.5, 0.11], [0.03, 1.31, 0.13], [0.077, 1.23, 0.1], [0.079, 1.16, 0.1]]); k.add('gloss', tube(spline([[0.079, 1.0, 0.1], [0.075, 0.86, 0.1], [0.02, 0.72, 0.09], [-0.03, 0.8, 0.06], [-0.01, 1.0, 0.03], [0.015, 1.02, 0.02], [0.02, 0.9, 0.022]], 24), 0.0019, { radial: 4 }), line); }
  if (v === 2) bag(-f * 0.088, 0, 0.085, 0.125, 'bagS', 0.6, -f * 0.5);
  if (v === 4) { bag(0, 0.088, 0.09, 0.13, 'bagS', 0.35, 0.1); drip(-0.014, 0.088, 1.8, [[-0.02, 1.6, 0.06], [0.03, 1.4, 0.03], [0.025, 1.2, 0.02], [-0.03, 1.1, 0.03], [-0.02, 1.3, 0.025], [0.02, 1.33, 0.02], [0.02, 1.16, 0.022]]); }
}

// ---------------- bedside cabinet and personal things ----------------
export function flower(k, x, y, z, h, c, lean, seed) {
  const top = [x + sin(lean) * h * 0.45, y + h, z + cos(lean) * h * 0.45 * 0.8];
  k.add('leaf', tube(spline([[x, y, z], [x + (top[0] - x) * 0.3, y + h * 0.6, z + (top[2] - z) * 0.3], top], 5), 0.0022, { radial: 4, cap: false }), '#5a8a48');
  k.at(top, [0.5 * cos(lean), 0, -0.5 * sin(lean)], () => {
    if (compact()) {
      for(let j=0;j<3;j++) k.add('leaf',quad(.025,.066),c,[0,.003,0],[-PI/2,0,j*PI/3]);
      k.add('leaf',ball(.011,.006,.011),'#e2a93a',[0,.012,0]);
      return;
    }
    for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) { const a = i * 0.8976 + r * 0.45 + seed, q = r ? 0.021 : 0.032; k.add('leaf', shade(surf((u, w) => { const W = sin(PI * clamp(w * 0.92 + 0.08)) * 0.0145; return [(u * 2 - 1) * W, (r ? 0.012 : 0.004) + w * w * (r ? 0.012 : -0.004) - (u * 2 - 1) ** 2 * 0.003 * -1, 0.004 + w * q]; }, 2, 2), (X, Y, Z) => 0.72 + Z * 9), c, [0, 0, 0], [0, a, 0]); }
    k.add('leaf', ball(0.008, 0.006, 0.008, 8), '#e2a93a', [0, 0.008, 0]);
  });
}
export function book(k, x, y, z, w, h, t, c, cov, ry) {
  k.at([x, y, z], [0, ry, 0], () => {
    if (compact()) {
      k.add('plastic', box(w,t,h),c,[0,t/2,0]);
      k.add('matte', quad(h-.006,t-.004),'#efe9da',[w/2+.0004,t/2,0],[0,PI/2,0]);
      if (cov) k.add('print',quad(w-.004,h-.004,pr(cov)),'#fff',[0,t+.0006,0],[-PI/2,0,0]);
      return;
    }
    for (const s of [0, 1]) k.add('plastic', rbox(w, 0.003, h, 0.0012), c, [0, 0.0015 + s * (t - 0.003), 0]);
    k.add('plastic', rbox(0.004, t, h, 0.0016), c, [-w / 2 + 0.001, t / 2, 0]); k.add('matte', rbox(w - 0.008, t - 0.006, h - 0.01, 0.001), '#efe9da', [0.0, t / 2, 0]);
    if (cov) k.add('print', quad(w - 0.004, h - 0.004, pr(cov)), '#fff', [0, t + 0.0006, 0], [-PI / 2, 0, 0]);
  });
}
function cup(k, x, y, z, c, liquid, ry = 0) {
  k.at([x, y, z], [0, ry, 0], () => { k.add('gloss', lathe([[0, 0], [0.026, 0], [0.03, 0.003], [0.037, 0.03], [0.04, 0.085], [0.0375, 0.0865], [0.0355, 0.082], [0.033, 0.03], [0.02, 0.008], [0, 0.007]], 18), c); if (liquid) k.add('gloss', cyl(0.0347, 0.002, 0.0005, 16), liquid, [0, 0.066, 0]); k.add('gloss', tube(bends([[0.036, 0.068, 0], [0.066, 0.066, 0], [0.062, 0.026, 0], [0.035, 0.022, 0]], 0.014, 3), 0.0044, { radial: 6 }), c); });
}
function jug(k, x, y, z, ry) {
  k.at([x, y, z], [0, ry, 0], () => {
    k.add('clear', lathe([[0, 0], [0.046, 0], [0.05, 0.004], [0.056, 0.19], [0.0565, 0.192]], 18), '#e6f3f6'); k.add('clear', lathe([[0, 0.006], [0.0465, 0.006], [0.0515, 0.12], [0, 0.12]], 18), '#b8dbe6');
    k.add('plastic', lathe([[0.05, 0.188], [0.06, 0.188], [0.061, 0.2], [0.054, 0.208], [0.02, 0.212], [0, 0.212]], 18), '#3f86b5'); k.add('plastic', rbox(0.03, 0.012, 0.03, 0.004), '#3f86b5', [-0.055, 0.2, 0]);
    k.add('clear', tube(bends([[0.054, 0.165, 0], [0.098, 0.165, 0], [0.092, 0.05, 0], [0.05, 0.045, 0]], 0.025, 4), 0.0065, { radial: 7 }), '#d6ebf0');
  });
}
function tumbler(k, x, y, z, c = '#dff0f4') { k.add('clear', lathe(compact() ? [[0,0],[.027,0],[.034,.106],[.031,.106],[.025,.005],[0,.005]] : [[0, 0], [0.026, 0], [0.028, 0.002], [0.034, 0.105], [0.0325, 0.106], [0.027, 0.006], [0, 0.006]], 14), c, [x, y, z]); }
function tissues(k, x, y, z, ry) {
  k.at([x, y, z], [0, ry, 0], () => {
    k.add('plastic', rbox(0.225, 0.075, 0.118, 0.003), '#a4cfd0', [0, 0.0375, 0]); for (const s of [0, PI]) k.add('print', quad(0.219, 0.07, pr('tissue')), '#fff', [0, 0.0375, s ? -0.0597 : 0.0597], [0, s, 0]);
    k.add('print', quad(0.219, 0.112, pr('tissue')), '#fff', [0, 0.0757, 0], [-PI / 2, 0, 0]); k.add('matte', plate(rect(0.12, 0.034, 0.017, 5), 0.0012, 0.0005, { s: 1 }), '#50686d', [0, 0.0764, 0], [-PI / 2, 0, 0]);
    k.add('linen', shade(surf((u, w) => { const a = (u - 0.5) * 0.1 * (1 + w * 0.5), q = sin(u * 9 + 1) * 0.012 * w + sin(u * 17) * 0.004; return [a + w * 0.012, 0.074 + w * (0.066 - 0.03 * (u * 2 - 1) ** 2 + 0.012 * sin(u * 8)), q + 0.022 * w * w]; }, 14, 5), (X, Y) => 0.8 + (Y - 0.074) * 3.4), '#ffffff');
  });
}
function glasses(k, x, y, z, ry) { k.at([x, y, z], [0, ry, 0], () => { for (const s of [-1, 1]) { k.add('plastic', tube(spline([[-0.022, 0, 0], [-0.014, 0.017, 0], [0.012, 0.018, 0], [0.023, 0.004, 0], [0.014, -0.016, 0], [-0.012, -0.016, 0]], 14, true), 0.0018, { radial: 5, closed: true }), '#5a3a2a', [s * 0.031, 0.018, 0], [-0.1, 0, 0]); k.add('plastic', tube(spline([[s * 0.054, 0.024, 0], [s * 0.056, 0.026, -0.08], [s * 0.05, 0.008, -0.125]], 8), 0.0017, { radial: 5 }), '#5a3a2a'); } k.add('plastic', tube([[-0.009, 0.024, 0.001], [0, 0.028, 0.002], [0.009, 0.024, 0.001]], 0.0016, { radial: 5 }), '#5a3a2a'); }); }
function teddy(k, x, y, z, ry) {
  const F = '#b98a56', D = '#d8b588', fur = g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + 0.0018 * noise(i * 1.7, 2), p.getY(i), p.getZ(i) + 0.0018 * noise(i * 2.3, 5)); return g; };
  k.at([x, y, z], [-0.08, ry, 0], () => {
    k.add('matte', fur(ball(0.05, 0.06, 0.044, 14)), F, [0, 0.056, 0]); k.add('matte', ball(0.03, 0.038, 0.012, 10), D, [0, 0.056, 0.036]); k.add('matte', fur(ball(0.042, 0.038, 0.038, 14)), F, [0, 0.142, 0.004]);
    k.add('matte', ball(0.018, 0.014, 0.014, 10), D, [0, 0.132, 0.038]); k.add('gloss', ball(0.0055, 0.004, 0.004, 8), '#231a15', [0, 0.138, 0.051]);
    for (const s of [-1, 1]) { k.add('matte', ball(0.015, 0.015, 0.007, 10), F, [s * 0.032, 0.176, 0]); k.add('matte', ball(0.009, 0.009, 0.004, 8), D, [s * 0.032, 0.176, 0.005]); k.add('gloss', ball(0.004, 0.004, 0.003, 6), '#17120f', [s * 0.016, 0.15, 0.038]); k.add('matte', ball(0.017, 0.036, 0.017, 10), F, [s * 0.052, 0.07, 0.014], [-0.6, 0, s * 0.6]); k.add('matte', ball(0.02, 0.02, 0.042, 10), F, [s * 0.034, 0.02, 0.045], [0, s * 0.35, 0]); k.add('matte', ball(0.013, 0.014, 0.004, 8), D, [s * 0.048, 0.021, 0.085], [0, s * 0.35, 0]); }
    k.add('linen', rbox(0.026, 0.014, 0.01, 0.005), C.red, [0, 0.108, 0.04]); for (const s of [-1, 1]) k.add('linen', ball(0.015, 0.01, 0.005, 8), C.red, [s * 0.018, 0.11, 0.041], [0, 0, s * 0.3]);
  });
}
function slipper(k, x, y, z, ry, c) {
  k.at([x, y, z], [0, ry, 0], () => {
    const o = roundPoly([[-0.036, -0.115], [0.036, -0.115], [0.046, 0.06], [0.03, 0.125], [-0.03, 0.125], [-0.044, 0.05]], 0.035, 4); k.add('matte', plate(o, 0.014, 0.005), '#3b3f42', [0, 0.007, 0], X90); k.add('linen', plate(o, 0.008, 0.003), '#e4dccb', [0, 0.017, 0], X90);
    k.add('linen', shade(surf((u, w) => { const a = PI * u, W = 0.047 - 0.012 * w * w; return [cos(a) * W, 0.012 + sin(a) ** 0.8 * (0.048 - 0.026 * w), -0.0 + w * 0.122 + 0.01 * sin(a) * (1 - w)]; }, 10, 5), (X, Y) => 0.75 + Y * 5), c);
  });
}
function cabinetBase(k) {
  const w = 0.44, d = 0.42, B = 0.09, H = 0.86, t = 0.018, W = C.wood;
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) castor(k, x * 0.17, z * 0.155, { r: 0.03, w: 0.013, yaw: x * 0.7 + z, seg: 10, hood: '#59666b' });
  k.add('plastic', rbox(w - 0.02, 0.022, d - 0.02, 0.006), '#8d989c', [0, B + 0.008, 0]);
  for (const s of [-1, 1]) k.add('wood', rbox(t, H - B - 0.03, d - 0.006, 0.004), W, [s * (w / 2 - t / 2), (H + B) / 2, 0]);
  k.add('wood', rbox(w - 2 * t, H - B - 0.03, 0.012, 0.002), '#b08c64', [0, (H + B) / 2, -d / 2 + 0.012]); k.add('wood', rbox(w - 2 * t, t, d - 0.02, 0.003), W, [0, B + 0.03, 0]);
  for (const y of [0.5, 0.67]) k.add('wood', rbox(w - 2 * t, 0.014, d - 0.03, 0.002), shadeWood, [0, y, 0]);
  // moulded top with raised lip
  k.add('plastic', rbox(w + 0.016, 0.026, d + 0.016, 0.012, 2), '#eef0ee', [0, H - 0.013, 0]);
  k.add('plastic', tube(bends([[w / 2 - 0.004, H + 0.004, d / 2 - 0.05], [w / 2 - 0.004, H + 0.004, -d / 2 + 0.006], [-w / 2 + 0.004, H + 0.004, -d / 2 + 0.006], [-w / 2 + 0.004, H + 0.004, d / 2 - 0.05]], 0.03, 4), 0.008, { radial: 8 }), '#e2e6e5');
  // drawer, door
  k.add('wood', rbox(w - 2 * t - 0.005, 0.146, 0.018, 0.004), '#d3b189', [0, 0.752, d / 2 - 0.004]); k.add('steel', handleBar(0.13, 0.026), C.steel, [0, 0.765, d / 2 + 0.004]);
  k.add('wood', rbox(w - 2 * t - 0.005, 0.358, 0.018, 0.004), '#d3b189', [0, 0.312, d / 2 - 0.004]); k.add('steel', handleBar(0.12, 0.026), C.steel, [0.155, 0.41, d / 2 + 0.004], [0, 0, PI / 2]);
  k.add('steel', cyl(0.009, 0.005, 0.001, 12), C.steel, [-0.15, 0.785, d / 2 + 0.005], X90); k.add('print', quad(0.09, 0.025, pr('drawer')), '#fff', [-0.0, 0.803, d / 2 + 0.0056]);
  k.add('steel', tube(bends([[w / 2, 0.74, -0.13], [w / 2 + 0.035, 0.74, -0.13], [w / 2 + 0.035, 0.74, 0.13], [w / 2, 0.74, 0.13]], 0.016, 3), 0.005, { radial: 7 }), C.steel);
}
const shadeWood = '#a98457';
function towel(k, x, y, z, c) { const len = 0.25; k.add('blanket', shade(surf((u, w) => { const s = w * 2 - 1, r = 0.011, L = abs(s) * len; const front = s > 0; return [front ? r + 0.004 * sin(u * 8) * w : -r, L < 0.02 ? 0.008 * (1 - (L / 0.02) ** 2) + 0.004 : 0.004 - (L - 0.02) * (front ? 1 : 0.6), (u - 0.5) * 0.17]; }, 8, 14, { uv: (u, w) => [u * 0.17, w * 0.5] }), (X, Y) => 1 + Y * 0.5), c, [x, y, z]); }
function cabinetTop(k, v) {
  const f = sideOf(v), H = 0.861;
  jug(k, -0.13, H, -0.09, [0.4, 2.6, 0.2, 2.9][v - 1]); tumbler(k, -0.03, H, -0.12);
  if (v === 1) { tissues(k, 0.05, H, 0.1, 0.12); tumbler(k, 0.05, H, -0.06); }
  if (v === 2) { tissues(k, 0.1, H, -0.11, 0.05); book(k, -0.02, H, 0.1, 0.13, 0.19, 0.028, '#23415f', 'book1', 1.4); glasses(k, -0.02, H + 0.029, 0.12, 0.3); slipper(k, -0.08, 0.51, 0.08, 0.1, '#6e87a8'); slipper(k, 0.03, 0.51, 0.075, -0.08, '#6e87a8');
    for (const [x, y, z, c] of [[0.14, 0.038, 0.08, '#d9632b'], [0.155, 0.036, 0.15, '#c3402f']]) k.add('gloss', ball(0.037, 0.034, 0.037, 14), c, [x, H - 0.002 + y - 0.003, z]); }
  if (v === 3) { teddy(k, 0.13, H, 0.05, 0.25);
    k.at([-0.02, H + 0.075, 0.03], [-0.22, 0.2, 0], () => { k.add('wood', plate(rect(0.18, 0.14, 0.006, 2), 0.014, 0.004, { holes: [rect(0.146, 0.106, 0.002, 1)] }), '#8a5f3a'); k.add('print', quad(0.148, 0.108, pr('photo')), '#fff', [0, 0, 0.001]); k.add('wood', rbox(0.148, 0.108, 0.004, 0.001), '#6e4b2e', [0, 0, -0.003]); k.add('wood', rbox(0.04, 0.12, 0.004, 0.001), '#6e4b2e', [0, -0.012, -0.03], [0.45, 0, 0]); });
    for (const s of [-1, 1]) k.at([0.1, H + 0.065, -0.11], [0, -0.2 + s * 0.42, 0], () => { k.add('matte', rbox(0.1, 0.13, 0.0015, 0.0005), '#fdf6ea', [s * 0.05, 0, 0]); if (s > 0) k.add('print', quad(0.098, 0.128, pr('card')), '#fff', [0.05, 0, 0.0013]); });
    book(k, 0, 0.508, 0.06, 0.13, 0.19, 0.022, '#9c3f45', 'book2', 0.1); book(k, 0.01, 0.53, 0.06, 0.12, 0.18, 0.018, '#4e7a56', 'book3', -0.12); }
  if (v === 4) { // bowl of grapes, radio
    k.add('gloss', lathe([[0, 0], [0.04, 0], [0.045, 0.004], [0.085, 0.045], [0.0835, 0.048], [0.08, 0.045], [0.04, 0.008], [0, 0.007]], 20), '#e9ddc6', [0.1, H, 0.08]);
    for (let i = 0; i < 20; i++) { const a = i * 2.4, r = 0.054 * Math.sqrt((i % 13) / 13), y = i < 13 ? 0.036 : 0.055; k.add('gloss', ball(0.0135, 0.014, 0.0135, 7), i % 3 ? '#6c2f4e' : '#7f3f5f', [0.1 + cos(a) * r, H + y + 0.006 * noise(i, 3), 0.08 + sin(a) * r]); }
    k.at([0.1, H, -0.11], [0, -0.1, 0], () => { k.add('plastic', rbox(0.19, 0.11, 0.055, 0.016, 3), '#c65f45', [0, 0.056, 0]); k.add('matte', plate(rect(0.09, 0.07, 0.01, 3), 0.004, 0.001), '#e7dfcf', [-0.04, 0.055, 0.0275]); for (let i = 0; i < 6; i++) k.add('matte', box(0.08, 0.003, 0.002), '#6b6257', [-0.04, 0.03 + i * 0.01, 0.0297]); for (const [y, r] of [[0.076, 0.016], [0.035, 0.011]]) k.add('steel', cyl(r, 0.01, 0.002, 14), '#d8d2c4', [0.05, y, 0.0275], X90); k.add('steel', tube([[-0.08, 0.114, -0.018], [0.07, 0.13, -0.018]], 0.0018, { radial: 5 }), C.steel); });
    slipper(k, -0.05, 0.51, 0.08, 0.05, '#7a3f55'); slipper(k, 0.06, 0.51, 0.08, 0.02, '#7a3f55'); }
  if (v !== 1) towel(k, 0.255, 0.745, 0, ['', '#e9d9c3', '#c9dfe0', '#e2c4c6'][v - 1]);
}

// ---------------- overbed table ----------------
function overbedBase(k, f) {
  const T = 0.84;
  k.add('wood', plate(rect(0.84, 0.4, 0.045, 5), 0.02, 0.008), '#d2b088', [0, T, 0], X90);
  k.add('plastic', tube(rect(0.832, 0.392, 0.045, 5).concat([rect(0.832, 0.392, 0.045, 5)[0]]).map(p => [p[0], T, p[1]]), 0.0125, { radial: 8, closed: true }), '#8d999d');
  k.add('plastic', rbox(0.3, 0.03, 0.12, 0.012, 2), '#c5cccf', [f * 0.25, T - 0.026, 0]); k.add('plastic', rbox(0.07, 0.05, 0.1, 0.014, 2), '#c5cccf', [f * 0.43, T - 0.034, 0]);
  const x = f * 0.448; k.add('gloss', rbox(0.055, 0.44, 0.085, 0.014, 2), C.frame, [x, 0.3, 0]); k.add('steel', rbox(0.036, 0.36, 0.062, 0.01, 2), C.steel, [x, 0.64, 0]); k.add('plastic', rbox(0.062, 0.02, 0.092, 0.006), C.dark, [x, 0.525, 0]);
  k.add('plastic', rbox(0.014, 0.012, 0.1, 0.005), C.dark, [f * 0.4, T - 0.05, 0.05], [0, 0, 0.2]);
  k.add('gloss', rbox(0.06, 0.035, 0.42, 0.014, 2), C.frame, [x, 0.066, 0]);
  for (const s of [-1, 1]) { k.add('gloss', rbox(0.82, 0.026, 0.034, 0.01), C.frame, [f * 0.045, 0.066, s * 0.193]); for (const q of [-0.35, 0.44]) castor(k, f * q, s * 0.193, { r: 0.022, w: 0.0075, yaw: PI / 2 * (q > 0 ? 1 : -1), seg: 9, hood: '#59666b' }); }
}
function overbedTop(k, v) {
  const y = 0.851;
  if (v === 1) { k.add('print', quad(0.11, 0.15, pr('menu')), '#fff', [0.12, y + 0.001, 0.03], [-PI / 2, 0, 0.2]); k.add('plastic', tube([[0.2, y + 0.005, -0.03], [0.22, y + 0.005, 0.1]], 0.004, { radial: 6 }), C.blue); }
  if (v === 2) { // meal tray
    k.at([0.02, y, 0.0], [0, 0.04, 0], () => {
      k.add('plastic', plate(rect(0.42, 0.31, 0.035, 5), 0.008, 0.003), '#7fa59f', [0, 0.005, 0], X90); const e = rect(0.415, 0.305, 0.035, 5); k.add('plastic', tube([...e, e[0]].map(p => [p[0], 0.012, p[1]]), 0.005, { radial: 6, closed: true }), '#76a09a');
      k.add('gloss', lathe([[0, 0], [0.07, 0], [0.12, 0.012], [0.121, 0.015], [0.07, 0.006], [0, 0.005]], 26), '#fafaf7', [-0.06, 0.009, 0.02]); k.add('steel', lathe([[0.104, 0], [0.108, 0.002], [0.1, 0.03], [0.07, 0.056], [0.025, 0.066], [0.014, 0.068], [0.011, 0.078], [0.017, 0.088], [0.011, 0.094], [0, 0.095]], 26, { crease: 75 }), '#c9cfd1', [-0.06, 0.02, 0.02]);
      cup(k, 0.14, 0.009, -0.07, '#f7f6f1', '#7c4a26', 0.6); k.add('gloss', lathe([[0, 0], [0.025, 0], [0.045, 0.03], [0.043, 0.031], [0.024, 0.005], [0, 0.005]], 18), '#f7f6f1', [0.14, 0.009, 0.045]); k.add('gloss', ball(0.036, 0.008, 0.036, 12), '#e9c866', [0.14, 0.032, 0.045]);
      k.add('linen', rbox(0.045, 0.004, 0.17, 0.0018), '#fff', [-0.187, 0.011, 0.02]); for (const s of [-1, 1]) { k.add('steel', rbox(0.007, 0.002, 0.11, 0.0009), C.steel, [-0.187 + s * 0.009, 0.0145, 0.04]); k.add('steel', rbox(s < 0 ? 0.018 : 0.013, 0.002, 0.05, 0.0009), C.steel, [-0.187 + s * 0.009, 0.0145, -0.03]); }
    });
  }
  if (v === 3) { k.add('print', quad(0.17, 0.225, pr('crossword')), '#fff', [-0.02, y + 0.004, 0.02], [-PI / 2, 0, 0.25]); k.add('print', quad(0.18, 0.24, pr('news')), '#fff', [0.0, y + 0.001, 0.01], [-PI / 2, 0, -0.1]); k.add('plastic', tube([[0.05, y + 0.009, 0.07], [0.13, y + 0.005, 0.0]], 0.0042, { radial: 6 }), '#20262a'); cup(k, 0.25, y, -0.08, '#5f93a6', '#8a5a34', -0.4); }
  if (v === 4) { k.at([-0.06, y + 0.085, -0.02], [-0.35, 0.15, 0], () => { k.add('plastic', plate(rect(0.25, 0.175, 0.012, 4), 0.009, 0.003), '#2a3034'); k.add('screen', quad(0.232, 0.157, scr('tablet')), '#fff', [0, 0, 0.0052]); }); k.add('plastic', rbox(0.12, 0.012, 0.07, 0.004), '#59666b', [-0.07, y + 0.006, -0.03], [0, 0.15, 0]); k.add('plastic', plate(rect(0.06, 0.12, 0.008, 3), 0.008, 0.003), '#20262a', [0.2, y + 0.005, 0.03], [PI / 2, 0, 0.3]); tumbler(k, 0.3, y, -0.1); }
}

// ---------------- high-back armchair ----------------
// Upholstered block: bulged faces, soft edges. Flat faces are bulged away from the edges only.
function puff(w, h, d, r, b, seed = 0) {
  const g = rbox(w, h, d, r, 2, w > 0.3 ? [3, 1, 3] : [1, 1, 2]), p = g.attributes.position, n = g.attributes.normal, B = (a, H) => max(0, 1 - (a / H) ** 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), bx = B(x, w / 2), by = B(y, h / 2), bz = B(z, d / 2), nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i);
    p.setXYZ(i, x + nx * b * 0.4 * by * bz, y + ny * b * bx * bz * (1 + 0.15 * noise(x * 9 + seed, z * 9)), z + nz * b * 0.6 * bx * by);
    const X = nx + (abs(ny) > 0.7 ? Math.sign(ny) * ny * 2.4 * b * x / (w / 2) ** 2 * bz : 0), Z = nz + (abs(ny) > 0.7 ? Math.sign(ny) * ny * 2.4 * b * z / (d / 2) ** 2 * bx : 0), l = Math.hypot(X, ny, Z); n.setXYZ(i, X / l, ny / l, Z / l);
  }
  return g;
}
const pipeLoop = (w, d, y, r) => { const o = rect(w, d, r, 3); return tube([...o, o[0]].map(p => [p[0], y, p[1]]), 0.0045, { radial: 5, closed: true }); };
function armchair(k, v) {
  const [M, D] = v % 2 ? ['#3f8582', '#2f6a68'] : ['#4f728f', '#3d5a73'], W = '#b98a5c';
  k.add('vinyl', puff(0.52, 0.13, 0.54, 0.035, 0.014), M, [0, 0.415, 0.035], [-0.06, 0, 0]); if (!compact()) k.at([0, 0.415, 0.035], [-0.06, 0, 0], () => { k.add('vinyl', pipeLoop(0.512, 0.532, 0.045, 0.04), D); k.add('vinyl', pipeLoop(0.512, 0.532, -0.045, 0.04), D); });
  k.add('vinyl', rbox(0.51, 0.07, 0.5, 0.012), D, [0, 0.325, 0.02]);
  k.at([0, 0.46, -0.215], [-0.2, 0, 0], () => { // reclined back: lumbar, shoulder and winged head cushions
    k.add('vinyl', shade(rbox(0.53, 0.8, 0.05, 0.02, 2), () => 0.9), D, [0, 0.36, -0.055]);
    k.add('vinyl', puff(0.5, 0.115, 0.36, 0.035, 0.018, 3), M, [0, 0.165, 0.02], X90); k.add('vinyl', puff(0.5, 0.095, 0.2, 0.035, 0.012, 5), M, [0, 0.44, 0.012], X90);
    k.add('vinyl', puff(0.43, 0.11, 0.21, 0.04, 0.016, 7), M, [0, 0.645, 0.02], X90);
    for (const s of [-1, 1]) { k.add('vinyl', puff(0.07, 0.17, 0.25, 0.032, 0.008, 2), M, [s * 0.236, 0.63, 0.055], [PI / 2, 0, 0]); }
  });
  for (const s of [-1, 1]) {
    const x = s * 0.298;
    k.add('wood', tube(bends([[x, 0.0, 0.29], [x, 0.63, 0.3], [x, 0.655, -0.18], [x, 0.57, -0.33], [x, 0.0, -0.37]], 0.075, 5), 1, { section: rect(0.042, 0.034, 0.011, 1), up: [1, 0, 0] }), W);
    k.add('wood', rbox(0.03, 0.045, 0.62, 0.01), W, [x, 0.3, -0.035]); k.add('vinyl', puff(0.062, 0.03, 0.36, 0.014, 0.004), D, [x, 0.677, 0.07], [0.05, 0, 0]);
    for (const z of [0.29, -0.369]) k.add('plastic', cyl(0.021, 0.012, 0.003, 10), C.dark, [x, 0, z]);
  }
  for (const z of [0.25, -0.3]) k.add('wood', rbox(0.58, 0.04, 0.025, 0.008), W, [0, 0.3, z]);
  if (v === 3) k.at([sideOf(v) * 0.29, 0.703, 0.05], null, () => { // blanket thrown over the arm
    k.add('blanket', shade(surf((u, w) => { const s = w * 2 - 1, r = 0.045, L = 0.36, a = clamp(abs(s) * L - 0.02, 0, 1), q = Math.min(a / r, PI / 2); return [Math.sign(s) * (0.012 + r * sin(q) + 0.008 * sin(u * 11) * smooth(0.05, 0.3, a)), -r * (1 - cos(q)) - max(0, a - r * PI / 2) + 0.004 * sin(u * 7), (u - 0.5) * 0.3 + 0.01 * noise(w * 5, 2)]; }, 14, 18, { uv: (u, w) => [u * 0.3, w * 0.7] }), (X, Y) => 1 + Y * 0.6), '#d9b98a');
  });
}

// ---------------- privacy curtain ----------------
const TRACK_Y = 2.35, SA = -1.4, SB = 1.85, OUT = 2.45;
function track(k, f) {
  const p = bends([[f * SA, TRACK_Y, 0.004], [f * SA, TRACK_Y, OUT], [f * SB, TRACK_Y, OUT], [f * SB, TRACK_Y, 0.004]], 0.38, 6);
  k.add('gloss', tube(p, 1, { section: rect(0.022, 0.03, 0.006, 1), up: [0, 1, 0] }), '#eef1f1'); if (!compact()) k.add('matte', tube(p.map(q => q.clone().setY(TRACK_Y - 0.0152)), 1, { section: [[-0.004, 0], [0.004, 0], [0.004, 0.002], [-0.004, 0.002]], up: [0, 1, 0] }), '#59666b');
  if (compact()) {
    for (const [s,o] of [[SA,.95],[SA,2],[-.55,OUT],[1,OUT],[SB,2],[SB,.95]]) {
      k.add('gloss',lathe([[.007,0],[.007,ROOM.h-TRACK_Y]],6),'#eef1f1',[f*s,TRACK_Y,o]);
    }
    return;
  }
  for (const s of [SA, SB]) k.add('plastic', rbox(0.07, 0.07, 0.014, 0.006), '#eef1f1', [f * s, TRACK_Y, 0.007]);
  for (const [s, o] of [[SA, 0.95], [SA, 2.0], [-0.55, OUT], [1.0, OUT], [SB, 2.0], [SB, 0.95]]) { k.add('gloss', cyl(0.0065, ROOM.h - TRACK_Y - 0.012, 0.001, 8), '#eef1f1', [f * s, TRACK_Y + 0.012, o]); k.add('gloss', lathe([[0.007, 0], [0.012, 0.004], [0.034, 0.016], [0.034, 0.02], [0, 0.02]], 14), '#eef1f1', [f * s, ROOM.h - 0.02, o]); k.add('plastic', rbox(0.03, 0.02, 0.03, 0.005), '#cfd6d7', [f * s, TRACK_Y + 0.02, o]); }
}
function cloth(k, x, z0, L, N, seed) {
  const H = 1.97, top = TRACK_Y - 0.045, seg = compact() ? 4 : 8, cloth = N * 0.36;
  const jit = i => 0.8 + 0.4 * abs(noise(i * 1.7, seed)), F = (u, w) => {
    const q = u * N, i = Math.floor(q), ph = q * 2 * PI + 0.5 * noise(q * 0.8 + seed, 4) * w, A = (0.05 + 0.034 * smooth(0, 0.3, w)) * lerp(jit(i), jit(i + 1), smooth(0, 1, q - i)) * (1 + 0.12 * noise(q * 0.9, w * 2.2 + seed));
    const om = 0.17 * L / N * sin(ph * 2) * (0.5 + 0.7 * w), sway = 0.012 * w * noise(u * 3 + seed, w * 1.5);
    const end = smooth(0, 0.3 / N, u) * smooth(0, 0.3 / N, 1 - u);
    return [x + A * sin(ph) * (0.35 + 0.65 * end) + sway, top - w * H - (w > 0.98 ? 0.004 * sin(ph * 2) : 0) - 0.006 * (1 - w) * abs(cos(ph)) * smooth(0.06, 0, w), z0 + L * u + om + 0.014 * w * noise(q * 0.7, seed + 6)];
  };
  const rows = compact() ? [0,.215,.62,1] : [0, 0.025, 0.12, 0.215, 0.4, 0.62, 0.85, 1], g = surf(F, N * seg, rows.length - 1, { uv: (u, w) => [u * cloth, 1 - w], grid: { u: Array.from({ length: N * seg + 1 }, (_, i) => i / (N * seg)), v: rows } });
  const p = g.attributes.position, K = new Float32Array(p.count), C0 = N * seg + 1;
  for (let i = 0; i < p.count; i++) { const e = abs(p.getX(i) - x) / 0.085, w = rows[i / C0 | 0]; K[i] = (0.5 + 0.5 * smooth(0, 0.8, e)) * (1 - 0.12 * smooth(0.8, 1, w)); }
  g.setAttribute('k', new g.attributes.position.constructor(K, 1));
  k.add('curtain', g, '#86bdb8');
  if (compact()) {
    for (let i=0;i<N;i++) {
      const q=F(i/N,0);
      k.add('plastic',quad(.009,.05),'#eef1f1',[x,TRACK_Y-.03,q[2]],[0,PI/2,0]);
      k.add('plastic',quad(.009,.05),'#eef1f1',[x,TRACK_Y-.03,q[2]],[0,-PI/2,0]);
    }
    return;
  }
  for (let i = 0; i <= N; i++) for (const h of [0.25]) { const u = clamp((i + h) / N, 0, 1), q = F(u, 0); if (i < N) { k.add('plastic', box(0.004, 0.04, 0.008), '#f1f3f3', [(q[0] + x) / 2, TRACK_Y - 0.032, q[2]]); k.add('plastic', box(abs(q[0] - x) + 0.004, 0.004, 0.005), '#f1f3f3', [(q[0] + x) / 2, TRACK_Y - 0.05, q[2]]); } }
}

// ---------------- exports ----------------
const four = v => (v >= 1 && v <= 4 ? v : 1);
export const props = {
  headwall: v => ({ baked: once('headwall' + v, k => headwall(k, v)), colliders: [] }),
  monitor: v => ({ baked: once('monitor' + v, k => monitor(k, v)), colliders: [], interactive: 'monitor' }),
  ivstand: v => ({ baked: once('iv' + v, k => ivstand(k, v)), colliders: [{ x: 0, z: 0, w: 0.46, d: 0.46 }], interactive: 'ivstand' }),
  cabinet: v => ({ baked: [...once('cabbase', cabinetBase), ...once('cabtop' + v, k => cabinetTop(k, v))], colliders: [{ x: 0, z: 0, w: 0.46, d: 0.44 }], interactive: 'cabinet' }),
  overbed: v => { const f = sideOf(v); return { baked: [...once('overbase' + f, k => overbedBase(k, f)), ...once('overtop' + v, k => overbedTop(k, v))], colliders: [{ x: f * 0.035, z: 0, w: 0.91, d: 0.44 }], interactive: 'overbed' }; },
  armchair: v => ({ baked: once('chair' + (v === 3 ? 3 : v % 2 ? 1 : 2), k => armchair(k, v)), colliders: [{ x: 0, z: -0.03, w: 0.66, d: 0.76 }], interactive: 'armchair' }),
  curtain: v => {
    const f = sideOf(v), LA = [0.62, 0.56, 1.0, 0.7][v - 1], NA = [9, 8, 10, 9][v - 1], LB = [0.46, 0.44, 0.42, 0.46][v - 1];
    return { children: { track: once('track' + f, k => track(k, f)), cloth: once('cloth' + v, k => { cloth(k, f * SA, 0.1, LA, NA, v); cloth(k, f * SB, 0.09, LB, 7, v + 5); }) }, interactive: 'curtain',
      colliders: [{ x: f * SA, z: 0.08 + LA / 2, w: 0.2, d: LA + 0.08 }, { x: f * SB, z: 0.08 + LB / 2, w: 0.2, d: LB + 0.08 }] };
  },
};
for (const t in props) { const fn = props[t]; props[t] = v => fn(four(v)); }
