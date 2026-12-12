import { Voxels, emis } from './model.js';
import { bestiaryBodies } from './bestiary/index.js';

// Anomaly bodies. 4-6 coarse parts each (about 1,000 triangles), one rig per body, and an animate() that is allowed to be
// wrong: limbs lag the torso, slices slide, scale pops. state: { time, act, k (0..1 through the act), speed, seed, seen, hit }
//   BODIES[name] = { parts(A) -> {slot: partName}, slots, animate(J, s), fps (pose rate), tilt }
const S = Math.sin, C = Math.cos, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => 1 - (1 - k) ** 3;
const hash = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
// wind: 0..1 winding up, strike: 1 right after the blow, fading
const phase = (s) => ({ w: s.act === 'wind' ? ease(s.k) : 0, r: s.act === 'rec' ? 1 - clamp(s.k * 1.6, 0, 1) : 0 });
// Slide a band of voxels sideways: the body is a picture that has torn.
const tear = (v, y0, y1, dx, edge) => { const c = new Voxels(v.w, v.h, v.d); for (let y = 0; y < v.h; y++) for (let z = 0; z < v.d; z++) for (let x = 0; x < v.w; x++) { const q = v.get(x, y, z); if (q < 0) continue; const in_ = y >= y0 && y < y1, X = in_ ? x + dx : x; c.set(X, y, z, in_ && edge && (dx > 0 ? v.get(x - dx, y, z) < 0 : v.get(x - dx, y, z) < 0) ? edge : q.toString(16).padStart(6, '0')); } return c; };
const box = (w, h, d, fn) => { const v = new Voxels(w, h, d); for (let y = 0; y < h; y++) for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) { const c = fn(x, y, z); if (c) v.set(x, y, z, c); } return v; };
const front = (v, x, y, c) => { for (let z = v.d - 1; z >= 0; z--) if (v.get(x, y, z) >= 0) { v.set(x, y, z, c); return; } };

const WHITE = emis('ffffff'), MAG = emis('ff4fd8'), CYN = emis('6ffcff'), RED = emis('ff4a3c'), ORG = emis('ffa040'), YEL = emis('ffe27a');

export const BODIES = {
  // A person remembered badly. One eye is higher than the other.
  anomaly: {
    fps: 9, tilt: 0.42,
    parts(A) {
      const L = '8474cc', B = '54449c', D = '33276c', K = '1c1446';
      let t = box(13, 11, 7, (x, y, z) => { const w = y < 4 ? 3 : y < 8 ? 4 : 5; if (Math.abs(x - 6) > w || (z === 0 && y < 5)) return 0; return y > 9 ? L : x < 4 ? B : x > 8 || z < 2 ? K : D; });
      t = tear(t, 4, 7, 2, MAG); A.definePart('an.body', t, { pivot: [6.5, 0, 3] });
      let h = box(15, 12, 10, (x, y, z) => { const X = Math.abs(x - 7); if (X > 5 || (y === 11 && X > 3) || (y === 0 && X > 3) || (z === 0 && X > 4)) return 0; return y > 9 ? L : x < 5 ? B : x > 10 || z < 3 ? K : D; });
      for (const [x, y] of [[4, 6], [5, 6], [4, 7], [5, 7], [4, 5], [5, 5]]) front(h, x, y, WHITE);
      for (const [x, y] of [[9, 4], [10, 4], [9, 3]]) front(h, x, y, MAG);
      h = tear(h, 8, 10, -2, CYN); A.definePart('an.head', h, { pivot: [7.5, 0, 5] });
      const a = box(5, 15, 4, (x, y, z) => (y < 4 ? (y === 0 && x % 2 ? 0 : 'b8a8f0') : x > 0 && x < 4 && z < 3 ? (x === 1 ? B : D) : 0)); A.definePart('an.arm', a, { pivot: [2.5, 14, 1.5] });
      A.definePart('an.legs', box(9, 6, 4, (x, y) => (x < 3 || x > 5 ? (y < 1 ? K : x < 2 ? B : D) : 0)), { pivot: [4.5, 6, 2] });
      return { legs: 'an.legs', body: 'an.body', head: 'an.head', armL: 'an.arm', armR: 'an.arm' };
    },
    slots: { legs: { at: [0, 6, 0] }, body: { at: [0, 5, 0] }, head: { at: [0, 12.5, 1.5], parent: 'body' }, armL: { at: [6.5, 9, 0.5], parent: 'body' }, armR: { at: [-6.5, 9, 0.5], parent: 'body' } },
    animate(J, s) {
      const t = s.time * 7 + s.seed * 20, go = clamp(s.speed / 4, 0, 1), { w, r } = phase(s), j = Math.floor(s.time * 9 + s.seed * 50);
      J.body.rx = 0.28 + 0.2 * go; J.legs.ry = S(t) * 0.5 * go; J.body.rz = S(t) * 0.1; J.head.rz = 0.22 * S(s.time * 1.3 + s.seed * 9) + (hash(j) > 0.86 ? 0.7 : 0); J.head.y = 1 + (hash(j + 3) > 0.9 ? 3 : 0);
      J.armL.rx = -0.3 - S(t - 1.4) * 0.6 * go; J.armR.rx = -0.3 + S(t - 1.4) * 0.6 * go; J.armL.rz = 0.12; J.armR.rz = -0.12;
      if (w) { J.armL.rx = J.armR.rx = -0.3 - 2.5 * w; J.armL.rz = 0.5 * w; J.armR.rz = -0.5 * w; J.body.rx = 0.28 - 0.6 * w; J.head.rx = 0.3 * w; J.root.x += (hash(j * 3) - 0.5) * 2.4 * w; }
      if (r) { J.armL.rx = -1.5 * r; J.armR.rx = -1.5 * r; J.armL.rz = -0.4 * r; J.armR.rz = 0.4 * r; J.body.rx = 0.95 * r + 0.28 * (1 - r); J.root.z += 5 * r; }
    },
  },

  // All edge and no middle. It does not run; it is reissued further on.
  swift: {
    fps: 14, tilt: 0.36,
    parts(A) {
      const L = '8ff4e4', B = '2c8c98', D = '185068', K = '0c2840';
      const b = box(7, 7, 13, (x, y, z) => { const X = Math.abs(x - 3); if (X > (z > 8 ? 3 : z > 4 ? 2 : 1) || y < (z < 5 ? 2 : 0) || y > 5 + (X === 0 ? 1 : 0)) return 0; return X === 0 && y > 5 ? L : x < 3 ? B : z % 4 === 0 ? K : D; }); A.definePart('sw.body', b, { pivot: [3.5, 3, 7] });
      const h = box(9, 7, 9, (x, y, z) => { const X = Math.abs(x - 4); if (X > 4 - (z >> 2) || y > 6 - (z >> 2)) return 0; return y >= 5 - (z >> 2) ? B : x < 4 ? D : K; }); for (const x of [2, 3, 4, 5, 6]) { for (let z = 8; z >= 0; z--) if (h.get(x, 2, z) >= 0) { h.set(x, 2, z, CYN); h.set(x, 3, z, WHITE); break; } } for (const x of [1, 7]) h.set(x, 6, 2, L).set(x, 6, 1, L); A.definePart('sw.head', h, { pivot: [4.5, 2, 1] });
      A.definePart('sw.blade', box(3, 16, 3, (x, y, z) => { if (x !== 1 && y < 6) return 0; if (z !== 1 && y < 10) return 0; return y < 3 ? CYN : x === 0 ? L : y > 12 ? B : D; }), { pivot: [1.5, 15, 1.5] });
      return { body: 'sw.body', head: 'sw.head', a: 'sw.blade', b: 'sw.blade', c: 'sw.blade', d: 'sw.blade' };
    },
    slots: { body: { at: [0, 13, 0] }, head: { at: [0, 4, 6], parent: 'body' }, a: { at: [3.4, 2, 4], parent: 'body' }, b: { at: [-3.4, 2, 4], parent: 'body' }, c: { at: [2.6, 2, -4], parent: 'body' }, d: { at: [-2.6, 2, -4], parent: 'body' } },
    animate(J, s) {
      const j = Math.floor(s.time * 7 + s.seed * 40), { w, r } = phase(s), q = j & 1 ? 1 : -1;
      J.body.rx = 0.2; J.head.rx = -0.1; J.head.rz = (hash(j) - 0.5) * 0.5;
      J.a.rx = q * 0.75; J.b.rx = -q * 0.75; J.c.rx = -q * 0.8; J.d.rx = q * 0.8; J.a.rz = J.c.rz = 0.3; J.b.rz = J.d.rz = -0.3; J.root.y += (j % 3) * 0.8;
      if (w) { J.body.rx = -0.35 * w; J.root.z -= 4 * w; J.root.y -= 3 * w; J.a.rx = J.b.rx = -1.9 * w; J.a.rz = 0.9 * w; J.b.rz = -0.9 * w; J.c.rx = J.d.rx = 0.9 * w; J.head.x = (hash(j * 5) - 0.5) * 2 * w; }
      if (r) { J.a.rx = J.b.rx = -1.45; J.a.rz = -0.2; J.b.rz = 0.2; J.c.rx = J.d.rx = 1.2; J.body.rx = 0.35; }
    },
  },

  // A wall that stood up.
  brute: {
    fps: 12, tilt: 0.34,
    parts(A) {
      const L = 'c48c94', B = '8c5868', D = '5c3850', K = '382038';
      const t = box(25, 19, 15, (x, y, z) => { const X = Math.abs(x - 12), w = y < 5 ? 7 : y < 10 ? 10 : 12; if (X > w || (y > 16 && X > 10) || (z < 2 && y < 8)) return 0; const crack = (x * 3 + y * 5 + (y >> 2) * 7) % 23 < 1 || Math.abs(y - 8 - (x % 7 < 3 ? 1 : 0)) < 0.5; return y > 16 ? L : crack && z > 12 ? RED : y % 6 === 5 ? K : x < 8 ? B : x > 18 || z < 4 ? K : D; }); A.definePart('br.body', t, { pivot: [12.5, 0, 7] });
      const h = box(11, 8, 9, (x, y, z) => (Math.abs(x - 5) > 4 + (y < 4 ? 1 : 0) ? 0 : y > 6 ? L : x < 4 ? B : D)); for (const x of [2, 3, 7, 8]) { front(h, x, 3, RED); front(h, x, 4, x === 2 || x === 8 ? RED : YEL); } for (let x = 2; x < 9; x++) front(h, x, 6, K); A.definePart('br.head', h, { pivot: [5.5, 0, 4] });
      const a = box(11, 21, 11, (x, y, z) => { const X = Math.abs(x - 5), Z = Math.abs(z - 5), w = y < 9 ? 5 : 3; if (X > w || Z > w) return 0; if (y < 9) return y > 7 ? L : y === 4 && z > 8 ? K : x < 3 ? B : x > 8 ? K : D; return x < 4 ? B : D; }); A.definePart('br.arm', a, { pivot: [5.5, 19, 5] });
      A.definePart('br.leg', box(7, 9, 7, (x, y) => (y < 2 ? K : x < 2 ? B : D)), { pivot: [3.5, 9, 3] });
      return { legL: 'br.leg', legR: 'br.leg', body: 'br.body', head: 'br.head', armL: 'br.arm', armR: 'br.arm' };
    },
    slots: { legL: { at: [5, 9, 0] }, legR: { at: [-5, 9, 0] }, body: { at: [0, 8, 0] }, head: { at: [0, 15, 6], parent: 'body' }, armL: { at: [14.5, 15, 1], parent: 'body' }, armR: { at: [-14.5, 15, 1], parent: 'body' } },
    animate(J, s) {
      const t = s.time * 3.1 + s.seed * 6, go = clamp(s.speed / 2, 0, 1), { w, r } = phase(s), lag = t - 0.9;
      J.root.y += Math.abs(S(t)) * 2 * go; J.body.rz = S(t) * 0.1 * go; J.body.rx = 0.16; J.legL.rx = S(t) * 0.6 * go; J.legR.rx = -S(t) * 0.6 * go; J.head.ry = S(s.time * 0.8 + s.seed * 9) * 0.3; J.head.rz = hash(Math.floor(s.time * 6 + s.seed * 30)) > 0.88 ? 0.5 : 0;
      J.armL.rx = -S(lag) * 0.7 * go; J.armR.rx = S(lag) * 0.7 * go; J.armL.rz = 0.14; J.armR.rz = -0.14;
      if (w) { J.armL.rx = J.armR.rx = -2.9 * w; J.armL.rz = -0.25 * w; J.armR.rz = 0.25 * w; J.body.rx = 0.16 - 0.5 * w; J.root.y += 3 * w; J.root.x += (hash(Math.floor(s.time * 20)) - 0.5) * 2.5 * w * w; }
      if (r) { J.armL.rx = J.armR.rx = -1.2 * r; J.body.rx = 0.16 + 0.6 * r; J.root.y -= 2 * r; }
    },
  },

  // Still as a coat on a hook, for exactly as long as you look.
  lodger: {
    fps: 12, tilt: 0.3,
    parts(A) {
      const L = '5c7c74', B = '34504e', D = '1f3238', K = '101a24', P = 'f4ecdc', Q = 'c8b8bc';
      A.definePart('lo.body', box(13, 22, 8, (x, y, z) => { const X = Math.abs(x - 6), w = y > 18 ? 4 : y > 8 ? 4 : y > 2 ? 5 : 6; if (X > w || (y === 0 && x % 3 === 0) || (z === 0 && X > w - 1)) return 0; if (z === 7) return y > 15 && X < 2 ? 'a03848' : X === 0 ? K : y % 6 === 2 && X === 1 ? 'd8b060' : x < 5 ? B : D; return y > 19 ? L : x < 3 ? L : x < 5 ? B : D; }), { pivot: [6.5, 0, 4] });
      const head = (open) => { const h = box(17, 17, 12, (x, y, z) => { const X = Math.abs(x - 8), Z = Math.abs(z - 5); if (y < 9) return X > 4 || Z > 4 ? 0 : x > 10 || z < 3 ? Q : P; if (y < 11) return X > 7 || Z > 5 ? 0 : y === 10 ? D : K; return X > 4 || Z > 3 ? 0 : y === 16 ? B : y === 11 ? 'a03848' : x < 7 ? D : K; });
        if (open) { for (let y = 0; y < 7; y++) for (let x = 5; x < 12; x++) if (Math.abs(x - 8) < 4 - Math.abs(y - 3) * 0.4) front(h, x, y, y === 6 || y === 0 ? 'f8f0e0' : y === 3 ? RED : '28040c'); for (const x of [5, 11]) front(h, x, 8, RED); } else { for (const x of [6, 10]) front(h, x, 5, '6c5c6c'); front(h, 8, 1, 'b8a0a4'); }
        return h; };
      A.definePart('lo.head', head(false), { pivot: [8.5, 0, 5] }); A.definePart('lo.maw', head(true), { pivot: [8.5, 0, 5] });
      A.definePart('lo.arm', box(5, 18, 4, (x, y, z) => (y < 5 ? (y < 3 && (x % 2 || z > 1) ? 0 : z < 2 ? P : 0) : x > 0 && x < 4 && z < 3 ? (x === 1 ? B : D) : 0)), { pivot: [2.5, 17, 1.5] });
      return { body: 'lo.body', head: 'lo.head', armL: 'lo.arm', armR: 'lo.arm' };
    },
    slots: { body: { at: [0, 0, 0] }, head: { at: [0, 21, 0.5], parent: 'body' }, armL: { at: [6, 18.5, 0], parent: 'body' }, armR: { at: [-6, 18.5, 0], parent: 'body' } },
    animate(J, s) {
      const { w, r } = phase(s), j = Math.floor(s.time * 12 + s.seed * 30);
      if (s.seen && !w && !r) { J.head.rz = s.seed > 0.5 ? 0.16 : -0.16; J.armL.rz = 0.05; J.armR.rz = -0.05; return; }
      J.body.rx = 0.35; J.armL.rx = -1.7 + hash(j) * 0.5; J.armR.rx = -1.7 + hash(j + 1) * 0.5; J.head.rz = (hash(j + 2) - 0.5) * 0.7; J.root.x = (hash(j + 4) - 0.5) * 2; J.head.s = 1.1;
      if (w) { J.body.rx = -0.2 * w; J.armL.rx = J.armR.rx = -2.8 * w; J.armL.rz = 0.7 * w; J.armR.rz = -0.7 * w; J.head.s = 1 + 0.45 * w; J.head.x = (hash(j * 3) - 0.5) * 2 * w; }
      if (r) { J.body.rx = 0.7 * r; J.armL.rx = J.armR.rx = -1.4; J.armL.rz = -0.6; J.armR.rz = 0.6; J.head.s = 1.4; }
    },
  },

  // A kitchen range with feet. Comes at you backwards; turns round when it has something for you.
  stoker: {
    fps: 10, tilt: 0.36,
    parts(A) {
      const L = '8c88a8', B = '5c5878', D = '3c3858', K = '201c38';
      const b = box(15, 14, 13, (x, y, z) => { const X = Math.abs(x - 7); if (X > (y === 0 || y === 13 ? 5 : 7) || (z === 0 && X > 5)) return 0; if (z === 12 && X < 5 && y > 2 && y < 9) return y === 8 || X === 4 || y === 3 ? L : (x & 1) ? K : y < 5 ? YEL : ORG; return y === 13 ? L : y === 10 ? 'c89848' : x < 4 ? L : x > 11 ? K : x < 6 ? B : D; }); A.definePart('st.body', b, { pivot: [7.5, 0, 6] });
      A.definePart('st.pipe', box(9, 15, 7, (x, y, z) => { const X = Math.abs(x - 4), Z = Math.abs(z - 3), w = y > 11 ? 3 : y === 6 ? 3 : 2; if (X > w || Z > w) return 0; if (y === 14) return X < 2 && Z < 2 ? ORG : D; if (y > 8 && y < 11 && Z === 2 && z > 3 && X === 1) return YEL; return x < 4 ? L : x > 5 ? K : B; }), { pivot: [4.5, 0, 3] });
      A.definePart('st.arm', box(4, 13, 6, (x, y, z) => (y < 4 ? (x === 0 || x === 3 ? (z > 1 && z < 5 ? 'c89848' : 0) : 0) : x > 0 && x < 3 && z > 1 && z < 4 ? (y === 8 ? L : B) : 0)), { pivot: [2, 12, 3] });
      A.definePart('st.legs', box(13, 5, 9, (x, y, z) => ((x < 3 || x > 9) && (z < 3 || z > 5) ? (y === 0 ? L : K) : 0)), { pivot: [6.5, 5, 4.5] });
      return { legs: 'st.legs', body: 'st.body', pipe: 'st.pipe', armL: 'st.arm', armR: 'st.arm' };
    },
    slots: { legs: { at: [0, 5, 0] }, body: { at: [0, 4.5, 0] }, pipe: { at: [2, 12, -1], parent: 'body' }, armL: { at: [8.5, 10, 1], parent: 'body' }, armR: { at: [-8.5, 10, 1], parent: 'body' } },
    animate(J, s) {
      const t = s.time * 8 + s.seed * 9, go = clamp(s.speed / 2.5, 0, 1), { w, r } = phase(s);
      J.root.y += Math.abs(S(t)) * 2 * go; J.body.rz = S(t) * 0.12 * go; J.legs.ry = S(t) * 0.3 * go; J.pipe.rz = -S(t - 1.2) * 0.22; J.pipe.s = 1 + 0.05 * S(s.time * 5); J.armL.rx = -0.5 + S(t - 1) * 0.3 * go; J.armR.rx = -0.5 - S(t - 1) * 0.3 * go;
      if (w) { J.body.rx = -0.4 * w; J.armR.rx = -0.5 - 2.4 * w; J.armL.rx = -0.5 - 1 * w; J.pipe.s = 1 + 0.3 * w; J.pipe.rx = -0.3 * w; J.body.s = 1 + 0.08 * S(s.time * 30) * w; }
      if (r) { J.body.rx = 0.4 * r; J.armR.rx = -0.8 + 1 * r; J.pipe.s = 1 - 0.25 * r; }
    },
  },

  // Measures the street one square at a time.
  floorplan: {
    fps: 20, tilt: 0.2,
    parts(A) {
      const L = '9cc8ff', B = '3c6cd0', D = '2848a0', K = '182c70', W = 'e4f0ff';
      const c = box(17, 17, 17, (x, y, z) => { const e = (v) => v === 0 || v === 16, n = e(x) + e(y) + e(z); if (n >= 2) return W; if (z === 16) return x === 8 && y > 8 || y === 8 && x < 9 || (x > 10 && y === 5) ? L : B; if (y === 16) return z === 6 && x < 11 || x === 11 && z > 3 ? L : '5c8ce8'; return (y + z) % 8 === 0 ? D : x === 0 ? D : K; });
      for (const [x, y] of [[6, 9], [7, 9], [8, 9], [9, 9], [10, 9], [5, 8], [11, 8], [6, 7], [7, 7], [8, 7], [9, 7], [10, 7], [6, 8], [10, 8], [7, 8], [9, 8]]) c.set(x, y, 16, '0c1840'); c.set(7, 8, 16, WHITE).set(8, 8, 16, RED).set(9, 8, 16, WHITE); A.definePart('fl.cube', c, { pivot: [8.5, 8.5, 8.5] });
      A.definePart('fl.bit', box(5, 5, 5, (x, y, z) => ((x === 0 || x === 4) + (y === 0 || y === 4) + (z === 0 || z === 4) >= 2 ? W : B)), { pivot: [2.5, 2.5, 2.5] });
      return { cube: 'fl.cube', a: 'fl.bit', b: 'fl.bit', c: 'fl.bit', d: 'fl.bit' };
    },
    slots: { cube: { at: [0, 13, 0] }, a: { at: [0, 13, 0] }, b: { at: [0, 13, 0] }, c: { at: [0, 13, 0] }, d: { at: [0, 13, 0] } },
    animate(J, s) {
      const { w, r } = phase(s), step = Math.floor(s.time * 2.4 + s.seed * 4), m = clamp(s.speed / 8, 0, 1), far = 13 + 9 * w - 4 * r;
      J.cube.s = 1 + 0.22 * m + (w ? 0.16 * S(s.time * 26) * w : 0) + 0.3 * r; J.cube.y = 2 * m - 5 * r; J.cube.ry = w > 0.05 ? Math.floor(w * 4) * 0.785 : 0;
      ['a', 'b', 'c', 'd'].forEach((k, i) => { const q = (i + step) % 4; J[k].x = [far, 0, -far, 0][q]; J[k].z = [0, far, 0, -far][q]; J[k].y = (i * 5 + step * 3) % 11 - 6 - (w ? 4 * w : 0); J[k].s = 1 + 0.5 * w; });
    },
  },

  // Mini-boss. Brings his own weather and a clipboard.
  bailiff: {
    fps: 16, tilt: 0.3,
    parts(A) {
      const U = { unit: 1.55 / 16 }, L = '7c6c98', B = '4c4070', D = '32284e', K = '1c1630', G = 'f0c058', P = 'f0e4cc';
      A.definePart('ba.body', box(25, 24, 15, (x, y, z) => { const X = Math.abs(x - 12), w = y < 8 ? 9 : y < 14 ? 9 : 12; if (X > w || (y > 21 && X > 9) || (y === 0 && x % 4 === 1) || (z === 0 && X > w - 2)) return 0; if (z === 14) { const c = Math.abs(y - 10 - X * 0.8); if (c < 1 && X < 10) return (x & 1) ? G : 'c08838'; if (X < 3 && y > 15) return X === 0 ? 'b03040' : P; if (X === 1 && y % 4 === 2 && y < 12) return G; if (X === 0) return K; } return y > 21 ? L : x < 6 ? L : x < 11 ? B : x > 19 || z < 3 ? K : D; }), { pivot: [12.5, 0, 7], ...U });
      const h = box(19, 17, 15, (x, y, z) => { const X = Math.abs(x - 9), Z = Math.abs(z - 7); if (y < 9) return X > 5 || Z > 5 ? 0 : z === 12 && y > 0 && y < 8 && X < 5 ? (y % 2 ? P : 'd0c0b0') : x < 7 ? P : 'b8a0a0'; if (y < 11) return X > 8 || Z > 7 ? 0 : y === 10 ? B : K; const k = (y - 11) * 0.5; return X > 6 - k || Z > 5 - k ? 0 : y === 11 ? 'b03040' : x < 7 ? D : K; });
      for (const x of [6, 7, 11, 12]) { h.set(x, 5, 12, RED); h.set(x, 6, 12, RED); h.set(x, 4, 12, x === 7 || x === 11 ? RED : 'b03040'); } for (let x = 6; x < 13; x++) h.set(x, 2, 12, x & 1 ? 'b03040' : K); A.definePart('ba.head', h, { pivot: [9.5, 0, 7], ...U });
      A.definePart('ba.arm', box(9, 24, 9, (x, y, z) => { const X = Math.abs(x - 4), Z = Math.abs(z - 4), w = y < 7 ? 4 : 3; if (X > w || Z > w) return 0; return y < 7 ? (y === 6 ? G : x < 3 ? P : 'b8a0a0') : x < 3 ? L : x < 5 ? B : D; }), { pivot: [4.5, 22, 4], ...U });
      A.definePart('ba.keys', box(13, 14, 3, (x, y, z) => { const d = Math.hypot(x - 6, y - 9); if (d > 2.8 && d < 4.6) return z === 1 ? G : 0; if (y < 6 && z === 1 && (x === 3 || x === 6 || x === 9)) return 'fff0b0'; if ((y === 0 || y === 2) && z === 1 && (x === 4 || x === 7 || x === 10)) return G; return 0; }), { pivot: [6.5, 12, 1], ...U });
      A.definePart('ba.leg', box(7, 10, 8, (x, y) => (y < 3 ? K : x < 2 ? B : D)), { pivot: [3.5, 10, 3.5], ...U });
      return { legL: 'ba.leg', legR: 'ba.leg', body: 'ba.body', head: 'ba.head', armL: 'ba.arm', armR: 'ba.arm', keys: 'ba.keys' };
    },
    slots: { legL: { at: [8, 15, 0] }, legR: { at: [-8, 15, 0] }, body: { at: [0, 13, 0] }, head: { at: [0, 36, 3], parent: 'body' }, armL: { at: [23, 31, 1], parent: 'body' }, armR: { at: [-23, 31, 1], parent: 'body' }, keys: { at: [0, -32, 3], parent: 'armL' } },
    animate(J, s) {
      const t = s.time * 4.4, go = clamp(s.speed / 2.6, 0, 1), j = Math.floor(s.time * 8), k = s.k;
      J.root.y += Math.abs(S(t)) * 3 * go; J.body.rz = S(t) * 0.06 * go; J.body.rx = 0.12; J.legL.rx = S(t) * 0.6 * go; J.legR.rx = -S(t) * 0.6 * go; J.armL.rx = -S(t - 0.8) * 0.5 * go - 0.1; J.armR.rx = S(t - 0.8) * 0.5 * go - 0.1; J.armL.rz = 0.12; J.armR.rz = -0.12; J.keys.rz = S(s.time * 7) * 0.4; J.head.rz = hash(j) > 0.85 ? 0.5 : 0; J.head.ry = S(s.time) * 0.15;
      if (s.act === 'intro') { J.armL.rx = -2.2 * S(Math.min(1, k * 2) * 1.57); J.armL.rz = 0.4; J.keys.rz = S(s.time * 22) * 0.6; }
      if (s.move === 'maul') { const q = (s.mt % 0.75) / 0.75, up = q < 0.82 ? ease(q / 0.82) : 1 - (q - 0.82) / 0.18 * 1.7, a = s.swing === 1 ? 'armR' : 'armL'; J[a].rx = -2.9 * up; if (s.swing === 2) J.armR.rx = -2.9 * up; J.body.rx = 0.12 - 0.35 * up; }
      if (s.move === 'rush') { const c = s.mt < 0.85; J.body.rx = c ? -0.2 : 0.8; J.armL.rx = J.armR.rx = c ? 0.7 : 1.3; J.root.x += c ? (hash(Math.floor(s.time * 24)) - 0.5) * 4 * s.mt : 0; }
      if (s.move === 'chain') { J.armL.rx = -1.2 - (s.mt < 0.8 ? 1.6 * ease(s.mt / 0.8) : 0); J.armL.rz = 0.3; J.body.ry = s.mt < 0.8 ? 0.5 * s.mt : -0.4; }
      if (s.move === 'notice') { J.armR.rx = J.armL.rx = -2.7; J.body.rx = -0.2; }
      if (s.act === 'stagger' || s.act === 'dying') { J.body.rx = -0.3 + 0.1 * S(s.time * 30); J.armL.rz = 1; J.armR.rz = -1; J.head.rz = S(s.time * 18) * 0.6; }
    },
  },
};
Object.assign(BODIES, bestiaryBodies(BODIES));
