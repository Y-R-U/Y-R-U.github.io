import { S, C, clamp, hash, phase, box, front, blob, slab, limb, eyes, G, def, emis } from './kit.js';

// Dimensions 8-10: the Carnival, the Archive, the Gilded Vault.
const K8 = ['f0d8a8', 'd84850', '982c40', '501828'], A9 = ['e8e0cc', 'c0b498', '8c8068', '4c4434'], V10 = ['ffe8a0', 'e0b040', 'a07820', '503810'];

export const Z8_10 = {
  // A balloon animal with a face drawn on in marker. It keeps filling.
  balloon: def({ fps: 12, tilt: 0.3, goo: ['e84860', 'fff0f0'], death: 'pop',
    parts(A) {
      const P = ['ff8c9c', 'e84860', 'b02c48', '5c1428'];
      const b = blob(13, 13, 12, P, 2.8, (x, y, z) => (x === 3 && y === 9 && z > 8 ? 'ffffff' : 0)); for (const [x, y] of [[4, 7], [8, 7]]) front(b, x, y, '1c0c10'); for (let x = 4; x < 9; x++) front(b, x, 4 + (x === 4 || x === 8 ? 1 : 0), '1c0c10'); b.set(4, 7, 11, G.white); A.definePart('ba.belly', b, { pivot: [6.5, 0, 6] });
      A.definePart('ba.lump', blob(5, 8, 5, P), { pivot: [2.5, 0, 2.5] });
      A.definePart('ba.knot', box(3, 4, 3, (x, y) => (y < 2 ? (x === 1 ? 'f0f0f0' : 0) : 'b02c48')), { pivot: [1.5, 4, 1.5] });
      return { belly: 'ba.belly', ear1: 'ba.lump', ear2: 'ba.lump', legL: 'ba.lump', legR: 'ba.lump', knot: 'ba.knot' };
    },
    slots: { belly: { at: [0, 6, 0] }, ear1: { at: [4, 12, 0], parent: 'belly' }, ear2: { at: [-4, 12, 0], parent: 'belly' }, legL: { at: [3, 0, 0] }, legR: { at: [-3, 0, 0] }, knot: { at: [0, 1, -6], parent: 'belly' } },
    animate(J, s) {
      const t = s.time * 7 + s.seed * 9, sz = s.e?.size || 1, { w } = phase(s);
      J.belly.s = sz * (1 + 0.04 * S(t * 2)); J.ear1.rz = -0.3 + 0.2 * S(t); J.ear2.rz = 0.3 - 0.2 * S(t); J.legL.rx = S(t) * 0.5; J.legR.rx = -S(t) * 0.5; J.root.y += Math.abs(S(t)) * 2;
      if (w || sz > 1.9) { J.belly.s = sz * (1 + 0.08 * S(s.time * 50)); J.belly.rz = 0.1 * S(s.time * 37); }
    } }),

  // A funhouse mirror on feet. What it reflects comes out to fight.
  mirror: def({ fps: 10, tilt: 0.26, goo: ['c8d8f0', 'ffffff'], death: 'shatter',
    parts(A) {
      A.definePart('mi.glass', box(15, 25, 3, (x, y, z) => { const X = Math.abs(x - 7), w = 5 + Math.round(2 * S(y * 0.35)); if (X > w + 1 || y > 24) return 0; if (X > w || y === 0 || y === 24) return z ? 'e8c060' : 'a07830'; if (z < 2) return '403038'; const s = ((x * 3 + y) % 9) < 2; return s ? emis('ffffff') : y > 16 ? 'b8d0f0' : x < 7 ? 'a0b8e0' : '7088b8'; }), { pivot: [7.5, 0, 1.5] });
      A.definePart('mi.foot', box(4, 7, 4, (x, y) => (y < 2 ? 'a07830' : x ? '503818' : '806028')), { pivot: [2, 7, 2] });
      const face = box(7, 5, 1, (x, y) => ((x === 1 || x === 5) && y === 3 ? G.pink : y === 1 && x > 0 && x < 6 ? '1c1420' : 0)); A.definePart('mi.face', face, { pivot: [3.5, 0, 0.5] });
      return { glass: 'mi.glass', face: 'mi.face', legL: 'mi.foot', legR: 'mi.foot' };
    },
    slots: { glass: { at: [0, 6, 0] }, face: { at: [0, 15, 2], parent: 'glass' }, legL: { at: [4, 7, 0] }, legR: { at: [-4, 7, 0] } },
    animate(J, s) {
      const t = s.time * 5 + s.seed * 9, go = clamp(s.speed / 3, 0, 1), { w, r } = phase(s);
      J.legL.rx = S(t) * 0.5 * go; J.legR.rx = -S(t) * 0.5 * go; J.glass.rz = 0.08 * S(t); J.face.x = 2 * S(s.time * 1.3);
      if (w) { J.glass.rx = -0.3 * w; J.glass.s = 1 + 0.1 * S(s.time * 30) * w; }
      if (r) J.glass.rx = 0.3 * r;
    } }),

  // A carousel horse that came off its pole and kept going round.
  horse: def({ fps: 12, tilt: 0.34, goo: ['f0e8e0', 'ffd870'], death: 'shatter',
    parts(A) {
      const P = ['fff8f0', 'e8dcd0', 'b8a8a0', '6c5c58'];
      A.definePart('ho.body', slab(9, 9, 19, P, (x, y, z) => (y > 6 && z > 4 && z < 14 ? (x % 2 ? 'd84850' : 'f0c040') : y === 4 && (x === 0 || x === 8) ? 'e0b040' : undefined)), { pivot: [4.5, 0, 9.5] });
      const h = slab(7, 13, 9, P, (x, y, z) => (z < 3 && y > 4 && x > 1 && x < 5 ? (y % 2 ? 'd84850' : '3060c0') : undefined)); h.set(0, 9, 7, G.red).set(6, 9, 7, G.red); for (let x = 1; x < 6; x++) front(h, x, 2, x % 2 ? 'f8f8f0' : '1c1418'); A.definePart('ho.head', h, { pivot: [3.5, 0, 3] });
      A.definePart('ho.pole', box(2, 34, 2, (x, y) => (y % 4 < 2 ? 'f0c040' : 'f8f0e0')), { pivot: [1, 17, 1] });
      A.definePart('ho.leg', limb(3, 12, 3, P, { n: 3, c: 'e0b040' }), { pivot: [1.5, 12, 1.5] });
      return { body: 'ho.body', head: 'ho.head', pole: 'ho.pole', fl: 'ho.leg', fr: 'ho.leg', bl: 'ho.leg', br: 'ho.leg' };
    },
    slots: { body: { at: [0, 12, 0] }, head: { at: [0, 5, 8], parent: 'body' }, pole: { at: [0, 10, 0], parent: 'body' }, fl: { at: [3, 12, 7] }, fr: { at: [-3, 12, 7] }, bl: { at: [3, 12, -7] }, br: { at: [-3, 12, -7] } },
    animate(J, s) {
      const t = s.time * 3 + s.seed * 9, { w, r } = phase(s);
      J.root.y += 3 + 3 * S(t * 2); J.fl.rx = J.fr.rx = -1.1; J.bl.rx = J.br.rx = 1.0; J.head.rx = -0.25 + 0.15 * S(t * 2); J.body.rx = -0.15 * S(t * 2);
      if (w) { J.body.rx = -0.5 * w; J.fl.rx = J.fr.rx = -2 * w; J.root.y += 3 * w; }
      if (r) { J.body.rx = 0.3 * r; J.fl.rx = J.fr.rx = 0.4; }
    } }),

  // A popcorn cart that ate its vendor. Throws handfuls of hot kernels.
  popcorn: def({ fps: 8, tilt: 0.3, goo: ['d84850', 'ffe27a'], death: 'shatter',
    parts(A) {
      A.definePart('pp.cart', box(13, 11, 9, (x, y, z) => (y < 3 ? (x % 4 === 0 ? 'e8e0d0' : '501828') : x % 3 === 0 ? 'f0f0e8' : 'd84850')), { pivot: [6.5, 0, 4.5] });
      A.definePart('pp.glass', box(13, 9, 9, (x, y, z) => { const e = x === 0 || x === 12 || z === 0 || z === 8; if (e && (x === 0 || x === 12) && (z === 0 || z === 8)) return 'e0b040'; if (e) return y < 5 ? 'f0d880' : 0; return y < 6 ? (y === 5 && (x + z) % 3 === 0 ? 'fff8e0' : 'fff0c0') : 0; }), { pivot: [6.5, 0, 4.5] });
      A.definePart('pp.roof', box(15, 3, 11, (x, y) => (y === 2 && x > 1 && x < 13 ? 'f0c040' : x % 4 < 2 ? 'd84850' : 'f8f0e0')), { pivot: [7.5, 0, 5.5] });
      const f = box(7, 3, 1, (x, y) => ((x === 1 || x === 5) && y === 2 ? G.yellow : y === 0 && x > 0 && x < 6 ? (x % 2 ? '1c0c08' : 'fff4c8') : 0)); A.definePart('pp.face', f, { pivot: [3.5, 0, 0.5] });
      A.definePart('pp.wheel', box(2, 7, 7, (x, y, z) => (Math.hypot(y - 3, z - 3) < 3.4 ? (Math.hypot(y - 3, z - 3) < 1.2 ? 'e0b040' : '3c2c28') : 0)), { pivot: [1, 3.5, 3.5] });
      return { cart: 'pp.cart', glass: 'pp.glass', roof: 'pp.roof', face: 'pp.face', wl: 'pp.wheel', wr: 'pp.wheel' };
    },
    slots: { cart: { at: [0, 3, 0] }, glass: { at: [0, 11, 0], parent: 'cart' }, roof: { at: [0, 9, 0], parent: 'glass' }, face: { at: [0, 5, 4.6], parent: 'cart' }, wl: { at: [7, 3.5, 0] }, wr: { at: [-7, 3.5, 0] } },
    animate(J, s) {
      const j = Math.floor(s.time * 8 + s.seed * 30), { w, r } = phase(s);
      J.wl.rx = J.wr.rx = s.time * 3; J.roof.ry = (hash(j) - 0.5) * 0.2; J.cart.rz = (hash(j + 1) - 0.5) * 0.08;
      if (w) { J.roof.y = 4 * w + S(s.time * 40) * w; J.glass.s = 1 + 0.06 * S(s.time * 30) * w; }
      if (r) { J.roof.y = 6 * r; J.roof.rx = -0.5 * r; }
    } }),

  // ---------------- the Archive ----------------
  // A clerk with a ledger for a face. Writes you down, then rewinds and writes it again.
  clerk: def({ fps: 9, tilt: 0.32, goo: ['3c3c48', 'fff0c0'], death: 'flat',
    parts(A) {
      const P = ['9c9cb0', '74748c', '50506c', '20202c'];
      A.definePart('ck.body', slab(11, 13, 7, P, (x, y, z) => (z === 6 && x > 3 && x < 7 && y > 7 ? (y > 10 ? 'f0ece0' : '8c2c3c') : undefined)), { pivot: [5.5, 0, 3.5] });
      const h = box(11, 13, 4, (x, y, z) => { if (z < 2) return y % 2 ? '6c3020' : '4c2014'; if (x === 5) return '3c2014'; if (y > 1 && y < 12 && x > 0 && x < 10) return (y % 2 === 0 && x !== 5 && (x * 7 + y) % 5 > 1) ? '3c3428' : 'f0e8d0'; return '6c3020'; }); h.set(3, 9, 3, G.yellow).set(7, 9, 3, G.yellow); A.definePart('ck.head', h, { pivot: [5.5, 0, 2] });
      A.definePart('ck.arm', limb(3, 12, 3, P, { n: 2, c: 'd8d0c0' }), { pivot: [1.5, 12, 1.5] });
      A.definePart('ck.pen', box(1, 8, 1, (x, y) => (y < 2 ? '101010' : 'e8e0b0')), { pivot: [0.5, 8, 0.5] });
      A.definePart('ck.legs', box(9, 8, 4, (x, y) => (x < 3 || x > 5 ? (y < 1 ? '0c0c10' : P[2]) : 0)), { pivot: [4.5, 8, 2] });
      return { legs: 'ck.legs', body: 'ck.body', head: 'ck.head', armL: 'ck.arm', armR: 'ck.arm', pen: 'ck.pen' };
    },
    slots: { legs: { at: [0, 8, 0] }, body: { at: [0, 7, 0] }, head: { at: [0, 13, 0], parent: 'body' }, armL: { at: [6.5, 12, 0], parent: 'body' }, armR: { at: [-6.5, 12, 0], parent: 'body' }, pen: { at: [0, -11, 1], parent: 'armR' } },
    animate(J, s) {
      const t = s.time * 5 + s.seed * 9, go = clamp(s.speed / 2.6, 0, 1), { w, r } = phase(s), back = s.e?.rw > 0 ? -1 : 1;
      J.legs.ry = S(t) * 0.35 * go; J.armR.rx = -1 + 0.4 * S(s.time * 14 * back); J.armL.rx = -0.9; J.head.rx = 0.15; J.head.rz = 0.05 * S(t);
      if (w) { J.armR.rx = -2.8 * w; J.head.s = 1 + 0.15 * w; }
      if (r) { J.armR.rx = 0.5 * r; }
      if (back < 0) { J.root.rz = 0.1 * S(s.time * 30); }
    } }),

  // A filing cabinet. Moves like a chess rook: straight lines, stopping dead.
  slab: def({ fps: 6, tilt: 0.3, goo: ['5c6058', 'fff0c0'], death: 'shatter',
    parts(A) {
      const P = ['8c9488', '6c7468', '4c5448', '282c24'];
      A.definePart('sb.body', slab(13, 22, 11, P, (x, y, z) => (z === 10 && y % 7 === 0 ? '1c1c18' : z === 10 && y % 7 === 4 && x > 4 && x < 8 ? 'd8d0b0' : undefined)), { pivot: [6.5, 0, 5.5] });
      const d = slab(11, 6, 5, P, (x, y, z) => (z === 4 && y === 3 && x > 3 && x < 7 ? 'd8d0b0' : z === 4 && y > 4 ? 'f0e8d0' : undefined)); A.definePart('sb.drawer', d, { pivot: [5.5, 0, 0] });
      const e = box(9, 3, 1, (x, y) => ((x === 2 || x === 6) && y === 1 ? G.yellow : 0)); A.definePart('sb.eyes', e, { pivot: [4.5, 0, 0.5] });
      return { body: 'sb.body', drawer: 'sb.drawer', eyes: 'sb.eyes' };
    },
    slots: { body: { at: [0, 0, 0] }, drawer: { at: [0, 8, 5], parent: 'body' }, eyes: { at: [0, 14, 6], parent: 'body' } },
    animate(J, s) {
      const { w, r } = phase(s), j = Math.floor(s.time * 6);
      J.drawer.z = 1 + 2 * Math.abs(S(s.time * 2)); J.body.rz = s.speed > 0.5 ? (hash(j) - 0.5) * 0.06 : 0;
      if (w) { J.drawer.z = 6 * w; J.root.y += 3 * w; }
      if (r) { J.root.y -= 2 * r; J.body.s = 1 + 0.05 * r; }
    } }),

  // A sheaf of papers that folded itself into a moth. Bleeds what it cuts.
  paper: def({ fps: 14, tilt: 0.6, goo: ['e8e0cc', 'ff5478'], death: 'flat',
    parts(A) {
      A.definePart('pa.body', box(3, 3, 9, (x, y, z) => (z > 6 ? (y === 2 && x !== 1 ? G.pink : 'c0b498') : 'd8d0b8')), { pivot: [1.5, 0, 4.5] });
      A.definePart('pa.wing', box(10, 1, 9, (x, y, z) => (x + z > 2 && x < 10 - (z >> 1) ? ((x + z) % 4 === 0 ? '8c8068' : x < 3 ? 'fff8e8' : 'e8e0cc') : 0)), { pivot: [0, 0.5, 4.5] });
      return { body: 'pa.body', wl: 'pa.wing', wr: 'pa.wing' };
    },
    slots: { body: { at: [0, 6, 0] }, wl: { at: [1.5, 2, 0], parent: 'body' }, wr: { at: [-1.5, 2, 0], parent: 'body' } },
    animate(J, s) {
      const t = s.time * 22 + s.seed * 20, { w } = phase(s); J.wl.rz = 0.6 * S(t); J.wr.rz = Math.PI - 0.6 * S(t); J.root.y += 3 + 2 * S(t * 0.15);
      if (w) { J.wl.rz = -0.4 * w; J.wr.rz = Math.PI + 0.4 * w; J.body.rx = -0.6 * w; }
    } }),

  // Hangs from a rope that goes up into the dark. Drops when you're under it.
  hanged: def({ fps: 9, tilt: 0.3, goo: ['4c4434', 'c890ff'], death: 'flat',
    parts(A) {
      const P = ['8c8068', '6c6250', '4c4434', '282418'];
      A.definePart('hg.body', box(9, 16, 6, (x, y, z) => { const X = Math.abs(x - 4); if (X > 2 + (y < 6 ? (6 - y) >> 1 : 0)) return 0; return y < 2 && x % 2 ? 0 : x < 3 ? P[0] : x > 6 ? P[3] : P[1]; }), { pivot: [4.5, 16, 3] });
      const h = blob(8, 9, 8, ['b8b0a0', '908878', '686054', '383028'], 2.4); for (let x = 1; x < 7; x++) for (let y = 0; y < 9; y++) if ((x + y) % 4 === 0) front(h, x, y, '282418'); h.set(2, 4, 7, G.violet).set(5, 3, 7, G.violet); A.definePart('hg.head', h, { pivot: [4, 9, 4] });
      A.definePart('hg.rope', box(2, 48, 2, (x, y) => (y % 3 === 0 ? '7c6c48' : 'a89060')), { pivot: [1, 0, 1] });
      A.definePart('hg.arm', limb(2, 13, 2, P), { pivot: [1, 13, 1] });
      return { rope: 'hg.rope', head: 'hg.head', body: 'hg.body', armL: 'hg.arm', armR: 'hg.arm' };
    },
    slots: { rope: { at: [0, 34, 0] }, head: { at: [0, 34, 0] }, body: { at: [0, -8, 0], parent: 'head' }, armL: { at: [3, -2, 0], parent: 'body' }, armR: { at: [-3, -2, 0], parent: 'body' } },
    animate(J, s) {
      const up = !!s.e?.up, { w, r } = phase(s), t = s.time * 1.4 + s.seed * 9;
      J.head.rz = 0.15 * S(t); J.head.ry = s.time * 0.4; J.rope.rz = 0.15 * S(t); J.armL.rz = 0.1; J.armR.rz = -0.1;
      if (!up) { J.root.y -= 26; J.rope.y = 20; J.head.rz = 0.4; J.armL.rx = J.armR.rx = -1.2 + 0.3 * S(s.time * 5); }
      if (w) { J.armL.rx = J.armR.rx = -2.6 * w; }
      if (r) { J.root.y -= 2 * r; }
    } }),

  // ---------------- the Gilded Vault ----------------
  // A treasure chest. Not a treasure chest.
  mimic: def({ fps: 10, tilt: 0.34, goo: ['8c5c30', 'ffd870'], death: 'shatter',
    parts(A) {
      const W = ['b07c48', '8c5c30', '603c1c', '2c1c0c'];
      A.definePart('mm.base', slab(15, 7, 10, W, (x, y, z) => (x === 0 || x === 14 || y === 0 ? 'e0b040' : y === 6 && z === 9 ? (x % 2 ? 'f8f0e0' : '200808') : undefined)), { pivot: [7.5, 0, 5] });
      const lid = box(15, 5, 10, (x, y, z) => { if (y > 2 && (z < 1 + (y - 3) || z > 8 - (y - 3))) return 0; if (y === 0 && z === 9) return x % 2 ? 'f8f0e0' : '200808'; return x === 0 || x === 14 || x === 7 ? 'e0b040' : y > 3 ? W[0] : W[1]; }); lid.set(7, 1, 9, 'fff0a0'); A.definePart('mm.lid', lid, { pivot: [7.5, 0, 0.5] });
      A.definePart('mm.tongue', box(5, 2, 10, (x, y, z) => (z > 8 && (x === 0 || x === 4) ? 0 : y ? 'e84860' : 'b02c48')), { pivot: [2.5, 0, 0] });
      A.definePart('mm.eye', box(3, 3, 1, (x, y) => (x === 1 && y === 1 ? G.gold : '200808')), { pivot: [1.5, 1.5, 0.5] });
      A.definePart('mm.leg', limb(2, 8, 2, W, { n: 2, c: '200808' }), { pivot: [1, 8, 1] });
      return { base: 'mm.base', lid: 'mm.lid', tongue: 'mm.tongue', eyeL: 'mm.eye', eyeR: 'mm.eye', a: 'mm.leg', b: 'mm.leg', c: 'mm.leg', d: 'mm.leg' };
    },
    slots: { base: { at: [0, 0, 0] }, lid: { at: [0, 7, -5], parent: 'base' }, tongue: { at: [0, 6, -3], parent: 'base' }, eyeL: { at: [4, 3, 6], parent: 'lid' }, eyeR: { at: [-4, 3, 6], parent: 'lid' }, a: { at: [6, 8, 3] }, b: { at: [-6, 8, 3] }, c: { at: [6, 8, -3] }, d: { at: [-6, 8, -3] } },
    animate(J, s) {
      const shut = !(s.e?.awake > 0) && s.act === 'move', t = s.time * 9 + s.seed * 9, { w, r } = phase(s);
      if (shut) { J.root.y -= 8; J.lid.rx = 0; J.tongue.s = 0.01; J.eyeL.s = J.eyeR.s = 0.01; for (const k of 'abcd') J[k].s = 0.01; return; }
      J.a.rx = J.d.rx = S(t) * 0.7; J.b.rx = J.c.rx = -S(t) * 0.7; J.lid.rx = -0.3 - 0.2 * S(t * 0.5); J.tongue.rx = 0.2 + 0.2 * S(t * 0.7);
      if (w) { J.lid.rx = -1.5 * w; J.tongue.rx = -0.3 * w; J.root.y += 2 * w; }
      if (r) { J.lid.rx = -0.05; }
    } }),

  // A flat thing. Seen edge on, it is nearly nothing; seen flat, it is a door you cannot get through.
  folded: def({ fps: 10, tilt: 0.3, goo: ['a07820', 'fff4c0'], death: 'flat',
    parts(A) {
      const v = box(17, 26, 1, (x, y) => { const X = Math.abs(x - 8); if (X > 7 - (y > 20 ? y - 20 : 0)) return 0; if ((x + y) % 6 === 0) return '503810'; return y > 18 ? V10[0] : x < 6 ? V10[1] : V10[2]; });
      v.set(6, 18, 0, G.white).set(10, 18, 0, G.white); for (let x = 5; x < 12; x++) v.set(x, 13, 0, '201408'); A.definePart('fo.sheet', v, { pivot: [8.5, 0, 0.5] });
      A.definePart('fo.crease', box(1, 26, 2, () => 'fff0b0'), { pivot: [0.5, 0, 1] });
      return { sheet: 'fo.sheet', crease: 'fo.crease' };
    },
    slots: { sheet: { at: [0, 1, 0] }, crease: { at: [0, 1, 0] } },
    animate(J, s) {
      const flat = !!s.e?.flat, { w, r } = phase(s); J.sheet.ry = flat ? 0 : 1.45; J.crease.ry = J.sheet.ry; J.root.y += S(s.time * 3 + s.seed) * 1;
      if (w) { J.sheet.ry = 1.45 * (1 - w); J.sheet.s = 1 + 0.1 * w; }
      if (r) J.sheet.rx = 0.3 * r;
    } }),

  // A herald in a crown of trumpets; calls the things of earlier dimensions back.
  herald: def({ fps: 8, tilt: 0.32, goo: ['6c3c9c', 'ffd870'], death: 'melt',
    parts(A) {
      const P = ['9c6cd8', '6c3c9c', '48246c', '24103c'];
      A.definePart('he.robe', box(15, 22, 10, (x, y, z) => { const X = Math.abs(x - 7), w = 3 + ((21 - y) >> 2); if (X > w) return 0; if (X === w && y % 3 === 0) return V10[1]; if (z === 9 && X === 0) return V10[0]; return x < 5 ? P[0] : x > 10 ? P[3] : P[1]; }), { pivot: [7.5, 0, 5] });
      const h = blob(9, 9, 8, ['e8e0f0', 'b8a8d0', '807098', '403050'], 2.4); for (let x = 2; x < 7; x++) front(h, x, 4, x === 4 ? '101018' : G.gold); A.definePart('he.head', h, { pivot: [4.5, 0, 4] });
      A.definePart('he.crown', box(11, 8, 11, (x, y, z) => { const e = x === 0 || x === 10 || z === 0 || z === 10; if (y < 2) return e ? V10[1] : 0; return e && x % 5 === 0 && z % 5 === 0 ? (y > 5 ? G.gold : V10[0]) : 0; }), { pivot: [5.5, 0, 5.5] });
      A.definePart('he.arm', limb(3, 13, 3, P, { n: 2, c: 'e8e0f0' }), { pivot: [1.5, 13, 1.5] });
      return { robe: 'he.robe', head: 'he.head', crown: 'he.crown', armL: 'he.arm', armR: 'he.arm' };
    },
    slots: { robe: { at: [0, 0, 0] }, head: { at: [0, 22, 0], parent: 'robe' }, crown: { at: [0, 7, 0], parent: 'head' }, armL: { at: [6, 19, 1], parent: 'robe' }, armR: { at: [-6, 19, 1], parent: 'robe' } },
    animate(J, s) {
      const t = s.time * 2 + s.seed * 9, { w, r } = phase(s); J.crown.ry = s.time * 0.8; J.robe.rz = 0.04 * S(t); J.armL.rx = J.armR.rx = -0.5; J.root.y += S(t * 1.5);
      if (w) { J.armL.rx = J.armR.rx = -3 * w; J.armL.rz = 0.4 * w; J.armR.rz = -0.4 * w; J.crown.ry = s.time * 8; J.crown.s = 1 + 0.2 * w; }
      if (r) { J.armL.rx = J.armR.rx = -1.5 * r; }
      if (s.e?.rw > 0) { J.crown.ry = -s.time * 10; J.root.rz = 0.1 * S(s.time * 25); }
    } }),

  // A gilt cherub off the vault ceiling. Feeds on what it cuts.
  gilt: def({ fps: 7, tilt: 0.36, goo: ['e0b040', 'ff4a3c'], death: 'shatter',
    parts(A) {
      const b = blob(9, 9, 8, V10, 2.2); b.set(2, 5, 7, G.red).set(6, 5, 7, G.red); for (let x = 3; x < 6; x++) front(b, x, 2, '503810'); A.definePart('gi.body', b, { pivot: [4.5, 0, 4] });
      A.definePart('gi.wing', box(8, 7, 2, (x, y) => (y > 6 - (x >> 1) ? 0 : (x + y) % 3 === 0 ? 'fff4c0' : 'e0b040')), { pivot: [0, 3.5, 1] });
      A.definePart('gi.halo', box(9, 1, 9, (x, y, z) => (Math.abs(Math.hypot(x - 4, z - 4) - 3.6) < 0.7 ? G.gold : 0)), { pivot: [4.5, 0, 4.5] });
      return { body: 'gi.body', wl: 'gi.wing', wr: 'gi.wing', halo: 'gi.halo' };
    },
    slots: { body: { at: [0, 6, 0] }, wl: { at: [3, 5, -3], parent: 'body' }, wr: { at: [-3, 5, -3], parent: 'body' }, halo: { at: [0, 11, 0], parent: 'body' } },
    animate(J, s) {
      const t = s.time * 16 + s.seed * 20, { w } = phase(s); J.wl.ry = -0.4 - 0.5 * S(t); J.wr.ry = Math.PI + 0.4 + 0.5 * S(t); J.root.y += 4 + 2 * S(t * 0.2); J.halo.ry = s.time * 2;
      if (w) { J.body.rx = -0.8 * w; J.root.y -= 2 * w; }
    } }),
};
// The mirror's reflections wear the mirror.
Z8_10.reflection = { ...Z8_10.mirror, goo: ['c8d8f0', 'ff4fd8'] };
