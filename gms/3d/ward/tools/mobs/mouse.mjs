import { Creature, G, M4, mm, eyeball, noise, ss, clamp, lerp } from './lib.mjs';
const { sin, cos, PI, hypot } = Math;
// Lean, hunched, soaked. The head hangs lower than the shoulders.
export function mouse() {
  const c = new Creature('mouse'), HK = 1.16, HO = [0, 770, 400], HT = [0, -78, 52], Z = () => c.zoom(HK, HO, HT), un = p => c.unz(p, HK, HO, HT); c.gone = ['bow', 'reel', 'pin', 'scarf'];
  c.bone('hips', null, [0, 610, -270]).bone('spine', 'hips', [0, 700, -80]).bone('chest', 'spine', [0, 650, 130]).bone('neck', 'chest', [0, 670, 280]); Z(); c.bone('head', 'neck', [0, 782, 380]).bone('jaw', 'head', [0, 722, 470]).zoom();
  for (const [n, s] of [['L', 1], ['R', -1]]) { Z(); c.bone('ear' + n, 'head', [s * 96, 900, 415]).zoom().bone('arm' + n, 'chest', [s * 140, 560, 215]).bone('fore' + n, 'arm' + n, [s * 200, 340, 130]).bone('hand' + n, 'fore' + n, [s * 160, 78, 232])
    .bone('thigh' + n, 'hips', [s * 145, 520, -290]).bone('shin' + n, 'thigh' + n, [s * 225, 300, -95]).bone('foot' + n, 'shin' + n, [s * 200, 110, -330]); }
  const tail = [[0, 480, -520], [0, 330, -690], [0, 205, -860], [0, 120, -1030], [0, 85, -1200], [0, 90, -1370], [0, 120, -1530], [0, 165, -1680]]; for (let i = 0; i < 7; i++) c.bone('tail' + i, i ? 'tail' + (i - 1) : 'hips', tail[i]);
  // a high bent back, a belly with nothing in it
  c.ell([0, 585, -290], [188, 245, 262], { bone: 'hips', e: [0.25, 0, 0] }).ell([0, 742, -95], [150, 178, 250], { bone: 'spine', k: 80, e: [0.06, 0, 0] }).ell([0, 640, 125], [166, 220, 205], { bone: 'chest', k: 80, e: [-0.15, 0, 0] }).ell([0, 520, -120], [118, 105, 230], { bone: 'spine', zone: 1, k: 60 }).ell([0, 480, 125], [128, 140, 165], { bone: 'chest', zone: 1, k: 60 });
  for (const s of [-1, 1]) c.ell([s * 84, 818, 120], [40, 66, 92], { bone: 'chest', k: 34, e: [0.35, 0, s * 0.35] }).ell([s * 92, 760, -300], [42, 60, 95], { bone: 'hips', k: 36 });      // shoulder blades and hip bones
  c.cap([0, 690, 215], [0, 705, 420], 148, 118, { bone: [['chest', 0], ['neck', 0.5], ['head', 1]], k: 60 });
  Z();
  // head: a long skull, a narrow snout, brows like a shelf, cheeks fallen in
  c.ell([0, 806, 455], [120, 108, 160], { bone: 'head', k: 50 }).cap([0, 780, 530], [0, 730, 772], 86, 37, { bone: 'head', k: 44 }).cap([0, 850, 500], [0, 782, 720], 34, 20, { bone: 'head', k: 30 });
  for (const s of [-1, 1]) c.ell([s * 90, 768, 505], [46, 46, 84], { bone: 'head', k: 32 }).ell([s * 34, 718, 752], [34, 28, 46], { bone: 'head', k: 14, zone: 1 }).cap([s * 26, 866, 636], [s * 118, 898, 520], 25, 31, { bone: 'head', k: 18 }).cut([s * 84, 832, 606], [38, 29, 46], 8).cut([s * 112, 742, 622], [40, 34, 60], 22);
  c.ell([0, 752, 803], [28, 22, 22], { bone: 'head', k: 5, zone: 2 });
  c.cap([0, 712, 500], [0, 652, 690], 54, 21, { bone: [['head', 0], ['jaw', 0.35], ['jaw', 1]], k: 14, zone: 1 }).cut([0, 683, 748], [40, 17, 112], 9).zoom();
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    c.cap([s * 124, 600, 205], [s * 198, 340, 130], 98, 58, { bone: [['chest', 0], ['arm' + n, 0.35], ['arm' + n, 0.8], ['fore' + n, 1]], k: 44 }).cap([s * 200, 340, 130], [s * 161, 95, 226], 56, 33, { bone: [['arm' + n, 0], ['fore' + n, 0.22], ['fore' + n, 1]], k: 18 });
    c.cap([s * 161, 100, 226], [s * 158, 42, 262], 36, 40, { bone: [['fore' + n, 0], ['hand' + n, 0.5]], k: 12, zone: 2 });
    c.zoom(1.5, [s * 158, 0, 235]); for (let i = -1; i <= 1; i++) c.cap([s * 158 + i * 17, 34, 264], [s * 158 + i * 36, 19, 326 - Math.abs(i) * 12], 14, 10, { bone: 'hand' + n, k: 7, zone: 2 }); c.cap([s * 138, 36, 254], [s * 108, 18, 280], 12, 9, { bone: 'hand' + n, k: 7, zone: 2 }); c.zoom();
    c.ell([s * 155, 470, -250], [112, 205, 185], { bone: 'thigh' + n, k: 46, e: [0.35, 0, s * 0.12] }).cap([s * 206, 330, -120], [s * 203, 125, -318], 88, 38, { bone: [['thigh' + n, 0], ['shin' + n, 0.3], ['shin' + n, 0.85], ['foot' + n, 1]], k: 32 });
    c.cap([s * 202, 82, -325], [s * 212, 32, -150], 38, 34, { bone: [['shin' + n, 0], ['foot' + n, 0.2]], k: 18, zone: 2 }); for (let i = -1; i <= 1; i++) c.cap([s * 212 + i * 18, 28, -155], [s * 216 + i * 36, 17, -52 - Math.abs(i) * 16], 17, 12, { bone: 'foot' + n, k: 9, zone: 2 });
  }
  const R = [52, 36, 29, 24, 20, 16, 12, 6]; for (let i = 0; i < 7; i++) c.cap(tail[i], tail[i + 1], R[i], R[i + 1], { bone: i < 6 ? [['tail' + i, 0.15], ['tail' + (i + 1), 1]] : 'tail6', k: i ? 14 : 40, zone: 2 });

  const legs = p => p[1] < 330 && Math.abs(p[0]) > 85, inHead = p => p[2] > 385 && p[1] > 480;
  // where the fur has gone: flank, shoulder, over one eye
  const bald = p => Math.max(1 - hypot((p[0] - 165) / 60, (p[1] - 600) / 95, (p[2] + 60) / 120), 1 - hypot((p[0] + 150) / 60, (p[1] - 690) / 80, (p[2] - 150) / 100), 1 - hypot((p[0] + 120) / 70, (p[1] - 560) / 90, (p[2] + 330) / 110));
  c.skin({
    lo: [-420, -10, -1760], hi: [420, 1080, 960], h: 13,
    size: (x, y, z) => { const head = z > 385 && y > 480; return head ? (z > 640 ? 36 : 50) : y < 130 && z > -420 ? (y < 62 ? 23 : 31) : z < -540 ? clamp(20 + (z + 1700) * 0.030, 21, 50) : y < 330 && Math.abs(x) > 90 ? 56 : 94; },
    paint: (p0, n, z) => {
      const h = inHead(p0), p = h ? un(p0) : p0, [x, y, zz] = p, w = noise(x * 0.012, y * 0.012, zz * 0.012), w2 = noise(x * 0.03 + 9, y * 0.03, zz * 0.02); let b = 1 + 0.26 * w + 0.16 * w2, fur = 1 - z[2], c1 = [1, 1, 1];
      b *= 1 - 0.30 * ss(620, 900, p0[1]) * ss(420, 100, p0[2]); b *= lerp(0.45, 1, ss(20, 260, p0[1]));       // mud up to the knees
      if (z[2] > 0.3 && zz < -520) b *= 0.70 + 0.34 * sin(zz * 0.16) ** 2;
      if (h) { b *= lerp(0.16, 1, ss(26, 82, Math.min(...[-1, 1].map(s => hypot(x - s * 82, y - 832, zz - 612))))); if (zz > 560) { const m = hypot(x * 0.5, y - 686, (zz - 700) * 0.3); b *= lerp(0.25, 1, ss(8, 30, m)); c1 = [1, lerp(0.62, 1, ss(10, 44, m)), lerp(0.55, 1, ss(10, 44, m))]; } b *= lerp(1, 0.72, ss(560, 740, zz)); }
      const k = h ? 0 : ss(0.15, 0.5, bald(p0) + 0.25 * w2) * (z[2] < 0.3 ? 1 : 0); if (k > 0.02) { for (const i of [0, 1]) z[i] *= 1 - k; z[2] += k; fur *= 1 - 0.8 * k; b *= 1 - 0.1 * k; }
      return { c: [b * c1[0], b * (1 - 0.05 * w2) * c1[1], b * (1 + 0.05 * w) * c1[2]], fur, gloss: z[2] > 0.5 ? (zz > 770 && h ? 0.9 : 0.35) : 0 };
    },
  });
  const isFur = p => c.zones(...p, 9)[2] < 0.25 && (inHead(p) || bald(p) < 0.15);
  // clumps, lying close and hanging off the edges
  c.hair({
    n: 238, seed: 5, gap: 0.55, lift: 0.26, bend: 0.75, tips: 1.25,
    want: (p, n) => { if (!isFur(p)) return 0; const h = inHead(p), [x, y, z] = h ? un(p) : p; if (h && (z > 610 || z > 520 && y > 740)) return 0; if (p[1] < 170) return 0.1; const under = n[1] < -0.2 ? 1.8 : 0; return 0.5 + under + (h ? 0.9 : 0) + ss(0.55, 0.95, n[1]) * (p[1] > 700 ? 1.4 : 0.4) + ss(-330, -480, z) * 1.4 + (legs(p) ? 1.6 : 0); },
    flow: (p, n) => { if (inHead(p)) return [p[0] * 0.006, -0.35, -1]; if (legs(p)) return [0, -1, -0.25]; if (n[1] < -0.1) return [0, -1, -0.5]; return [n[0] * 0.4, -0.7, -0.8]; },
    width: 0.42, len: (p, n) => inHead(p) ? 68 : n[1] < -0.2 ? 125 : legs(p) ? 88 : p[2] < -380 ? 128 : 120,
  });
  // stiff wet spikes along the back, longest between the shoulders
  for (let i = 0; i < 19; i++) { const t = i / 18, z = 330 - t * 760, y = i < 5 ? lerp(842, 868, i / 4) : 868 + 38 * sin((t - 0.2) * 3.2) - 150 * Math.max(0, t - 0.62) * 1.6, h = 0.085 + 0.075 * sin(PI * clamp(t * 1.5 + 0.12, 0, 1)), q = i % 3 - 1; c.piece(G.lathe([[0.023, 0], [0.014, h * 0.45], [0, h]], 3, { crease: 180 }), { bone: p => { const u = ss(330, -430, p[2]); return u < 0.4 ? { chest: 1 - u * 2.5, spine: u * 2.5 } : { spine: 1 - (u - 0.4) / 0.6, hips: (u - 0.4) / 0.6 }; }, zone: 0, bright: (a, b) => 0.35 + 0.95 * clamp((b - y) / 130, 0, 1), fur: 0.8, m: M4([q * 16, y - 52, z], [-0.95 - 0.16 * (i % 2), 0, -q * 0.34]) }); }

  Z();
  // ears: thin, dark, small, and none of them whole
  const ear = (s, kind, seed) => {
    const part = 'ear' + (s > 0 ? 'L' : 'R') + (seed % 3), g = G.surf((u, v) => { const a = (u - 0.5) * 2 * PI * 0.88, r = 0.05 + 0.95 * v; let q = 1; for (const [at, wide, deep] of kind) q = Math.min(q, 1 - deep * clamp(1 - Math.abs(Math.atan2(sin(a - at), cos(a - at))) / wide, 0, 1)); const e = q * r * (0.94 + 0.06 * sin(a * 11 + seed)); return [sin(a) * 0.088 * e, 0.080 + cos(a) * 0.112 * e, -0.040 * (1 - e * e) + 0.012 * sin(a * 3 + seed) * e * e]; }, 20, 3);
    const m = M4([s * 92, 890, 412], [-0.42, s * 0.5, -s * 0.72], [s, 1, 1]), n = s > 0 ? 'L' : 'R', bone = p => { const t = ss(890, 935, un(p)[1]); return { ['ear' + n]: t, head: 1 - t }; }, d = (...p) => { const [x, y, z] = un(p); return hypot(x - s * 135, y - 960, z - 400) / 110; };
    c.piece(g, { part, bone, zone: 2, m, bright: (x, y, z) => 0.40 + 0.55 * d(x, y, z), fur: 0.25, gloss: 0.12 });
  };
  for (const s of [-1, 1]) { ear(s, [[0.5, 0.22, 0.34]], 0); ear(s, [[0.9, 0.24, 0.62], [-0.9, 0.18, 0.3]], 1); ear(s, [[0.55, 0.5, 0.66], [1.6, 0.22, 0.45], [-0.5, 0.26, 0.4]], 2); }
  // teeth: long, yellow, brown at the root, not quite parallel
  const tooth = (pts, r, bone, col) => { const y0 = pts[0][1], y1 = pts.at(-1)[1]; c.piece(G.tube(G.spline(mm(pts), 5), t => r * (1 - 0.55 * t ** 2.2), { radial: 5 }), { bone, color: col, gloss: 0.65, bright: (x, y) => 0.45 + 0.75 * clamp((un([0, y, 0])[1] - y0) / (y1 - y0), 0, 1) }); };
  tooth([[12, 712, 768], [14, 680, 780], [13, 650, 774], [10, 622, 756]], 0.0145, 'head', '#a8873f'); tooth([[-12, 712, 768], [-15, 682, 779], [-17, 656, 773], [-15, 638, 760]], 0.0140, 'head', '#96763a');
  for (const s of [-1, 1]) { tooth([[s * 8, 655, 684], [s * 11, 690, 704], [s * 14, 716, 704]], 0.0095, 'jaw', '#a88438'); tooth([[s * 32, 704, 716], [s * 34, 684, 718], [s * 33, 668, 712]], 0.0065, 'head', '#a88438'); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const y = 728 - i * 8, L = 1 - 0.28 * ((i * 2 + (s > 0 ? 1 : 0)) % 3); c.piece(G.tube(G.spline(mm([[s * 50, y, 752 - i * 9], [s * (50 + 80 * L), y + 10 - i * 16, 758 - i * 22], [s * (50 + 165 * L), y - 24 - i * 26, 715 - i * 30]]), 4), t => 0.0028 * (1 - 0.75 * t), { radial: 3, cap: false }), { bone: 'head', color: '#8d8472' }); }
  // old wounds: across the snout, through the brow, and one that never closed along the jaw
  const scar = (pts, r, col, bone = 'head') => c.piece(G.tube(G.spline(mm(pts), 7), t => r * sin(PI * (0.06 + 0.88 * t)) ** 0.7, { radial: 4 }), { bone, color: col, gloss: 0.4, bright: (x, y, z, i) => 0.8 + 0.3 * (i % 2) });
  scar([[-34, 806, 664], [-4, 812, 676], [30, 790, 706]], 0.0085, '#7d4f49'); scar([[-22, 800, 690], [6, 796, 706], [30, 772, 732]], 0.0070, '#7d4f49'); scar([[128, 924, 500], [112, 920, 555], [86, 896, 622]], 0.0085, '#7d4f49');
  c.zoom();
  const claw = (p, bone, d, L, r, s = 0) => c.piece(G.tube(G.spline(mm([p, [p[0] + s * L * 0.5, p[1] + L * 0.12, p[2] + L * 0.55 * d], [p[0] + s * L * 0.8, 3, p[2] + L * d]]), 3), t => r * (1 - 0.92 * t), { radial: 3 }), { bone, color: '#2b2420', gloss: 0.75, bright: (x, y, z) => 0.6 + 1.2 * clamp(Math.abs(z - p[2]) / L, 0, 1) });
  for (const [n, s] of [['L', 1], ['R', -1]]) { for (let i = -1; i <= 1; i++) { claw([s * 158 + i * 54, 30, 366 - Math.abs(i) * 18], 'hand' + n, 1, 78, 0.0165, i * 0.3); claw([s * 216 + i * 36, 18, -44 - Math.abs(i) * 16], 'foot' + n, 1, 66, 0.0135, i * 0.2); } claw([s * 84, 27, 302], 'hand' + n, 1, 50, 0.012, -s * 0.5); }
  Z(); for (const s of [-1, 1]) eyeball(c, s > 0 ? 'eyeL' : 'eyeR', [s * 76, 832, 590], 21, 'head', { look: [s * 0.42, 0.08, 1], color: '#ff1a0c', seg: 10 });
  c.mark('mouth', 'head', [0, 690, 740], 30).mark('nose', 'head', [0, 748, 815], 30).zoom();
  // a snare it got out of: rusty wire, grown in at the throat, the end still trailing
  c.piece(G.tube(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * 2 * PI; return [sin(a) * 0.150, 0.685 - cos(a) * 0.138, 0.330 + 0.05 * cos(a)]; }), t => 0.0075, { radial: 4, cap: false }), { part: 'snare', bone: 'neck', color: '#6a4632', gloss: 0.5 }).piece(G.tube(G.spline(mm([[60, 565, 372], [92, 500, 392], [70, 420, 380], [104, 340, 392]]), 8), 0.0060, { radial: 4 }), { part: 'snare', bone: p => { const t = ss(560, 380, p[1]); return { neck: 1 - 0.6 * t, chest: 0.6 * t }; }, color: '#6a4632', gloss: 0.5 });
  // ribs that show where the coat is gone
  for (let i = 0; i < 4; i++) { const z = -120 + i * 44; c.piece(G.tube(G.spline(mm([[118, 690, z + 14], [150, 620, z], [142, 545, z + 10], [108, 495, z + 30]]), 5), t => 0.012 * sin(PI * (0.1 + 0.8 * t)), { radial: 4 }), { part: 'ribs', bone: i > 2 ? 'chest' : 'spine', zone: 2, bright: 1.15, gloss: 0.3 }); }
  c.meta = { stand: 0.9 };
  return c;
}
