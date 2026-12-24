// Skeleton, torso, arms, hands, legs and garments in body space (mm, feet at y = 0 including shoes, facing +z). Left side is +x.
import { clamp, mix, ss, smin, smax, gs, g3, ell, cap, chain, soft, spline, noise } from './sdf.mjs';
const N3 = v => { const l = Math.hypot(...v); return v.map(x => x / l); }, X3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], add = (a, b, s = 1) => a.map((x, i) => x + b[i] * s), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'jaw', 'eyeL', 'eyeR', 'lidL', 'lidR', 'clavL', 'clavR', 'armL', 'armR', 'foreL', 'foreR', 'handL', 'handR',
  ...['L', 'R'].flatMap(s => ['thumb', 'index', 'middle', 'ring', 'little'].flatMap(f => [f + '1' + s, f + '2' + s])), 'thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR', 'toeL', 'toeR'];
export const B = Object.fromEntries(BONES.map((n, i) => [n, i]));
const MAN = {
  eyeY: 1636, headZ: 0, S: [172, 1424, -14], up: 292, fore: 252, armA: 36, hand: 1, H: [92, 925, 0], K: [138, 505, 8], A: [184, 92, -16], T: [196, 34, 112],
  hips: 965, spine: 1080, chest: 1235, neck: [0, 1462, -28],
  torso: [[840, 165, 78, -98], [930, 169, 88, -110], [1000, 158, 93, -92], [1080, 146, 96, -72], [1150, 150, 100, -80], [1250, 165, 109, -98], [1330, 166, 105, -105], [1400, 160, 84, -97], [1450, 128, 48, -78], [1490, 80, 26, -62]],
  arm: [57, 52, 44, 45, 38, 29], del: 60, thigh: [86, 76, 60], calf: [54, 58, 37], bust: 0, delt: [60, 66],
};
const WOMAN = {
  eyeY: 1535, headZ: 0, S: [153, 1332, -14], up: 272, fore: 232, armA: 36, hand: 0.89, H: [87, 872, 0], K: [128, 478, 8], A: [170, 88, -16], T: [180, 32, 100],
  hips: 905, spine: 1012, chest: 1155, neck: [0, 1370, -26],
  torso: [[790, 172, 76, -100], [865, 178, 84, -112], [940, 161, 86, -96], [1015, 126, 82, -66], [1080, 123, 83, -68], [1160, 137, 92, -84], [1240, 142, 94, -94], [1305, 138, 76, -88], [1355, 108, 44, -70], [1395, 66, 22, -55]],
  arm: [47, 43, 36, 37, 31, 24], del: 49, thigh: [87, 74, 55], calf: [49, 52, 32], bust: 1, delt: [49, 54],
};
export function skeleton(sex) {
  const D = sex === 'man' ? MAN : WOMAN, r = Math.PI / 180, a = D.armA * r, ud = [Math.sin(a), -Math.cos(a), -0.02], E = add(D.S, ud, D.up), fd = N3([Math.sin((D.armA - 3) * r), -Math.cos((D.armA - 3) * r), 0.20]), W = add(E, fd, D.fore);
  const hd = N3([fd[0] * 0.93, fd[1], fd[2] + 0.02]), hr = N3(add([0.1, 0, 1], hd, -dot([0.1, 0, 1], hd))), hp = X3(hd, hr);   // distal, radial (thumb side), palmar
  const k = D.hand, at = (d, rr, p) => [0, 1, 2].map(i => W[i] + (hd[i] * d + hr[i] * rr + hp[i] * p) * k);
  const curl = (b, fan, len, ang) => { let p = b, t = ang[0], pts = [b]; for (let i = 0; i < 3; i++) { p = [p[0] + Math.cos(t) * Math.cos(fan) * len[i], p[1] + Math.cos(t) * Math.sin(fan) * len[i], p[2] + Math.sin(t) * len[i]]; pts.push(p); t += ang[i + 1] || 0; } return pts; };
  const F = {
    index: curl([88, 24, -3], 0.01, [44, 26, 20], [0.26, 0.36, 0.2]), middle: curl([91, 4, -5], 0.0, [48, 30, 21], [0.32, 0.42, 0.24]), ring: curl([86, -15, -3], -0.02, [44, 28, 21], [0.38, 0.46, 0.26]), little: curl([77, -32, 1], -0.06, [34, 21, 19], [0.42, 0.46, 0.26]),
    thumb: [[16, 22, 10], [50, 45, 22], [80, 56, 27], [104, 60, 27]],
  };
  const R = { index: [10, 8.7, 8, 7], middle: [10.2, 9, 8.2, 7.2], ring: [9.7, 8.4, 7.7, 6.8], little: [8.6, 7.4, 6.7, 6], thumb: [14, 11.6, 10, 8.3] };
  const joints = { hips: [0, D.hips, -5], spine: [0, D.spine, -14], chest: [0, D.chest, -22], neck: D.neck, head: [0, D.eyeY - 34, D.headZ - 6], jaw: [0, D.eyeY - 22, D.headZ + 8], clavL: [16, D.S[1] + 14, 8], armL: D.S, foreL: E, handL: W, thighL: D.H, shinL: D.K, footL: D.A, toeL: D.T };
  for (const f in F) { joints[f + '1L'] = at(...F[f][f === 'thumb' ? 0 : 0]); joints[f + '2L'] = at(...F[f][1]); }
  for (const n of Object.keys(joints)) if (/L$/.test(n)) { const p = joints[n]; joints[n.slice(0, -1) + 'R'] = [-p[0], p[1], p[2]]; }
  return { D, joints, E, W, ud, fd, hd, hr, hp, F, R, k, at };
}
const PARENT = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', jaw: 'head', eye: 'head', lid: 'head', clav: 'chest', arm: 'clav', fore: 'arm', hand: 'fore', thigh: 'hips', shin: 'thigh', foot: 'shin', toe: 'foot' };
export const parentOf = n => { if (n === 'hips') return -1; const s = /[LR]$/.test(n) ? n.slice(-1) : '', b = s ? n.slice(0, -1) : n; if (/1$/.test(b)) return B['hand' + s]; if (/2$/.test(b)) return B[b.slice(0, -1) + '1' + s]; const p = PARENT[b]; return B[p] ?? B[p + s]; };

function loft(tab, s = 26, sq = 2.35) {
  const w = soft(tab.map(t => [t[0], t[1]]), s, 2), f = soft(tab.map(t => [t[0], t[2]]), s, 2), b = soft(tab.map(t => [t[0], t[3]]), s, 2), lo = tab[0][0], hi = tab.at(-1)[0];
  return (x, y, z) => { const Y = clamp(y, lo, hi), F = f(Y), K = b(Y), c = (F + K) / 2, d = (F - K) / 2, W = w(Y), q = Math.hypot(x, z - c), r = Math.pow((Math.abs(x) / W) ** sq + (Math.abs(z - c) / d) ** sq, 1 / sq); const v = r < 0.35 ? -Math.min(W, d) * 0.65 : (1 - 1 / r) * q, o = Math.abs(y - Y); return o ? Math.hypot(Math.max(v, 0), o) + Math.min(v, 0) * 0 : v; };
}
export function torsoField(sk) {
  const t = loft(sk.D.torso), D = sk.D, S = D.S;
  return (px, y, z) => {
    const x = Math.abs(px); let f = t(x, y, z);
    f = smin(f, ell(x - S[0] - 5, y - S[1] + 24, z - S[2] - 2, D.del * 0.92, D.del * 1.02, D.del * 0.95), 36);
    if (D.bust) f = smin(f, ell(x - 71, y - 1222, z - 70, 51, 55, 46), 26);
    else f = smin(f, ell(x - 74, y - 1330, z - 66, 78, 58, 44), 34);
    f = smin(f, cap(x, y, z, [14, S[1] + 14, 46], [S[0] - 22, S[1] + 26, 6], 9, 9), 22);   // collar bone
    return f;
  };
}
export function armField(sk, grow = 0) {
  const { D, E, W, F, R, k, at, hd, hr, hp } = sk, a = D.arm, S = D.S, u = (n) => at(...n);
  const mid = (A, C, t) => A.map((v, i) => mix(v, C[i], t)), P = (p, r) => [...p, r + grow];
  const upper = [P(add(S, [4, -14, 0]), a[0] * 0.86), P(mid(S, E, 0.45), a[1]), P(E, a[2])], fore = [P(E, a[2]), P(mid(E, W, 0.28), a[3]), P(mid(E, W, 0.65), a[4]), P(W, a[5])];
  const fing = Object.entries(F).map(([n, pts]) => [n, spline(pts.map((p, i) => [...at(...p), R[n][i] * k]), 3)]);
  const meta = [['index', 27], ['middle', 5], ['ring', -14], ['little', -30]].map(([n, r]) => [[...at(6, r * 0.62, 0), 13 * k], [...at(F[n][0][0] - 4, F[n][0][1], F[n][0][2] + 2), R[n][0] * 1.12 * k]]);
  const loc = (x, y, z) => { const p = [x - W[0], y - W[1], z - W[2]]; return [dot(p, hd) / k, dot(p, hr) / k, dot(p, hp) / k]; };
  const c = at(70, 4, 8);
  return (x, y, z) => {
    let f = smin(chain(x, y, z, upper), chain(x, y, z, fore), 12);
    const [d, r, p] = loc(x, y, z);
    if (d > -120 && !grow) f = smin(f, (ell(d + 2, r, p, 30, 29, 19.5)) * k, 16);      // flattened wrist
    if (grow || Math.hypot(x - c[0], y - c[1], z - c[2]) > 190) return f;
    let h = 1e9; for (const [A, C] of meta) h = smin(h, cap(x, y, z, A, C, A[3], C[3]), 11 * k);
    h = smin(h, ell(d - 40, r - 24, p - 13, 30, 15, 13) * k, 12); h = smin(h, ell(d - 42, r + 24, p - 9, 34, 13, 13) * k, 12);
    h += 2.6 * g3(d - 52, r + 1, p - 16, 22, 11, 10);
    f = smin(f, h, 20 * k);
    let q = 1e9; for (const [n, pts] of fing) { let c1 = chain(x, y, z, pts); if (n === 'thumb') f = smin(f, c1, 15 * k); else { for (const kn of [1, 2]) { const w = F[n][kn]; c1 -= 0.7 * gs(Math.hypot(d - w[0], r - w[1], p - w[2] + 5), 6); } q = smin(q, c1, 0.8); } }
    f = smin(f, q, 7 * k);
    for (const n in F) { const t = F[n][3], b = F[n][2], v = N3(add(t, b, -1)), nr = n === 'thumb' ? N3([-0.25, 0.75, -0.65]) : N3([v[2], 0, -v[0]]), o = add(add(t, nr, R[n][3] * 0.95), v, 0.5), e = [d - o[0], r - o[1], p - o[2]], al = dot(e, v), up = dot(e, nr), sd = Math.hypot(...add(add(e, v, -al), nr, -up)), w = R[n][3] * 0.78;   // nail bed
      const inN = Math.max(Math.abs(al - 1) - w * 1.15, sd - w); if (inN < 1.5 && Math.abs(up) < 5) f += 0.5 * Math.exp(-((inN / 0.7) ** 2)) * k; }
    return f;
  };
}
export function nails(sk) { const { F, R, k, at } = sk, o = []; for (const n in F) { const t = F[n][3], b = F[n][2], v = N3(add(t, b, -1)), nr = n === 'thumb' ? N3([-0.25, 0.75, -0.65]) : N3([v[2], 0, -v[0]]), c = add(add(t, nr, R[n][3] * 0.95), v, 1.5), p0 = at(...c), p1 = at(...add(c, v)), p2 = at(...add(c, nr)); o.push({ c: p0, v: N3(add(p1, p0, -1)), n: N3(add(p2, p0, -1)), w: R[n][3] * 0.82 * k }); } return o; }
export function armParam(sk) {          // s along the arm in mm from the shoulder joint
  const { D, E, W, ud, fd } = sk; return p => { const a = dot(add(p, D.S, -1), ud); if (a < D.up) return a; const b = dot(add(p, E, -1), fd); return D.up + Math.max(b, 0); };
}
// Skin weights as an array of BONES.length, from positions alone, so body and clothes always bend together.
export function weights(sk, headW) {
  const { D, joints: J, E, W, ud, fd, hd, F, k } = sk, arm = armParam(sk), tor = loft(D.torso), armD = armField(sk, 0.001);
  const loc = p => { const q = add(p, W, -1); return [dot(q, hd) / k, dot(q, sk.hr) / k, dot(q, sk.hp) / k]; };
  return (px, y, z, part) => {
    const w = new Array(BONES.length).fill(0), R = px < 0, x = Math.abs(px), p = [x, y, z], id = n => B[n + (R ? 'R' : 'L')];
    // limbs
    let wa = 0; if (part !== 'legs' && y < D.S[1] + 90) { const s = dot(add(p, D.S, -1), ud); wa = part === 'arm' ? ss(-60, 60, s) : ss(-55, 62, s) * ss(-26, 26, tor(x, y, z) - armD(x, y, z) + 8); }
    if (wa > 0) {
      const s = arm(p), we = ss(D.up - 42, D.up + 42, s), ww = ss(D.up + D.fore - 26, D.up + D.fore + 24, dot(add(p, E, -1), fd) + D.up);
      w[id('arm')] += wa * (1 - we); const h = wa * we * ww; w[id('fore')] += wa * we * (1 - ww);
      if (h > 0) { const q = loc(p); let best = null, bd = 1e9; if (part === 'arm') for (const n in F) { const c = chain(...q, F[n].map((v, i) => [...v, 0])) - (n === 'thumb' ? 3 : 0); if (c < bd) { bd = c; best = n; } }
        let f1 = 0, f2 = 0; if (best) { const P = F[best], t = (a, b) => { const v = add(b, a, -1), l = Math.hypot(...v); return dot(add(q, a, -1), v) / l; }; f1 = best === 'thumb' ? ss(8, 40, t(P[0], P[1])) * ss(4, 22, q[1] + (q[0] - 20) * 0.1) : ss(-9, 10, t(P[0], P[1])); f2 = ss(-7, 7, t(P[1], P[2])) * f1; }
        w[id('hand')] += h * (1 - f1); if (best) { w[id(best + '1')] += h * (f1 - f2); w[id(best + '2')] += h * f2; } }
    }
    let rest = 1 - wa;
    if (rest > 0) {
      const drop = J.thighL[1] - y + 0.25 * z, wl = part === 'top' ? ss(-70, 130, drop) : ss(-85, 95, drop), side = 0.5 + 0.5 * ss(-42, 42, px);
      if (wl > 0) { const ky = J.shinL[1] - y, wk = ss(-62, 62, ky), ay = J.footL[1] - y + 0.35 * (z - J.footL[2]), wf = part === 'shoe' ? ss(-45, 8, ay) : ss(-15, 60, ay) * 0.0, wt = part === 'shoe' ? ss(-24, 22, z - J.toeL[2]) : 0;
        for (const [s, q] of [['L', side], ['R', 1 - side]]) { const v = rest * wl * q; if (v <= 0) continue; w[B['thigh' + s]] += v * (1 - wk); w[B['shin' + s]] += v * wk * (1 - wf); w[B['foot' + s]] += v * wk * wf * (1 - wt); w[B['toe' + s]] += v * wk * wf * wt; } }
      rest *= 1 - wl;
      const sp = ss(J.hips[1] - 5, J.spine[1] + 50, y), ch = ss(J.spine[1] + 30, J.chest[1] + 40, y), nk = ss(D.neck[1] - 45, D.neck[1] + 50, y + 0.25 * z - x * 0.35), cl = ss(45, 150, x) * ss(D.S[1] - 150, D.S[1] - 10, y) * 0.8 * (1 - nk);
      w[B.hips] += rest * (1 - sp); w[B.spine] += rest * sp * (1 - ch); const c = rest * sp * ch; const hd2 = headW ? headW(px, y, z) : 0;
      w[B.neck] += c * nk * (1 - hd2); w[B.head] += c * nk * hd2; w[id('clav')] += c * cl; w[B.chest] += c * (1 - nk - cl);
    }
    return w;
  };
}

// ---- garments -------------------------------------------------------------------------------------------------
const wrinkle = (u, v, s) => { const n = noise(u, v, s) * 0.65 + noise(u * 2.1 + 7, v * 1.9, s + 9) * 0.35; return 1 - Math.abs(n) * 2.6; };   // soft ridges
export function topField(sk, G) {
  const { D, E, W, ud, fd } = sk, S = D.S, t = loft(G.tab, 24, 2.45), ap = armParam(sk), a = D.arm, up = D.up, tot = D.up + D.fore, mid = (A, C, q) => A.map((v, i) => mix(v, C[i], q)), e = G.ease;
  const sl = [[...add(S, [6, -24 - e[0] * 0.4, 0]), a[0] * 0.86 + e[0] * 0.8], [...mid(S, E, 0.5), a[1] + e[1]], [...add(E, [0, 0, -4]), a[2] + e[2]]], fl = [[...add(E, [0, 0, -4]), a[2] + e[2]], [...mid(E, W, 0.5), a[4] + e[3] + 4], [...add(W, fd, 25), a[5] + e[4]]];
  const by = D.bust ? 1222 : 1330, seam = G.sleeveSeam ? 1 : 0;
  return (px, y, z) => {
    const x = Math.abs(px), sd = px < 0 ? 31 : 0; let f = t(x, y, z);
    f = smin(f, ell(x - S[0] - 4, y - S[1] + 27 + e[0] * 0.5, z - S[2] - 2, D.del * 0.92 + e[0] * 0.8, D.del * 1.0 + e[0] * 0.75, D.del * 0.95 + e[0]), 36);
    if (D.bust) f = smin(f, ell(x - 66, y - by, z - 68, 60 + G.bust, 58, 46 + G.bust), 44); else f = smin(f, ell(x - 70, y - by, z - 60, 84, 66, 50 + G.bust), 44);
    const s = ap([x, y, z]), ar = smin(chain(x, y, z, sl), G.long ? chain(x, y, z, fl) : 1e9, 16); f = smin(f, ar, 26);
    if (f > 60) return f;
    // folds: armpit pull, waist bunching, hanging folds, elbow rings
    const an = Math.atan2(z - S[2], x - S[0] + (y - S[1]) * 0.7), onArm = ss(40, 130, s) * ss(20, -20, ar - t(x, y, z)), th = Math.atan2(x, z);
    let w = 0; const pit = Math.hypot(x - S[0] * 0.92, y - S[1] + 95), rad = Math.atan2(y - S[1] + 95, x - S[0] * 0.92 + 1);
    w += (1 - onArm) * G.fold * 2.4 * wrinkle(rad * 3.2 + sd, pit / 160, z > 0 ? 3 : 8) * gs(pit - 85, 70) * ss(30, 75, pit) * 0.75 * ss(3.1, 2.5, Math.abs(rad));
    const low = ss(D.chest + 40, D.hips - 60, y); w += (1 - onArm) * G.fold * low * 2.6 * wrinkle(th * 3.4 + sd + (z > 0 ? 0 : 5), y / 210 + th * 0.6, 14 + sd);
    w += (1 - onArm) * G.fold * 1.7 * wrinkle(th * 1.5 + y / 90 + sd, y / 62 - th * 1.4, 5) * gs(y - D.spine - 20, 95);
    const el = gs(s - up, 85), cu = G.long ? gs(s - tot + 25, 60) : 0; w += onArm * G.fold * (2.6 * (el + cu * 0.8) + 0.9) * wrinkle(s / 34 + Math.sin(an + sd) * 0.9, an * 0.9 + sd, 11);
    f -= w;
    if (G.seam) { f += 0.9 * gs(ap([x, y, z]) - 8 + (y - S[1]) * 0.1, 1.8) * ss(S[1] - 100, S[1] - 40, y) ; }
    if (G.pocket && z > 0 && px > 0) { const pc = G.pocket, q = Math.max(Math.abs(x - pc[0]) - pc[2], Math.abs(y - pc[1]) - pc[3]); f -= 1.5 * ss(1.6, -0.6, q); f += 0.7 * gs(q + 4, 0.9); f += 0.7 * gs(y - pc[1] - pc[3] + 14, 1.2) * ss(1, -1, q); }
    if (G.lowPockets && z > 0) { const q = Math.max(Math.abs(x - G.lowPockets[0]) - G.lowPockets[2], Math.abs(y - G.lowPockets[1]) - G.lowPockets[3]); f -= 1.7 * ss(1.6, -0.6, q); f += 0.7 * gs(q + 4, 0.9); f += 0.7 * gs(y - G.lowPockets[1] - G.lowPockets[3] + 16, 1.2) * ss(1, -1, q); }
    if (G.placket && z > 0) { const q = Math.abs(px - 2) - 15; f -= 1.6 * ss(1.2, -0.8, q); f += 0.6 * gs(q + 3.5, 0.9); }
    if (G.rib && s > 40) { const k = G.long ? tot - s - G.cuffAt : 0; if (k > -60 && k < 46 && onArm > 0.5) f += ss(46, 36, k) * (3 + 0.8 * Math.sin(an * 30)); }
    if (G.rib && s < 60) { const k = y - G.hem; if (k < 60) f += ss(58, 44, k) * (4 + 0.8 * Math.sin(th * 60)); }
    if (G.knit) f -= 0.35 * Math.sin(th * 95) * (1 - onArm);
    return f;
  };
}
export function trouserField(sk, G) {
  const { D } = sk, t = loft(G.tab, 22, 2.4), J = [D.H, D.K, D.A], e = G.ease, th = D.thigh, ca = D.calf, mid = (A, C, q) => A.map((v, i) => mix(v, C[i], q));
  const leg = [[D.H[0], D.H[1] - 40, -8, th[0] + e[0]], [...mid(D.H, D.K, 0.55), th[1] + e[1]], [D.K[0], D.K[1], -2, th[2] + e[2]], [D.K[0] + 13, D.K[1] - 120, -14, ca[1] + e[3]], [D.A[0], D.A[1] + 60, -12, ca[2] + e[4]], [D.A[0], 10, -10, ca[2] + e[4] + 2]];
  return (px, y, z) => {
    const x = Math.abs(px), sd = px < 0 ? 17 : 0; let l = chain(x, y, z, leg, 10), l2 = chain(-x, y, z, leg, 10); l = smin(l, l2, 5);
    let f = smin(l, t(x, y, z), 40); if (f > 50) return f;
    const cx = y > D.K[1] ? mix(D.K[0], D.H[0], (y - D.K[1]) / (D.H[1] - D.K[1])) : mix(D.K[0], D.A[0], (D.K[1] - y) / (D.K[1] - D.A[1])), an = Math.atan2(x - cx, z); let w = 0;
    w += G.fold * 2.6 * wrinkle(an * 1.1 + sd, y / 46 + Math.sin(an) * 0.8, 3) * gs(y - D.K[1] + 10, 85);
    w += G.fold * 3.0 * wrinkle(an * 0.9 + sd, y / 34 + Math.sin(an + sd) * 0.7, 6) * ss(D.A[1] + 190, D.A[1] + 20, y);
    w += G.fold * 1.3 * wrinkle(an * 2 + sd, y / 190, 9) * ss(D.A[1] + 60, D.K[1] - 60, y);
    const cr = Math.hypot(x - 20, y - D.H[1] + 70, (z - 60) * 0.6), ra = Math.atan2(y - D.H[1] + 70, x - 10); w += G.fold * 2.4 * wrinkle(ra * 2.6 + sd, cr / 130, z > 0 ? 2 : 7) * gs(cr - 85, 75) * ss(30, 80, cr) * 0.75 * ss(3.1, 2.5, Math.abs(ra));
    f -= w; if (G.seam) f += 0.8 * gs(z + 6 + (x - cx) * 0.02, 1.5) * ss(cx, cx + 20, x);
    if (G.crease) f -= 2.2 * gs(x - cx, 5) * ss(D.H[1] - 90, D.H[1] - 180, y) * (z > 0 ? 1 : 0.6);
    return f;
  };
}
export function shoeField(sk, G) {
  const { D } = sk, A = D.A, T = D.T, dx = T[0] - A[0], dz = T[2] - A[2], l = Math.hypot(dx, dz), u = [dx / l, dz / l], s = D.bust ? 0.91 : 1, slip = G.kind === 'slipper', a0 = -66 * s, a1 = 206 * s, ac = (a0 + a1) / 2, al = (a1 - a0) / 2;
  const half = soft([[-70, 31], [-40, 34], [0, 36], [40, 39], [90, 47], [135, 49], [170, 45], [215, 38]].map(p => [p[0] * s, p[1] * s]), 12, 1), topY = soft((slip ? [[-70, 30], [0, 32], [28, 52], [48, 80], [80, 80], [130, 66], [180, 52], [215, 46]] : [[-70, 88], [-40, 98], [0, 106], [30, 104], [60, 92], [100, 76], [140, 64], [180, 54], [215, 48]]).map(p => [p[0] * s, p[1] * s]), 9, 1);
  return (px, y, z) => {
    const x = Math.abs(px) - A[0], a = x * u[0] + (z - A[2]) * u[1], b = x * u[1] - (z - A[2]) * u[0] + 5 * ss(70, 190, a), e = Math.min(Math.abs(a - ac) / al, 1.3), k = Math.pow(Math.max(1 - Math.pow(e, 4.5), 0.0), 0.42), h = half(a), t = topY(a), out = Math.max(Math.abs(a - ac) - al, 0);
    const lo = (H, Y, p) => { const X = Math.max(H * k, 0.5), Z = Math.max(Y * mix(1, k, 0.7), 1), r = Math.pow((Math.abs(b) / X) ** p + (Math.abs(y) / Z) ** p, 1 / p), q = Math.hypot(b, y); return Math.max(r < 0.3 ? -Math.min(X, Z) * 0.6 : (1 - 1 / r) * q, 0) + out > 0 && out > 0 ? Math.hypot(Math.max((1 - 1 / Math.max(r, 1e-3)) * q, 0), out) : r < 0.3 ? -Math.min(X, Z) * 0.6 : (1 - 1 / r) * q; };
    let up = lo(h, t, 2.5); const sole = smax(lo(h + 2, 60, 4), y - 22 + 3 * ss(60, 150, a) * (slip ? 0 : -0.6), 3); if (G.laces) { const w = ss(1, -1, Math.abs(a - 78 * s) - 38 * s) * ss(26, 20, Math.abs(b)) * ss(t * 0.5, t * 0.8, y); up -= w * (0.8 + 2.2 * Math.max(0, Math.sin(a / 5.6)) ** 2); }
    return Math.min(up, sole);
  };
}
export function garmentSpec(sex, outfit) {
  const M = sex === 'man', D = M ? MAN : WOMAN, o = {}; const inflate = (t, w, d) => t.map(r => [r[0], r[1] + w, r[2] + d, r[3] - d]);
  // the tunic hangs from chest and shoulder blades instead of following the waist
  const hang = (wl, el, bot) => M ? [[bot - 60, 186 + wl, 116 + el, -132 - el * 0.6], [930, 185 + wl, 116 + el, -132 - el * 0.6], [1010, 174 + wl, 114 + el, -124 - el * 0.6], [1090, 167 + wl, 116 + el, -112 - el * 0.6], [1160, 165 + wl, 119 + el * 0.8, -110 - el * 0.5], [1250, 170 + wl * 0.8, 120 + el * 0.5, -113], [1330, 174 + wl * 0.4, 114, -115], [1400, 167, 92, -104], [1450, 144, 56, -99], [1500, 90, 32, -94]]
    : [[bot - 60, 194 + wl, 106 + el, -130 - el * 0.6], [870, 192 + wl, 106 + el, -130 - el * 0.6], [940, 178 + wl, 106 + el, -116 - el * 0.6], [1015, 148 + wl, 104 + el, -98 - el * 0.6], [1085, 139 + wl, 108 + el, -90 - el * 0.5], [1160, 143 + wl * 0.8, 110 + el * 0.6, -96], [1240, 150 + wl * 0.4, 105, -102], [1305, 146, 85, -95], [1355, 124, 52, -89], [1404, 76, 30, -82]];
  const wb = M ? 1090 : 1020, tb = inflate(D.torso, 13, 11); 
  if (outfit === 'patient') { o.top = { tab: hang(6, 6, M ? 880 : 830), ease: [11, 13, 15, 17, 18], bust: 10, long: true, fold: 1.25, hem: M ? 885 : 832, cuff: 14, vneck: M ? 108 : 98, vw: 66, placket: true, pocket: [M ? 88 : 80, M ? 1312 : 1236, 42, 48], seam: true }; o.leg = { tab: tb, ease: [15, 19, 24, 25, 30], fold: 1.3, hem: 78 }; o.shoe = { kind: 'slipper' }; }
  if (outfit === 'nurse') { o.top = { tab: hang(2, 3, M ? 880 : 830), ease: [10, 16, 20, 0, 0], bust: 9, long: false, fold: 1, hem: M ? 888 : 836, sleeve: 0.72, vneck: M ? 112 : 102, vw: 62, pocket: [M ? 88 : 80, M ? 1310 : 1236, 44, 50], lowPockets: [M ? 98 : 92, M ? 985 : 925, 56, 62], seam: true }; o.leg = { tab: tb, ease: [13, 16, 19, 20, 24], fold: 1, hem: 62, seam: true }; o.shoe = { kind: 'clog' }; }
  if (outfit === 'visitor') { o.top = { tab: hang(-1, 0, M ? 940 : 880), ease: [9, 10, 11, 12, 10], bust: 8, long: true, fold: 1.1, hem: M ? 948 : 885, cuff: 4, cuffAt: 6, crew: true, rib: true, knit: false, seam: true }; o.leg = { tab: inflate(D.torso, 10, 8), ease: M ? [7, 8, 9, 9, 15] : [5, 5, 6, 5, 9], fold: M ? 0.95 : 0.75, hem: M ? 58 : 74, seam: true }; o.shoe = { kind: 'trainer', laces: true }; }
  o.waist = wb; return o;
}
