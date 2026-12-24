// Head field. Millimetres; origin on the mid-sagittal plane, y = pupil height, z = 0 at the tragus, face toward +z.
import { clamp, mix, ss, smin, smax, gs, g3, ell, cap, chain, soft, spline } from './sdf.mjs';

export const MAN = {
  top: 111, menton: -114, backZ: -97, craniumW: 75.5, craniumY: 30, foreheadZ: 97,
  zf: [[-122, 62], [-114, 82], [-104, 92], [-92, 92], [-80, 93], [-67, 96], [-52, 95], [-40, 91.5], [-25, 89], [-8, 88], [6, 90], [16, 95], [26, 98.5], [40, 99], [56, 96.5], [72, 89]],
  wd: [[-120, 20], [-112, 32], [-102, 42.5], [-90, 50], [-78, 55.5], [-62, 60.5], [-45, 65], [-28, 69], [-12, 69.5], [4, 67.5], [18, 66], [34, 68.5], [52, 70], [72, 66]],
  zc: [[-114, 40], [-95, 26], [-78, 16], [-50, 14], [-20, 10], [20, 4], [60, 0]],
  sq: [[-115, 2.2], [-95, 2.3], [-70, 2.4], [-45, 2.5], [-20, 2.4], [5, 2.4], [30, 2.4], [60, 2.3]],
  jawDrop: 0, jawK: 13, chinW: 17, chinZ: 5, chinY: -102, gonion: 5,
  ex: 32, ey: 0, ez: 78.5, er: 12.6, lidR: 14.25, inX: -15.6, inY: -1.9, outX: 14.8, outY: 1.4, lidU: 4.7, lidL: 4.9, crease: 6.6, creaseD: 0.5, hood: 0.8, orbit: 0.85, lidFill: 1.7,
  brow: 0.7, browY: 16.5, browZ: 0, cheek: 1, cheekFat: 0, nasolabial: 0.6, bag: 0.4,
  noseBridgeZ: 0, noseTipZ: 0, noseTipY: 0, noseW: 1, noseTipR: 7.8, cheekFull: 0, bump: 1.2,
  my: -67.5, mw: 26, lipU: 7.6, lipL: 9.4, lipFU: 3.4, lipFL: 3.8, cupid: 1.5, smile: 1.2,
  ear: 1, neckR: 57, neckBack: 0, adam: 1, scm: 1, shoulderY: -196,
};
export const WOMAN = { ...MAN,
  top: 108, menton: -105, backZ: -91, craniumW: 72.5, craniumY: 30, foreheadZ: 93,
  zf: [[-114, 58], [-105, 79], [-96, 88.5], [-85, 88.5], [-75, 89.5], [-62, 92.5], [-48, 91.5], [-37, 88.5], [-23, 86], [-7, 85.5], [6, 88], [16, 92.5], [26, 95.5], [40, 96.5], [56, 94], [72, 86]],
  wd: [[-112, 14], [-104, 25], [-95, 33.5], [-84, 41.5], [-72, 47.8], [-57, 54], [-42, 60], [-26, 65.5], [-10, 66], [4, 64.5], [18, 63.5], [34, 66], [52, 67.5], [72, 63]],
  zc: [[-106, 42], [-88, 28], [-72, 16], [-46, 14], [-20, 10], [20, 4], [60, 0]],
  chinW: 14, chinZ: 4, chinY: -94, gonion: 0, jawK: 15,
  ex: 31, er: 12.7, lidR: 14.2, inX: -15.3, inY: -2.0, outX: 15.4, outY: 2.6, lidU: 5.3, lidL: 4.8, crease: 6.0, creaseD: 0.5, hood: 0.3, orbit: 0.6, lidFill: 1.7,
  brow: 0.1, browY: 18.5, cheek: 1.05, nasolabial: 0.35, bag: 0.25,
  noseBridgeZ: -1.5, noseTipZ: -2.5, noseTipY: 1.6, noseW: 0.84, noseTipR: 6.6, cheekFull: 1.2, bump: 0,
  my: -62, mw: 24.5, lipU: 7.8, lipL: 10, lipFU: 3.8, lipFL: 5.0, cupid: 1.5, smile: 1.4,
  ear: 0.93, neckR: 47.5, adam: 0, scm: 0.75, shoulderY: -185,
};
const D = Math.PI / 180;
export function eyeCurves(P) {
  const w = P.outX - P.inX, base = dx => P.inY + (P.outY - P.inY) * clamp((dx - P.inX) / w, 0, 1), T = dx => clamp((dx - P.inX) / w, 0, 1);
  return {
    base, up: dx => { const t = T(dx); return base(dx) + P.lidU * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.88)), 0.8); },
    lo: dx => { const t = T(dx); return base(dx) - P.lidL * Math.pow(Math.sin(Math.PI * Math.pow(t, 1.18)), 0.85); },
  };
}
export function mouthCurves(P) {
  const m = P.mw, q = x => clamp(Math.abs(x) / m, 0, 1);
  const line = x => P.my - 1.1 * gs(x, 5) + 0.7 * gs(Math.abs(x) - 11, 6) + P.smile * q(x) ** 2.5 - 0.5 * q(x);
  return {
    line,
    up: x => { const t = q(x), a = Math.abs(x); return line(x) + P.lipU * (1 - t ** 2.1) * (0.93 + 0.12 * gs(a - 6, 5)) - P.cupid * gs(x, 3.2) * 0.9; },
    lo: x => { const t = q(x); return line(x) - P.lipL * Math.pow(1 - t ** 2.7, 0.95) * (0.94 + 0.06 * gs(x, 8)); },
  };
}
export function earFrame(P) { const ef = 27 * D, by = (-35 * (P.my / -67.5) + P.noseTipY) / -35; return { u: [Math.sin(ef), -0.10, -Math.cos(ef)], v: [0.10, 0.98, -0.16], n: [Math.cos(ef), 0, Math.sin(ef)], o: [soft(P.wd, 6)(-15) - 1.5, -17 * by, -3] }; }
export function headField(P) {
  const zf = soft(P.zf, 5), wd = soft(P.wd, 6), zc = soft(P.zc, 6), sq = soft(P.sq, 8), yMin = P.zf[0][0] + 1, eye = eyeCurves(P), mo = mouthCurves(P);
  const cy = P.craniumY, ry = P.top - cy, cz = (P.foreheadZ + P.backZ) / 2, rz = (P.foreheadZ - P.backZ) / 2;
  const jawA = [P.menton, 74], jawB = [P.menton + 36, 2], jl = Math.hypot(jawA[0] - jawB[0], jawA[1] - jawB[1]), jn = [-(jawA[1] - jawB[1]) / jl, (jawA[0] - jawB[0]) / jl];  // plane under the jaw, (y, z) normal pointing down
  const tipY = -35 * (P.my / -67.5) + P.noseTipY, tipZ = 110.5 + P.noseTipZ - (MAN.zf[6][1] - P.zf[6][1]) * 0.6, nw = P.noseW, by = tipY / -35;
  const bridge = [[0, 8, 87 + P.noseBridgeZ, 7.2 * nw], [0, -6 * by, 93.2 + P.noseBridgeZ, 6.6 * nw], [0, -16 * by, 98.6 + P.noseBridgeZ * 0.7 + P.bump * 0.5, 7.0 * nw], [0, tipY + 6, tipZ - 4, 7.4 * nw], [0, tipY, tipZ, P.noseTipR]];
  const ef = 27 * D, eu = [Math.sin(ef), -0.10, -Math.cos(ef)], ev = [0.10, 0.98, -0.16], en = [Math.cos(ef), 0, Math.sin(ef)], eo = [wd(-15) - 1.5, -17 * by, -3];
  const helix = spline([[11, 1, 2.5, 2.2], [5, 7, 3.5, 2.3], [2.5, 17, 4, 2.6], [6, 27, 5, 2.7], [14, 33, 6, 2.8], [23, 31, 6.5, 2.8], [29, 23, 6.5, 2.8], [30.5, 11, 6, 2.6], [28, -2, 5.5, 2.4], [23, -13, 5, 2.4], [17, -22, 4, 3]], 3);
  const anti = spline([[15, -13, 4, 2.6], [21, -5, 5.5, 2.3], [22.5, 6, 6, 2.2], [18, 17, 5.2, 2.2], [13, 25, 3.8, 1.8]], 3), anti2 = [[21, 9, 5.6, 2], [9, 16, 3.2, 1.7]];
  const brow = spline([[7, P.browY - 2.5, 91.5 + P.browZ, 6.2], [24, P.browY + 1.5, 90 + P.browZ, 6.2], [40, P.browY - 0.5, 79 + P.browZ, 5.6], [50, P.browY - 7, 67, 5]], 4);
  const nR = P.neckR, sy = P.shoulderY, neckA = [0, -70, -14], neckB = [0, sy, -30];

  function ear(x, y, z) {
    const s = 1 / P.ear, X = (x - eo[0]) * s, Y = (y - eo[1]) * s, Z = (z - eo[2]) * s, u = X * eu[0] + Y * eu[1] + Z * eu[2], v = X * ev[0] + Y * ev[1] + Z * ev[2], n = X * en[0] + Y * en[1] + Z * en[2];
    const r = Math.hypot(u - 15, v - 3, n); if (r > 60) return (r - 45) * P.ear;
    let d = ell(u - 15, v - 6, n - 1.2 - 0.10 * u, 15.5, 26.5, 2.6);
    d = smin(d, ell(u - 11, v + 21, n - 3, 8.5, 9.5, 3.4), 4);
    d = smin(d, chain(u, v, n, helix), 2.2);
    d = smin(d, Math.min(chain(u, v, n, anti), chain(u, v, n, anti2)), 2);
    d = smin(d, ell(u - 5, v - 2, n + 3, 13, 20, 6), 6);                          // root behind the bowl
    d = smax(d, -ell(u - 12.5, v + 3, n - 6.5, 7.8, 11, 5.0), 2.2);                // bowl
    d = smax(d, -ell(u - 7, v - 7, n - 5.5, 4, 4.5, 3.4), 2);
    d = smin(d, ell(u - 1.5, v + 5, n - 3.6, 3.6, 5.6, 3.2), 2.5);                 // tragus
    d = smin(d, ell(u - 13, v + 13.5, n - 5, 4, 3, 2.8), 2);
    return d * P.ear;
  }
  return (px, y, z) => {
    const x = Math.abs(px);
    // skull
    const cr = ((X, Y, Z) => { const r = Math.pow(X ** 2.25 + Y ** 2.25 + Z ** 2.25, 1 / 2.25), q = Math.hypot(x, y - cy, z - cz); return r < 0.4 ? -40 : (1 - 1 / r) * q; })(x / P.craniumW, Math.abs(y - cy) / ry, Math.abs(z - cz) / rz);
    let f = cr;
    if (y < 110) {
      const Y = clamp(y, yMin, 76), c = zc(Y), F = z > c ? zf(Y) - c : c + 72, w = wd(Y), u = x / w, v = Math.abs(z - c) / F, e = z > c ? sq(Y) : 2, r = Math.pow(Math.pow(u, e) + Math.pow(v, e), 1 / e), q = Math.hypot(x, z - c);
      let lo = (1 - 1 / Math.max(r, 1e-3)) * q; if (r < 0.3) lo = -Math.min(w, F) * 0.7;
      lo = smax(lo, (y - jawA[0]) * jn[0] + (z - jawA[1]) * jn[1], P.jawK); lo = smax(lo, y - 62, 30); if (y < Y) lo = Math.max(lo, 0) + (Y - y) * 0.9;
      f = smin(f, lo, 22);
    }
    // neck, throat, sternomastoid, trapezius
    const tn = clamp((y - sy) / (-70 - sy), 0, 1), nz = mix(neckB[2], neckA[2], tn), nw2 = nR * (1 + 0.32 * (1 - tn) ** 5);
    let nk = (Math.hypot(x / 1.0, (z - nz) * 0.97) - nw2); nk = smax(nk, y + 52, 20);
    if (P.scm) nk = smin(nk, cap(x, y, z, [58 * nR / 57, -42, -12], [11, sy - 6, nz + nR * 0.93], 9 * P.scm, 6.5 * P.scm), 11);
    nk = smin(nk, cap(x, y, z, [22 * nR / 57, -30, -62], [58 * (nR / 57) ** 1.5, sy - 4, -52], 22 * nR / 57, 31 * nR / 57), 26);
    if (P.adam) nk = smin(nk, ell(x, y + 146, z - (nz + nR - 1), 8, 13, 8 * P.adam), 9);
    f = smin(f, nk, 17);
    if (z < 60 && y < -20 && y > P.menton - 14) f = smin(f, ell(x - wd(-78) + 9, y - P.menton - 36, z - 16, 9, 13, 13) - P.gonion * 0.25, 14);
    if (z > 20 && y < 60 && y > P.menton - 14) {
      // bony landmarks
      f = smin(f, chain(x, y, z, brow) + (1 - P.brow) * 2.6, 14);
      f = smin(f, ell(x - 40, y + 23, z - 62, 17, 13, 21) + (1 - P.cheek) * 6, 20);
      f = smin(f, ell(x - 33, y + 40, z - 58, 21, 22, 24) + 1.5 - P.cheekFull, 20);
      f = smin(f, ell(x, y - P.chinY, z - (zf(P.chinY) - 11 + P.chinZ), P.chinW, 11, 12), 14);
      if (P.cheekFat) f -= P.cheekFat * 6 * g3(x - 46, y + 52, z - 60, 22, 26, 30);
      // orbit
      const ox = x - P.ex, oy = y - P.ey, oz = z - P.ez;
      f += P.orbit * 4.6 * g3(ox + 15, oy - 1, z - 90, 8.5, 11, 14) + 2.6 * g3(ox + 1, oy + 9.5, z - 88, 17, 7, 14) + 1.2 * g3(ox - 6, oy - 7, z - 86, 15, 6, 14) + 1.6 * g3(ox - 19, oy - 0, z - 74, 7, 12, 14);
      f -= P.lidFill * g3(ox - 1, oy - 9.5, z - 87, 17, 4.2, 12);
      f -= P.hood * 1.6 * g3(ox - 5, oy - 12.5, z - 88, 15, 4.5, 12);
      // nose
      let n = chain(x, y, z, bridge, 3);
      n = smin(n, ell(x, y + 24 * by, z - 89 - P.noseBridgeZ * 0.5, 15 * nw, 21 * by, 14), 9);
      n = smin(n, ell(x - 3.8 * nw, y - tipY - 0.2, z - tipZ - 1.0, 5.2, 5.8, 6.4), 5);
      n = smin(n, ell(x - 11.6 * nw, y - tipY + 4.2, z - tipZ + 9.4, 5.4, 6.4, 9.8), 6.5);
      n = smin(n, cap(x, y, z, [0, tipY - 6, tipZ + 1], [0, tipY - 11.5, tipZ - 10], 4.2 * nw, 4.6 * nw), 3.5);
      n = smin(n, ell(x, y - tipY + 12.5, z - tipZ + 15, 11, 5.5, 9), 7);
      f = smin(f, n, 7.5);
      f += 0.9 * g3(x - 17.5 * nw, y - tipY + 2, z - tipZ + 9, 2.6, 8, 10);          // crease behind the wing
      f = smax(f, -ell(x - 7.2 * nw, y - tipY + 11.6 + 0.12 * (z - tipZ + 5), z - tipZ + 6.5, 3.2, 3.9, 5.0), 2.0);
      // lids and eye opening
      const er = Math.hypot(ox, oy, oz);
      if (er < 34) {
        const yu = eye.up(ox), yl = eye.lo(ox), out = Math.max(P.inX - ox, ox - P.outX, 0);
        f = smin(f, er - P.lidR - 0.5 * ss(-2, 4, oy) * 0.6, 4.2);
        const front = ss(66, 74, z), cu = yu + P.crease - 1.6 * ss(4, 16, Math.abs(ox + 1)), cw = ss(-17, -11, ox) * (1 - ss(17, 23, ox));
        f += front * cw * P.creaseD * Math.exp(-(((oy - cu) / 1.3) ** 2));
        f -= front * cw * 0.7 * P.hood * Math.exp(-(((oy - cu - 3.2) / 2.4) ** 2));
        const lc = yl - 5.2; f += front * cw * 0.5 * P.bag * Math.exp(-(((oy - lc) / 1.3) ** 2)); f -= front * cw * P.bag * 1.3 * Math.exp(-(((oy - lc + 4.2) / 3) ** 2)) * ss(-15, -4, ox);

      }
      // mouth
      if (y < -26) {
        const lm = mo.line(x), t = clamp(x / P.mw, 0, 1), fd = Math.sqrt(1 - t * t * 0.98), w = ss(55, 78, z) * (1 - ss(P.mw - 4, P.mw + 3.5, x)), my = P.my;
        const uh = Math.max(mo.up(x) - lm, 0.4), lh = Math.max(lm - mo.lo(x), 0.4), dy = y - lm;
        f -= ss(55, 78, z) * 1.6 * g3(x, y - my, 0, 26, 17, 1);                                  // dental arch
        if (dy > 0) { const s = dy / uh; f -= w * fd * P.lipFU * (s < 1 ? Math.pow(Math.sin(Math.PI * (0.16 + 0.62 * s)), 0.8) : 0.70 * Math.exp(-(((s - 1) * uh / 3.0) ** 2)) + 0.0); f -= w * 0.5 * Math.exp(-(((dy - uh - 0.3) / 0.9) ** 2)) * fd; }
        else { const s = -dy / lh; f -= w * fd * P.lipFL * (s < 1 ? Math.pow(Math.sin(Math.PI * (0.18 + 0.6 * s)), 0.8) : 0.697 * Math.exp(-(((s - 1) * lh / 4.4) ** 2))); }
        const in1 = 1 - ss(P.mw - 1.5, P.mw + 1.5, x);
        f += w * in1 * (2.6 * fd + 0.6) * Math.exp(-Math.pow(Math.abs(dy) / 1.5, 1.6));
        f += ss(55, 78, z) * 1.1 * g3(x - P.mw - 2.6, dy + 0.6, 0, 3.0, 4.2, 1);
        f += w * 0.6 * g3(x, 0, 0, 3.0, 1, 1) * ss(my + 5, my + 9, y) * (1 - ss(my + 18, my + 22, y)) - w * 0.35 * g3(x - 5.6, 0, 0, 2.6, 1, 1) * ss(my + 6, my + 9, y) * (1 - ss(my + 17, my + 22, y));
        f += w * 1.3 * g3(x, y - my + 18.5 * P.my / -67.5, 0, 16, 5.5, 1);              // fold above the chin
      }
      if (P.nasolabial && y < -12) { const a = [17.5 * nw, tipY], b = [P.mw + 8, P.my - 3], bl = Math.hypot(b[0] - a[0], b[1] - a[1]), q = ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / (bl * bl), dl = ((x - a[0]) * (a[1] - b[1]) + (y - a[1]) * (b[0] - a[0])) / bl - 2 * Math.sin(clamp(q, 0, 1) * Math.PI), g = P.nasolabial * ss(60, 76, z) * ss(-0.15, 0.25, q) * (1 - ss(0.6, 1.15, q));
        f += g * 0.9 * Math.exp(-((dl / 2.4) ** 2)) - g * 1.1 * Math.exp(-(((dl - 6.5) / 6) ** 2)); }
    }
    if (P.earBump) f = smin(f, ell(x - 68, y + 14, z + 12, 14, 38, 27), 18);
    else if (x > 45 && y > -70 && y < 40 && z > -60 && z < 35) f = smin(f, ear(x, y, z), 3.2);
    return f;
  };
}
// > 0 inside the eye opening / the mouth slit
export function eyeHole(P) { const e = eyeCurves(P); return (px, y, z) => { const ox = Math.abs(px) - P.ex, oy = y - P.ey, out = Math.max(P.inX - ox, ox - P.outX, 0), d2 = Math.max(oy - e.up(ox), e.lo(ox) - oy); return Math.min(-(out > 0 ? Math.hypot(out, Math.max(d2, 0)) : d2), z - 62); }; }
export function mouthHole(P) { const m = mouthCurves(P); return (px, y, z) => { const x = Math.abs(px), t = x / (P.mw - 1); return Math.min((t < 1 ? 1.15 * Math.sqrt(1 - t ** 4) : -(x - P.mw + 1)) - Math.abs(y - m.line(x)), z - 62); }; }
export function landmarks(P) {
  const e = eyeCurves(P), m = mouthCurves(P), zf = soft(P.zf, 5), wd = soft(P.wd, 6), tipY = -35 * (P.my / -67.5) + P.noseTipY, tipZ = 110.5 + P.noseTipZ - (MAN.zf[6][1] - P.zf[6][1]) * 0.6, L = [];
  const p = (x, y, z) => { L.push([x, y, z]); if (x) L.push([-x, y, z]); }, eyeZ = P.ez + P.lidR * 0.9;
  p(P.ex + P.inX, P.ey + P.inY, P.ez + 6); p(P.ex + P.outX, P.ey + P.outY, P.ez - 1); p(P.ex, P.ey + e.up(0), eyeZ); p(P.ex, P.ey + e.lo(0), eyeZ);
  p(P.ex - 14, P.browY, 96 + P.browZ); p(P.ex + 4, P.browY + 2, 92 + P.browZ); p(P.ex + 20, P.browY - 5, 72);
  p(0, 4, zf(4) + 4 + P.noseBridgeZ); p(0, tipY, tipZ + P.noseTipR); p(17 * P.noseW, tipY - 4, tipZ - 10); p(0, tipY - 12, zf(tipY - 12) + 5);
  p(P.mw, m.line(P.mw), zf(P.my) - 9); p(0, m.up(0), zf(P.my) + 7); p(0, m.lo(0), zf(P.my) + 7); p(0, m.line(0), zf(P.my) + 5); p(P.mw * 0.55, m.up(P.mw * 0.55), zf(P.my) + 3); p(P.mw * 0.55, m.lo(P.mw * 0.55), zf(P.my) + 3);
  p(0, P.chinY, zf(P.chinY) + 2); p(0, P.menton, 78); p(wd(P.menton + 36), P.menton + 36, 12); p(wd(-25), -25, 30); p(wd(18), 18, 40); p(P.ex + 6, -30, 78 + P.cheek * 3); p(0, 45, P.foreheadZ);
  p(0, P.top, 5); p(0, 20, P.backZ); p(P.craniumW, 35, -5); p(wd(-15) + 14, 14, -14); p(wd(-15) + 5, -44, -8); p(wd(-15), -17, 8);
  p(P.neckR, P.shoulderY, -20); p(0, P.shoulderY, P.neckR - 30); p(0, P.shoulderY, -30 - P.neckR); p(P.neckR, -120, -14); p(0, -130, P.neckR - 14);
  return L;
}
export function headSize(P, q = 1) {
  const eye = eyeCurves(P), mo = mouthCurves(P), tipY = -35 * (P.my / -67.5) + P.noseTipY;
  const near = (d, a, b, r0, r1) => mix(a, b, ss(r0, r1, d));
  return (px, y, z) => {
    const x = Math.abs(px); let s = y > 40 || z < 0 ? 13 : 13;
    if (y < P.menton - 4) s = 11;
    if (z > 10 && y < 45 && y > P.menton - 12) s = Math.min(s, mix(6.2, 12, ss(40, 5, z)));
    if (z > 55) {
      const ox = x - P.ex, oy = y - P.ey, yu = eye.up(ox), yl = eye.lo(ox), out = Math.max(P.inX - ox, ox - P.outX, 0), d = Math.hypot(out, Math.min(Math.abs(oy - yu), Math.abs(oy - yl), oy < yu && oy > yl ? 0.8 : 99));
      s = Math.min(s, near(d, 1.45, 6, 1.4, 17));
      const dm = Math.hypot(Math.max(x - P.mw, 0), Math.max(Math.abs(y - mo.line(x)) - 0.3, 0)); s = Math.min(s, near(dm, 1.9, 6, 1.5, 19));
      const dn = Math.hypot(Math.max(x - 15, 0), Math.max(Math.abs(y - tipY + 7) - 6, 0)); s = Math.min(s, near(dn, 2.7, 6, 2, 16));
    }
    if (x > 60 && y > -56 && y < 28 && z > -48 && z < 14) s = Math.min(s, mix(3.6, 12, ss(66, 60, x)));
    return s * q;
  };
}
