import { S, C, clamp, hash, phase, box, front, blob, slab, limb, eyes, G, def, emis } from './kit.js';

// Dimensions 5-7: Last Platform, Slagworks, Saint Vesper's.
const I5 = ['5c6c8c', '3c4868', '28304c', '141a2c'], F6 = ['6c6470', '443e4c', '2c2834', '16121c'], V7 = ['f0e8d8', 'c8bca8', '948870', '4c4438'];

export const Z5_7 = {
  // A commuter frozen mid-step. Moves when the board ticks over; between, a statue.
  commuter: def({ fps: 0.9, tilt: 0.3, goo: ['3c4868', 'c8f4ff'], death: 'shatter',
    parts(A) {
      A.definePart('cm.body', slab(11, 13, 7, I5, (x, y, z) => (z === 6 && x === 5 && y > 5 ? 'c8d0e0' : z === 6 && x === 5 && y > 3 ? '8c2c3c' : y % 5 === 0 && x % 3 === 1 ? G.ice : undefined)), { pivot: [5.5, 0, 3.5] });
      const h = slab(8, 8, 8, ['e0e8f0', 'b8c4d4', '8c98ac', '4c5468'], (x, y) => (y > 5 ? (y === 6 ? '1c2030' : '2c3044') : undefined)); h.set(2, 3, 7, G.ice).set(5, 3, 7, G.ice); A.definePart('cm.head', h, { pivot: [4, 0, 4] });
      A.definePart('cm.hat', box(12, 2, 12, (x, y, z) => (Math.hypot(x - 5.5, z - 5.5) < (y ? 4 : 6) ? (y ? '2c3044' : '1c2030') : 0)), { pivot: [6, 0, 6] });
      A.definePart('cm.arm', limb(3, 12, 3, I5, { n: 2, c: 'c8d0e0' }), { pivot: [1.5, 12, 1.5] });
      A.definePart('cm.case', slab(8, 6, 3, ['8c6448', '6c4c34', '4c3424', '2c1c14'], (x, y) => (y === 5 && x > 2 && x < 5 ? '1c140c' : undefined)), { pivot: [4, 7, 1.5] });
      A.definePart('cm.leg', limb(4, 10, 4, I5, { n: 2, c: '141018' }), { pivot: [2, 10, 2] });
      return { legL: 'cm.leg', legR: 'cm.leg', body: 'cm.body', head: 'cm.head', hat: 'cm.hat', armL: 'cm.arm', armR: 'cm.arm', bag: 'cm.case' };
    },
    slots: { legL: { at: [2.5, 10, 0] }, legR: { at: [-2.5, 10, 0] }, body: { at: [0, 9, 0] }, head: { at: [0, 13, 0], parent: 'body' }, hat: { at: [0, 7, 0], parent: 'head' }, armL: { at: [6.5, 12, 0], parent: 'body' }, armR: { at: [-6.5, 12, 0], parent: 'body' }, bag: { at: [0, -11, 0], parent: 'armR' } },
    animate(J, s) {
      const n = Math.floor(s.time / 1.1), k = (s.time / 1.1) - n, step = k < 0.12, q = n & 1 ? 1 : -1, { w, r } = phase(s);
      J.legL.rx = 0.5 * q; J.legR.rx = -0.5 * q; J.armL.rx = -0.4 * q; J.armR.rx = 0.3 * q; J.body.rx = 0.1; J.head.rx = -0.1;
      if (step) { J.root.y += 2; J.body.rz = 0.1 * q; }
      if (w) { J.armR.rx = -2.6 * w; J.body.ry = 0.5 * w; }
      if (r) { J.armR.rx = 0.8 * r; J.body.ry = -0.4 * r; }
    } }),

  // A departure board walking on two posts, every line a destination that is not there.
  board: def({ fps: 4, tilt: 0.28, goo: ['1c1c28', 'ffb030'], death: 'flat',
    parts(A) {
      for (const k of [0, 1]) A.definePart('bd.face' + k, box(21, 11, 3, (x, y, z) => { if (x === 0 || x === 20 || y === 0 || y === 10) return '3c3c48'; if (z < 2) return '181820'; const row = (y - 1) % 3, on = row < 2 && ((x * 7 + y * 13 + k * 5) % 5 > 1); return on ? (y > 6 ? emis('ffd060') : emis('ffa030')) : '0c0c10'; }), { pivot: [10.5, 0, 1.5] });
      A.definePart('bd.post', box(2, 18, 2, (x, y) => (y < 1 ? '18181c' : x ? '2c2c34' : '4c4c58')), { pivot: [1, 18, 1] });
      A.definePart('bd.clock', box(7, 7, 2, (x, y, z) => { const d = Math.hypot(x - 3, y - 3); return d > 3.4 ? 0 : z && d < 2.8 ? ((x === 3 && y > 2) || (y === 3 && x > 3) ? '18181c' : 'f0ecd8') : '3c3c48'; }), { pivot: [3.5, 0, 1] });
      return { face: 'bd.face0', clock: 'bd.clock', legL: 'bd.post', legR: 'bd.post' };
    },
    slots: { face: { at: [0, 17, 0] }, clock: { at: [0, 11, 0], parent: 'face' }, legL: { at: [6, 18, 0] }, legR: { at: [-6, 18, 0] } },
    animate(J, s) {
      const n = Math.floor(s.time / 1.1), q = n & 1 ? 1 : -1, { w, r } = phase(s);
      J.legL.rx = 0.35 * q; J.legR.rx = -0.35 * q; J.face.rz = 0.04 * q; J.clock.rz = n * 0.5;
      if (w) { J.face.rx = -0.3 * w; J.root.y += 2 * w; J.face.s = 1 + 0.06 * hash(Math.floor(s.time * 30)) * w; }
      if (r) J.face.rx = 0.2 * r;
    } }),

  // Nobody came back for it. It bites.
  luggage: def({ fps: 7, tilt: 0.4, goo: ['8c4c34', 'c8f4ff'], death: 'shatter',
    parts(A) {
      const P = ['c87c54', '9c5c3c', '6c3c28', '3c2014'];
      A.definePart('lg.base', slab(11, 5, 7, P, (x, y, z) => (y === 4 && z === 6 ? (x % 2 ? 'f0f0e8' : '200c0c') : x === 3 && z === 6 ? 'e8c870' : undefined)), { pivot: [5.5, 0, 3.5] });
      const lid = slab(11, 4, 7, P, (x, y, z) => (y === 0 && z === 6 ? (x % 2 ? 'f0f0e8' : '200c0c') : (x === 7 && y === 2 && z === 6) ? 'e8e0a0' : undefined)); lid.set(3, 2, 6, G.ice).set(8, 2, 6, G.ice); A.definePart('lg.lid', lid, { pivot: [5.5, 0, 0.5] });
      A.definePart('lg.handle', box(5, 3, 2, (x, y) => (y === 2 || x === 0 || x === 4 ? '2c1810' : 0)), { pivot: [2.5, 0, 1] });
      return { base: 'lg.base', lid: 'lg.lid', handle: 'lg.handle' };
    },
    slots: { base: { at: [0, 0, 0] }, lid: { at: [0, 5, -3], parent: 'base' }, handle: { at: [0, 4, 3], parent: 'lid' } },
    animate(J, s) {
      const t = s.time * 6 + s.seed * 9, { w, r } = phase(s), h = Math.abs(S(t)) * clamp(s.speed / 2, 0, 1);
      J.root.y += h * 5; J.lid.rx = -0.25 - 0.35 * h; J.base.rz = 0.1 * S(t * 0.5);
      if (w) { J.lid.rx = -1.3 * w; J.root.y += 2 * w; }
      if (r) J.lid.rx = -0.05;
    } }),

  // Long, thin, made of the weather on the platform. It leaves frost in its footprints.
  rime: def({ fps: 6, tilt: 0.3, goo: ['8cb8d8', 'e8fcff'], death: 'shatter',
    parts(A) {
      const P = ['e0f4ff', 'a8d0ec', '6c98c0', '345878'];
      A.definePart('ri.body', box(11, 16, 7, (x, y, z) => { const X = Math.abs(x - 5); if (X > 2 + (y > 10 ? 2 : 0) + ((y + x) % 3 === 0 ? 1 : 0)) return 0; if (z === 6 && X < 1 && y % 3 === 1) return G.ice; return x < 4 ? P[0] : x > 7 ? P[3] : z < 2 ? P[2] : P[1]; }), { pivot: [5.5, 0, 3.5] });
      const h = box(9, 10, 7, (x, y, z) => { const X = Math.abs(x - 4); if (X > 2 + (y > 4 ? (y - 4) >> 1 : 0) || (y > 7 && X % 2)) return 0; return x < 4 ? P[0] : P[2]; }); h.set(3, 3, 6, emis('ffffff')).set(5, 3, 6, emis('ffffff')); A.definePart('ri.head', h, { pivot: [4.5, 0, 3.5] });
      A.definePart('ri.limb', limb(2, 17, 2, P), { pivot: [1, 17, 1] });
      return { body: 'ri.body', head: 'ri.head', armL: 'ri.limb', armR: 'ri.limb', legL: 'ri.limb', legR: 'ri.limb' };
    },
    slots: { body: { at: [0, 16, 0] }, head: { at: [0, 16, 0], parent: 'body' }, armL: { at: [5, 14, 0], parent: 'body' }, armR: { at: [-5, 14, 0], parent: 'body' }, legL: { at: [2, 17, 0] }, legR: { at: [-2, 17, 0] } },
    animate(J, s) {
      const t = s.time * 5 + s.seed * 9, go = clamp(s.speed / 3, 0, 1), { w, r } = phase(s);
      J.legL.rx = S(t) * 0.5 * go; J.legR.rx = -S(t) * 0.5 * go; J.armL.rx = -S(t) * 0.3; J.armR.rx = S(t) * 0.3; J.armL.rz = 0.25; J.armR.rz = -0.25; J.head.rz = 0.25 * S(s.time * 0.7);
      if (w) { J.armL.rz = J.armR.rz = 0; J.armL.rx = J.armR.rx = -2.9 * w; J.body.s = 1 + 0.08 * w; }
      if (r) { J.armL.rx = J.armR.rx = -0.6; J.armL.rz = 1.1 * r; J.armR.rz = -1.1 * r; }
    } }),

  // ---------------- Slagworks ----------------
  // An iron squat thing with a ladle on a long arm. The arm swings a beat after it does.
  ladle: def({ fps: 10, tilt: 0.32, goo: ['443e4c', 'ff9040'], death: 'melt',
    parts(A) {
      A.definePart('la.body', slab(13, 11, 11, F6, (x, y, z) => (z === 10 && y > 4 && y < 8 && x > 3 && x < 9 ? (y === 6 ? G.orange : '1c0c08') : undefined)), { pivot: [6.5, 0, 5.5] });
      A.definePart('la.stack', box(5, 9, 5, (x, y, z) => (y === 8 ? (x > 0 && x < 4 && z > 0 && z < 4 ? G.orange : '2c2834') : x < 2 ? F6[1] : F6[3])), { pivot: [2.5, 0, 2.5] });
      A.definePart('la.arm', box(3, 22, 3, (x, y) => (y % 7 === 0 ? '6c6470' : x ? F6[2] : F6[1])), { pivot: [1.5, 21, 1.5] });
      A.definePart('la.cup', box(11, 7, 11, (x, y, z) => { const d = Math.hypot(x - 5, z - 5); if (d > 5.2) return 0; if (y === 6 && d < 4.2) return (x + z) % 3 ? G.orange : G.yellow; return y < 2 && d > 4 ? 0 : x < 4 ? F6[1] : F6[3]; }), { pivot: [5.5, 6, 5.5] });
      A.definePart('la.leg', limb(4, 7, 4, F6), { pivot: [2, 7, 2] });
      return { legL: 'la.leg', legR: 'la.leg', body: 'la.body', stack: 'la.stack', arm: 'la.arm', cup: 'la.cup' };
    },
    slots: { legL: { at: [4, 7, 0] }, legR: { at: [-4, 7, 0] }, body: { at: [0, 6, 0] }, stack: { at: [-3, 11, -3], parent: 'body' }, arm: { at: [7, 9, 0], parent: 'body' }, cup: { at: [0, -21, 0], parent: 'arm' } },
    animate(J, s) {
      const t = s.time * 4 + s.seed * 9, go = clamp(s.speed / 2.6, 0, 1), { w, r } = phase(s), lag = t - 1.8;
      J.legL.rx = S(t) * 0.5 * go; J.legR.rx = -S(t) * 0.5 * go; J.root.y += Math.abs(S(t)) * go; J.arm.rx = -0.9 + S(lag) * 0.5; J.arm.rz = 0.1 + 0.15 * S(lag * 0.5); J.cup.rx = -J.arm.rx - 0.2;
      if (w) { J.arm.rx = -0.9 - 1.8 * w; J.cup.rx = 0.3 * w; }
      if (r) { J.arm.rx = -2.7 + 1.5 * (1 - r); J.cup.rx = 1.5 * r; }
    } }),

  // A section of conveyor that learned to crawl. Rollers, a mouth.
  belt: def({ fps: 10, tilt: 0.5, goo: ['2c2834', 'ff9040'], death: 'shatter',
    parts(A) {
      for (const k of [0, 1]) A.definePart('be.body' + k, box(9, 5, 15, (x, y, z) => { if (y === 4) return (z + k) % 2 ? '2c2a30' : '48444c'; if (x === 0 || x === 8) return z % 4 === k * 2 ? 'a8a4ac' : '5c5864'; if (z === 14) return y === 2 ? G.orange : y < 2 && x % 2 ? 'e8e0c8' : '1c1418'; return '18141c'; }), { pivot: [4.5, 0, 7.5] });
      A.definePart('be.eye', box(7, 3, 2, (x, y) => (y === 1 && (x === 1 || x === 5) ? G.orange : x > 0 && x < 6 ? '443e4c' : 0)), { pivot: [3.5, 0, 1] });
      return { body: 'be.body0', eye: 'be.eye' };
    },
    slots: { body: { at: [0, 0, 0] }, eye: { at: [0, 5, 5], parent: 'body' } },
    animate(J, s) { const { w, r } = phase(s); J.eye.rx = -0.3; if (w) { J.body.rx = -0.4 * w; J.root.y += 2 * w; J.body.s = 1 + 0.1 * w; } if (r) J.body.rx = 0.2 * r; } }),

  // A dock crane on legs. Walks away from you, hook first.
  crane: def({ fps: 9, tilt: 0.3, goo: ['c8a030', 'ffe27a'], death: 'shatter',
    parts(A) {
      const P = ['f0c848', 'c89c30', '8c6c20', '4c3810'];
      A.definePart('cr.mast', box(7, 24, 7, (x, y, z) => ((x === 0 || x === 6) && (z === 0 || z === 6) ? (x ? P[2] : P[0]) : y % 8 === 0 && (x === 0 || x === 6 || z === 0 || z === 6) ? P[1] : y > 21 ? '3c3028' : 0)), { pivot: [3.5, 0, 3.5] });
      const cab = slab(9, 7, 8, P, (x, y, z) => (z === 7 && y > 2 && y < 6 && x > 1 && x < 7 ? (x === 3 || x === 5 ? G.yellow : '1c1810') : undefined)); A.definePart('cr.cab', cab, { pivot: [4.5, 0, 4] });
      A.definePart('cr.boom', box(3, 3, 26, (x, y, z) => (y === 0 || (x !== 1 && y === 2) || z % 6 === 0 ? (x ? P[1] : P[0]) : 0)), { pivot: [1.5, 1.5, 1] });
      A.definePart('cr.hook', box(5, 14, 3, (x, y) => (y > 4 ? (x === 2 ? '5c5850' : 0) : (y === 0 && x > 0) || x === 4 || (x === 0 && y > 2) ? '8c8890' : 0)), { pivot: [2.5, 14, 1.5] });
      A.definePart('cr.leg', limb(3, 9, 3, P), { pivot: [1.5, 9, 1.5] });
      return { legL: 'cr.leg', legR: 'cr.leg', mast: 'cr.mast', cab: 'cr.cab', boom: 'cr.boom', hook: 'cr.hook' };
    },
    slots: { legL: { at: [3, 9, 0] }, legR: { at: [-3, 9, 0] }, mast: { at: [0, 8, 0] }, cab: { at: [0, 24, 0], parent: 'mast' }, boom: { at: [0, 3, 2], parent: 'cab' }, hook: { at: [0, 0, 24], parent: 'boom' } },
    animate(J, s) {
      const t = s.time * 4 + s.seed * 9, go = clamp(s.speed / 2.4, 0, 1), { w, r } = phase(s);
      J.legL.rx = S(t) * 0.5 * go; J.legR.rx = -S(t) * 0.5 * go; J.boom.rx = 0.25 + 0.05 * S(t); J.hook.rx = -0.25 + 0.3 * S(t - 1.5); J.cab.ry = 0.15 * S(s.time * 0.8);
      if (w) { J.boom.rx = 0.25 - 0.5 * w; J.hook.rx = -1.2 * w; }
      if (r) { J.boom.rx = 0.6 * r; J.hook.rx = 0.8 * r; }
    } }),

  // Slag that stood up. Cracks of white heat; it swells before it bursts.
  slag: def({ fps: 10, tilt: 0.32, goo: ['2c2428', 'ffa040'], death: 'melt',
    parts(A) {
      const crack = (x, y, z) => (y % 6 === 3 && (x + (y >> 1)) % 6 < 3 ? (y > 8 ? G.yellow : G.orange) : 0);
      A.definePart('sl.body', blob(19, 17, 13, ['5c5058', '3c3238', '28202a', '140e14'], 3.4, crack), { pivot: [9.5, 0, 6.5] });
      const h = blob(9, 7, 8, ['5c5058', '3c3238', '28202a', '140e14'], 2.6); for (const x of [2, 3, 5, 6]) front(h, x, 3, G.yellow); A.definePart('sl.head', h, { pivot: [4.5, 0, 4] });
      A.definePart('sl.arm', slab(7, 17, 7, ['4c4048', '342a30', '201820', '100a10'], (x, y, z) => (y % 6 === 2 && z === 6 && x > 1 && x < 5 ? G.orange : undefined)), { pivot: [3.5, 16, 3.5] });
      A.definePart('sl.leg', slab(7, 9, 7, ['4c4048', '342a30', '201820', '100a10']), { pivot: [3.5, 9, 3.5] });
      return { legL: 'sl.leg', legR: 'sl.leg', body: 'sl.body', head: 'sl.head', armL: 'sl.arm', armR: 'sl.arm' };
    },
    slots: { legL: { at: [5, 9, 0] }, legR: { at: [-5, 9, 0] }, body: { at: [0, 7, 0] }, head: { at: [0, 15, 4], parent: 'body' }, armL: { at: [12, 15, 0], parent: 'body' }, armR: { at: [-12, 15, 0], parent: 'body' } },
    animate(J, s) {
      const t = s.time * 3 + s.seed * 9, go = clamp(s.speed / 2, 0, 1), { w, r } = phase(s), lag = t - 1.1;
      J.legL.rx = S(t) * 0.5 * go; J.legR.rx = -S(t) * 0.5 * go; J.root.y += Math.abs(S(t)) * 2 * go; J.armL.rx = -S(lag) * 0.5 * go; J.armR.rx = S(lag) * 0.5 * go; J.body.s = 1 + 0.03 * S(s.time * 4);
      if (w) { J.armL.rx = J.armR.rx = -2.8 * w; J.body.s = 1 + 0.15 * w; J.root.y += 2 * w; }
      if (r) { J.armL.rx = J.armR.rx = -0.4; J.body.rx = 0.5 * r; J.root.y -= 3 * r; }
    } }),

  // ---------------- Saint Vesper's ----------------
  // An empty wheelchair that has learned to wait until you look away.
  chair: def({ fps: 12, tilt: 0.36, goo: ['8c8c98', 'ff4a3c'], death: 'shatter',
    parts(A) {
      const M = ['d8dce8', 'a8acb8', '6c7080', '343844'];
      A.definePart('ch.seat', box(11, 16, 11, (x, y, z) => { if (y < 6) return 0; if (y < 8) return x < 2 ? M[0] : M[1]; if (z < 2 && y > 7) return x === 0 || x === 10 ? M[2] : (x + y) % 5 === 0 ? '6c2c34' : 'a88890'; return (x === 0 || x === 10) && y === 11 ? M[2] : 0; }), { pivot: [5.5, 0, 5.5] });
      const back = box(11, 9, 1, (x, y) => (y % 3 === 0 ? 'e8e4dc' : 'c8c0b8')); back.set(3, 5, 0, G.red).set(7, 5, 0, G.red); A.definePart('ch.back', back, { pivot: [5.5, 0, 0.5] });
      A.definePart('ch.wheel', box(2, 13, 13, (x, y, z) => { const d = Math.hypot(y - 6, z - 6); return d > 6.4 ? 0 : d > 5.2 ? M[3] : (y === 6 || z === 6) && x === 1 ? M[1] : 0; }), { pivot: [1, 6.5, 6.5] });
      A.definePart('ch.gown', box(9, 10, 3, (x, y, z) => (y > (x % 3) ? (z === 2 ? 'dcd8c8' : 'a8a494') : 0)), { pivot: [4.5, 10, 1.5] });
      return { seat: 'ch.seat', back: 'ch.back', gown: 'ch.gown', wl: 'ch.wheel', wr: 'ch.wheel' };
    },
    slots: { seat: { at: [0, 0, 0] }, back: { at: [0, 8, -5], parent: 'seat' }, gown: { at: [0, 8, 4], parent: 'seat' }, wl: { at: [6.5, 6.5, -1] }, wr: { at: [-6.5, 6.5, -1] } },
    animate(J, s) {
      const { w, r } = phase(s), roll = s.time * (s.seen ? 0 : 8) + s.seed * 9; J.wl.rx = roll; J.wr.rx = roll; J.gown.rx = s.seen ? 0 : 0.4 + 0.15 * S(s.time * 9);
      if (s.seen && !w) { J.back.rx = 0.05 * S(s.time * 0.5); return; }
      if (w) { J.seat.rx = -0.3 * w; J.root.z -= 3 * w; J.wl.rx = J.wr.rx = -s.time * 20; }
      if (r) J.seat.rx = 0.2 * r;
    } }),

  // A candle for a head and a censer that smokes. It mends the others.
  acolyte: def({ fps: 7, tilt: 0.34, goo: ['8c2c34', 'ffd870'], death: 'melt',
    parts(A) {
      const R = ['c84850', '8c2c34', '641c28', '340c14'];
      A.definePart('ac.robe', box(13, 18, 9, (x, y, z) => { const X = Math.abs(x - 6), w = 3 + ((17 - y) >> 2); if (X > w || (z === 0 && X > w - 1)) return 0; if (z === 8 && X === 0) return 'e8c870'; return x < 4 ? R[0] : x > 9 ? R[3] : R[1]; }), { pivot: [6.5, 0, 4.5] });
      A.definePart('ac.candle', box(7, 12, 7, (x, y, z) => { const r = Math.hypot(x - 3, z - 3); if (y > 7) return r < 1.6 ? (y > 10 ? G.white : y > 8 ? G.yellow : G.orange) : 0; if (r > 3.2) return 0; return (x + y * 3) % 7 === 0 && z > 4 ? 'd8d0b8' : x < 3 ? 'f8f0e0' : 'd8ccb4'; }), { pivot: [3.5, 0, 3.5] });
      A.definePart('ac.arm', limb(3, 11, 3, R, { n: 2, c: 'e8dcc8' }), { pivot: [1.5, 11, 1.5] });
      A.definePart('ac.censer', box(5, 9, 5, (x, y, z) => (y > 4 ? (x === 2 && z === 2 ? 'b89040' : 0) : Math.hypot(x - 2, z - 2) < 2.4 ? (y === 4 ? G.orange : 'b89040') : 0)), { pivot: [2.5, 9, 2.5] });
      return { robe: 'ac.robe', head: 'ac.candle', armL: 'ac.arm', armR: 'ac.arm', censer: 'ac.censer' };
    },
    slots: { robe: { at: [0, 0, 0] }, head: { at: [0, 18, 0], parent: 'robe' }, armL: { at: [5.5, 16, 1], parent: 'robe' }, armR: { at: [-5.5, 16, 1], parent: 'robe' }, censer: { at: [0, -10, 0], parent: 'armL' } },
    animate(J, s) {
      const t = s.time * 2.5 + s.seed * 9, { w, r } = phase(s), j = Math.floor(s.time * 7);
      J.armL.rx = -0.6; J.armR.rx = -0.9; J.armR.rz = -0.4; J.censer.rx = 0.6 * S(t * 1.5); J.head.s = 1 + 0.06 * hash(j); J.robe.rz = 0.04 * S(t); J.root.y += 0.5 * S(t * 2);
      if (w) { J.armL.rx = J.armR.rx = -2.9 * w; J.head.s = 1 + 0.4 * w; J.censer.rx = 2 * S(s.time * 18) * w; }
      if (r) { J.armR.rx = -0.2; J.armL.rx = -0.8; }
    } }),

  // Children of the choir, two to a body, mouths sewn. They sing anyway.
  choir: def({ fps: 10, tilt: 0.36, goo: ['d8d0c0', 'ff7cc8'], death: 'flat',
    parts(A) {
      A.definePart('co.robe', box(9, 11, 6, (x, y, z) => { const X = Math.abs(x - 4); if (X > 2 + ((10 - y) >> 2)) return 0; if (y === 10 && z === 5) return 'c82838'; return x < 3 ? V7[0] : x > 6 ? V7[2] : V7[1]; }), { pivot: [4.5, 0, 3] });
      const h = blob(9, 9, 8, ['f0d8c8', 'd8b8a8', 'a88878', '5c4440'], 2.4); for (let x = 2; x < 7; x++) front(h, x, 2, x % 2 ? '4c1c24' : 'c8a898'); h.set(2, 5, 7, G.pink).set(6, 5, 7, G.pink); for (let x = 1; x < 8; x++) h.set(x, 8, 4, '6c4c38'); A.definePart('co.head', h, { pivot: [4.5, 0, 4] });
      return { robe: 'co.robe', head: 'co.head', head2: 'co.head' };
    },
    slots: { robe: { at: [0, 0, 0] }, head: { at: [-1, 11, 0], parent: 'robe' }, head2: { at: [1.5, 11.5, -0.5], parent: 'robe' } },
    animate(J, s) {
      const t = s.time * 6 + s.seed * 9, { w, r } = phase(s), j = Math.floor(s.time * 10 + s.seed * 30);
      J.root.y += Math.abs(S(t)) * clamp(s.speed / 3, 0, 1) * 2; J.head.rz = 0.2 * S(t * 0.4); J.head2.rz = -0.25 * S(t * 0.4 + 0.3) + (hash(j) > 0.7 ? 0.4 : 0); J.head2.x = hash(j + 1) > 0.6 ? 1 : 0;
      if (w) { J.head.rx = J.head2.rx = -0.4 * w; J.head.s = J.head2.s = 1 + 0.15 * S(s.time * 40) * w; }
      if (r) J.robe.s = 1 + 0.1 * r;
    } }),

  // A saint in a window that walked out of the wall. Moves along the lead lines.
  glass: def({ fps: 16, tilt: 0.24, goo: ['3c4c8c', 'ffd870'], death: 'shatter',
    parts(A) {
      const pane = ['c83848', '3c68c8', '48a058', 'e8b838', '8c48b0'], v = box(15, 26, 2, (x, y, z) => { const X = Math.abs(x - 7); if (X > (y > 18 ? 4 : y > 4 ? 6 : 7) || (y > 22 && X > 3)) return 0; if (y > 20 && Math.abs(Math.hypot(X, y - 22) - 3) < 0.7) return G.gold; if (x % 4 === 0 || y % 5 === 0 || X === 0) return '18141c'; return z ? emis(pane[(x >> 2) + (y / 5 | 0) * 2 & 3 ? ((x >> 2) + (y / 5 | 0)) % 5 : 3]) : '2c2830'; });
      v.set(5, 19, 1, G.white).set(9, 19, 1, G.white); A.definePart('gl.body', v, { pivot: [7.5, 0, 1] });
      A.definePart('gl.frame', box(17, 2, 3, (x) => (x % 2 ? '3c3438' : '5c5054')), { pivot: [8.5, 0, 1.5] });
      return { body: 'gl.body', frame: 'gl.frame' };
    },
    slots: { body: { at: [0, 2, 0] }, frame: { at: [0, 0, 0] } },
    animate(J, s) { const { w, r } = phase(s); J.root.y += 1 + S(s.time * 2 + s.seed * 9); if (w) { J.body.s = 1 + 0.12 * w; J.body.rz = S(s.time * 35) * 0.05 * w; } if (r) J.body.s = 1 - 0.08 * r; } }),
};
