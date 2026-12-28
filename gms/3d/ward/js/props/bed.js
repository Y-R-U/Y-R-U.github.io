import { rbox, plate, roundPoly, rect, tube, bends, spline, coil, lathe, cyl, surf, pillow, pillowSeam, quad, shade, noise, ridge, smooth, clamp, lerp, detail } from './geo.js';
import { once } from './kit.js';
import { region } from './textures.js';
import { C, castor } from './parts.js';

const { sin, cos, PI, abs, min, max, exp } = Math;
const PT = 0.52, MH = 0.15, HW = 0.44, L = 1.965, Z0 = 0.985, HINGE = 1.06;

// Cloth and mattress are modelled flat (y = height above platform, z = Z0 - t) then bent along this path.
function makePath(back) {
  const N = 400, T = [], dt = 2.2 / N, th = t => back * smooth(HINGE - 0.13, HINGE + 0.13, t);
  let y = PT, z = Z0; for (let i = 0; i <= N; i++) { T.push([y, z]); const a = th((i + 0.5) * dt); y += sin(a) * dt; z -= cos(a) * dt; }
  const at = t => { const a = th(t); if (t < 0) return [PT, Z0 - t, a]; const f = min(N - 1e-3, t / dt), i = f | 0; return [lerp(T[i][0], T[i + 1][0], f - i), lerp(T[i][1], T[i + 1][1], f - i), a]; };
  const pt = (x, y, z) => { const [by, bz, a] = at(Z0 - z); return [x, by + y * cos(a), bz + y * sin(a)]; };
  const bend = g => {
    const p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const a = at(Z0 - p.getZ(i))[2], q = pt(p.getX(i), p.getY(i), p.getZ(i)), ny = n.getY(i), nz = n.getZ(i);
      p.setXYZ(i, ...q); n.setXYZ(i, n.getX(i), ny * cos(a) - nz * sin(a), nz * cos(a) + ny * sin(a));
    }
    return g;
  };
  return { at, pt, bend };
}

const wrapEdge = (s, H, r) => { if (s <= H - r) return [s, 0]; const f = (s - H + r) / r; return f < PI / 2 ? [H - r + r * sin(f), r * (1 - cos(f))] : [H, r + s - (H - r) - r * PI / 2]; };
// Lateral sample positions (arc distances): dense round the mattress edge, sparse on the flat.
function latGrid(l, r, flat) {
  const D = detail(), n = Math.max(3, Math.round(flat * D)), side = h => [...[1, 0.66, 0.33].map(k => HW + k * h), HW, HW - 0.013, HW - 0.028, HW - 0.05], out = [...side(l).map(x => -x)];
  for (let i = 1; i < n; i++) out.push(lerp(-(HW - 0.05), HW - 0.05, i / n));
  return [...out, ...side(r).reverse()];
}
// lat: signed arc distance across the bed, t: arc distance from the foot.
function draper({ wr = 0.004, seed = 1, lump = null, wave = 0.008, freq = 13, head = false, lift = 0 }) {
  return (lat, t, off) => {
    const [wx, dx] = wrapEdge(abs(lat), HW + off, 0.045 + off), S = Math.sign(lat);
    let tt = t, dz = 0;
    if (t < 0.045) { const [q, d] = wrapEdge(0.045 - t, 0.045 + off, 0.045 + off); tt = 0.045 - q; dz = d; }
    if (head && t > L - 0.045) { const [q, d] = wrapEdge(t - L + 0.045, 0.045 + off, 0.045 + off); tt = L - 0.045 + q; dz = d; }
    const hang = smooth(0.03, 0.2, dx), top = 1 - smooth(0.0, 0.05, dx + dz);
    let h = wr * (ridge(lat * 3.2 + t * 2.1 + seed * 3, t * 2.4 - lat * 1.2) * 1.8 + noise(lat * 5 + seed, t * 5) * 0.7 + ridge(t * 7 + seed, lat * 2.6) * 0.7 + lift);
    if (lump) h += lump(wx * S, tt);
    const dd = max(dx, dz), out = hang * wave * (lift + sin(t * freq + seed * 2 + noise(t * 4, seed) * 2.4) + 0.5 * noise(t * 11, seed * 3)) + (1 - top) * wr * 0.6 * noise(t * 8, seed + 5);
    return [clamp(wx * S + out * S, -0.469, 0.469), MH + off - dd + h * top + hang * 0.01 * noise(t * 5, seed + 9), Z0 - tt];
  };
}

function base(k) {
  const frame = C.frame, G = '#cfd6d8';
  // wheeled chassis
  for (const s of [-1, 1]) {
    k.add('gloss', rbox(0.05, 0.055, 1.66, 0.012), frame, [s * 0.29, 0.2, 0]);
    k.add('gloss', rbox(0.86, 0.055, 0.075, 0.016), frame, [0, 0.2, s * 0.79]);
    k.add('plastic', rbox(0.1, 0.05, 0.12, 0.02, 2), G, [-0.385, 0.2, s * 0.79]); k.add('plastic', rbox(0.1, 0.05, 0.12, 0.02, 2), G, [0.385, 0.2, s * 0.79]);
  }
  for (const [x, z, y] of [[-0.385, -0.79, 0.3], [0.385, -0.79, -0.4], [-0.385, 0.79, 2.7], [0.385, 0.79, 3.5]]) castor(k, x, z, { r: 0.066, w: 0.026, yaw: y, seg: 15 });
  // foot-end brake bar with green/red pedals
  k.add('steel', tube(bends([[-0.3, 0.17, 0.82], [-0.3, 0.145, 0.915], [0.3, 0.145, 0.915], [0.3, 0.17, 0.82]], 0.03, 3), 0.008, { radial: 7 }), C.steel);
  for (const s of [-1, 1]) { k.add('plastic', rbox(0.075, 0.014, 0.05, 0.006, 2), s < 0 ? C.green : C.red, [s * 0.2, 0.156, 0.925], [0.2, 0, 0]); }
  // moulded shroud, lift columns, actuator box
  k.add('plastic', shade(rbox(0.5, 0.075, 1.24, 0.034, 2), (x, y) => y < 0 ? 0.8 : 1), '#dfe4e5', [0, 0.252, 0]);
  for (const z of [-0.42, 0.42]) {
    k.add('plastic', rbox(0.24, 0.05, 0.2, 0.02), '#8b979b', [0, 0.3, z]);
    k.add('steel', rbox(0.16, 0.16, 0.12, 0.018), '#aeb6b9', [0, 0.36, z]);
    k.add('plastic', rbox(0.2, 0.03, 0.17, 0.012), C.dark, [0, 0.43, z]);
  }
  k.add('plastic', rbox(0.2, 0.08, 0.3, 0.02), C.dark, [0.12, 0.42, 0.02]);
  k.add('screen', quad(0.012, 0.006, region('screen', 'green')), '#fff', [0.221, 0.43, 0.06], [0, PI / 2, 0]);
  k.add('steel', tube([[0, 0.41, 0.36], [0, 0.42, 0.12]], 0.02, { radial: 8 }), '#9aa3a6');
  // upper frame
  for (const s of [-1, 1]) {
    k.add('gloss', rbox(0.035, 0.05, 1.99, 0.012), frame, [s * 0.425, 0.46, 0]);
    k.add('gloss', rbox(0.86, 0.05, 0.04, 0.012), frame, [0, 0.46, s * 0.985]);
    k.add('gloss', rbox(0.82, 0.035, 0.035, 0.01), frame, [0, 0.452, s * 0.42]);
    for (const z of [-1.045, 1.045]) { // corner bumper rollers
      k.add('plastic', lathe([[0, 0], [0.034, 0], [0.042, 0.007], [0.042, 0.021], [0.034, 0.028], [0, 0.028]], 14), '#98a4a8', [s * 0.462, 0.44, z]);
      k.add('gloss', rbox(0.05, 0.03, 0.07, 0.01), frame, [s * 0.44, 0.452, z * 0.965]);
      k.add('steel', cyl(0.009, 0.014, 0.002, 8), C.steel, [s * 0.462, 0.466, z]);
    }
  }
  // moulded head and foot boards with hand holes and a laminate inset on both faces
  const board = (top, z) => {
    const o = roundPoly([[-0.462, 0.47, 0.05], [0.462, 0.47, 0.05], [0.487, top - 0.16, 0.2], [0.4, top - 0.012, 0.09], [0, top + 0.012, 2.5], [-0.4, top - 0.012, 0.09], [-0.487, top - 0.16, 0.2]], 0.05, 5);
    const holes = [-1, 1].map(s => rect(0.2, 0.044, 0.022, 4, s * 0.24, top - 0.075));
    k.add('plastic', plate(o, 0.034, 0.015, { holes, s: z > 0 ? 2 : 1 }), '#f1f3f2', [0, 0, z]);
    const ins = roundPoly([[-0.4, 0.52], [0.4, 0.52], [0.415, top - 0.16, 0.06], [0, top - 0.135, 2.5], [-0.415, top - 0.16, 0.06]], 0.04, 4);
    for (const s of z > 0 ? [-1, 1] : [1]) k.add('wood', plate(ins, 0.006, 0.0025), C.wood, [0, 0, z + s * 0.0165]);
    for (const s of [-1, 1]) k.add('steel', cyl(0.014, 0.1, 0.002, 10), C.steel, [s * 0.3, 0.39, z * 0.982]);
  };
  board(1.09, -1.04); board(0.97, 1.04);
  // foot-end controller
  k.at([0.17, 0.735, 1.063], [-0.06, 0, 0], () => {
    k.add('plastic', rbox(0.33, 0.125, 0.03, 0.012, 2), C.dark, [0, 0, 0.004]);
    k.add('print', quad(0.3, 0.0985, region('print', 'bedpanel')), '#fff', [0, 0, 0.0198]);
    k.add('plastic', rbox(0.28, 0.016, 0.026, 0.006), C.dark, [0, 0.068, 0.0]);
  });
  // clipboard with observation chart
  k.at([-0.235, 0.7, 1.064], [-0.05, 0, 0], () => {
    k.add('wood', plate(rect(0.225, 0.315, 0.012, 3), 0.005, 0.0015), '#b48a5c');
    k.add('print', quad(0.2, 0.272, region('print', 'chart')), '#fff', [0, -0.012, 0.0036]);
    k.add('steel', rbox(0.09, 0.026, 0.012, 0.005), C.steel, [0, 0.138, 0.006]); k.add('steel', tube(bends([[-0.028, 0.15, 0], [-0.028, 0.18, 0], [0.028, 0.18, 0], [0.028, 0.15, 0]], 0.014, 3), 0.0028, { radial: 5 }), C.steel);
  });
}

function railShape(len, h, dip) {
  const o = roundPoly([[-len / 2 + 0.03, 0, 0.06], [len / 2 - 0.03, 0, 0.06], [len / 2, h * 0.62, 0.12], [len / 2 - 0.1, h - dip, 0.1], [0, h - dip * 0.25, 0.9], [-len / 2 + 0.07, h, 0.09], [-len / 2, h * 0.7, 0.1]], 0.06, 3);
  const lo = [], w = (len - 0.2) / 2;
  for (const s of [-1, 1]) lo.push(roundPoly([[s * (w / 2 + 0.018) - w / 2 + 0.01, h * 0.56], [s * (w / 2 + 0.018) + w / 2 - 0.01, h * 0.56], [s * (w / 2 + 0.018) + w / 2 - 0.02, h * 0.8 - (s > 0 ? dip * 0.8 : 0)], [s * (w / 2 + 0.018) - w / 2 + 0.02, h * 0.8 - (s > 0 ? dip * 0.4 : 0)]], 0.034, 2));
  return plate(o, 0.028, 0.012, { holes: lo, s: 1 });
}
// Side rail: outline x runs along the bed toward the foot.
function rail(k, side, kind, up, back) {
  const head = kind === 'head', len = head ? 0.8 : 0.66, z = head ? -0.545 : 0.24, h = 0.37, y = up ? 0.615 : 0.1, x = side * 0.488;
  const g = once('rail' + kind, q => q.add('plastic', railShape(len, h, head ? 0.05 : 0.03), '#eef1f1'))[0][1];
  const draw = () => {
    k.add('plastic', g, '#ffffff', [x, y, z], [0, -PI / 2, 0]);
    for (const s of [-0.22, 0.22]) {
      k.add('plastic', rbox(0.02, up ? 0.2 : 0.16, 0.055, 0.009), '#7d8a8f', [side * 0.462, up ? 0.56 : 0.39, z + s * (len / 0.8)]);
      k.add('steel', cyl(0.013, 0.012, 0.002, 10), C.steel, [side * 0.471, up ? 0.655 : 0.34, z + s * (len / 0.8)], [0, 0, -side * PI / 2]);
    }
    if (head) for (const s of [-1, 1]) k.add('print', quad(0.15, 0.074, region('print', 'railpanel')), '#fff', [x + s * 0.0146, y + 0.1, z + 0.1], [0, s * PI / 2, 0]);
    else k.add('plastic', rbox(0.012, 0.03, 0.11, 0.005), C.orange, [x + side * 0.012, y + 0.075, z]);
  };
  if (up && head && back) { const hz = Z0 - HINGE, c = cos(back), s = sin(back); k.at([0, PT - (PT * c - hz * s), hz - (PT * s + hz * c)], [back, 0, 0], draw); } else draw();
}

function handset(k, x, y, z, side) {
  k.at([x, y, z], [0, side * PI / 2, 0], () => {
    k.add('plastic', rbox(0.062, 0.15, 0.024, 0.01, 2), C.dark, [0, 0, 0.014]);
    k.add('print', quad(0.05, 0.119, region('print', 'call')), '#fff', [0, 0.002, 0.0268]);
    k.add('plastic', rbox(0.03, 0.03, 0.02, 0.006), C.dark, [0, 0.08, 0.004]);
    k.add('matte', tube(coil([0, -0.075, 0.014], [0.05, -0.27, 0.0], 9, 0.009, 5), 0.0028, { radial: 3 }), '#4a5459');
  });
}

const V = {
  1: { back: 0.14, seed: 1, rails: [0, 0] },
  2: { back: 0.5, seed: 4, rails: [0, 1] },
  3: { back: 0.33, seed: 7, rails: [1, 0] },
  4: { back: 0.74, seed: 11, rails: [1, 1] },
};

function soft(k, n, compact = false) {
  const v = V[n], P = makePath(v.back), side = n % 2 ? -1 : 1, D = detail(), q = a => max(6, Math.round(a * D));
  const put = (m, g, c) => k.add(m, P.bend(g), c);
  if (!compact) {
  // platform sections
  for (const [a, b] of [[0.0, 0.42], [0.435, 0.72], [0.735, 0.97], [1.02, 1.95]]) {
    const len = b - a; put('plastic', rbox(0.84, 0.026, len, 0.01, 1, [1, 1, b > 1 ? 8 : 1]).translate(0, -0.014, Z0 - (a + b) / 2), '#aeb9bd');
  }
  if (v.back > 0.2) for (const s of [-0.2, 0.2]) k.add('steel', tube([[s, 0.44, -0.3], P.pt(s, -0.03, Z0 - HINGE - 0.52)], 0.013, { radial: 8 }), C.steel);
  // mattress: wipe-clean cover with welted seams
  put('vinyl', rbox(HW * 2 - 0.014, MH - 0.024, L - 0.012, 0.028, 1, [1, 1, 18]).translate(0, MH / 2 - 0.012, Z0 - L / 2), '#4f7d9f');
  const pipe = []; for (const [x, z0, z1] of [[HW, Z0 - 0.02, Z0 - L + 0.02], [-HW, Z0 - L + 0.02, Z0 - 0.02]]) for (let i = 0; i <= 22; i++) pipe.push([x, 0.03, lerp(z0, z1, i / 22)]);
  pipe.push(pipe[0]); k.add('vinyl', tube(pipe.map(p => P.pt(...p)), 0.0045, { radial: 5, closed: true }), '#3c6484');
  }
  // fitted sheet
  const slept = n === 3 || n === 2, dent = slept ? (x, t) => -0.012 * exp(-((x / 0.2) ** 2 + ((t - 1.15) / 0.35) ** 2)) : null;
  const sh = draper({ wr: slept ? 0.006 : 0.0025, seed: v.seed + 20, wave: 0.0015, freq: 9, head: true, lump: dent });
  const px = n === 3 ? 0.05 : 0, pz = 1.69;
  const nearPillow = (x, z) => { const a = max(abs(x - px) - 0.33, 0), b = max(abs(Z0 - z - pz) - 0.21, 0); return 1 - 0.34 * exp(-(a * a + b * b) / 0.0016); };
  const cover = A => n === 1 ? 1.2 : n === 4 ? -1 : n === 3 ? 0.86 : 1.02 - 0.34 * smooth(0.15, 1.05, side > 0 ? (A / (HW + 0.2) + 1) / 2 : 1 - (A / (HW + 0.2) + 1) / 2);
  const SW = HW + 0.09, sg = latGrid(0.09, 0.09, n === 1 ? 6 : 12).map(x => (x / SW + 1) / 2), tg = [-0.07, -0.02, 0, 0.015, 0.03, 0.05]; const t0 = n === 4 ? 0.05 : n === 1 ? 1.0 : 0.6; if (n !== 4) tg.push(0.3, t0); for (let i = 1, m = q(n === 4 ? 26 : n === 1 ? 9 : 18); i <= m; i++) tg.push(lerp(t0, L - 0.05, i / m)); tg.push(L - 0.03, L - 0.015, L, L + 0.02, L + 0.07);
  if (compact) {
    sg.splice(0, sg.length, ...[-SW,-.448,-.415,-.22,0,.22,.415,.448,SW].map(x => (x/SW+1)/2));
    tg.splice(0, tg.length, -.07,.04,.86,1.06,1.24,1.9,1.96,2.035);
  }
  put('linen', shade(surf((a, b) => { const t = lerp(-0.07, L + 0.07, b), A = (a * 2 - 1) * SW; return sh(A * (1 + (abs(a - 0.5) > 0.49 ? 0.014 * sin(b * 19 + n) : 0)), t, 0.003 - (compact ? 0.017 : 0.011) * smooth(cover(A), cover(A) - 0.06, t)); }, sg.length - 1, tg.length - 1, { uv: (a, b) => [a * 1.2, b * 2.1], grid: { u: sg, v: tg.map(t => (t + 0.07) / (L + 0.14)) } }), (x, y, z) => nearPillow(x, z) * (y < 0.1 ? 0.93 : 1)), '#f3f5f4');
  // pillows
  const pil = (w, h, d, x, y, t, ry, o, tilt = 0) => {
    const g = pillow(w, h, d, { nu: compact ? 6 : o.under ? 26 : 18, nv: compact ? 5 : o.under ? 20 : 14, ...o }), s = !compact && pillowSeam(w, h, d, o);
    if (o.under) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, max(min(p.getY(i), 0.012), p.getY(i) - o.under(p.getX(i), p.getZ(i)))); g.computeVertexNormals(); }
    const M = a => { const c = cos(ry), f = sin(ry), ct = cos(tilt), st = sin(tilt); const Y = a[1] * ct - a[2] * st, Z = a[1] * st + a[2] * ct; return [a[0] * c + Z * f + x, Y + y, -a[0] * f + Z * c + Z0 - t]; };
    g.rotateX(tilt).rotateY(ry).translate(x, y, Z0 - t); put('linen', shade(g, (X, Y, Z, nx, ny) => ny < -0.1 ? 0.72 : 1), C.linen);
    if (!compact) k.add('linen', tube(s.map(a => P.pt(...M(a))), 0.0034, { radial: 4, closed: true }), '#e6eae9');
  };
  if (n === 1) { // somebody lies here: a hollow for the head, a groove for the neck, and the near edge pressed down by the shoulders
    const under = (x, z) => 0.062 * exp(-((x / 0.125) ** 2 + ((z + 0.03) / 0.13) ** 2)) + 0.03 * exp(-((x / 0.1) ** 2 + ((z - 0.13) / 0.08) ** 2)) + 0.07 * exp(-((x / 0.26) ** 4)) * smooth(0.09, 0.2, z);
    pil(0.7, 0.13, 0.45, 0, MH + 0.002, pz + 0.035, 0, { seed: 1, crease: 0.004, under }); }
  if (n === 2) pil(0.7, 0.155, 0.45, 0, MH - 0.004, pz, 0.05, { seed: 3, crease: 0.007, dent: [0.02, 0.03, 0.16, 0.045] });
  if (n === 3) pil(0.7, 0.15, 0.45, px, MH - 0.004, pz - 0.02, -0.2, { seed: 6, crease: 0.01, dent: [-0.04, 0.02, 0.17, 0.06], pinch: 0.09 });
  if (n === 4) { pil(0.7, 0.14, 0.45, 0, MH - 0.002, pz + 0.01, 0.02, { seed: 8 }); pil(0.68, 0.14, 0.43, -0.02, MH + 0.105, pz - 0.05, -0.05, { seed: 9, crease: 0.008, dent: [0, 0.03, 0.15, 0.03] }, 0.1); }

  // blanket
  const blanket = (dr, hangL, hangR, t1, c, { foldW = 0.24, foldR = 0.01, flat = 11, nv = 26 } = {}) => {
    const lat = (a) => a < 0.5 ? lerp(-(HW + hangL), 0, a * 2) : lerp(0, HW + hangR, a * 2 - 1);
    const wob = (a, b) => 0.006 * noise(b * 9 + n, a > 0.5 ? 3 : 7);
    const f = (a, b, off = 0.012) => { const A = lat(a) + (a < 0.02 || a > 0.98 ? wob(a, b) : 0); return dr(A, lerp(-0.09, t1(a), b), off); };
    const ug = latGrid(hangL, hangR, flat).map(x => x < 0 ? (x / (HW + hangL) + 1) / 2 : 0.5 + x / (HW + hangR) / 2), m = q(nv), vg = [0, 0.028, 0.05, 0.063, 0.075, 0.09]; for (let i = 1; i <= m; i++) vg.push(lerp(0.09, 1, i / m));
    if (compact) {
      ug.splice(0, ug.length, ...[-HW-hangL,-.46,-.413,-.25,-.1,0,.12,.28,.413,.46,HW+hangR].map(x => .5+x/(2*(HW+(x<0?hangL:hangR)))));
      const rows = n === 3 ? [0,.06,.092,.14,.21,.32,.43,.54,.65,.75,.84,.92,1]
        : [0,.05,.08,.13,.3,.52,.7,.78,.86,1];
      vg.splice(0, vg.length, ...rows);
    }
    put('blanket', shade(surf((a, b) => f(clamp(a, -0.01, 1.01), b), ug.length - 1, vg.length - 1, { uv: (a, b) => [lat(a), lerp(0, t1(a), b)], grid: { u: ug, v: vg } }), (x, y) => 1 - 0.3 * smooth(MH - 0.02, MH - 0.2, y)), c);
    if (!compact) {
    const hem = []; for (let i = 0; i <= 26; i++) hem.push(f(0, i / 26, 0.009)); for (const a of ug.slice(1)) hem.push(f(a, 1, 0.009)); for (let i = 1; i <= 26; i++) hem.push(f(1, 1 - i / 26, 0.009));
    k.add('blanket', tube(hem.map(p => P.pt(...p)), 0.0062, { radial: 5 }), c);
    }
    if (!foldW) return;
    // top sheet folded back over the blanket: down-turned lap, bullnose, return underneath
    const len = foldW + PI * foldR + 0.05, ga = 1.03;
    const F = (a, b) => {
      const s = clamp(b, -0.02, 1.02) * len, A = lat(0.5 + (a - 0.5) * ga), T = t1(a) + 0.012; let t, off;
      if (s < foldW) { t = T - foldW + s; off = 0.012 + foldR * 2 * smooth(0, 0.03, s) + 0.004; } else if (s < foldW + PI * foldR) { const w = (s - foldW) / foldR; t = T + foldR * sin(w); off = 0.016 + foldR * (1 + cos(w)); } else { t = T - (s - foldW - PI * foldR); off = 0.014; }
      return dr(A, t + 0.006 * noise(A * 6, n + 2) * (1 - 0.6 * smooth(foldW * 0.7, foldW, s)), off + 0.0025 * noise(A * 9 + n, t * 14));
    };
    const bg = [0, 0.1, 0.25, 0.5, 0.75, 0.93].map(x => x * foldW / len); for (let i = 0; i <= 5; i++) bg.push((foldW + PI * foldR * i / 5) / len); bg.push(1);
    if (compact) bg.splice(0,bg.length,0,.12*foldW/len,foldW/len,(foldW+PI*foldR*.55)/len,1);
    const g = surf(F, ug.length - 1, bg.length - 1, { uv: (a, b) => [lat(a) * 0.8 + 0.3, b * len], grid: { u: ug, v: bg } });
    put('linen', shade(g, (x, y) => 1 - 0.2 * smooth(MH - 0.02, MH - 0.2, y)), '#fbfcfb');
    if (compact) return;
    const e = ug.map(a => P.pt(...F(a, 0))); k.add('linen', tube(e, 0.0036, { radial: 5 }), '#e3e8e8');
  };
  if (n === 1) blanket(draper({ lift: 0.7, wr: 0.0028, seed: 1, wave: 0.006, freq: 11 }), 0.2, 0.2, () => 1.36, C.blanket);
  if (n === 2) { // corner turned down toward the open side
    const s = side; blanket(draper({ lift: 0.7, wr: 0.005, seed: 4, wave: 0.009 }), 0.21, 0.21, a => 1.14 - 0.36 * smooth(0.15, 1.05, s > 0 ? a : 1 - a), C.blanket, { foldW: 0.34, foldR: 0.017, flat: 14, nv: 34 });
  }
  if (n === 3) {
    const l = (x, t) => 0.045 * exp(-(((x + 0.05 - 0.12 * sin(t * 4)) / 0.13) ** 2)) * smooth(0.1, 0.5, t) + 0.035 * exp(-(((t - 0.86 - x * 0.25) / 0.055) ** 2)) + 0.028 * exp(-(((t - 0.71 + x * 0.3) / 0.045) ** 2)) + 0.012 * noise(x * 8, t * 8) * smooth(0.3, 0.7, t);
    blanket(draper({ lift: 0.7, wr: 0.009, seed: 7, wave: 0.012, freq: 16, lump: l }), side > 0 ? 0.13 : 0.235, side > 0 ? 0.235 : 0.13, a => 0.98 + 0.07 * sin(a * 7 + 1) - 0.1 * a, C.blanket, { foldW: 0.2, foldR: 0.02, flat: 22, nv: 48 });
  }
  if (n === 4) { // blanket folded in layers across the foot
    const dr = draper({ wr: 0.003, seed: 11 });
    for (let i = 0; i < 3; i++) {
      const w = 0.76 - i * 0.006, d = 0.36 - i * 0.006, h = 0.026, g = compact ? rbox(w,h,d,.012) : rbox(w, h, d, 0.0125, 2, [8, 1, 4]), p = g.attributes.position;
      for (let j = 0; j < p.count; j++) { const X = p.getX(j), Z = p.getZ(j); p.setXYZ(j, X + 0.004 * noise(Z * 12, i * 3), p.getY(j) + 0.005 * noise(X * 5 + i, Z * 6) + 0.0035 * ridge(X * 3 + i * 2, Z * 4), Z + 0.005 * noise(X * 7, i * 5 + 2)); }
      k.add('blanket', shade(g, (x, y, z, nx, ny) => abs(ny) < 0.6 ? 0.86 : 1), i % 2 ? '#8ab1c5' : C.blanket, [0.0 + i * 0.002, PT + MH + 0.018 + i * 0.0245, 0.72], [0, 0.015 * (i - 1.5), 0]);
    }
  }
  if (compact) return;
  [-1, 1].forEach((s, i) => { rail(k, s, 'head', v.rails[i], v.back); rail(k, s, 'foot', 0); });
  const up = [-1, 1].find((s, i) => v.rails[i]);
  if (up) { const a = v.back, y = 0.86 - PT, z = -0.24 - (Z0 - HINGE); handset(k, up * 0.506, PT + y * cos(a) - z * sin(a) - 0.09, Z0 - HINGE + y * sin(a) + z * cos(a), up); } else handset(k, side * 0.505, 0.4, -0.3, side);
}

export const bed = v => {
  const n = V[v] ? v : 1;
  return { baked: [...once('bedbase', base), ...once('bedsoft' + n, k => soft(k, n))], colliders: [{ x: 0, z: 0, w: 1.02, d: 2.15 }], interactive: 'bed' };
};

export { soft, makePath, V, PT, HINGE, Z0 };
