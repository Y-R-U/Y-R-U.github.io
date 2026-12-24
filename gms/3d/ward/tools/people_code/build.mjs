// node build.mjs man|woman skin|patient|nurse|visitor   -> js/people/code/data/
import { MAN, WOMAN, headField, headSize, eyeHole, mouthHole, eyeCurves, mouthCurves, landmarks, earFrame } from './head.mjs';
import * as M from './mesh.mjs'; import * as X from './parts.mjs'; import * as Bd from './body.mjs';
import { clamp, mix, ss, smin, smax, gs } from './sdf.mjs'; import { growHair, lashes, STYLE_NAMES, hairline } from './hair.mjs'; import fs from 'node:fs'; import zlib from 'node:zlib';
const [sex, what, q0 = '1'] = process.argv.slice(2), Q = +q0, sk = Bd.skeleton(sex), P0 = sex === 'man' ? MAN : WOMAN, D = sk.D, off = [0, D.eyeY, D.headZ], n3 = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
const log = (...a) => console.log(sex, what, ...a);
const headW = (x, y, z) => ss(-125, -70, (y - off[1]) + 0.6 * (z - off[2]));

export const FACES = {      // face morphs: name -> changes to the parameters
  wide: P => ({ wd: P.wd.map(([y, w]) => [y, w * (1 + 0.075 * ss(-70, -20, -y) + 0.02)]), craniumW: P.craniumW + 2, gonion: P.gonion + 6 }),
  long: P => ({ my: P.my - 3.5, menton: P.menton - 7, chinY: P.chinY - 6, zf: P.zf.map(([y, v]) => [y < -20 ? y * 1.06 : y, v]), wd: P.wd.map(([y, v]) => [y < -20 ? y * 1.06 : y, v * 0.985]) }),
  nose: P => ({ noseTipZ: P.noseTipZ + 3.5, noseBridgeZ: P.noseBridgeZ + 2.2, bump: P.bump + 2.2, noseTipY: P.noseTipY - 1.5 }),
  noseWide: P => ({ noseW: P.noseW * 1.2, noseBridgeZ: P.noseBridgeZ - 2.8, noseTipZ: P.noseTipZ - 2, noseTipR: P.noseTipR + 0.6 }),
  lips: P => ({ lipU: P.lipU * 1.28, lipL: P.lipL * 1.2, lipFU: P.lipFU * 1.4, lipFL: P.lipFL * 1.3, mw: P.mw + 0.8 }),
  brow: P => ({ brow: P.brow + 0.7, browZ: P.browZ + 1.4, orbit: P.orbit + 0.3, browY: P.browY - 1.6 }),
  almond: P => ({ orbit: P.orbit - 0.55, lidFill: P.lidFill + 1.6, lidU: P.lidU - 0.9, outY: P.outY + 1.0, browZ: P.browZ - 1.4, noseBridgeZ: P.noseBridgeZ - 2.2, cheek: P.cheek + 0.25, creaseD: P.creaseD * 0.5 }),
  old: P => ({ nasolabial: P.nasolabial + 1.0, bag: P.bag + 1.4, hood: P.hood + 1.2, lidU: P.lidU - 0.7, lipU: P.lipU * 0.8, lipL: P.lipL * 0.85, lipFU: P.lipFU * 0.7, lipFL: P.lipFL * 0.75, cheekFull: P.cheekFull - 2.5, smile: P.smile - 1.2, orbit: P.orbit + 0.35, gonion: P.gonion + 3, scm: P.scm * 1.15 }),
  heavy: P => ({ cheekFat: 1, cheekFull: P.cheekFull + 3, neckR: P.neckR + 8, jawK: P.jawK + 10, chinW: P.chinW + 3, wd: P.wd.map(([y, w]) => [y, w + 5 * ss(10, -60, y)]), gonion: P.gonion + 6, scm: P.scm * 0.4 }),
};

function strip(mesh, loop, targets, tags, tag) {       // sews rows of new vertices onto a boundary loop
  let prev = loop; const n = loop.length;
  for (const fn of targets) { const row = loop.map((v, i) => { const p = fn(v, i); mesh.V.push(...p); tags.push(tag); return mesh.V.length / 3 - 1; }); for (let i = 0; i < n; i++) { const a = prev[i], b = prev[(i + 1) % n], c = row[i], d = row[(i + 1) % n]; mesh.T.push(b, a, c, b, c, d); } prev = row; } return prev;
}
// Growing shapes can close a gap (armpit, thighs); vertices with nowhere to go follow their neighbours.
function settle(V, V0, T, n, f, max = 72) {
  const nb = Array.from({ length: n }, () => new Set()); for (let t = 0; t < T.length; t += 3) for (let e = 0; e < 3; e++) { nb[T[t + e]].add(T[t + (e + 1) % 3]); nb[T[t + (e + 1) % 3]].add(T[t + e]); }
  const d = new Float64Array(n * 3), ok = new Uint8Array(n); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) d[i * 3 + k] = V[i * 3 + k] - V0[i * 3 + k]; ok[i] = Math.hypot(d[i * 3], d[i * 3 + 1], d[i * 3 + 2]) < max && Math.abs(f(V[i * 3], V[i * 3 + 1], V[i * 3 + 2])) < 1.5 ? 1 : 0; }
  for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) if (ok[i] && nb[i].size) { const s = [0, 1, 2].map(k => [...nb[i]].map(j => d[j * 3 + k]).sort((a, b) => a - b)[nb[i].size >> 1]); if (Math.hypot(...s.map((v, k) => v - d[i * 3 + k])) > 9) ok[i] = 0; }
  for (let r = 0; r < 60; r++) for (let i = 0; i < n; i++) if (!ok[i] || r > 53) { let c = 0; const s = [0, 0, 0]; for (const j of nb[i]) if (ok[j] || r > 8) { c++; for (let k = 0; k < 3; k++) s[k] += d[j * 3 + k]; } if (c) for (let k = 0; k < 3; k++) d[i * 3 + k] = s[k] / c * (ok[i] ? 0.5 : 1) + (ok[i] ? 0.5 * d[i * 3 + k] : 0); }
  for (let i = 0; i < n * 3; i++) V[i] = V0[i] + d[i];
}
const at = (V, i) => [V[i * 3], V[i * 3 + 1], V[i * 3 + 2]];

function skin() {
  // ---- head, neck and upper chest
  const mk = (P, S = sk) => { const h = headField(P), t = Bd.torsoField(S); return (x, y, z) => { const a = h(x, y - off[1], z - off[2]); return y > off[1] + P.menton + 10 ? a : smin(a, t(x, y, z), 32); }; };
  const f = mk(P0), hs = headSize(P0, 1.6 * Q), size = (x, y, z) => y < off[1] - 150 ? 17 * Q : hs(x, y - off[1], z - off[2]), cutY = D.S[1] - 150, lo = [-150, cutY - 12, -135], hi = [150, off[1] + 125, 150];
  const box = (x, y, z) => Math.max(f(x, y, z), cutY - 5 - y, Math.abs(x) - 142);
  let m = M.surfaceNets(box, lo, hi, 1.6); m = M.remesh(m, box, size, 16); log('head remeshed', m.T.length / 3);
  const eH = eyeHole(P0), mH = mouthHole(P0);
  m = M.clip(m, (x, y, z) => eH(x, y - off[1], z - off[2]), f, 0.42);
  m = M.clip(m, (x, y, z) => Math.max(mix(D.S[1] + 34, cutY, ss(-55, 10, z)) - y, Math.abs(x) - (sex === 'man' ? 98 : 80)), f, 0.3); m = M.biggest(m, 0.3);
  m = M.clip(m, (x, y, z) => y - off[1] - mouthCurves(P0).line(Math.abs(x)), f, 0.42, true);
  { // open a seam along the mouth line: the lower lip gets its own copies of the vertices on it
    const mo = mouthCurves(P0), on = i => { const x = Math.abs(m.V[i * 3]); return x < P0.mw - 1.2 && m.V[i * 3 + 2] - off[2] > 62 && m.on.has(i); }, copy = new Map();
    { const T = []; for (let t = 0; t < m.T.length; t += 3) if (![0, 1, 2].every(k => on(m.T[t + k]))) T.push(m.T[t], m.T[t + 1], m.T[t + 2]); m.T = T; }
    for (let t = 0; t < m.T.length; t += 3) { let c = 0; for (let k = 0; k < 3; k++) { const v = m.T[t + k]; c += m.V[v * 3 + 1] - off[1] - mo.line(Math.abs(m.V[v * 3])); } if (c >= 0) continue; for (let k = 0; k < 3; k++) { const v = m.T[t + k]; if (!on(v)) continue; if (!copy.has(v)) { copy.set(v, m.V.length / 3); m.V.push(...at(m.V, v)); } m.T[t + k] = copy.get(v); } }
    m.lower = [...copy.values()]; m.weld = new Map([...copy].map(([a, b]) => [b, a])); log('mouth seam', copy.size); }
  // the one triangle around the back pole of the map gets its own corners
  const c0 = [0, off[1] - 20, off[2] + 8], un = p => { const y = p[1] - off[1], z = p[2] - off[2] + 22, r = Math.hypot(p[0], z), e = Math.max(0, r - 52) * ss(-170, -200, y), k = (r - e) / r; return [p[0] * k, p[1] - e, z * k - 22 + off[2]]; };
  const uvAt = q => { const p = un(q), d = n3(p.map((v, k) => v - c0[k])), phi = Math.acos(clamp(d[2], -1, 1)), r = (1 - Math.pow(1 - phi / Math.PI, 2.7)) * 0.49, l = Math.hypot(d[0], d[1]) || 1; return [0.5 + d[0] / l * r, 0.5 + d[1] / l * r]; };
  const bare = new Set(), twin = new Map(), polar = new Set();
  for (let t = 0; t < m.T.length; t += 3) { const q = [m.T[t], m.T[t + 1], m.T[t + 2]], P = q.map(v => at(m.V, v)); const cy3 = (P[0][1] + P[1][1] + P[2][1]) / 3 - off[1], nape = cy3 < -72 && P.every(p => p[2] < off[2] - 18); if (!nape && P.some(p => p[2] > off[2] - 35 || p[1] < off[1] - 120)) continue; const [a, b, c] = P.map(uvAt); if (nape || (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) <= 1e-7) { polar.add(t / 3); q.forEach((v, k) => { twin.set(m.V.length / 3, v); if (cy3 < -58) bare.add(m.V.length / 3); m.T[t + k] = m.V.length / 3; m.V.push(...P[k]); }); } } log('polar', polar.size);
  const EF = earFrame(P0), earT = new Map(), eq = p => { const d = [Math.abs(p[0]) - EF.o[0], p[1] - off[1] - EF.o[1], p[2] - off[2] - EF.o[2]].map(v => v / P0.ear), k = a => d[0] * a[0] + d[1] * a[1] + d[2] * a[2]; return [k(EF.u), k(EF.v), k(EF.n)]; };
  { const dup = new Map(); for (let t = 0; t < m.T.length; t += 3) { const q = [m.T[t], m.T[t + 1], m.T[t + 2]], P = q.map(v => at(m.V, v)), c = [0, 1, 2].map(k => (P[0][k] + P[1][k] + P[2][k]) / 3), [u, v, n] = eq(c); if (Math.abs(c[0]) < 50 || ((u - 15) / 19) ** 2 + ((v - 3) / 34) ** 2 > 1.12 || n < -1.5 + 0.1 * u || n > 20) continue;
    const e1 = P[1].map((x, k) => x - P[0][k]), e2 = P[2].map((x, k) => x - P[0][k]), N = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], R = c[0] < 0, back = N[0] * (R ? -1 : 1) * EF.n[0] + N[2] * EF.n[2] < 0, ch = (R ? 1 : 0) + (back ? 2 : 0);
    q.forEach((w, k) => { const key = w + '_' + ch; if (!dup.has(key)) { dup.set(key, m.V.length / 3); twin.set(m.V.length / 3, w); const [a, b] = eq(P[k]), o = [[0.006, 0.862], [0.862, 0.862], [0.862, 0.012], [0.012, 0.012]][ch]; earT.set(m.V.length / 3, [o[0] + (ch === 1 || ch === 2 ? 42 - (a + 5) : a + 5) / 42 * 0.105 + (ch === 0 ? 0 : 0.02), o[1] + (b + 32) / 72 * 0.122]); m.V.push(...P[k]); } m.T[t + k] = dup.get(key); }); } log('ear corners', earT.size); }
  const nSkin = m.V.length / 3, tags = new Array(nSkin).fill(0), loops = M.boundary(m.T), cen = l => l.reduce((a, i) => a.map((v, k) => v + m.V[i * 3 + k] / l.length), [0, 0, 0]);
  const weld = m.weld, lower = new Set(m.lower), rec = { eye: [], mouth: [], strips: [] }; const nT = m.T.length;
  for (const l of loops) {
    const c = cen(l); if (l.length < 6 || c[1] < off[1] - 100 || c[2] < off[2] + 50) continue;
    const isEye = c[1] > off[1] - 25; log('loop', isEye ? 'eye' : 'mouth', l.length, c.map(v => v.toFixed(0)).join());
    (isEye ? rec.eye : rec.mouth).push(l); const s0 = m.V.length / 3;
    strip(m, l, isEye ? [v => at(m.V, v), v => at(m.V, v)] : [v => at(m.V, v), v => at(m.V, v), v => at(m.V, v)], tags, isEye ? 1 : 2); rec.strips.push([isEye, l, s0]);
  }
  const placeStrips = (V, P) => { for (const [isEye, l, s0] of rec.strips) { const n = l.length; l.forEach((v, i) => { const p = at(V, v); let a, b;
    if (isEye) { const s = Math.sign(p[0]), e = [s * P.ex, off[1] + P.ey, off[2] + P.ez], d = n3(p.map((x, k) => x - e[k])), r = Math.hypot(...p.map((x, k) => x - e[k])); a = e.map((x, k) => x + d[k] * mix(r, P.er, 0.55)); b = e.map((x, k) => x + d[k] * (P.er - 0.25)); }
    else { const up = lower.has(v) ? -1 : 1; a = [p[0] * 0.98, p[1] + up * 0.5, p[2] - 3]; b = [p[0] * 0.9, p[1] + up * 3.5, p[2] - 10]; }
    for (let k = 0; k < 3; k++) { V[(s0 + i) * 3 + k] = a[k]; V[(s0 + n + i) * 3 + k] = b[k]; if (!isEye) V[(s0 + 2 * n + i) * 3 + k] = [0, off[1] + mouthCurves(P).line(0), off[2] + 84][k]; } }); } };
  placeStrips(m.V, P0);
  const nHead = m.V.length / 3, N = X.meshNormals(m.V, m.T.slice(0, nT)); { const Nw = X.meshNormals(m.V, m.T.slice(0, nT).map(v => twin.get(v) ?? v)); for (let i = 0; i < nSkin; i++) { const w = twin.get(i) ?? i; for (let k = 0; k < 3; k++) N[i * 3 + k] = Nw[w * 3 + k]; } const Na = X.meshNormals(m.V, m.T); for (let i = nSkin * 3; i < N.length; i++) N[i] = Na[i]; }
  // UV: the head seen from inside, face in the middle of the disc
  const U = new Float64Array((nHead + 2) * 2), nUV = nHead + 2, fan = []; for (let i = 0; i < nHead; i++) { const u = uvAt(at(m.V, i)); U[i * 2] = u[0]; U[i * 2 + 1] = u[1]; }
  rec.eye.forEach((l, e) => { const c = nHead + e; for (let k = 0; k < 2; k++) U[c * 2 + k] = l.reduce((a, v) => a + U[v * 2 + k] / l.length, 0); l.forEach((v, i) => fan.push(c, l[(i + 1) % l.length], v)); });
  for (const c of twin.keys()) { const e = earT.get(c); U[c * 2] = e ? e[0] : bare.has(c) ? 0.004 : 0.996; U[c * 2 + 1] = e ? e[1] : 0.004; } const cutV = new Set(); for (const [c, w] of twin) if (earT.has(c)) cutV.add(w), cutV.add(c);
  const isEar = t => earT.has(m.T[t * 3]) && earT.has(m.T[t * 3 + 1]) && earT.has(m.T[t * 3 + 2]);
  { let n0 = 0; for (let t = 0; t < nT; t += 3) { if (polar.has(t / 3)) continue; const [a, b, c] = [m.T[t], m.T[t + 1], m.T[t + 2]]; if ((U[b * 2] - U[a * 2]) * (U[c * 2 + 1] - U[a * 2 + 1]) - (U[c * 2] - U[a * 2]) * (U[b * 2 + 1] - U[a * 2 + 1]) <= 0) n0++; } log("folds before", n0); }
  if (process.env.DBG) { const T = m.T.slice(0, nT).map(v => weld.get(v) ?? v), c = new Map(); for (let t = 0; t < nT; t++) { const a = T[t], b = T[t % 3 === 2 ? t - 2 : t + 1], k = Math.min(a, b) + '_' + Math.max(a, b); (c.get(k) || c.set(k, []).get(k)).push(t / 3 | 0); } for (const [k, l] of c) if (l.length > 2) console.log(k, l.map(t => m.T.slice(t * 3, t * 3 + 3).map(v => v + (lower.has(v) ? 'L' : m.on.has(v) ? 'o' : '') + '(' + at(m.V, v).map((q, i) => (q - off[i]).toFixed(1)).join() + ')').join(' ')).join('\n   ')); }
  const bad = X.unfold(U, m.T.slice(0, nT).filter((_, i) => !polar.has(i / 3 | 0) && !isEar(i / 3 | 0)).map(v => weld.get(v) ?? v).concat(fan), nUV, 1, i => m.V[i * 3 + 1] > off[1] + 38 || m.V[i * 3 + 2] < off[2] - 58 || cutV.has(i), i => m.V[i * 3 + 1] < off[1] - 130); for (const [b, a] of weld) { U[b * 2] = U[a * 2]; U[b * 2 + 1] = U[a * 2 + 1]; } log('uv folds left', bad); if (bad) { const H = {}; for (let t = 0; t < nT; t += 3) { if (polar.has(t / 3)) continue; const [a, b, c] = [m.T[t], m.T[t + 1], m.T[t + 2]]; if ((U[b * 2] - U[a * 2]) * (U[c * 2 + 1] - U[a * 2 + 1]) - (U[c * 2] - U[a * 2]) * (U[b * 2 + 1] - U[a * 2 + 1]) <= 1e-9) { const p = at(m.V, a), k = [Math.abs(p[0]), p[1] - off[1], p[2] - off[2]].map(v => Math.round(v / 25) * 25).join(); H[k] = (H[k] || 0) + 1; } } log(Object.entries(H).sort((a, b) => b[1] - a[1]).slice(0, 14).join(' | ')); }
  for (const [isEye, l, s0] of rec.strips) { const n = l.length, c = [0, 1].map(k => l.reduce((a, v) => a + U[v * 2 + k] / n, 0)); l.forEach((v, i) => (isEye ? [0.8, 0.6] : [1, 1, 1]).forEach((q, r) => { for (let k = 0; k < 2; k++) U[(s0 + r * n + i) * 2 + k] = isEye ? mix(c[k], U[v * 2 + k], q) : U[v * 2 + k]; })); }
  const W = 512, nm = X.bakeNormals({ V: m.V, T: m.T, U, N }, f, W, W, { skip: t => { if (t * 3 >= nT || polar.has(t)) return true; const [a, b, c] = [m.T[t * 3], m.T[t * 3 + 1], m.T[t * 3 + 2]]; return m.V[a * 3 + 1] < off[1] - 122 || !isEar(t) && (U[b * 2] - U[a * 2]) * (U[c * 2 + 1] - U[a * 2 + 1]) - (U[c * 2] - U[a * 2]) * (U[b * 2 + 1] - U[a * 2 + 1]) <= 0; }, h: 0.4 }); const nb = X.png(`${sex}_skin.png`, W, W, nm); log('normal map', nb);
  const AO = M.fieldAO(f, m.V, N, 1); for (let i = 0; i < AO.length; i++) AO[i] = mix(AO[i], 0.92, ss(off[1] - 135, off[1] - 165, m.V[i * 3 + 1]));
  // ---- arm and hand (left; the right one is mirrored when loaded)
  const af = Bd.armField(sk), ap = Bd.armParam(sk), Wp = sk.W, tot = D.up + D.fore, hd = p => p.reduce((a, v, i) => a + (v - Wp[i]) * sk.hd[i], 0), as = (x, y, z) => { const d = hd([x, y, z]); return (d < -60 ? 28 : d < 0 ? mix(28, 13, ss(-60, 0, d)) : d < 85 ? 12 : 8) * Q; };
  const abox = (x, y, z) => { const p = [x, y, z]; return Math.max(af(x, y, z), 110 - ap(p)); };
  const al = [100, 100, 1e9], ah = [0, 0, -1e9]; al[0] = 150; al[1] = Wp[1] - 230; al[2] = -110; ah[0] = Wp[0] + 175; ah[1] = D.S[1]; ah[2] = 190;
  let a = M.surfaceNets(abox, al, ah, 2); a = M.remesh(a, abox, as, 15); a = M.clip(a, (x, y, z) => 122 - ap([x, y, z]), af, 0.3);
  const key = []; for (let t = 0; t < a.T.length; t += 3) { let s = 0; for (let k = 0; k < 3; k++) s += ap(at(a.V, a.T[t + k])) / 3; key.push([s, t]); } key.sort((x, y) => y[0] - x[0]); const at2 = key.flatMap(([, t]) => a.T.slice(t, t + 3)), aS = key.map(k => k[0]); log('arm tris', at2.length / 3, 'head tris', m.T.length / 3);
  const aN = X.meshNormals(a.V, at2), aF = M.fieldNormals(af, a.V, 1.2), aA = M.fieldAO(af, a.V, aF, 0.9), nl = Bd.nails(sk); for (let i = 0; i < aN.length; i++) aN[i] = aN[i] * 0.4 + aF[i] * 0.6;
  const nail = new Uint8Array(a.V.length / 3), palm = new Uint8Array(nail.length);
  for (let i = 0; i < nail.length; i++) { const p = at(a.V, i); for (const L of nl) { const e = p.map((v, k) => v - L.c[k]), v = e.reduce((s, q, k) => s + q * L.v[k], 0), u = e.reduce((s, q, k) => s + q * L.n[k], 0), sd = Math.hypot(...e.map((q, k) => q - L.v[k] * v - L.n[k] * u)); if (Math.abs(u) < 5 && Math.abs(v) < L.w * 1.5 && sd < L.w * 1.2 && aF[i * 3] * L.n[0] + aF[i * 3 + 1] * L.n[1] + aF[i * 3 + 2] * L.n[2] > 0.4) nail[i] = 255; } palm[i] = Math.round(255 * ss(-0.2, 0.6, aF[i * 3] * sk.hp[0] + aF[i * 3 + 1] * sk.hp[1] + aF[i * 3 + 2] * sk.hp[2]) * ss(-12, 20, hd(p))); }
  // ---- weights
  const wf = Bd.weights(sk, headW), Wh = [], Wa = [];
  const eC = eyeCurves(P0), lowStrip = new Set(), back = new Set(), seam = new Set(rec.mouth.flat()), isLow = i => lower.has(i) || lowStrip.has(i); for (const [isEye, l, s0] of rec.strips) if (!isEye) l.forEach((v, i) => { if (lower.has(v)) { lowStrip.add(s0 + i); lowStrip.add(s0 + l.length + i); } back.add(s0 + 2 * l.length + i); });
  for (let i = 0; i < nHead; i++) { const p = at(m.V, i), w = wf(...p, 'top'), x = Math.abs(p[0]), y = p[1] - off[1], z = p[2] - off[2];
    const e = w[Bd.B.head]; if (e > 0) {
      const jaw = ss(40, 78, z) * ss(3, -5, y - mouthCurves(P0).line(x) + (tags[i] === 2 ? (isLow(i) ? -9 : 9) : 0)) * (tags[i] === 0 ? 1 : 1) + (1 - ss(40, 78, z)) * ss(P0.my - 8, P0.my - 30, y) * ss(0, 60, z);
      const hard = Math.abs(y - mouthCurves(P0).line(x)) < 2 && x < P0.mw && z > 60 ? (isLow(i) || !seam.has(i) && tags[i] !== 2 && y < mouthCurves(P0).line(x) ? 1 : 0) : clamp(jaw, 0, 1);
      const jj = back.has(i) ? 0.5 : hard * mix(1, 0.45, ss(P0.mw - 10, P0.mw + 2, x) * gs(y - P0.my, 12)); w[Bd.B.jaw] = e * jj; w[Bd.B.head] = e * (1 - jj);
      const ox = x - P0.ex, r = Math.hypot(ox, y - P0.ey, z - P0.ez); if (r < 26 && z > 64) { const up = eC.up(ox), base = eC.base(ox), l = clamp(ss(up + 7.5, up + 0.8, y) * ss(base - 0.4, base + 0.5, y) * ss(P0.inX - 2.5, P0.inX + 5, ox) * ss(P0.outX + 3, P0.outX - 5, ox), 0, 1); if (l > 0) { const b = p[0] > 0 ? Bd.B.lidL : Bd.B.lidR; w[b] = w[Bd.B.head] * l; w[Bd.B.head] *= 1 - l; } } }
    Wh.push(w); }
  { const face = i => { const y = m.V[i * 3 + 1] - off[1], z = m.V[i * 3 + 2] - off[2]; return z > 50 && y > P0.my - 6; }; X.smoothWeights(Wh, m.T.map(v => twin.get(v) ?? v), nHead, 4, 0.5, face); for (const [c, w] of twin) Wh[c] = Wh[w].slice(); }
  for (let i = 0; i < nail.length; i++) Wa.push(wf(...at(a.V, i), 'arm')); X.smoothWeights(Wa, at2, nail.length, 2, 0.4);
  // ---- face morphs
  const L0 = landmarks(P0), names = Object.keys(FACES), morphs = {}, eyes = {};
  for (const n of names) {
    const P = { ...P0, ...FACES[n](P0) }, sk2 = n === 'heavy' ? heavySk() : sk, g = mk(P, sk2), w = X.rbf(L0, landmarks(P)), V = m.V.slice(), e = eyeCurves(P), mo = mouthCurves(P), mo0 = mouthCurves(P0); let bad2 = 0;
    for (let i = 0; i < nSkin; i++) { const p = at(m.V, i), t = w([p[0], p[1] - off[1], p[2] - off[2]]); V[i * 3] = t[0]; V[i * 3 + 1] = t[1] + off[1]; V[i * 3 + 2] = t[2] + off[2]; M.project(g, V, i * 3, 0.5, 6, 3); }
    const onZ = (i, x, y) => { V[i * 3] = x; V[i * 3 + 1] = y + off[1]; let z = V[i * 3 + 2]; for (let k = 0; k < 12; k++) { const d = g(x, y + off[1], z), s = (g(x, y + off[1], z + 0.4) - d) / 0.4; z -= clamp(d / Math.max(s, 0.35), -2, 2); } V[i * 3 + 2] = z; };
    for (const l of rec.eye) for (const i of l) { const p = at(m.V, i), s = Math.sign(p[0]), o0 = Math.abs(p[0]) - P0.ex, y0 = p[1] - off[1], t = clamp((o0 - P0.inX) / (P0.outX - P0.inX), 0, 1), o = mix(P.inX, P.outX, t), up = Math.abs(y0 - eC.up(o0)) < Math.abs(y0 - eC.lo(o0)); onZ(i, s * (P.ex + o), P.ey + (up ? e.up(o) : e.lo(o))); }
    for (const l of rec.mouth) for (const i of l) { const p = at(m.V, i), x = Math.abs(p[0]) * P.mw / P0.mw; onZ(i, Math.sign(p[0]) * x, mo.line(x) + (p[1] - off[1] - mo0.line(Math.abs(p[0])))); }
    placeStrips(V, P); const d = new Float32Array(V.length); for (let i = 0; i < V.length; i++) { d[i] = V[i] - m.V[i]; if (!(Math.abs(d[i]) < 25)) bad2++; } if (bad2) log('morph', n, 'large moves', bad2); morphs['m_' + n] = X.q8(d, 5); eyes[n] = [P.ex - P0.ex, P.ey - P0.ey, P.ez - P0.ez, P.er - P0.er];
  }
  const ha = heavySk(), aF2 = Bd.armField(ha), aV = a.V.slice(); for (let i = 0; i < aV.length; i += 3) M.project(aF2, aV, i, 0.8, 6, 3); settle(aV, a.V, at2, aV.length / 3, aF2); const ad = X.q8(aV.map((v, i) => v - a.V[i]), 5);
  const h4 = X.top4(Wh), a4 = X.top4(Wa), mo = mouthCurves(P0), xs = [...Array(29)].map((_, i) => i);
  const meta = { sex, scale: 16, bones: Bd.BONES.map(n => [n, Bd.parentOf(n), ...boneAt(n)]), eye: [P0.ex, P0.ey + off[1], P0.ez + off[2], P0.er], eyes, morphs: names, headOrigin: off, armS: aS.map(v => Math.round(v)), arm: [D.up, D.fore], wrist: { p: sk.W, d: sk.hd, r: sk.hr, n: sk.hp }, nSkin,
    face: { P: Object.fromEntries(Object.entries(P0).filter(([, v]) => typeof v === 'number')), mouth: xs.map(x => [mo.line(x), mo.up(x), mo.lo(x)].map(v => +v.toFixed(2))), lid: [...Array(37)].map((_, i) => { const o = i - 18; return [eC.up(o), eC.lo(o)].map(v => +v.toFixed(2)); }) } };
  const u16 = new Uint16Array(nHead * 2); for (let i = 0; i < u16.length; i++) u16[i] = Math.round(clamp(U[i], 0, 1) * 65535);
  const bytes = X.save(`${sex}_skin.bin`, meta, { hp: X.q16(m.V, 16), hn: X.q8(N, 127), hu: u16, hi: new Uint16Array(m.T), ha: Uint8Array.from(AO, v => v * 255), ht: Uint8Array.from(tags), hb: h4.I, hw: h4.Q, ...morphs, ap: X.q16(a.V, 16), an: X.q8(aN, 127), ai: new Uint16Array(at2), aa: Uint8Array.from(aA, v => v * 255), al: nail, am: palm, ab: a4.I, aw: a4.Q, a_heavy: ad });
  log('bytes', bytes, 'head verts', nHead);
}
function boneAt(n) { const J = sk.joints; if (J[n]) return J[n].map(v => +v.toFixed(1)); const s = /L$/.test(n) ? 1 : -1, P = P0; return [s * P.ex, P.ey + off[1], P.ez + off[2]]; }
function heavySk() { const D2 = { ...D, torso: D.torso.map(([y, w, a, b]) => { const g = gs(y - D.spine + 10, 150), c = gs(y - D.hips, 130); return [y, w + 26 * g + 14 * c, a + 52 * g + 14 * c, b - 10 * g - 12 * c]; }), arm: D.arm.map((v, i) => v + [9, 9, 6, 6, 4, 1.5][i]), del: D.del + 5, thigh: D.thigh.map((v, i) => v + [14, 13, 7][i]), calf: D.calf.map((v, i) => v + [6, 7, 2][i]) }; return { ...sk, D: D2 }; }

function garment() {
  const G = Bd.garmentSpec(sex, what), hs = heavySk(), GH = (() => { const g = JSON.parse(JSON.stringify(G)); const add = t => t.map(([y, w, a, b]) => { const k = gs(y - D.spine + 10, 150), c = gs(y - D.hips, 150); return [y, w + 26 * k + 14 * c, a + 50 * k + 22 * c, b - 10 * k - 12 * c]; }); g.top.tab = add(g.top.tab).map(([y, w, a, b]) => { const c = 7 * gs(y - D.hips, 170), n = 11 * ss(D.neck[1] - 60, D.neck[1] - 5, y); return [y, w + c + n, a + c + n, b - c - n]; }); g.leg.tab = add(g.leg.tab); return g; })();
  const wf = Bd.weights(sk, headW), out = { V: [], N: [], U: [], F: [], T: [], Z: [], A: [], W: [], H: [], S: [] }, ap = Bd.armParam(sk), up = D.up, tot = D.up + D.fore, S = D.S, flatUV = [0.998, 0.998];
  // emit triangles with per-corner uv, welding identical corners
  function emit(m, N, A, W, HV, tri, part) { const map = new Map(); for (let t = 0; t < m.T.length; t += 3) { const { zone, uv } = tri(t); for (let k = 0; k < 3; k++) { const i = m.T[t + k], q = uv ? uv[k] : flatUV, key = i + '_' + zone + '_' + Math.round(q[0] * 4096) + '_' + Math.round(q[1] * 4096); let o = map.get(key); if (o === undefined) { o = out.V.length / 3; map.set(key, o); const p = at(m.V, i); out.V.push(...p); out.N.push(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]); out.U.push(...q); out.Z.push(zone); out.A.push(A[i]); out.W.push(W[i]); out.S.push(part); for (let c = 0; c < 3; c++) out.H.push(HV[i * 3 + c] - p[c]); } out.T.push(o); } } }
  const jobs = [];
  function part(name, f, fh, size, box, cuts, imprint, chart, wpart, hem, h = 5) {
    const b = (x, y, z) => Math.max(f(x, y, z), box[0][1] + 8 - y, y - box[1][1] + 8), lim = box;
    let m = M.surfaceNets(b, lim[0], lim[1], h); m = M.remesh(m, b, size, 14, { h: 1.5 }); for (const c of cuts) m = M.clip(m, c, f, 0.35); m = M.biggest(m, 0.3); if (name === 'shoes') for (let i = 1; i < m.V.length; i += 3) m.V[i] -= 4 * (1 - ss(4, 20, m.V[i]));
    const zoneT = new Uint8Array(m.T.length / 3).fill(imprint.base); for (const [h, z] of imprint.lines || []) { const r = M.clip(m, h, f, 0.35, true), z2 = new Uint8Array(r.T.length / 3); m = { V: r.V, T: r.T }; for (let t = 0; t < z2.length; t++) { const c = [0, 1, 2].map(k => (m.V[m.T[t * 3] * 3 + k] + m.V[m.T[t * 3 + 1] * 3 + k] + m.V[m.T[t * 3 + 2] * 3 + k]) / 3); z2[t] = h(...c) > 0 ? z : 255; } imprint.pend = [...(imprint.pend || []), [h, z]]; }
    const zoneOf = t => { const c = [0, 1, 2].map(k => (m.V[m.T[t] * 3 + k] + m.V[m.T[t + 1] * 3 + k] + m.V[m.T[t + 2] * 3 + k]) / 3); for (const [h, z] of imprint.lines || []) if (h(...c) > 0) return z; return imprint.base; };
    log(name, 'loops', M.boundary(m.T).map(l => l.length + '@' + at(m.V, l[0]).map(Math.round).join()).join(' ')); const nT = m.T.length, N0 = X.meshNormals(m.V, m.T), tags = new Array(m.V.length / 3).fill(0), nV = m.V.length / 3;
    for (const l of M.boundary(m.T)) { const dir = l.map(v => { const n = [N0[v * 3], N0[v * 3 + 1], N0[v * 3 + 2]]; return n; }), c = l.reduce((s, v) => s.map((q, k) => q + m.V[v * 3 + k] / l.length), [0, 0, 0]), into = hem(c, l); if (!into) continue; if (l.length < 7) continue; const [th, deep] = into, P = l.map(v => at(m.V, v)), n = l.length, nl = (i, d) => { const a = P[(i + n - 1) % n], b2 = P[(i + 1) % n], t = n3(b2.map((q, k) => q - a[k])), N = dir[i], s = [N[1] * t[2] - N[2] * t[1], N[2] * t[0] - N[0] * t[2], N[0] * t[1] - N[1] * t[0]]; return s.map(q => q * d); };
      strip(m, l, [(v, i) => P[i].map((q, k) => q - dir[i][k] * th), (v, i) => { const s = nl(i, deep); return P[i].map((q, k) => q - dir[i][k] * (th + 1.5) + s[k]); }], tags, 1); }
    const N = X.meshNormals(m.V, m.T.slice(0, nT)), Na = X.meshNormals(m.V, m.T); for (let i = nV * 3; i < N.length; i++) N[i] = Na[i]; X.mendNormals(f, m.V, N, nV, 3);
    const A = M.fieldAO(f, m.V, N, 2.2); if (name === 'legs') for (let i = 0; i < A.length; i++) A[i] *= mix(0.45, 1, ss(-5, 70, g.hem - m.V[i * 3 + 1])); const HV = m.V.slice(), W = []; for (let i = 0; i < nV; i++) M.project(fh, HV, i * 3, 1.5, 14, 8); settle(HV, m.V, m.T.slice(0, nT), nV, fh); for (let i = 0; i < m.V.length / 3; i++) W.push(wf(...at(m.V, i), wpart));
    { // strip rows follow their edge
      let s = nV; for (const l of M.boundary(m.T.slice(0, nT))) { const c = l.reduce((a, v) => a.map((q, k) => q + m.V[v * 3 + k] / l.length), [0, 0, 0]); if (!hem(c, l) || l.length < 7) continue; for (let r = 0; r < 2; r++) l.forEach((v, i) => { for (let k = 0; k < 3; k++) HV[(s + r * l.length + i) * 3 + k] = m.V[(s + r * l.length + i) * 3 + k] + HV[v * 3 + k] - m.V[v * 3 + k]; W[s + r * l.length + i] = W[v].slice(); A[s + r * l.length + i] = r ? 0.25 : 0.7; }); s += 2 * l.length; } }
    X.smoothWeights(W, m.T, W.length, wpart === 'top' ? 7 : 6, 0.5);
    const t0 = out.T.length; emit(m, N, A, W, HV, t => ({ zone: t >= nT ? (imprint.inner ?? zoneOf(t)) : zoneOf(t), uv: t < nT && chart ? chart([0, 1, 2].map(k => at(m.V, m.T[t + k]))) : null }), wpart); jobs.push({ f, t0, t1: out.T.length, chart }); log(name, 'tris', m.T.length / 3);
  }
  const R = { torso: [0, 0.625, 1, 0.375], slL: [0, 0, 0.25, 0.62], slR: [0.25, 0, 0.25, 0.62], legL: [0.5, 0, 0.25, 0.62], legR: [0.75, 0, 0.25, 0.62] }, pad = 0.012;
  const ang = (l, r, v) => { const a = l.slice(); const mn = Math.min(...a), mx = Math.max(...a); if (mx - mn > 0.5) for (let i = 0; i < 3; i++) if (a[i] < 0.5) a[i] += 1; return a.map((u, i) => [r[0] + pad / 2 + u / 1.14 * (r[2] - pad), r[1] + pad / 2 + clamp(v[i], 0, 1) * (r[3] - pad)]); };
  // ---- top
  const g = G.top, tf = Bd.topField(sk, g), tfh = Bd.topField({ ...hs }, GH.top), nb = D.neck[1], hemS = g.long ? tot - g.cuff : up * g.sleeve;
  const neckline = g.crew ? (x, y, z) => { const X = sex === 'man' ? 80 : 73, ax = Math.abs(x); return Math.min((X - ax) * 0.9, y - mix(nb + 24, nb - 42 + 46 * (ax / X) ** 2.2, ss(-58, 30, z))); }
    : (x, y, z) => { const ax = Math.abs(x), back = nb + 28, b = y - (z > -20 ? Math.min(back, nb - g.vneck + Math.max(0, (ax - 3)) * (g.vneck + 20) / g.vw) : back), wz = ss(-45, 0, z); const v = (y - (nb - g.vneck + (ax) * (g.vneck + 30) / g.vw)) * 0.5, bk = (g.vw + 8 - ax) * 0.8; return Math.min(wz > 0 ? v + (1 - wz) * 60 : 99, bk, y - (nb - g.vneck - 5), y - (z < -30 ? nb + 20 + ax * 0.12 : -1e9)); };
  const armS = (x, y, z) => { const p = [Math.abs(x), y, z]; return (x => x)(ap(p)); }, isArm = (x, y, z) => { const p = [Math.abs(x), y, z]; return ap(p) > 40 && Math.abs(x) > S[0] - 30 && tf(x, y, z) < 12 && Math.hypot(...p.map((v, k) => v - (S[k] + sk.ud[k] * Math.min(ap(p), up)))) < 105 + Math.max(0, ap(p) - up); };
  const axisD = (x, y, z) => { const p = [Math.abs(x), y, z], a = ap(p), c = S.map((v, k) => a < up ? v + sk.ud[k] * a : sk.E[k] + sk.fd[k] * (a - up)); return Math.hypot(...p.map((v, k) => v - c[k])); };
  const sleeveEnd = (x, y, z) => Math.min(armS(x, y, z) - hemS, 102 - axisD(x, y, z));
  const tsize = (x, y, z) => { const s = armS(x, y, z), ax = Math.abs(x); let k = what === 'patient' && sex === 'man' ? 49 : 42; if (ax > S[0] - 10) k = mix(30, 21, gs(s - up, 60)); if (y > nb - 130 && ax < 110) k = Math.min(k, 26); if (ax > S[0] - 40 && y < S[1] - 40 && y > S[1] - 190) k = Math.min(k, 28); return k * Q; };
  const torsoUV = p => ang(p.map(q => Math.atan2(q[0], q[2] + 12) / (2 * Math.PI) + 0.5), R.torso, p.map(q => (q[1] - g.hem + 6 - 0.0) / (nb + 40 - g.hem)));
  const an3 = n3([0, 0, 1].map((v, k) => v - sk.ud[2] * sk.ud[k])), an2 = [sk.ud[1] * an3[2] - sk.ud[2] * an3[1], sk.ud[2] * an3[0] - sk.ud[0] * an3[2], sk.ud[0] * an3[1] - sk.ud[1] * an3[0]];
  const sleeveUV = p => ang(p.map(q => { const a = [Math.abs(q[0]), q[1], q[2]], s = ap(a), c = S.map((v, k) => s < up ? v + sk.ud[k] * s : sk.E[k] + sk.fd[k] * (s - up)), e = a.map((v, k) => v - c[k]); return Math.atan2(e.reduce((m, v, k) => m + v * an2[k], 0), e.reduce((m, v, k) => m + v * an3[k], 0)) / (2 * Math.PI) + 0.5; }), p[0][0] + p[1][0] + p[2][0] > 0 ? R.slL : R.slR, p.map(q => (ap([Math.abs(q[0]), q[1], q[2]]) - 10) / (hemS)));
  const chartT = p => { const c = [0, 1, 2].map(k => (p[0][k] + p[1][k] + p[2][k]) / 3), s = armS(...c); return s > 45 && Math.abs(c[0]) > S[0] - 5 - 0.35 * (S[1] - c[1] - 60) && isArm(...c) ? sleeveUV(p) : torsoUV(p); };
  const band = g.crew ? 17 : 13, lines = [[(x, y, z) => neckline(x, y, z) + band * (g.crew ? 0.75 : 0.5), 1]]; if (g.rib) lines.push([(x, y, z) => sleeveEnd(x, y, z) + 46, 1], [(x, y, z) => g.hem + 52 - y, 1]);
  const xw = S[0] + (g.long ? tot * 0.66 : up * 0.75) + 40;
  part('top', tf, tfh, tsize, [[-xw, Math.min(g.hem - 30, g.long ? sk.W[1] - 30 : 1e9), -230], [xw, nb + 85, 230]], [neckline, sleeveEnd, (x, y, z) => g.hem - y], { base: 0, lines, inner: 5 }, chartT, 'top', () => [2.6, 14], 5);
  // ---- trousers
  const l = G.leg, lf = Bd.trouserField(sk, l), lfh = Bd.trouserField(hs, GH.leg), topAt = g.hem + 75;
  const legUV = p => { const sd = p[0][0] + p[1][0] + p[2][0] > 0; return ang(p.map(q => { const cx = q[1] > D.K[1] ? mix(D.K[0], D.H[0], Math.min(1, (q[1] - D.K[1]) / (D.H[1] - D.K[1]))) : mix(D.K[0], D.A[0], (D.K[1] - q[1]) / (D.K[1] - D.A[1])); return Math.atan2(-(z => z)(Math.abs(q[0]) * (Math.sign(q[0]) === (sd ? 1 : -1) || !q[0] ? 1 : -1) - cx), -(q[2] + 8)) / (2 * Math.PI) + 0.5; }).map(u => (u + 0.75) % 1), sd ? R.legL : R.legR, p.map(q => (q[1] - l.hem + 4) / (topAt - l.hem + 10))); };
  part('legs', lf, lfh, (x, y, z) => mix(46, 29, Math.max(gs(y - D.K[1], 70), gs(y - D.H[1] + 40, 70), gs(y - l.hem, 45))) * Q, [[-330, 20, -210], [330, topAt + 20, 230]], [(x, y, z) => l.hem - y, (x, y, z) => y - topAt], { base: 2, inner: 5 }, legUV, 'legs', c => c[1] < 200 ? [2.6, 14] : null, 5);
  // ---- shoes and socks
  const sf = Bd.shoeField(sk, G.shoe), slip = G.shoe.kind === 'slipper', ank = (x, y, z) => { const dx = Math.abs(x) - D.A[0], dz = z - D.A[2] - (y < 90 ? 0 : 0); return Math.hypot(dx, dz - 2) - (D.calf[2] + 1); };
  part('shoes', sf, sf, (x, y, z) => (y < 34 ? 13 : 24) * Q, [[-280, -4, -110], [280, slip ? 100 : 120, 250]], [(x, y, z) => 4 - y], { base: 4, lines: [[(x, y, z) => 22 - y, 3]] }, null, 'shoe', () => null, 3);
  const sock = (x, y, z) => { const ax = Math.abs(x), a = [D.A[0], D.A[1] + 90, D.A[2]], b = [D.A[0], D.A[1] - 10, D.A[2]], c = [D.A[0] + 6, 48, D.A[2] + 90]; const seg = (p, q, r0, r1) => { const d = q.map((v, k) => v - p[k]), L = d.reduce((s, v) => s + v * v, 0), t = clamp(((ax - p[0]) * d[0] + (y - p[1]) * d[1] + (z - p[2]) * d[2]) / L, 0, 1); return Math.hypot(ax - p[0] - d[0] * t, y - p[1] - d[1] * t, z - p[2] - d[2] * t) - mix(r0, r1, t); }; return smin(seg(a, b, D.calf[2] + 1, D.calf[2] - 1), seg(b, c, D.calf[2] - 3, 24), 20); };
  part('socks', sock, sock, () => 20 * Q, [[-250, 30, -90], [250, 185, 130]], [(x, y, z) => y - (l.hem + 55), (x, y, z) => 44 - y], { base: 10 }, null, 'shoe', () => null, 4);
  // ---- small things: ribbon strips, card, buttons
  const surf = (x, y, out2) => { let z = 260; for (let i = 0; i < 80; i++) { const d = tf(x, y, z) - out2; if (Math.abs(d) < 0.05) break; z -= clamp(d * 0.7, -20, 20); } return z; };
  const extra = (V, T, zone) => { const N = X.meshNormals(V, T), W = []; for (let i = 0; i < V.length / 3; i++) W.push(wf(...at(V, i), 'top')); const HV = V.slice(); for (let i = 0; i < V.length / 3; i++) { const p = at(V, i), z0 = surf(p[0], p[1], 0); let z = 330; for (let k = 0; k < 80; k++) { const d = tfh(p[0], p[1], z); if (Math.abs(d) < 0.05) break; z -= clamp(d * 0.7, -20, 20); } HV[i * 3 + 2] = p[2] + clamp(z - z0, -5, 90); } emit({ V, T }, N, new Float32Array(V.length / 3).fill(1), W, HV, () => ({ zone, uv: null }), 'top'); };
  const card = (cx, cy, w, h2, d, zone, lift = 3) => { const V = [], T = []; const z = Math.max(surf(cx - w * 0.6, cy, 0), surf(cx + w * 0.6, cy, 0), surf(cx, cy - h2 * 0.5, 0)) + lift; for (const [k, r] of [[0, 1], [1, 1], [2, 0.86]]) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) V.push(cx + a * w * r, cy + b * h2 * (r < 1 ? 1 - 0.14 * w / h2 : 1), z + (k ? d : 0)); for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) { const a = k * 4 + i, b = k * 4 + (i + 1) % 4; T.push(a, b, b + 4, a, b + 4, a + 4); } T.push(8, 9, 10, 8, 10, 11); extra(V, T, zone); };
  if (what === 'nurse') {
    const V = [], T = [], y1 = D.chest - 25, n = 9, nx = 60; for (const s of [-1, 1]) { const b0 = V.length / 3; for (let i = 0; i <= n; i++) { const t = i / n, y = mix(nb + 12, y1, t), x = s * mix(nx, 3, Math.pow(t, 0.9)); for (const k of [-1, 1]) { const X0 = x + k * 6.5; V.push(X0, y - k * s * 1.5, surf(X0, y, 2.5)); } } for (let i = 0; i < n; i++) { const a = b0 + i * 2; T.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } } extra(V, T, 7);
    card(0, y1 - 52, 28, 43, 2.5, 8); card(0, y1 - 46, 9, 12, 3.4, 9, 3); card(0, y1 - 77, 21, 3.4, 3.2, 7, 3);
  }
  if (g.placket) for (let i = 0; i < 5; i++) { const y = nb - g.vneck - 28 - i * (nb - g.vneck - 60 - g.hem) / 4.6, V = [], T = [], c = [2, y, surf(2, y, 1)]; V.push(c[0], c[1], c[2] + 1.6); for (const [r, z] of [[4.6, 2], [6, 0]]) for (let k = 0; k < 8; k++) V.push(c[0] + Math.cos(k * Math.PI / 4) * r, c[1] + Math.sin(k * Math.PI / 4) * r, c[2] + z); for (let k = 0; k < 8; k++) { const n = (k + 1) % 8; T.push(0, 1 + k, 1 + n, 1 + k, 9 + k, 9 + n, 1 + k, 9 + n, 1 + n); } extra(V, T, 6); }
  // ---- normal atlas
  const W = 512, buf = Buffer.alloc(W * W * 3); for (let i = 0; i < W * W; i++) { buf[i * 3] = buf[i * 3 + 1] = 128; buf[i * 3 + 2] = 255; }
  for (const j of jobs) if (j.chart) { const T = out.T.slice(j.t0, j.t1), o = X.bakeNormals({ V: out.V, T, U: out.U, N: out.N }, j.f, W, W, { h: 1.2, reach: 10, skip: t => out.U[T[t * 3] * 2] > 0.995 && out.U[T[t * 3] * 2 + 1] > 0.995 }); for (let i = 0; i < W * W; i++) if (Math.abs(o[i * 3] - 128) > 1 || Math.abs(o[i * 3 + 1] - 128) > 1) for (let k = 0; k < 3; k++) buf[i * 3 + k] = o[i * 3 + k]; }
  for (let y = W - 4; y < W; y++) for (let x = W - 4; x < W; x++) { const i = (y * W + x) * 3; buf[i] = buf[i + 1] = 128; buf[i + 2] = 255; }
  const nbz = X.png(`${sex}_${what}.png`, W, W, buf), w4 = X.top4(out.W), u16 = Uint16Array.from(out.U, v => clamp(v, 0, 1) * 65535);
  const bytes = X.save(`${sex}_${what}.bin`, { sex, outfit: what, scale: 16, sleeve: hemS }, { p: X.q16(out.V, 16), n: X.q8(out.N, 127), u: u16, i: new Uint16Array(out.T), z: Uint8Array.from(out.Z), a: Uint8Array.from(out.A, v => clamp(v, 0, 1) * 255), b: w4.I, w: w4.Q, heavy: X.q8(out.H, 1.6) });
  log('garment verts', out.V.length / 3, 'tris', out.T.length / 3, 'bytes', bytes, 'normal', nbz);
}
function hair() {
  const f0 = headField(P0), b = zlib.gunzipSync(fs.readFileSync(X.DATA + `${sex}_skin.bin`)), n = b.readUInt32LE(0), j = JSON.parse(b.subarray(4, 4 + n)), [, o, l] = j.arrays.hp, S = new Int16Array(b.buffer.slice(b.byteOffset + 4 + n + o, b.byteOffset + 4 + n + o + l * 2)), out = {}, info = {};
  const near = p => { let m = 1e12, r = 0; for (let i = 0; i < j.nSkin; i++) { const d = (S[i * 3] / 16 - p[0]) ** 2 + (S[i * 3 + 1] / 16 - p[1]) ** 2 + (S[i * 3 + 2] / 16 - p[2]) ** 2; if (d < m) { m = d; r = i; } } return r; };
  const put = (k, h) => { const V = h.V.map((v, i) => v + off[i % 3]); out[k + '_p'] = X.q16(V, 16); out[k + '_n'] = X.q8(h.N, 127); out[k + '_u'] = Uint16Array.from(h.U, v => clamp(v, 0, 1) * 65535); out[k + '_i'] = new Uint16Array(h.T); out[k + '_c'] = Int8Array.from(h.C, v => v < 0 ? -1 : Math.min(127, v * 110)); out[k + '_m'] = Uint16Array.from({ length: V.length / 3 }, (_, i) => near(at(V, i))); info[k] = h.T.length / 3; };
  const surf = (x, y) => { let z = 130; for (let i = 0; i < 90; i++) { const d = f0(x, y, z); if (Math.abs(d) < 0.02) break; z -= clamp(d * 0.6, -4, 4); } return z; };
  put('lash', lashes(P0, eyeCurves(P0), surf)); for (const s of STYLE_NAMES[sex]) put(s, growHair(s, headField({ ...P0, earBump: 1, orbit: 0 }), sex)); log(JSON.stringify(info), X.save(`${sex}_hair.bin`, { sex, scale: 16, styles: info }, out));
}
if (what === 'skin') skin(); else if (what === 'hair') hair(); else garment();
