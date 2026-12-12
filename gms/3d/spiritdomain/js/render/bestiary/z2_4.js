import { S, C, clamp, hash, phase, box, front, blob, slab, limb, eyes, G, def, emis, Voxels } from './kit.js';

// Dimensions 2-4: the Drowned Quarter, Neon Mortuary, the Overgrowth.
const W2 = ['9cc8b0', '5c9484', '386860', '1c3a3c'], N3 = ['4c3c78', '2e2454', '1e1638', '100a20'], M4 = ['8ca858', '587c3c', '3c5430', '1e2c1c'];

export const Z2_4 = {
  // Hunched, hair over its face, arms that arrive after it does.
  drowner: def({ fps: 9, tilt: 0.3, goo: ['44766c', 'b8ffd0'], death: 'sink',
    parts(A) {
      A.definePart('dr.body', blob(13, 11, 10, W2), { pivot: [6.5, 0, 5] });
      const h = blob(9, 9, 8, W2, 2.6); for (let x = 1; x < 8; x++) for (let y = 6; y < 9; y++) front(h, x, y, '1a2e28');
      eyes(h, [[2, 4], [3, 4], [2, 3], [6, 4], [7, 4], [7, 3]], G.green); A.definePart('dr.head', h, { pivot: [4.5, 0, 4] });
      A.definePart('dr.hair', box(9, 12, 2, (x, y) => (x % 2 === 0 && y > (x % 4) ? (y > 9 ? '20342c' : '0c1a18') : 0)), { pivot: [4.5, 12, 1] });
      A.definePart('dr.arm', limb(4, 22, 4, W2, { n: 4, c: '9cc8b0' }), { pivot: [2, 21, 2] });
      A.definePart('dr.legs', box(10, 5, 4, (x, y) => (x < 3 || x > 6 ? (y < 1 ? W2[3] : W2[2]) : 0)), { pivot: [5, 5, 2] });
      return { legs: 'dr.legs', body: 'dr.body', head: 'dr.head', hair: 'dr.hair', armL: 'dr.arm', armR: 'dr.arm' };
    },
    slots: { legs: { at: [0, 5, 0] }, body: { at: [0, 4, 0] }, head: { at: [0, 9, 4], parent: 'body' }, hair: { at: [0, 9, 4.5], parent: 'head' }, armL: { at: [6, 9, 1], parent: 'body' }, armR: { at: [-6, 9, 1], parent: 'body' } },
    animate(J, s) {
      const t = s.time * 4 + s.seed * 9, go = clamp(s.speed / 3, 0, 1), { w, r } = phase(s), lag = t - 1.6;
      J.body.rx = 0.7; J.head.rx = -0.4; J.legs.ry = S(t) * 0.4 * go; J.root.y += Math.abs(S(t)) * go;
      J.armL.rx = -0.4 + S(lag) * 0.7 * go; J.armR.rx = -0.4 - S(lag) * 0.7 * go; J.armL.rz = 0.15 + 0.1 * S(s.time * 1.3); J.armR.rz = -0.15; J.hair.rx = 0.2 * S(lag);
      if (w) { J.armL.rx = J.armR.rx = -0.4 - 2.4 * w; J.body.rx = 0.7 - 0.6 * w; J.head.rx = -0.4 - 0.3 * w; J.hair.rx = -0.8 * w; }
      if (r) { J.armL.rx = J.armR.rx = -1.6 + 1.2 * (1 - r); J.root.z += 4 * r; }
    } }),

  // A sheet off the line. Its holes are where a face would be.
  washday: def({ fps: 8, tilt: 0.28, goo: ['c8ccb8', 'b8ffd0'], death: 'flat',
    parts(A) {
      const P = ['e8ecd8', 'c0c8b4', '98a494', '5c685c'];
      for (const k of [0, 1]) { const v = box(15, 26, 3, (x, y, z) => { const hem = 2 + Math.round(1.5 * S(x * 0.9 + k * 2)); if (y < hem || (z === 0 && y > 2)) return z === 0 && y >= hem ? P[2] : 0; if (y === 9 && x > 3 && x < 11) return '8c9c78'; return x < 4 ? P[0] : x > 11 ? P[2] : P[1]; });
        for (const [x, y] of [[4, 19], [5, 19], [9, 19], [10, 19], [4, 18], [10, 18]]) v.set(x, y, 2, '0c1410'); v.set(5, 18, 2, G.green).set(9, 18, 2, G.green); for (const x of [6, 7, 8]) v.set(x, 14, 2, '28302a'); A.definePart('wd.sheet' + k, v, { pivot: [7.5, 26, 1.5] }); }
      A.definePart('wd.line', box(21, 3, 3, (x, y, z) => (y === 1 && z === 1 ? '3c3428' : (x === 3 || x === 17) && y < 3 && z > 0 ? 'c8a060' : 0)), { pivot: [10.5, 1, 1.5] });
      A.definePart('wd.sleeve', box(4, 11, 3, (x, y) => (y < 2 ? (x % 2 ? 'a8b098' : 0) : x === 0 ? 'b8c0a8' : '9ca490')), { pivot: [2, 11, 1.5] });
      return { sheet: 'wd.sheet0', line: 'wd.line', armL: 'wd.sleeve', armR: 'wd.sleeve' };
    },
    slots: { sheet: { at: [0, 29, 0] }, line: { at: [0, 29, 0] }, armL: { at: [7, -6, 1], parent: 'sheet' }, armR: { at: [-7, -6, 1], parent: 'sheet' } },
    animate(J, s) {
      const t = s.time * 3 + s.seed * 7, { w, r } = phase(s), go = clamp(s.speed / 3, 0, 1);
      J.sheet.rx = -0.35 * go + 0.08 * S(t); J.sheet.rz = 0.06 * S(t * 1.3); J.line.rz = 0.04 * S(t); J.root.y += 1.5 + S(t * 0.7);
      J.armL.rx = 0.3 + 0.4 * S(t - 1.2); J.armR.rx = 0.3 - 0.4 * S(t - 1.2);
      if (w) { J.sheet.rx = 0.5 * w; J.armL.rx = J.armR.rx = -2.2 * w; J.armL.rz = 0.6 * w; J.armR.rz = -0.6 * w; J.sheet.s = 1 + 0.15 * w; }
      if (r) { J.sheet.rx = 0.9 * r; J.armL.rx = J.armR.rx = -1.4 * r; }
    } }),

  // A harbour buoy with an eye in its belly and a bell that rings for you.
  buoy: def({ fps: 10, tilt: 0.3, goo: ['c84838', 'b8ffd0'], death: 'sink',
    parts(A) {
      const v = box(14, 13, 14, (x, y, z) => { const X = Math.abs(x - 6.5), Z = Math.abs(z - 6.5), r = y < 2 || y > 10 ? 5 : 7; if (X + Z > r + 2 || X > r - 0.5 || Z > r - 0.5) return 0; if (y < 2) return '1c3430'; if (y > 4 && y < 8) return x < 5 ? 'f8f0e0' : x > 9 ? 'a8a090' : 'e0d8c8'; return y > 11 ? 'f05848' : x < 5 ? 'c84838' : x > 9 ? '4c1820' : '8c2c2c'; });
      for (const [x, y] of [[5, 6], [6, 6], [7, 6], [8, 6], [6, 5], [7, 5], [6, 7], [7, 7]]) front(v, x, y, x === 6 || x === 7 ? (y === 6 ? G.green : '102018') : '102018');
      A.definePart('bu.body', v, { pivot: [7, 0, 7] });
      A.definePart('bu.cage', box(9, 10, 9, (x, y, z) => ((x === 0 || x === 8) && (z === 0 || z === 8) ? '5c5850' : y === 9 && (x + z) % 2 === 0 ? '7c7468' : 0)), { pivot: [4.5, 0, 4.5] });
      A.definePart('bu.bell', slab(5, 5, 5, ['e8c870', 'b89040', '806028', '4c3818']), { pivot: [2.5, 5, 2.5] });
      A.definePart('bu.weed', box(13, 8, 1, (x, y) => (x % 4 === 0 && y > (x % 3) * 2 ? '386c48' : 0)), { pivot: [6.5, 8, 0.5] });
      return { body: 'bu.body', cage: 'bu.cage', bell: 'bu.bell', weed: 'bu.weed' };
    },
    slots: { body: { at: [0, 0, 0] }, cage: { at: [0, 12, 0], parent: 'body' }, bell: { at: [0, 9, 0], parent: 'cage' }, weed: { at: [0, 3, 7.5], parent: 'body' } },
    animate(J, s) {
      const t = s.time * 2 + s.seed * 6, { w, r } = phase(s);
      J.root.y += 1.5 * S(t); J.body.rz = 0.12 * S(t * 0.8); J.body.rx = 0.1 * C(t * 0.7); J.bell.rz = 0.5 * S(t * 1.6); J.weed.rx = 0.25 * S(t - 1);
      if (w) { J.bell.rz = S(s.time * 30) * 0.9 * w; J.body.s = 1 + 0.06 * w; J.root.y -= 2 * w; }
      if (r) J.bell.rz = S(s.time * 20) * r;
    } }),

  // A canal eel; a ribbon that only moves between frames.
  eel: def({ fps: 6, tilt: 0.5, goo: ['3c6c64', 'd8ff6c'], death: 'sink',
    parts(A) {
      const seg = (k) => blob(6 - k, 5 - (k >> 1), 7, ['6c9c80', '386c5c', '1e4440', '0c2024'], 2.2, (x, y) => (y === 4 - (k >> 1) && x % 2 ? 'a8d890' : 0));
      for (let k = 0; k < 3; k++) A.definePart('ee.s' + k, seg(k), { pivot: [(6 - k) / 2, 0, 3.5] });
      const h = blob(7, 5, 8, ['7cac88', '447c64', '285448', '102a28'], 2.4, (x, y, z) => (z > 5 && y < 2 ? (x % 2 ? 'f0f0d8' : '1c0c10') : 0)); h.set(1, 3, 6, G.lime).set(5, 3, 6, G.lime); A.definePart('ee.head', h, { pivot: [3.5, 0, 2] });
      return { head: 'ee.head', a: 'ee.s0', b: 'ee.s1', c: 'ee.s2' };
    },
    slots: { head: { at: [0, 1, 5] }, a: { at: [0, 1, -1] }, b: { at: [0, 1, -7] }, c: { at: [0, 1, -13] } },
    animate(J, s) {
      const t = s.time * 9 + s.seed * 20, { w, r } = phase(s);
      ['head', 'a', 'b', 'c'].forEach((k, i) => { J[k].x = S(t - i * 1.1) * (2.5 + i * 0.6); J[k].ry = C(t - i * 1.1) * 0.35; J[k].y = Math.max(0, S(t * 0.5 - i)) * 2; });
      if (w) { J.head.y += 5 * w; J.head.rx = -0.8 * w; J.a.y += 3 * w; J.root.z -= 3 * w; }
      if (r) { J.head.z += 4 * r; J.head.rx = 0.4; }
    } }),

  // ---------------- Neon Mortuary ----------------
  // A man drawn in neon tube. When the tubes go out, so does he.
  flicker: def({ fps: 14, tilt: 0.3, goo: ['ff4fd8', '6ffcff'], death: 'flicker',
    parts(A) {
      const t = (w, h, fn) => box(w, h, 2, (x, y, z) => (fn(x, y) ? (z ? G.pink : 'c03890') : 0));
      A.definePart('fl.head', t(9, 9, (x, y) => Math.abs(Math.hypot(x - 4, y - 4) - 3.6) < 0.7 || ((x === 3 || x === 6) && y === 5)), { pivot: [4.5, 0, 1] });
      A.definePart('fl.body', t(9, 14, (x, y) => (x === 4 && y > 2) || (y === 12 && x > 0 && x < 8) || (y < 3 && Math.abs(x - 4) === 3 - y)), { pivot: [4.5, 0, 1] });
      A.definePart('fl.limb', box(2, 12, 2, (x, y, z) => (z ? G.cyan : '3c90a8')), { pivot: [1, 11, 1] });
      return { body: 'fl.body', head: 'fl.head', armL: 'fl.limb', armR: 'fl.limb', legL: 'fl.limb', legR: 'fl.limb' };
    },
    slots: { body: { at: [0, 12, 0] }, head: { at: [0, 14, 0], parent: 'body' }, armL: { at: [4, 12, 0], parent: 'body' }, armR: { at: [-4, 12, 0], parent: 'body' }, legL: { at: [2, 12, 0] }, legR: { at: [-2, 12, 0] } },
    animate(J, s) {
      const j = Math.floor(s.time * 14 + s.seed * 30), { w, r } = phase(s), q = (hash(j) - 0.5);
      J.head.rz = q * 0.8; J.armL.rz = 0.5 + hash(j + 1) * 0.6; J.armR.rz = -0.5 - hash(j + 2) * 0.6; J.legL.rz = 0.15; J.legR.rz = -0.15; J.body.rz = q * 0.2; J.root.x += hash(j + 3) > 0.8 ? 2 : 0;
      if (w) { J.armL.rx = J.armR.rx = -2.6 * w; J.armL.rz = J.armR.rz = 0; J.head.s = 1 + 0.4 * w * hash(j); }
      if (r) { J.armL.rx = J.armR.rx = -1.2; J.body.rx = 0.5 * r; }
    } }),

  // No neck, dark glasses, a door's width. Pops between sizes.
  bouncer: def({ fps: 12, tilt: 0.3, goo: ['2c2838', '6ffcff'], death: 'shatter',
    parts(A) {
      const P = ['5c5870', '34304a', '22202e', '100e18'];
      A.definePart('bo.body', slab(21, 20, 13, P, (x, y, z) => (z === 12 && Math.abs(x - 10) < 2 && y > 6 ? (y > 15 ? 'f0f0f0' : 'c02848') : z === 12 && Math.abs(x - 10) === 3 + ((20 - y) >> 2) && y > 8 ? '1a1824' : undefined)), { pivot: [10.5, 0, 6.5] });
      const h = slab(9, 7, 8, ['c89c88', 'a87c6c', '7c5a50', '4c3430']); for (let x = 1; x < 8; x++) { front(h, x, 4, x === 4 ? '101018' : G.cyan); } h.set(8, 3, 4, emis('ff4fd8')); A.definePart('bo.head', h, { pivot: [4.5, 0, 4] });
      A.definePart('bo.arm', box(7, 17, 7, (x, y, z) => (y < 6 ? (y === 5 ? '0c0a14' : x < 3 ? 'c89c88' : 'a87c6c') : x < 3 ? P[1] : x > 5 ? P[3] : P[2])), { pivot: [3.5, 16, 3.5] });
      A.definePart('bo.leg', slab(7, 8, 7, P), { pivot: [3.5, 8, 3.5] });
      return { legL: 'bo.leg', legR: 'bo.leg', body: 'bo.body', head: 'bo.head', armL: 'bo.arm', armR: 'bo.arm' };
    },
    slots: { legL: { at: [5, 8, 0] }, legR: { at: [-5, 8, 0] }, body: { at: [0, 7, 0] }, head: { at: [0, 20, 1], parent: 'body' }, armL: { at: [13.5, 18, 0], parent: 'body' }, armR: { at: [-13.5, 18, 0], parent: 'body' } },
    animate(J, s) {
      const t = s.time * 3.4 + s.seed * 5, go = clamp(s.speed / 2, 0, 1), { w, r } = phase(s);
      J.legL.rx = S(t) * 0.5 * go; J.legR.rx = -S(t) * 0.5 * go; J.root.y += Math.abs(S(t)) * go; J.armL.rx = -S(t - 0.9) * 0.4 * go; J.armR.rx = S(t - 0.9) * 0.4 * go; J.armL.rz = 0.1; J.armR.rz = -0.1; J.head.ry = 0.3 * S(s.time * 0.6);
      if (w) { J.armL.rx = J.armR.rx = -2.7 * w; J.body.rx = -0.3 * w; J.root.y += 2 * w; }
      if (r) { J.armL.rx = J.armR.rx = -0.8 * r; J.body.rx = 0.5 * r; J.root.y -= 2 * r; }
    } }),

  // A jukebox on spider legs; the record is its face.
  jukebox: def({ fps: 8, tilt: 0.3, goo: ['5c2c58', 'ff7cc8'], death: 'shatter',
    parts(A) {
      A.definePart('jb.body', box(15, 19, 10, (x, y, z) => { const X = Math.abs(x - 7); if (y > 13 && Math.hypot(X, y - 13) > 7.2) return 0; if (z === 9 && Math.abs(Math.hypot(X, y - 13) - 5.6) < 0.8 && y > 11) return y % 2 ? G.pink : G.cyan; if (z === 9 && y > 2 && y < 7 && X < 5) return (x + y) % 2 ? 'ffe27a' : 'c88c30'; return X > 5 ? '3c1c3c' : x < 5 ? '8c4c84' : '5c2c58'; }), { pivot: [7.5, 0, 5] });
      A.definePart('jb.disc', box(9, 9, 1, (x, y) => { const d = Math.hypot(x - 4, y - 4); return d > 4.4 ? 0 : d < 1.2 ? G.red : d % 2 < 1 ? '18101c' : '2c2030'; }), { pivot: [4.5, 4.5, 0.5] });
      A.definePart('jb.leg', box(2, 9, 2, (x, y) => (y < 1 ? '18101c' : x ? '3c1c3c' : '6c3c64')), { pivot: [1, 9, 1] });
      return { body: 'jb.body', disc: 'jb.disc', a: 'jb.leg', b: 'jb.leg', c: 'jb.leg', d: 'jb.leg' };
    },
    slots: { body: { at: [0, 8, 0] }, disc: { at: [0, 10, 5.5], parent: 'body' }, a: { at: [6, 9, 3] }, b: { at: [-6, 9, 3] }, c: { at: [6, 9, -3] }, d: { at: [-6, 9, -3] } },
    animate(J, s) {
      const j = Math.floor(s.time * 8 + s.seed * 20), { w, r } = phase(s);
      J.disc.rz = -s.time * (w ? 18 : 4); J.a.rz = 0.4 + 0.3 * hash(j); J.b.rz = -0.4 - 0.3 * hash(j + 1); J.c.rz = 0.4 + 0.3 * hash(j + 2); J.d.rz = -0.4 - 0.3 * hash(j + 3); J.body.rz = (hash(j + 4) - 0.5) * 0.15;
      if (w) { J.body.rx = -0.25 * w; J.body.s = 1 + 0.05 * S(s.time * 40) * w; }
      if (r) J.body.rx = 0.2 * r;
    } }),

  // The arcade claw. Hanging, there are three of it.
  claw: def({ fps: 12, tilt: 0.36, goo: ['a8b0c8', 'ff4fd8'], death: 'shatter',
    parts(A) {
      A.definePart('cl.hub', blob(9, 7, 9, ['e8ecf8', 'a8b0c8', '6c7490', '343850'], 2.2, (x, y) => (y === 3 && (x === 2 || x === 6) ? G.mag : 0)), { pivot: [4.5, 0, 4.5] });
      A.definePart('cl.cable', box(2, 40, 2, (x, y) => (y % 8 === 0 ? G.mag : y % 4 === 0 ? '5c6078' : '8c94ac')), { pivot: [1, 0, 1] });
      A.definePart('cl.prong', box(3, 12, 3, (x, y, z) => (y < 3 ? (z === 2 ? G.mag : 0) : x === 1 ? 'c8d0e0' : z === 1 ? '6c7490' : 0)), { pivot: [1.5, 12, 1.5] });
      return { hub: 'cl.hub', cable: 'cl.cable', a: 'cl.prong', b: 'cl.prong', c: 'cl.prong' };
    },
    slots: { hub: { at: [0, 12, 0] }, cable: { at: [0, 7, 0], parent: 'hub' }, a: { at: [0, 1, 3], parent: 'hub' }, b: { at: [3, 1, -2], parent: 'hub' }, c: { at: [-3, 1, -2], parent: 'hub' } },
    animate(J, s) {
      const { w, r } = phase(s), open = s.e?.up ? 0.5 + 0.2 * S(s.time * 3) : 0.1, k = w ? 0.8 * (1 - w) + 0.1 : open;
      J.a.rx = k; J.b.rx = -k * 0.7; J.b.rz = -k * 0.6; J.c.rx = -k * 0.7; J.c.rz = k * 0.6; J.hub.ry = s.time * (s.e?.up ? 1.5 : 0.2);
      if (r) { J.a.rx = 0.05; J.b.rz = -0.05; J.c.rz = 0.05; }
    } }),

  // ---------------- The Overgrowth ----------------
  // A marionette that rotted and kept dancing. Its strings go up into nothing.
  puppet: def({ fps: 9, tilt: 0.36, goo: ['8c6c48', 'd8ff6c'], death: 'spores',
    parts(A) {
      const P = ['c8a070', '9c7850', '6c5038', '3c2c20'];
      A.definePart('pu.body', slab(8, 10, 5, P, (x, y) => (y === 5 ? '5c4430' : x === 4 && y > 6 ? 'd8ff6c' : undefined)), { pivot: [4, 0, 2.5] });
      const h = blob(10, 7, 10, ['e87ca8', 'c04c84', '8c2c64', '4c1838'], 2.2, (x, y, z) => ((x * 3 + z * 5) % 7 === 0 && y > 4 ? 'f8e0ec' : 0)); h.box(3, 0, 3, 4, 3, 4, P[1]); h.set(3, 1, 7, G.lime).set(6, 1, 7, G.lime); A.definePart('pu.head', h, { pivot: [5, 0, 5] });
      A.definePart('pu.limb', box(3, 9, 3, (x, y) => (y === 4 ? P[3] : x ? P[2] : P[1])), { pivot: [1.5, 9, 1.5] });
      A.definePart('pu.string', box(1, 28, 1, () => emis('e8f0c0')), { pivot: [0.5, 0, 0.5] });
      return { body: 'pu.body', head: 'pu.head', armL: 'pu.limb', armR: 'pu.limb', legL: 'pu.limb', legR: 'pu.limb', sA: 'pu.string', sB: 'pu.string' };
    },
    slots: { body: { at: [0, 9, 0] }, head: { at: [0, 10, 0], parent: 'body' }, armL: { at: [5, 9, 0], parent: 'body' }, armR: { at: [-5, 9, 0], parent: 'body' }, legL: { at: [2, 9, 0] }, legR: { at: [-2, 9, 0] }, sA: { at: [0, -9, 0], parent: 'armL' }, sB: { at: [0, -9, 0], parent: 'armR' } },
    animate(J, s) {
      const t = s.time * 5 + s.seed * 9, { w, r } = phase(s), j = Math.floor(s.time * 9 + s.seed * 40), yank = hash(j) > 0.75 ? 1 : 0;
      J.root.y += 3 + 2 * S(t * 0.6) + yank * 2; J.body.rz = S(t * 0.7) * 0.25; J.head.rz = -S(t * 0.7 - 1.2) * 0.5; J.armL.rx = -1.2 + S(t - 1.4) * 0.8; J.armR.rx = -1.2 - S(t - 1.9) * 0.8; J.legL.rx = S(t - 2.2) * 0.7; J.legR.rx = -S(t - 2.6) * 0.7; J.legL.rz = 0.2; J.legR.rz = -0.2;
      J.sA.rx = -J.armL.rx + 0.1; J.sB.rx = -J.armR.rx + 0.1;
      if (w) { J.armL.rx = J.armR.rx = -2.8 * w; J.root.y += 3 * w; J.body.rx = -0.3 * w; }
      if (r) { J.armL.rx = J.armR.rx = -0.5; J.body.rx = 0.7 * r; J.root.y -= 2 * r; }
    } }),

  // A toadstool the size of a person. It only creeps while you look elsewhere.
  puffcap: def({ fps: 8, tilt: 0.3, goo: ['c84c58', 'e8ff6c'], death: 'spores',
    parts(A) {
      A.definePart('pc.stalk', box(9, 11, 9, (x, y, z) => { const r = Math.hypot(x - 4, z - 4); if (r > (y < 2 ? 4.4 : 3.2)) return 0; return y === 10 ? 'd8c8a8' : x < 3 ? 'f0e4c8' : x > 5 ? 'a89878' : 'd0c0a0'; }), { pivot: [4.5, 0, 4.5] });
      const cap = blob(21, 9, 21, ['f06c6c', 'c84c58', '8c2c40', '4c1428'], 3, (x, y, z) => ((x % 6 === 2 && z % 6 === 2) && y > 3 ? 'f8ecd8' : y < 2 ? 'e8c8a0' : 0));
      for (const x of [7, 13]) for (let z = 15; z < 21; z++) if (cap.get(x, 1, z) >= 0) { cap.set(x, 1, z, G.lime); break; }
      A.definePart('pc.cap', cap, { pivot: [10.5, 0, 10.5] });
      return { stalk: 'pc.stalk', cap: 'pc.cap' };
    },
    slots: { stalk: { at: [0, 0, 0] }, cap: { at: [0, 9, 0], parent: 'stalk' } },
    animate(J, s) {
      const { w, r } = phase(s), go = s.seen ? 0 : clamp(s.speed / 3, 0, 1);
      J.cap.s = 1 + 0.04 * S(s.time * 2 + s.seed * 5); J.stalk.rz = S(s.time * 9) * 0.12 * go; J.root.y += Math.abs(S(s.time * 9)) * 1.5 * go;
      if (w) { J.cap.s = 1 + 0.22 * w; J.cap.rx = -0.2 * w; J.stalk.s = 1 - 0.1 * w; }
      if (r) { J.cap.s = 0.85 + 0.15 * (1 - r); }
    } }),

  // A deer of bark and nothing. Charges, then plays itself backwards.
  stag: def({ fps: 10, tilt: 0.34, goo: ['5c4430', 'ffc060'], death: 'shatter',
    parts(A) {
      const P = ['8c7458', '5c4c38', '3c3024', '1e1810'];
      A.definePart('sg.body', slab(10, 9, 19, P, (x, y, z) => (y > 6 && (x + z) % 4 === 0 ? '6c8c48' : (z > 4 && z < 15 && x > 2 && x < 7 && y > 2 && y < 6) ? '0c0806' : undefined)), { pivot: [5, 0, 9.5] });
      const h = slab(7, 7, 9, P, (x, y, z) => (z > 6 && y < 3 ? P[2] : undefined)); h.set(1, 4, 5, emis('ffc060')).set(5, 4, 5, emis('ffc060')); A.definePart('sg.head', h, { pivot: [3.5, 0, 2] });
      A.definePart('sg.antler', box(15, 13, 2, (x, y) => { const X = Math.abs(x - 7); return (X > 2 && Math.abs(y - (X - 2) * 1.6) < 1) || ((X === 5 || X === 7) && y > (X === 5 ? 5 : 8)) ? (y > 9 ? 'e8dcc0' : 'b8a888') : 0; }), { pivot: [7.5, 0, 1] });
      A.definePart('sg.leg', limb(3, 14, 3, P, { n: 2, c: '1e1810' }), { pivot: [1.5, 14, 1.5] });
      return { body: 'sg.body', head: 'sg.head', antler: 'sg.antler', fl: 'sg.leg', fr: 'sg.leg', bl: 'sg.leg', br: 'sg.leg' };
    },
    slots: { body: { at: [0, 14, 0] }, head: { at: [0, 6, 9], parent: 'body' }, antler: { at: [0, 7, 3], parent: 'head' }, fl: { at: [3.5, 14, 6] }, fr: { at: [-3.5, 14, 6] }, bl: { at: [3.5, 14, -6] }, br: { at: [-3.5, 14, -6] } },
    animate(J, s) {
      const t = s.time * 6 + s.seed * 9, go = clamp(s.speed / 3, 0, 1), { w, r } = phase(s);
      J.fl.rx = S(t) * 0.6 * go; J.br.rx = S(t) * 0.6 * go; J.fr.rx = -S(t) * 0.6 * go; J.bl.rx = -S(t) * 0.6 * go; J.root.y += Math.abs(C(t)) * go; J.head.rx = 0.3 + 0.1 * S(t);
      if (w) { J.head.rx = 0.9 * w; J.root.y -= 2 * w; J.fl.rx = J.fr.rx = -0.6 * w; J.bl.rx = J.br.rx = 0.5 * w; J.body.rx = 0.15 * w; }
      if (r) { J.head.rx = 0.6; J.fl.rx = -0.8 * r; J.fr.rx = 0.6 * r; }
      if (s.e?.rw > 0) { J.fl.rx = J.br.rx = -S(t * 2) * 0.7; J.fr.rx = J.bl.rx = S(t * 2) * 0.7; J.head.rx = -0.3; }
    } }),

  // Bent under a sack of seeds; things bud on its back as it walks.
  sower: def({ fps: 9, tilt: 0.36, goo: ['6c5838', 'd8ff6c'], death: 'spores',
    parts(A) {
      const P = ['a89068', '7c6848', '54462e', '2c2418'];
      A.definePart('so.body', blob(11, 12, 9, P), { pivot: [5.5, 0, 4.5] });
      A.definePart('so.sack', blob(11, 12, 9, ['c8b088', '9c8460', '6c5c40', '3c3020'], 3), { pivot: [5.5, 0, 4.5] });
      const h = box(13, 8, 11, (x, y, z) => { const X = Math.abs(x - 6), Z = Math.abs(z - 5); if (y < 4) return X < 3 && Z < 3 ? (z > 6 ? '1c140c' : '3c3020') : 0; if (y === 4) return X < 7 && Z < 6 ? '5c4c2c' : 0; return X < 3 && Z < 3 ? '7c6840' : 0; }); h.set(5, 2, 8, G.lime).set(7, 2, 8, G.lime); A.definePart('so.head', h, { pivot: [6.5, 0, 5.5] });
      A.definePart('so.arm', limb(3, 13, 3, P, { n: 3, c: 'c8b088' }), { pivot: [1.5, 13, 1.5] });
      A.definePart('so.bud', blob(5, 6, 5, ['e87ca8', 'c04c84', '8c2c64', '4c1838']), { pivot: [2.5, 0, 2.5] });
      A.definePart('so.legs', box(9, 6, 4, (x, y) => (x < 3 || x > 5 ? (y < 1 ? P[3] : P[2]) : 0)), { pivot: [4.5, 6, 2] });
      return { legs: 'so.legs', body: 'so.body', sack: 'so.sack', head: 'so.head', armL: 'so.arm', armR: 'so.arm', bud: 'so.bud' };
    },
    slots: { legs: { at: [0, 6, 0] }, body: { at: [0, 5, 0] }, sack: { at: [0, 6, -6], parent: 'body' }, head: { at: [0, 10, 3], parent: 'body' }, armL: { at: [5.5, 9, 1], parent: 'body' }, armR: { at: [-5.5, 9, 1], parent: 'body' }, bud: { at: [2, 11, -2], parent: 'sack' } },
    animate(J, s) {
      const t = s.time * 4 + s.seed * 9, go = clamp(s.speed / 2.4, 0, 1), { w, r } = phase(s), j = Math.floor(s.time * 1.6 + s.seed * 3);
      J.body.rx = 0.45; J.head.rx = -0.3; J.legs.ry = S(t) * 0.4 * go; J.armL.rx = -0.5 + S(t - 1) * 0.5 * go; J.armR.rx = -0.5 - S(t - 1) * 0.5 * go; J.bud.s = [0.4, 0.8, 1.3, 0.6][j & 3];
      if (w) { J.armR.rx = -2.8 * w; J.armL.rx = -1.2 * w; J.body.rx = 0.45 - 0.5 * w; J.bud.s = 1 + 0.8 * w; }
      if (r) { J.armR.rx = 0.6 * r; J.body.rx = 0.8 * r; }
    } }),

  // What a Haunted elite leaves: a sheet of cold with a face.
  shade: def({ fps: 12, tilt: 0.3, goo: ['a8fff0', 'ffffff'], death: 'flicker',
    parts(A) { const v = blob(9, 14, 7, [emis('d8fff8'), emis('a8fff0'), '6cc8c0', '3c8c88'], 2, (x, y, z) => (y < 3 && x % 2 ? null : 0)); v.set(3, 9, 6, '0c2020').set(6, 9, 6, '0c2020').set(4, 6, 6, '0c2020').set(5, 6, 6, '0c2020'); A.definePart('sh.body', v, { pivot: [4.5, 0, 3.5] }); return { body: 'sh.body' }; },
    slots: { body: { at: [0, 5, 0] } },
    animate(J, s) { J.root.y += 2 * S(s.time * 5 + s.seed * 9); J.body.rz = 0.2 * S(s.time * 3); J.body.s = 1 + 0.1 * S(s.time * 11); if (s.act === 'wind') J.body.s = 1 + 0.5 * s.k; } }),
};
