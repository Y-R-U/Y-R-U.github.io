// A mute swan at its real size: paddles, preens, hisses at whoever comes too near, and is cross in the reeds. One skinned mesh. It never leaves the water and is never hurt.
import * as THREE from 'three';
import { Bones, wrap } from '../mobs/rig.js';
import { Flesh, bead, coat } from './flesh.js';
import { bendNeck, mixNeck } from '../mobs/swan/neck.js';
const { sin, cos, PI, hypot, max, min, abs, exp, atan2, sqrt } = Math, NS = 6, L = 0.105, N0 = [0, 0.20, 0.30];
export const BONES = [['body', -1, [0, 0, 0]], ...Array.from({ length: NS }, (_, i) => ['n' + i, i, [0, N0[1] + L * i, N0[2]]]), ['head', NS, [0, N0[1] + L * NS, N0[2]]], ['wingL', 0, [0.10, 0.17, 0.16]], ['wingR', 0, [-0.10, 0.17, 0.16]], ['tail', 0, [0, 0.12, -0.36]]];
const top = N0[1] + L * NS, WHITE = [0.80, 0.79, 0.74];
// a feather: a narrow leaf lying along d
function vane(p, d, up, l, w) { const D = new THREE.Vector3(...d).normalize(), X = new THREE.Vector3(...up).cross(D).normalize(), Q = D.clone().cross(X), P = [], N = [], I = []; for (let i = 0; i <= 3; i++) { const t = i / 3, k = w * [0.55, 1, 0.85, 0.15][i] / 2; for (const s of [-1, 0, 1]) { P.push(...[0, 1, 2].map(j => p[j] + D.getComponent(j) * l * t + X.getComponent(j) * s * k + Q.getComponent(j) * ((s ? -0.10 * w : 0) - 0.10 * l * t * t))); N.push(...[0, 1, 2].map(j => Q.getComponent(j) + X.getComponent(j) * s * 0.35)); } if (i < 3) { const o = i * 3; for (const c of [0, 1]) I.push(o + c, o + c + 3, o + c + 1, o + c + 1, o + c + 3, o + c + 4); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; }
let geo = null, coatOf = null;
function grow() {
  if (geo) return geo; const F = new Flesh(BONES);
  F.ell([0, 0.075, -0.02], [0.185, 0.165, 0.40], 'body', 0.10, 0.06).ell([0, 0.115, 0.24], [0.125, 0.135, 0.155], 'body', 0.10).cap([0, 0.12, -0.34], [0, 0.20, -0.52], 0.085, 0.022, 'tail', 0.08);
  for (let i = 0; i < NS; i++) { const r = q => 0.052 - 0.020 * min(1, q / (NS - 1.2)) + 0.030 * max(0, 1 - q); F.cap([0, N0[1] + L * i, N0[2]], [0, N0[1] + L * (i + 1), N0[2]], r(i), r(i + 1), 'n' + i, 0.03); }
  F.ell([0, top + 0.022, N0[2] + 0.022], [0.034, 0.038, 0.054], 'head', 0.025);
  F.both((s, S) => F.ell([s * 0.120, 0.170, -0.02], [0.075, 0.105, 0.265], 'wing' + S, 0.05, 0.10).ell([s * 0.085, 0.215, -0.20], [0.060, 0.070, 0.190], 'wing' + S, 0.05, 0.16));
  const colour = (x, y, z) => { const row = 0.90 + 0.10 * sin(z * 62 + abs(x) * 26 + 2 * sin(y * 40)), low = y < 0.02 && z < N0[2] ? 0.72 : 1, stain = y > 0.42 ? 0.92 - 0.10 * (y - 0.42) : 1; return [WHITE[0] * row * low * stain, WHITE[1] * row * low * stain, WHITE[2] * row * low * (0.96 - 0.25 * max(0, y - 0.55))]; };
  return geo = F.build({ lo: [-0.25, -0.12, -0.58], hi: [0.25, top + 0.10, 0.48], cell: 0.030, colour, tufts: 0, fur: () => 0, small: () => { const l = [], hz = N0[2] + 0.06, hy = top + 0.018, C = [0.72, 0.26, 0.035], D = [0.014, 0.013, 0.013];
    const bill = new THREE.CylinderGeometry(0.012, 0.021, 0.085, 8); bill.scale(1.15, 1, 0.72); bill.rotateX(PI / 2 + 0.16); bill.translate(0, hy - 0.010, hz + 0.045); l.push({ geo: bill, bone: 'head', colour: C }); l.push({ geo: bead([0, hy - 0.018, hz + 0.088], [0.012, 0.007, 0.010], 7, 5), bone: 'head', colour: D }); l.push({ geo: bead([0, hy + 0.012, hz + 0.004], [0.011, 0.013, 0.014], 7, 5), bone: 'head', colour: D });
    for (const s of [-1, 1]) { l.push({ geo: bead([s * 0.020, hy + 0.001, hz - 0.008], [0.013, 0.010, 0.020], 7, 5), bone: 'head', colour: D }); l.push({ geo: bead([s * 0.0305, hy + 0.012, hz - 0.030], 0.0062, 6, 5), bone: 'head', colour: [0.006, 0.006, 0.006] });
      const w = s > 0 ? 'wingL' : 'wingR'; for (let i = 0; i < 9; i++) { const t = i / 8; l.push({ geo: vane([s * (0.150 - 0.075 * t), 0.255 - 0.012 * i + 0.075 * t, 0.02 - 0.27 * t], [s * (0.04 - 0.10 * t), 0.16 + 0.16 * t, -1], [s * 0.55, 1, 0.1], 0.30 - 0.05 * t, 0.085), bone: w, colour: WHITE.map(v => v * (0.98 - 0.05 * (i % 2))) }); } for (let i = 0; i < 6; i++) l.push({ geo: vane([s * (0.178 - 0.006 * i), 0.215 - 0.030 * i, 0.10 - 0.035 * i], [s * 0.02, 0.10, -1], [s, 0.45, 0], 0.30, 0.075), bone: w, colour: WHITE.map(v => v * (0.93 - 0.04 * (i % 2))) }); }
    for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.24; l.push({ geo: vane([0.02 * (i - 2), 0.185, -0.42], [sin(a), 0.42, -cos(a)], [0, 1, 0.3], 0.20, 0.06), bone: 'tail', colour: WHITE }); } return l; } });
}
const REST = [0.80, 0.42, -0.12, -0.36, -0.22, 0.30], LOOK = [0.30, 0.10, -0.04, -0.06, 0.02, 0.10], HISS = [1.10, 0.72, -0.35, -0.62, 0.35, 1.45], PREEN = [0.2, -0.7, -1.7, -2.6, -3.0, -3.3], UNDER = [1.5, 2.0, 2.3, 2.5, 2.5, 2.5];
const DOWN = { rest: 0.18, look: 0.02, hiss: 0.34, preen: -2.9, under: 2.7 }, POSE = { rest: REST, look: LOOK, hiss: HISS, preen: PREEN, under: UNDER };
// water: y of the surface.   free(x, z): may it swim there.   path(k): where it stays, 0 far .. 1 near.   ripple(x, z, strength)
export function createSwan({ water, free, path, ripple = () => {}, sound = () => {}, k = 0 }) {
  const b = new Bones({ bones: BONES }), n = b.name, ids = Array.from({ length: NS }, (_, i) => n['n' + i]), mesh = new THREE.SkinnedMesh(grow(), coatOf ||= coat({ rough: 0.72 })), object = new THREE.Group(); mesh.geometry.attributes.fur.array.fill(0); mesh.bindMode = 'detached'; mesh.bind(b.skeleton, new THREE.Matrix4()); mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.45, 0), 1.0); mesh.userData.noMerge = true; object.name = 'swan'; object.userData.dynamic = true; object.add(mesh);
  let [x, z] = path(k), home = [x, z], to = [x, z], yaw = 2.2, sp = 0, t = 0, act = 'swim', until = 4, wake = 0, up = 0, reeds = 0, hissed = 0, spin = 0, roll = 0; const a = [...REST]; let down = DOWN.rest, turn = 0;
  const near = r => { for (let i = 0; i < 20; i++) { const q = Math.random() * 6.28, d = r * sqrt(Math.random()), p = [home[0] + cos(q) * d, home[1] + sin(q) * d]; if (free(...p)) return p; } return home; };
  return { object, mesh, kind: 'swan', get pos() { return { x, z }; }, get state() { return act; }, get k() { return k; },
    // somewhere else, while nobody looks
    spot(v) { k = v; home = path(v); [x, z] = home; to = near(1.2); reeds = 0; act = 'swim'; until = 3; },
    // among the reeds, whole and cross
    cross(p) { home = p; [x, z] = p; to = p; reeds = 1; act = 'hiss'; until = 7; sp = 0; hissed = 0; },
    update(dt, hero) {
      t += dt; until -= dt; const d = hero ? hypot(hero.x - x, hero.z - z) : 99, bother = hero && d < 6.2 || reeds && d < 8 && act === 'hiss';
      if (bother && act !== 'hiss' && !(hissed > 0)) { act = 'hiss'; until = 3.4; } hissed -= dt;
      if (until < 0) { if (act === 'hiss') { hissed = reeds ? 3 : 5; act = 'swim'; until = 4; } else { const q = Math.random(); act = q < 0.42 ? 'swim' : q < 0.62 ? 'look' : q < 0.86 || reeds ? 'preen' : 'under'; until = { swim: 6 + 6 * Math.random(), look: 3, preen: 5 + 3 * Math.random(), under: 3.2 }[act]; if (act === 'swim') to = near(reeds ? 0.35 : 2.0); } }
      if (act === 'hiss' && until > 3.2 && !(hissed > 99)) { hissed = 100; sound('swan_hiss', { x, z }); } if (act === 'hiss' && hissed > 99 && until < 2.5) hissed = 1;
      const go = act === 'swim' && hypot(to[0] - x, to[1] - z) > 0.3, want = act === 'hiss' && hero ? atan2(hero.x - x, hero.z - z) : go ? atan2(to[0] - x, to[1] - z) : yaw, w = wrap(want - yaw); spin += (max(-0.9, min(0.9, w * 1.6)) - spin) * (1 - exp(-dt * 2)); yaw += spin * dt;
      // each push of the feet can be seen in the body
      const push = 0.72 + 0.28 * sin(t * 4.2); sp += ((go ? 0.34 * max(0.2, cos(w)) : act === 'hiss' && d > 2.6 && !reeds ? 0.20 : 0) * push - sp) * (1 - exp(-dt * 1.6)); const nx = x + sin(yaw) * sp * dt, nz = z + cos(yaw) * sp * dt; if (free(nx, nz)) { x = nx; z = nz; } else if (go) to = near(1.2);
      if ((wake -= dt) < 0 && (sp > 0.08 || act === 'under')) { wake = act === 'under' ? 0.8 : 1.5; ripple(x + sin(yaw) * 0.3, z + cos(yaw) * 0.3, 0.6); }
      const e = 1 - exp(-dt * (act === 'hiss' ? 5 : 2.2)), hiss = act === 'hiss' ? 1 : 0; mixNeck(a, a, POSE[act === 'swim' ? 'rest' : act], e); down += (DOWN[act === 'swim' ? 'rest' : act] - down) * e; up += (hiss - up) * (1 - exp(-dt * 3.5)); const side = act === 'preen' ? 0.95 + 0.12 * sin(t * 5) : act === 'look' ? 0.9 * sin(t * 0.8) : 0.16 * sin(t * 0.5) * (1 - hiss); turn += (side - turn) * e; roll += ((act === 'preen' ? 0.55 : 0) - roll) * e;
      b.reset(); const bob = 0.008 * sin(t * 1.3) + 0.006 * sin(t * 4.2) * min(1, sp * 4); b.move(n.body, 0, bob - 0.012, 0); b.turn(n.body, 0.018 * sin(t * 1.1) - 0.05 * up + (act === 'under' ? 0.10 : 0), 0, 0.02 * sin(t * 0.9) + 0.05 * roll);
      const nod = 0.05 * sin(t * 4.2) * min(1, sp * 4), nib = act === 'preen' ? 0.06 * sin(t * 13) : hiss ? 0.03 * sin(t * 9) : 0; for (let i = 0; i < NS; i++) A[i] = a[i] + nod * (i % 2 ? -1 : 1) + nib * i / NS; bendNeck(b, ids, n.head, A, down + nib, turn, roll);
      // wings lifted like sails over the back
      for (const s of [1, -1]) b.turn(s > 0 ? n.wingL : n.wingR, 0.62 * up + 0.012 * sin(t * 1.3), s * -0.10 * up, s * (-0.60 * up + 0.03 * sin(t * 7) * up)); b.turn(n.tail, 0.25 * up, 0.25 * max(0, sin(t * 0.7) - 0.85) * 6 * sin(t * 16), 0);
      b.solve(); b.write(); object.position.set(x, water, z); object.rotation.y = yaw;
    }, dispose() { b.skeleton.dispose(); } };
}
const A = new Array(NS).fill(0); void abs;
