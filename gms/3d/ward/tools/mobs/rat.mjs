import { Creature, G, M4, mm, eyeball, noise, ss, clamp, lerp } from './lib.mjs';
const { sin, cos, PI, hypot } = Math;
// Long, low, half bald. Every rib counts, and something green keeps running out of it.
export function rat() {
  const c = new Creature('rat'), HK = 1.16, HO = [0, 330, 400], HT = [0, -28, 26], Z = () => c.zoom(HK, HO, HT), un = p => c.unz(p, HK, HO, HT); c.gone = ['bandage', 'peg'];
  c.bone('hips', null, [0, 300, -270]).bone('spine', 'hips', [0, 335, -80]).bone('chest', 'spine', [0, 300, 130]).bone('neck', 'chest', [0, 310, 290]); Z(); c.bone('head', 'neck', [0, 345, 392]).bone('jaw', 'head', [0, 308, 470]);
  for (const [n, s] of [['L', 1], ['R', -1]]) { Z(); c.bone('ear' + n, 'head', [s * 66, 408, 415]).zoom().bone('arm' + n, 'chest', [s * 92, 265, 190]).bone('fore' + n, 'arm' + n, [s * 165, 185, 110]).bone('hand' + n, 'fore' + n, [s * 150, 48, 215])
    .bone('thigh' + n, 'hips', [s * 98, 270, -280]).bone('shin' + n, 'thigh' + n, [s * 185, 195, -120]).bone('foot' + n, 'shin' + n, [s * 165, 62, -305]); }
  const tail = [[0, 280, -470], [0, 235, -640], [0, 190, -810], [0, 155, -980], [0, 140, -1150], [0, 160, -1310], [0, 215, -1450], [0, 290, -1560]]; for (let i = 0; i < 7; i++) c.bone('tail' + i, i ? 'tail' + (i - 1) : 'hips', tail[i]);
  c.ell([0, 290, -290], [98, 112, 190], { bone: 'hips', e: [0.12, 0, 0] }).ell([0, 330, -80], [82, 92, 220], { bone: 'spine', k: 60 }).ell([0, 290, 135], [98, 122, 172], { bone: 'chest', k: 60 }).ell([0, 240, 60], [72, 78, 170], { bone: 'chest', zone: 1, k: 40 });
  for (const s of [-1, 1]) c.ell([s * 54, 396, 165], [22, 46, 66], { bone: 'chest', k: 26, e: [0.3, 0, s * 0.3] }).ell([s * 62, 384, -262], [26, 42, 76], { bone: 'hips', k: 26 });
  c.cap([0, 305, 230], [0, 312, 405], 74, 62, { bone: [['chest', 0], ['neck', 0.5], ['head', 1]], k: 42 });
  Z();
  // a flat wedge of a skull, mouth split far back
  c.ell([0, 352, 445], [72, 58, 108], { bone: 'head', k: 32 }).cap([0, 338, 500], [0, 316, 690], 50, 20, { bone: 'head', k: 30 }).cap([0, 372, 480], [0, 344, 640], 17, 10, { bone: 'head', k: 16 });
  for (const s of [-1, 1]) c.ell([s * 56, 312, 470], [32, 34, 62], { bone: 'head', k: 18 }).ell([s * 17, 306, 678], [19, 15, 32], { bone: 'head', k: 9, zone: 1 }).cap([s * 18, 386, 582], [s * 74, 400, 486], 14, 19, { bone: 'head', k: 12 }).cut([s * 55, 366, 546], [30, 24, 34], 7).cut([s * 66, 318, 565], [24, 20, 44], 14);
  c.ell([0, 324, 712], [16, 13, 13], { bone: 'head', k: 4, zone: 2 });
  c.cap([0, 292, 470], [0, 250, 645], 33, 11, { bone: [['head', 0], ['jaw', 0.25], ['jaw', 1]], k: 8, zone: 1 }).cut([0, 281, 640], [34, 11, 130], 6).zoom();
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    c.cap([s * 82, 285, 180], [s * 164, 185, 110], 52, 30, { bone: [['chest', 0], ['arm' + n, 0.35], ['arm' + n, 0.8], ['fore' + n, 1]], k: 26 }).cap([s * 165, 185, 110], [s * 151, 58, 208], 29, 16, { bone: [['arm' + n, 0], ['fore' + n, 0.22], ['fore' + n, 1]], k: 11 });
    c.cap([s * 151, 58, 208], [s * 150, 28, 240], 17, 18, { bone: [['fore' + n, 0], ['hand' + n, 0.5]], k: 8, zone: 2 }); for (let i = -1.5; i <= 1.5; i++) c.cap([s * 150 + i * 11, 22, 238], [s * 150 + i * 31, 12, 312 - Math.abs(i) * 14], 10, 9, { bone: 'hand' + n, k: 4, zone: 2 });
    c.ell([s * 112, 255, -250], [54, 104, 112], { bone: 'thigh' + n, k: 28, e: [0.3, 0, s * 0.2] }).cap([s * 176, 203, -130], [s * 167, 70, -298], 36, 17, { bone: [['thigh' + n, 0], ['shin' + n, 0.3], ['shin' + n, 0.85], ['foot' + n, 1]], k: 16 });
    c.cap([s * 166, 48, -300], [s * 172, 22, -170], 19, 17, { bone: [['shin' + n, 0], ['foot' + n, 0.2]], k: 9, zone: 2 }); for (let i = -1.5; i <= 1.5; i++) c.cap([s * 172 + i * 11, 20, -172], [s * 175 + i * 27, 12, -92 - Math.abs(i) * 14], 11, 9, { bone: 'foot' + n, k: 5, zone: 2 });
  }
  const R = [32, 24, 20, 17, 15, 13, 11, 10]; for (let i = 0; i < 7; i++) c.cap(tail[i], tail[i + 1], R[i], R[i + 1], { bone: i < 6 ? [['tail' + i, 0.15], ['tail' + (i + 1), 1]] : 'tail6', k: i ? 10 : 26, zone: 2 });
  c.ell([0, 312, -1590], [21, 27, 40], { bone: 'tail6', k: 14, zone: 2, e: [-0.6, 0, 0] });              // the gland
  c.soft = 10; const legs = p => p[1] < 215 && Math.abs(p[0]) > 80, inHead = p => p[2] > 372, bare = p => noise(p[0] * 0.013 + 4, p[1] * 0.013, p[2] * 0.011) + 0.55 * (1 - Math.min(1, hypot((p[1] - 300) / 90, (p[2] - 20) / 210))) * (Math.abs(p[0]) > 45 ? 1 : 0.3);
  // venom: at the tip of the tail, and wetting the lips and the chin
  const venom = p => { const t = p[2] < -1500 ? 1 - ss(12, 44, hypot(p[0], p[1] - 318, p[2] + 1600)) : 0; if (p[2] < 420) return [t, 0]; const q = un(p); return [t, (1 - ss(5, 20, Math.abs(q[1] - 279 + (q[2] - 640) * 0.12))) * ss(560, 620, q[2]) * (0.55 + 0.6 * noise(q[0] * 0.07, 3, q[2] * 0.05))]; };
  c.skin({
    lo: [-300, -10, -1680], hi: [300, 560, 820], h: 9, aoScale: 3.4, nrm: 2,
    size: (x, y, z) => { const head = z > 372; return head ? (z > 560 ? 25 : 37) : y < 36 && z > -400 ? 15 : y < 90 && z > -400 ? 23 : z < -480 ? clamp(21 + (z + 1560) * 0.022, 21, 44) : Math.abs(x) > 85 && y < 215 ? 35 : 60; },
    paint: (p0, n, z) => {
      const h = inHead(p0), p = h ? un(p0) : p0, [x, y, zz] = p, w = noise(x * 0.02, y * 0.02, zz * 0.016), w2 = noise(x * 0.05 + 9, y * 0.05, zz * 0.03); let b = 1 + 0.26 * w + 0.18 * w2; b *= 1 - 0.32 * ss(300, 400, p0[1]) * ss(420, 200, p0[2]); b *= lerp(0.5, 1, ss(10, 130, p0[1]));
      if (z[2] > 0.3 && zz < -480) b *= 0.66 + 0.40 * sin(zz * 0.22) ** 2;
      if (h) { b *= lerp(0.14, 1, ss(20, 56, Math.min(...[-1, 1].map(s => hypot(x - s * 55, y - 366, zz - 548))))); if (zz > 520) b *= lerp(0.22, 1, ss(6, 20, hypot(x * 0.5, y - 281, (zz - 640) * 0.3))); }
      const mange = !h && bare(p0) > 0.30 && z[2] < 0.3; if (mange) { z[2] += 0.8; z[0] *= 0.2; z[1] *= 0.2; b *= 0.95; }
      const [t, m] = venom(p0), g = Math.min(1, Math.max(t, m * 0.55)); return { c: [b, b, b], glow: g, fur: mange ? 0.12 : 1 - z[2], gloss: g > 0.1 ? 0.9 : z[2] > 0.5 ? (h && zz > 698 ? 0.9 : 0.45) : 0 };
    },
  });
  const B = c.body; for (let i = 0; i < B.fx.length; i++) if (B.col[i][3] > 0.02) { const g = B.col[i][3]; B.mix[i] = B.mix[i].map(v => v * (1 - g)); B.col[i][0] = lerp(B.col[i][0], 0.36, g); B.col[i][1] = lerp(B.col[i][1], 0.72, g); B.col[i][2] = lerp(B.col[i][2], 0.10, g); }
  const bald = p => c.zones(...p, 6)[2] > 0.25 || !inHead(p) && bare(p) > 0.26;
  c.hair({
    n: 185, seed: 11, gap: 0.55, width: 0.42, lift: 0.28, bend: 0.7, tips: 1.3,
    want: (p, n) => { if (bald(p)) return 0; const h = inHead(p), [x, y, z] = h ? un(p) : p; if (h && (z > 580 || z > 500 && y > 330)) return 0; if (p[1] < 90) return 0.1; return 0.6 + (n[1] > 0.7 ? 1.0 : 0) + (n[1] < -0.2 ? 1.6 : 0) + (legs(p) ? 1 : 0) + ss(-380, -470, z) * 1.5 + (h ? 1 : 0); },
    flow: (p, n) => inHead(p) ? [p[0] * 0.008, -0.3, -1] : legs(p) ? [0, -1, -0.4] : n[1] < -0.1 ? [0, -1, -0.5] : [n[0] * 0.3, -0.6, -0.9],
    len: (p, n) => inHead(p) ? 52 : n[1] < -0.2 ? 84 : n[1] > 0.7 ? 90 : legs(p) ? 58 : 74,
  });
  // backbone: one knuckle after another, a greasy bristle between some of them
  for (let i = 0; i < 17; i++) { const t = i / 16, z = 330 - t * 760, y = 374 + 48 * sin(clamp(t * 1.25, 0, 1) * PI) * (t < 0.5 ? 1 : 0.92) - 74 * t ** 3 + (t < 0.35 ? 8 : 0), h = 0.05 + 0.04 * sin(PI * Math.min(1, t * 1.4)), bone = p => { const u = ss(330, -430, p[2]); return u < 0.33 ? { chest: 1 - u * 2, spine: u * 2 } : u < 0.66 ? { spine: 1 } : { spine: 1 - (u - 0.66) * 2.8, hips: (u - 0.66) * 2.8 }; };
    c.piece(G.lathe([[0.020, -0.012], [0.013, 0.008], [0, 0.013]], 4), { bone, zone: 2, gloss: 0.4, bright: 1.05, m: M4([0, y - 2, z]) }); if (i % 2) for (const q of [-1, 1]) c.piece(G.lathe([[0.011, 0], [0, h * (q > 0 ? 1 : 0.8)]], 3, { crease: 180 }), { bone, zone: 0, bright: (x, w) => 0.4 + 1.1 * clamp((w - y) / 80, 0, 1), fur: 0.7, m: M4([q * 10, y - 8, z - 18], [-1.0 - 0.2 * (i % 3), 0, -q * 0.3]) }); }
  // ribs, standing out of the bald flanks
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const z = -118 + i * 46, w = 74 + 25 * Math.min(1, i / 3); c.piece(G.tube(G.spline(mm([[s * w * 0.62, 392, z - 6], [s * (w + 6), 330, z - 14], [s * (w + 3), 262, z + 2], [s * w * 0.62, 206, z + 26]]), 5), t => 0.0112 * sin(PI * (0.12 + 0.76 * t)), { radial: 3, cap: false }), { bone: i > 2 ? 'chest' : 'spine', zone: 2, gloss: 0.4, bright: 1.1 }); }
  Z();
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    const g = G.surf((u, v) => { const a = (u - 0.5) * 2 * PI * 0.8, r = 0.06 + 0.94 * v, tear = s > 0 ? [[0.8, 0.3, 0.6], [-1.0, 0.22, 0.4]] : [[-0.4, 0.42, 0.72], [1.2, 0.25, 0.4]]; let q = 1; for (const [at, w, d] of tear) q = Math.min(q, 1 - d * clamp(1 - Math.abs(a - at) / w, 0, 1)); const e = q * r; return [sin(a) * 0.042 * e, 0.040 + cos(a) * 0.062 * e, -0.020 * (1 - e * e)]; }, 16, 3), m = M4([s * 64, 396, 420], [-0.55, s * 0.5, -s * 0.8], [s, 1, 1]);
    c.piece(g, { bone: p => { const t = ss(396, 420, un(p)[1]); return { ['ear' + n]: t, head: 1 - t }; }, zone: 2, bright: (x, y, z) => 0.35 + 0.6 * clamp((un([x, y, z])[1] - 396) / 80, 0, 1), fur: 0.25, gloss: 0.15, m });
  }
  // hollow fangs and a row of bad ones, wet with it
  const wet = y0 => (x, y) => 0.55 * ss(y0 + 4, y0 - 34, un([0, y, 0])[1]);
  for (const s of [-1, 1]) { c.piece(G.tube(G.spline(mm([[s * 12, 304, 682], [s * 13, 276, 692], [s * 12, 246, 682]]), 4), t => 0.0088 * (1 - 0.9 * t * t), { radial: 5 }), { bone: 'head', color: '#a39a62', gloss: 0.9, glow: wet(270) }); for (let i = 0; i < 4; i++) c.piece(G.lathe([[0.0045, 0], [0, 0.021 - i * 0.002]], 4, { crease: 180 }), { bone: i % 2 ? 'jaw' : 'head', color: '#8d8450', gloss: 0.7, m: M4([s * (15 + i * 4), i % 2 ? 266 + i * 3 : 295, 655 - i * 26], [i % 2 ? 0.1 : PI, 0, 0]) }); c.piece(G.lathe([[0.0055, 0], [0.004, 0.018], [0, 0.036]], 5), { bone: 'jaw', color: '#8d8450', gloss: 0.7, m: M4([s * 7, 256, 640], [0.25, 0, 0]) }); }
  // spittle, stringing from lip to jaw and off the chin
  for (const [x, y, z, l] of [[17, 296, 640, 40], [-19, 296, 622, 46], [4, 250, 648, 52], [-8, 252, 636, 30]]) c.piece(G.tube(mm([[x, y, z], [x * 0.96, y - l * 0.5, z - 2], [x * 0.92, y - l, z - 1]]), t => 0.0024 * (0.6 + Math.abs(t - 0.45) * 1.5), { radial: 3 }), { bone: 'jaw', color: '#7fbf2a', gloss: 0.9, glow: 0.5 });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const y = 312 - i * 6; c.piece(G.tube(G.spline(mm([[s * 26, y, 684 - i * 8], [s * 75, y + 8 - i * 14, 690 - i * 18], [s * (118 - i * 14), y - 14 - i * 16, 662 - i * 22]]), 3), t => 0.0019 * (1 - 0.7 * t), { radial: 3, cap: false }), { bone: 'head', color: '#7d7866' }); }
  for (const s of [-1, 1]) eyeball(c, s > 0 ? 'eyeL' : 'eyeR', [s * 49, 365, 531], 17, 'head', { look: [s * 0.5, 0.12, 1], color: '#52ff20', seg: 10 });
  c.mark('mouth', 'head', [0, 280, 690], 20).mark('nose', 'head', [0, 324, 720], 20).mark('fangL', 'head', [12, 244, 684]).mark('fangR', 'head', [-12, 244, 684]);
  c.zoom();
  for (const [n, s] of [['L', 1], ['R', -1]]) for (let i = -1.5; i <= 1.5; i++) for (const [b, x, z, l] of [['hand', 150 + i * 32, 312 - Math.abs(i) * 14, 0.044], ['foot', 175 + i * 28, -92 - Math.abs(i) * 14, 0.036]]) c.piece(G.lathe([[0.0062, 0], [0.004, l * 0.5], [0, l]], 4), { bone: b + n, color: '#221d18', gloss: 0.7, m: M4([s * x, 15, z], [1.85, i * 0.2, 0]) });
  c.piece(G.lathe([[0.012, 0], [0.007, 0.035], [0, 0.10]], 5), { bone: 'tail6', color: '#7d9a35', gloss: 0.9, glow: (x, y) => 0.6 * ss(400, 340, y), m: M4([0, 334, -1612], [-0.75, 0, 0]) }).mark('sting', 'tail6', [0, 404, -1680]).mark('gland', 'tail6', [0, 312, -1590], 30);
  return c;
}
