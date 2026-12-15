import { S, clamp, phase, box, front, blob, slab, limb, G, def } from './kit.js';

// Ringmaster Nobody's clowns: greasepaint grin, red nose, a frizz of orange hair, baggy spotted suit, a cream pie held back.
export const Z8_EXTRA = {
  clown: def({ fps: 11, tilt: 0.32, goo: ['f0e8e0', 'ff4a5c'], death: 'pop',
    parts(A) {
      const SUIT = ['ffe060', 'f0c040', 'c89020', '5c3c10'];
      A.definePart('cl.body', slab(11, 11, 8, SUIT, (x, y, z) => ((x * 3 + y * 5 + z) % 7 === 0 ? 'd83040' : y === 10 && x > 3 && x < 7 ? 'ffffff' : undefined)), { pivot: [5.5, 0, 4] });
      const h = blob(11, 11, 10, ['ffffff', 'f4ece4', 'd8ccc4', '6c5c58'], 2.6);
      for (const [x, y] of [[3, 7], [7, 7]]) front(h, x, y, '1c1418'); for (const [x, y] of [[3, 8], [7, 8], [3, 6], [7, 6]]) front(h, x, y, '3c64c8');
      for (let x = 2; x < 9; x++) front(h, x, x === 2 || x === 8 ? 4 : 3, 'd83040'); h.set(5, 5, 9, G.red); h.set(5, 6, 9, G.red);
      A.definePart('cl.head', h, { pivot: [5.5, 0, 5] });
      A.definePart('cl.hair', box(15, 6, 9, (x, y, z) => { const d = Math.abs(x - 7); return d > 3 && d < 8 && y < 5 + (x % 2) && (x + z + y) % 3 ? (y % 2 ? 'ff8a2c' : 'ffb040') : 0; }), { pivot: [7.5, 0, 4.5] });
      A.definePart('cl.hat', box(5, 7, 5, (x, y) => (y < 1 ? 'd83040' : Math.abs(x - 2) <= (6 - y) * 0.4 ? (y % 2 ? '3c64c8' : 'ffffff') : 0)), { pivot: [2.5, 0, 2.5] });
      A.definePart('cl.arm', limb(3, 9, 3, SUIT, { n: 2, c: 'ffffff' }), { pivot: [1.5, 9, 1.5] });
      A.definePart('cl.leg', box(4, 8, 8, (x, y, z) => (y < 3 ? (z > 5 ? 'e83040' : 'c82030') : z < 6 && z > 1 ? (y % 3 ? 'f0c040' : 'd83040') : 0)), { pivot: [2, 8, 3] });
      A.definePart('cl.pie', box(7, 3, 7, (x, y, z) => { const d = Math.hypot(x - 3, z - 3); return d > 3.6 ? 0 : y === 2 ? (d < 1 ? 'd83040' : 'fff8f0') : 'c89050'; }), { pivot: [3.5, 0, 3.5] });
      return { legL: 'cl.leg', legR: 'cl.leg', body: 'cl.body', head: 'cl.head', hair: 'cl.hair', hat: 'cl.hat', armL: 'cl.arm', armR: 'cl.arm', pie: 'cl.pie' };
    },
    slots: { legL: { at: [3, 8, 0] }, legR: { at: [-3, 8, 0] }, body: { at: [0, 7, 0] }, head: { at: [0, 11, 0], parent: 'body' }, hair: { at: [0, 4, -1], parent: 'head' }, hat: { at: [1, 10, 0], parent: 'head' },
      armL: { at: [6.5, 10, 0], parent: 'body' }, armR: { at: [-6.5, 10, 0], parent: 'body' }, pie: { at: [0, -10, 0], parent: 'armR' } },
    animate(J, s) {
      const t = s.time * 6 + s.seed * 9, go = clamp(s.speed / 2.5, 0, 1), { w, r } = phase(s);
      J.legL.rx = S(t) * 0.6 * go; J.legR.rx = -S(t) * 0.6 * go; J.root.y += Math.abs(S(t)) * 2 * go; J.head.rz = 0.15 * S(t * 0.5); J.armL.rx = -0.4 + S(t) * 0.5; J.armR.rx = -1.3; J.hat.rz = 0.3;
      if (w) { J.armR.rx = -2.9 * w; J.body.rx = -0.2 * w; J.head.s = 1 + 0.12 * w; }
      if (r) { J.armR.rx = 0.4 * r; J.body.rx = 0.25 * r; }
    } }),
};
