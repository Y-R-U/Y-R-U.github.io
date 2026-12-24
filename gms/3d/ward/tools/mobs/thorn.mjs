import { Creature, G, THREE, M4, mm, eyeball, noise, ss, clamp, lerp, rng } from './lib.mjs';
const { sin, cos, PI, hypot } = Math, unit = v => { const l = hypot(...v) || 1; return v.map(x => x / l); };
// Something a hedge grew round. Roots wound into a crouch, a back of old canes, last year's leaves, and two embers a long way in.
export function thorn() {
  const c = new Creature('thorn'), R = rng(77); c.gone = ['flowers', 'nest'];
  c.bone('hips', null, [0, 380, -70]).bone('spine', 'hips', [0, 490, -50]).bone('chest', 'spine', [0, 590, 30]).bone('head', 'chest', [0, 590, 130]).bone('jaw', 'head', [0, 545, 165]).bone('fig', 'hips', [0, 402, 74]).bone('top', 'chest', [0, 760, -60]).bone('sideL', 'chest', [150, 610, -60]).bone('sideR', 'chest', [-150, 610, -60]);
  for (const [n, s] of [['L', 1], ['R', -1]]) c.bone('arm' + n, 'chest', [s * 105, 625, 40]).bone('fore' + n, 'arm' + n, [s * 385, 610, 40]).bone('hand' + n, 'fore' + n, [s * 470, 330, 190]).bone('thigh' + n, 'hips', [s * 70, 375, -60]).bone('shin' + n, 'thigh' + n, [s * 185, 240, 40]).bone('foot' + n, 'shin' + n, [s * 150, 62, -40]);
  c.bump = (x, y, z) => 6 * noise(x * 0.05, y * 0.016, z * 0.05) + 5 * Math.abs(noise(x * 0.09 + 7, y * 0.02, z * 0.09));
  // the core: charred wood, narrow at the waist
  c.cap([0, 365, -70], [10, 500, -55], 62, 44, { bone: [['hips', 0], ['spine', 1]], k: 18, zone: 2 }).cap([10, 500, -55], [0, 600, 0], 52, 92, { bone: [['spine', 0], ['chest', 1]], k: 24, zone: 2 }).ell([0, 640, -50], [128, 92, 110], { bone: 'chest', k: 40, zone: 2 }).cap([0, 610, 30], [0, 600, 130], 66, 58, { bone: [['chest', 0], ['head', 0.8]], k: 24, zone: 2 });
  // the head: a split stump pushed forward between the shoulders
  c.ell([0, 612, 160], [88, 74, 84], { bone: 'head', k: 24, zone: 2 }).cap([0, 610, 190], [0, 570, 262], 50, 27, { bone: 'head', k: 26, zone: 2 }).cap([0, 660, 215], [0, 690, 90], 26, 38, { bone: 'head', k: 16, zone: 2 });
  for (const s of [-1, 1]) c.cap([s * 14, 634, 244], [s * 92, 682, 176], 16, 25, { bone: 'head', k: 10, zone: 2 }).cut([s * 49, 616, 232], [34, 27, 44], 7).cap([s * 62, 566, 196], [s * 88, 610, 150], 17, 24, { bone: 'head', k: 12, zone: 2 });
  c.cap([0, 540, 150], [0, 508, 240], 42, 19, { bone: 'jaw', k: 8, zone: 2 }).cut([0, 545, 235], [70, 15, 86], 5);
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    c.cap([s * 50, 630, 20], [s * 385, 610, 40], 44, 25, { bone: [['chest', 0], ['arm' + n, 0.2], ['arm' + n, 0.88], ['fore' + n, 1]], k: 18, zone: 2 }).cap([s * 385, 610, 40], [s * 470, 330, 190], 28, 18, { bone: [['arm' + n, 0], ['fore' + n, 0.15], ['fore' + n, 1]], k: 8, zone: 2 }).cap([s * 372, 612, 36], [s * 430, 690, -30], 17, 5, { bone: 'fore' + n, k: 8, zone: 2 });
    c.ell([s * 472, 318, 196], [30, 32, 30], { bone: 'hand' + n, k: 10, zone: 2 }); for (let i = -1; i <= 1; i++) c.cap([s * 474 + i * 12, 312, 204], [s * 478 + i * 58, 240 + Math.abs(i) * 14, 262], 15, 10, { bone: 'hand' + n, k: 6, zone: 2 }); c.cap([s * 452, 316, 206], [s * 398, 276, 236], 13, 10, { bone: 'hand' + n, k: 6, zone: 2 });
    c.cap([s * 40, 380, -65], [s * 185, 240, 40], 48, 29, { bone: [['hips', 0], ['thigh' + n, 0.25], ['thigh' + n, 0.88], ['shin' + n, 1]], k: 16, zone: 2 }).cap([s * 185, 240, 40], [s * 150, 58, -42], 30, 22, { bone: [['thigh' + n, 0], ['shin' + n, 0.15], ['shin' + n, 0.85], ['foot' + n, 1]], k: 8, zone: 2 });
    for (const [a, l] of [[0.2, 165], [0.9, 125], [-0.55, 130], [2.7, 105]]) c.cap([s * 151, 42, -42], [s * 151 + s * sin(a) * l, 12, -42 + cos(a) * l], 25, 11, { bone: 'foot' + n, k: 12, zone: 2 });
  }
  c.soft = 9;
  c.skin({
    lo: [-620, -10, -260], hi: [620, 860, 340], h: 9, aoScale: 2.6, nrm: 2,
    size: (x, y, z) => y > 480 && z > 120 && Math.abs(x) < 130 ? 27 : y < 80 ? 23 : Math.abs(x) > 380 && y < 400 ? 18 : Math.abs(x) > 130 ? 34 : 50,
    paint: (p, n) => { const [x, y, z] = p, face = z > 120 && y > 480 && Math.abs(x) < 140; let b = 0.92 + 0.42 * noise(x * 0.05, y * 0.012, z * 0.05) + 0.14 * n[1]; if (face) { b *= lerp(0.10, 1, ss(18, 52, Math.min(...[-1, 1].map(s => hypot(x - s * 49, y - 616, z - 230))))); b *= lerp(0.12, 1, ss(8, 26, hypot(x * 0.25, y - 543))); } const m = ss(0.35, 0.9, n[1]) * ss(0.05, 0.4, noise(x * 0.02, y * 0.02, z * 0.02)); return { c: [b * (1 - 0.3 * m), b * (1 + 0.12 * m), b * (1 - 0.3 * m)], fur: 0.7, gloss: 0 }; },
  });
  const pack = w => { const l = Object.entries(w).filter(x => x[1] > 0.01).sort((a, b) => b[1] - a[1]).slice(0, 4), s = l.reduce((a, b) => a + b[1], 0); while (l.length < 4) l.push(['hips', 0]); return [l.map(x => c.idx[x[0]]), l.map(x => x[1] / s)]; };
  const spike = (p, d, len, r, o) => { const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...unit(d))); c.piece(G.lathe([[r / 1000, 0], [0, len / 1000]], 3, { crease: 180 }), { m: new THREE.Matrix4().compose(new THREE.Vector3(...p), q, new THREE.Vector3(1, 1, 1)), color: '#8a7a58', gloss: 0.4, bright: (x, y, z) => 0.35 + 0.9 * clamp(hypot(x - p[0], y - p[1], z - p[2]) / len, 0, 1), ...o }); };
  // teeth
  for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 17, a = Math.abs(i - 2.5); spike([x, 561, 254 - a * 17], [x * 0.004, -1, 0.15], 34 + (i % 2) * 14, 8, { bone: 'head' }); if (i < 5) spike([x + 8, 527, 238 - Math.abs(i - 2) * 17], [0, 1, 0.2], 27 + (i % 2) * 9, 7, { bone: 'jaw' }); }
  // canes: they start low in the back, arch up over the shoulders and end in points
  const canes = [[-0.95, 0.9, 330], [-0.62, 1.12, 390], [-0.3, 0.95, 340], [-0.05, 1.2, 430], [0.28, 1.0, 360], [0.55, 1.15, 380], [0.9, 0.85, 320], [-1.35, 0.55, 280], [1.3, 0.6, 290], [0.12, 0.6, 250]], at = [];
  for (const [i, [a, up, L]] of canes.entries()) {
    const p0 = [sin(a) * 90, 560 + 14 * (i % 3), -60 - cos(a) * 60], d = [sin(a) * 0.9, up, -cos(a) * 0.65], f = [sin(a) * 0.55, -0.25, 1.05 - 0.25 * (i % 2)], P = t => p0.map((v, k) => v + d[k] * L * t * (1.15 - 0.35 * t) + f[k] * L * 0.62 * t * t * (k === 1 ? 1.3 : 0.7)), side = Math.abs(a) > 1.1 ? (a > 0 ? 'sideL' : 'sideR') : 'top', bone = p => { const u = ss(0.05, 0.45, hypot(p[0] - p0[0], p[1] - p0[1], p[2] - p0[2]) / L); return { chest: 1 - u, [side]: u }; };
    c.piece(G.tube(mm(Array.from({ length: 6 }, (_, k) => P(k / 5))), t => 0.021 * (1 - 0.93 * t) + 0.003 * sin(t * 19), { radial: 4 }), { bone, zone: 2, bright: (x, y) => 0.65 + 0.5 * noise(x * 0.03, y * 0.03, 2), fur: 0.7 });
    for (let k = 1; k < 5; k++) { const t = k / 5 + 0.06, p = P(t), g = k * 2.4 + i; spike(p, [cos(g) * 0.9, 0.5 + 0.4 * sin(g), sin(g) * 0.9], 46 + 18 * R(), 9, { bone }); at.push([p, bone, t, d]); }
  }
  // roots wound about the body, from the hips to the neck
  for (let i = 0; i < 5; i++) { const a0 = i * 1.257, P = t => { const a = a0 + t * 2.3, r = lerp(66, 118, t) * (1 - 0.35 * sin(PI * t) * (t < 0.6 ? 1 : 0.6)); return [sin(a) * r, lerp(350, 690, t), lerp(-70, -20, t) + cos(a) * r * 0.85]; }; c.piece(G.tube(mm(Array.from({ length: 6 }, (_, k) => P(k / 5))), t => 0.018 * (1 - 0.35 * t), { radial: 4 }), { zone: 2, bright: (x, y) => 0.75 + 0.5 * noise(x * 0.04, y * 0.03, 5), fur: 0.7 }); spike(P(0.45), [sin(a0 + 1.03), 0.3, cos(a0 + 1.03)], 48, 10, {}); }
  for (const [n, s] of [['L', 1], ['R', -1]]) { for (const [t, a] of [[0.3, 1], [0.55, -0.8], [0.8, 1.4]]) spike([s * lerp(50, 385, t), lerp(630, 610, t) + 18 * Math.sign(a), 30], [s * 0.35, a, 0.5 * (a > 1 ? 1 : -1)], 66, 12, { bone: 'arm' + n }); for (const t of [0.2, 0.5, 0.8]) spike([s * lerp(385, 470, t), lerp(610, 330, t), lerp(40, 190, t) - 14], [s * 0.9, 0.3, -0.7 + t], 60, 11, { bone: 'fore' + n }); for (let i = -1; i <= 1; i++) spike([s * 478 + i * 57, 244 + Math.abs(i) * 14, 259], [i * 0.35, -0.75, 0.75], 78, 11, { bone: 'hand' + n }); spike([s * 400, 278, 235], [-s * 0.6, -0.5, 0.5], 56, 9, { bone: 'hand' + n }); }

  // leaves: dead, curled, caught on the canes in rags; hanging from the arms
  const o = { part: 'body', V: [], N: [], T: [], mix: [], col: [], fx: [], si: [], sw: [] }, spots = [];
  const leaf = (p, n, dir, L, b, aux, bone) => { const s = unit([dir[1] * n[2] - dir[2] * n[1], dir[2] * n[0] - dir[0] * n[2], dir[0] * n[1] - dir[1] * n[0]]), W = L * 0.27, P = (u, v, h) => p.map((x, i) => x + dir[i] * u + s[i] * v + n[i] * h), k = o.V.length / 3, z = R() > 0.62 ? 1 : 0, w = pack(bone); for (const [q, sd, br] of [[P(0, 0, 0), 0, 0.45], [P(L * 0.42, W, L * 0.16), 0.5, 1.05], [P(L * 0.42, -W, L * 0.16), -0.5, 0.8], [P(L, 0, -L * 0.26), 0, 1.25]]) { o.V.push(...q); o.N.push(...unit(n.map((x, i) => x + s[i] * sd))); const m = [0, 0, 0, 0]; m[z] = 1; o.mix.push(m); o.col.push([b * br / 2, b * br / 2, b * br / 2, 0]); o.fx.push([0, 0.45, 0.8, aux]); o.si.push(w[0]); o.sw.push(w[1]); } o.T.push(k, k + 1, k + 3, k, k + 3, k + 2); };
  const rag = (p, bone, m, spread, len) => { for (let i = 0; i < m; i++) { const q = p.map(v => v + (R() - 0.5) * spread), n = unit([q[0] * 0.006 + (R() - 0.5), 0.35 + (R() - 0.4) * 0.8, (q[2] + 40) * 0.006 + (R() - 0.5)]), d0 = [(R() - 0.5) * 1.1, -0.9 + 0.5 * R(), (R() - 0.5) * 1.1], dn = d0[0] * n[0] + d0[1] * n[1] + d0[2] * n[2]; leaf(q, n, unit(d0.map((v, k) => v - dn * n[k] * 0.8)), len * (0.7 + 0.7 * R()), 0.62 + 0.6 * R(), lerp(0.03, 0.97, R()), typeof bone === 'function' ? bone(q) : bone); } };
  for (const [p, bone, t] of at) { rag(p, bone, t < 0.3 ? 11 : t < 0.5 ? 8 : t < 0.7 ? 4 : 1, 105 - 60 * t, 96); if (t < 0.7) spots.push([p, bone]); }
  rag([0, 690, -120], { chest: 1 }, 40, 190, 98); for (const s of [-1, 1]) rag([s * 90, 640, -110], { chest: 1 }, 24, 150, 95);
  for (const [n, s] of [['L', 1], ['R', -1]]) { for (const t of [0.25, 0.5, 0.75]) rag([s * lerp(50, 385, t), 600, 30], { ['arm' + n]: 1 }, 9, 80, 92); rag([s * 430, 460, 110], { ['fore' + n]: 1 }, 9, 80, 76); rag([s * 120, 310, -20], { ['thigh' + n]: 1 }, 10, 80, 74); }
  c.pieces.push(o);
  // a few berries, nearly black
  for (let i = 0; i < 9; i++) { const [p, bone] = spots[(i * 5) % spots.length]; for (let k = 0; k < 2; k++) c.piece(G.ball(0.016, 0.018, 0.016, 5), { part: 'berries', bone, zone: 3, gloss: 0.9, aux: 0.15 + 0.7 * R(), m: M4([p[0] + (R() - 0.5) * 60, p[1] - 30 - 20 * k, p[2] + 25 + (R() - 0.5) * 40]) }); }
  for (const s of [-1, 1]) eyeball(c, s > 0 ? 'eyeL' : 'eyeR', [s * 46, 615, 212], 19, 'head', { look: [s * 0.3, 0.05, 1], color: '#ffb020', seg: 9 });
  c.mark('mouth', 'head', [0, 545, 255], 20).mark('handR', 'handR', [-480, 240, 250]);
  return c;
}
