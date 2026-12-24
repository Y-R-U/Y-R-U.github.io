// Which body moves how. An actor turns "what the brain is doing" into channels, once a frame.
import * as THREE from 'three';
import { Quad, clamp, lerp, ss, restPole } from './quad.js';
import { Feet } from './rig.js';
import { K } from './motes.js';
import * as kingM from './moves_king.js';
import * as mouseM from './moves_mouse.js';
import * as ratM from './moves_rat.js';
import * as thornM from './moves_thorn.js';
import { Upright } from './upright.js';
const NONE = {}, L = new THREE.Vector3();

const poseOf = (M, idles, brain, u, t) => { const a = M.moves[brain.act]; if (brain.act === 'idle') return (idles[brain.sub] || Object.values(idles)[0]).f(u, t, brain); if (!a) return M.moves.move(u, t, brain); return typeof a === 'function' ? a(u, t, brain) : (a[brain.phase] || a.recover)(u, t, brain); };
const paceOf = brain => brain.phase === 'strike' ? 3.2 : brain.act === 'hit' ? 3 : brain.act === 'notice' ? 1.5 : brain.phase === 'wind' ? 1.35 : 1;
// the pupils go to the player, the head only as far as is comfortable
function lookAt(a, brain, m, root) { const p = brain.player; if (!p) return; const u = m.mat.uniforms.mbLook.value, b = a.b, i = a.n.head * 3, dx = p.x - root.x, dz = p.z - root.z, s = Math.sin(root.yaw), c = Math.cos(root.yaw); L.set(dx * c - dz * s, (p.y ?? 1.5), dx * s + dz * c).divideScalar(root.scale); L.x -= b.P[i]; L.y -= b.P[i + 1]; L.z -= b.P[i + 2]; const o = a.n.head * 4; Qh.set(-b.Q[o], -b.Q[o + 1], -b.Q[o + 2], b.Q[o + 3]); L.applyQuaternion(Qh).normalize(); u.x += (clamp(L.x, -0.42, 0.42) - u.x) * 0.25; u.y += (clamp(L.y + 0.05, -0.30, 0.38) - u.y) * 0.25; u.z = 1; }
const Qh = new THREE.Quaternion();

class QuadActor extends Quad {
  constructor(body, def, o, M) { super(body, o); this.def = def; this.M = M; this.idles = M.idles; this.idleT = 0; }
  begin(m) { this.t = m.t; this.tailA.fill(0); this.tailV.fill(0); for (const k in this.c) { this.c[k] = 0; this.v[k] = 0; } this.last = { yaw: null, vx: 0, vz: 0 }; }
  update(dt, root, brain, m) {
    if (this.last.yaw === null) this.last.yaw = root.yaw; const want = poseOf(this.M, this.idles, brain, brain.u, this.t); lookAt(this, brain, m, root);
    if (want.turnAll) root.yaw = brain.yaw + want.turnAll; super.update(dt, root, want, { vx: brain.vx, vz: brain.vz, spin: brain.spin, quick: paceOf(brain) });
  }
}
class Mouse extends QuadActor {
  constructor(body, def) { super(body, def, { heavy: 1.9, trotAt: 1.4, runAt: 2.3, leg: 0.6, toe: 0.2, rearPitch: 1.02, rearDrop: 0.13, rearFwd: -0.02, paw: [0.12, -0.10, 0.24], tailUp: 0.34, pawZ: 0.12 }, mouseM); }
  shadows(m, put) { const r = clamp(this.c.rear); put(0, -0.12 - 0.12 * r, 0.62, 1.12 - 0.42 * r); put(0, -0.28, 0.42, 0.5, 0.6); }
}
class Rat extends QuadActor {
  constructor(body, def) { super(body, def, { heavy: 1.7, trotAt: 1.1, runAt: 2.6, leg: 0.32, toe: 0.13, stride: 0.72, lift: 0.7, rearPitch: 0.95, rearDrop: 0.05, rearFwd: 0.0, paw: [0.09, -0.04, 0.12], pawZ: 0.05, tailUp: 0.42, tailRest: [0, 0, 0, 0, 0, 0.1, 0.12] }, ratM); }
  shadows(m, put) { const r = clamp(this.c.rear); put(0, -0.06 - 0.14 * r, 0.46, 1.06 - 0.45 * r); put(0, 0.0, 0.32, 0.8, 0.7); }
}
class Thorn extends Upright {
  constructor(body, def) { super(body, { spine: ['hips', 'spine', 'chest'], legs: ['thigh', 'shin', 'foot'], arms: ['arm', 'fore', 'hand'], leg: 0.40, toe: 0.12, kneePole: [1, 0, 0.9], elbow: [0.7, 0.75, -0.35], hang: [0.36, -0.36, 0.22], jawOpen: 0.75, runAt: 1.5, stride: 0.8, lift: 0.8, waddle: 0.9 }); this.idles = thornM.idles; this.shed = 0; }
  begin(m) { super.begin(m); this.shed = 0; }
  loose(dt, { c, b, n, W, R, dyaw, bob }) {
    const j = bob * 5, k = 1 - this.shed; b.turn(n.top, this.spring('tx', -c.pitch * 0.5 - R * 0.15 + j, dt, 95, 7), clamp(-dyaw * 0.05, -0.4, 0.4), this.spring('tz', c.bend * 0.25 + c.roll * -0.6, dt, 90, 6)); const p = 1 + c.puff * k; b.s[n.top] = b.s[n.sideL] = b.s[n.sideR] = p;
    for (const s of [1, -1]) b.turn(s > 0 ? n.sideL : n.sideR, 0, this.spring('sy' + s, -dyaw * 0.045 - c.bend * 0.3, dt, 80, 6), s * this.spring('sz' + s, j * 1.4 + c.puff * 0.25, dt, 110, 7));
  }
  update(dt, root, brain, m) {
    const want = poseOf(thornM, this.idles, brain, brain.u, this.t); lookAt(this, brain, m, root); if (want.turnAll) root.yaw = brain.yaw + want.turnAll; const lost = brain.act === 'defeat' || brain.bare ? 1.01 : clamp((1 - (brain.hp ?? 1)) * 0.92); this.shed += (lost - this.shed) * (1 - Math.exp(-dt * (lost > 1 ? 5 : 9))); m.mat.uniforms.mbShed.value = this.shed;
    super.update(dt, root, want, { vx: brain.vx, vz: brain.vz, spin: brain.spin, quick: paceOf(brain) });
  }
  shadows(m, put) { const k = 1 - 0.6 * clamp(this.shed); put(0, 0, 0.45 + 0.5 * k, 0.4 + 0.45 * k, 0.55 + 0.45 * k); put(0.13, 0.02, 0.3, 0.36, 0.6); put(-0.13, 0.02, 0.3, 0.36, 0.6); }
}
const WALK4 = { offsets: [0, 0.5, 0.5, 0], duty: 0.58, stride: 0.95, lift: 0.13 }, RUN4 = { offsets: [0.5, 0.6, 0, 0.1], duty: 0.42, stride: 1.7, lift: 0.17 };
class King extends Upright {
  constructor(body, def) {
    super(body, { spine: ['hips', 'spine', 'chest', 'neck'], legs: ['thigh', 'shin', 'foot'], arms: ['arm', 'fore', 'hand'], leg: 0.34, toe: 0.19, kneePole: [0.6, 0.1, 1], elbow: [0.7, -0.5, -0.6], hang: [0.20, -0.32, 0.08], jawOpen: 0.6, runAt: 1.7, stride: 0.72, lift: 0.8, waddle: 1.5 }); this.idles = kingM.idles; const n = this.n, b = this.b;
    const leg = (m, s) => ({ hip: n['hip' + m + s], knee: n['knee' + m + s], foot: n['paw' + m + s], toe: 0.07, pole: [s === 'L' ? 1 : -1, 0.35, m === 'F' ? 0.8 : -0.8], restPole: restPole(b, n['hip' + m + s], n['knee' + m + s], n['paw' + m + s]), air: 0 });
    this.grill = new Feet(b, [leg('F', 'L'), leg('F', 'R'), leg('B', 'L'), leg('B', 'R')]); this.wreck = null; this.gone = 0;
  }
  begin(m) { super.begin(m); this.wreck = null; this.gone = 0; this.grill.legs.forEach(l => { l.set = false; l.swing = false; l.u = 1; }); this.c.seat = 1; this.b.s.fill(1); m.eyes.length = 4; }
  loose(dt, { c, b, n, W, R, dyaw, bob, root, ph }) {
    const seat = this.seat, G = n.grill, gph = this.grill.phase * 6.2832, sp = this.gsp, W4 = Math.min(1, sp / 0.5), Rg = ss(1.6, 2.4, sp), gb = W4 * (1 - Rg) * 0.022 * Math.sin(gph * 2) + Rg * 0.06 * Math.sin(gph + 2.2), gp = c.gpitch + Rg * 0.09 * Math.sin(gph + 0.8), gr = c.groll + W4 * (1 - Rg) * 0.05 * Math.sin(gph);
    let gx = c.gside, gy = c.gup + gb, gz = c.gback, gyaw = 0; if (this.wreck) { const w = this.wreck, k = root.scale, s = Math.sin(root.yaw), q = Math.cos(root.yaw), dx = (w.x - root.x) / k, dz = (w.z - root.z) / k; gx += dx * q - dz * s; gz += dx * s + dz * q; gyaw = w.yaw - root.yaw; }
    const lid = Math.max(0, this.spring('lid', c.glid, dt, 240, 15) + gb * 1.5); b.move(G, gx, gy, gz); b.turn(G, gp, gyaw, gr); b.turn(n.lid, -lid * 0.95);
    for (const s of [1, -1]) b.turn(s > 0 ? n.wingL : n.wingR, 0, 0, s * this.spring('w' + s, c.wings * 0.55 + gb * 2, dt, 150, 8));
    // seated: up on the lid, thrown about by whatever it does
    if (seat > 0) { const h = n.hips, up = 0.925 + 0.335 * 1 - 0.155, l = lid * 0.35, x = gx, y = up + gy + 0.10 * Math.sin(l) - gp * 0.02, z = gz - 0.02 - l * 0.12 + gy * 0.0; b.t[h * 3] += x * seat; b.t[h * 3 + 1] += y * seat; b.t[h * 3 + 2] += z * seat; const a = c.pitch + gp * 0.8 - l * 0.55 + this.lag(dt); b.turn(h, lerp(b.q[h * 4] * 2, a, seat), c.yaw, c.roll + gr * 0.7 * seat); }
    b.turn(n.hat, this.spring('hat', c.hat * 0.42 + bob * 2 + gb * 1.2 * seat, dt, 170, 8), 0, this.spring('hatz', c.roll * -0.3 + c.bend * 0.1, dt, 150, 7)); b.move(n.hat, 0, -c.hat * 0.085, c.hat * 0.05);
    for (const s of [1, -1]) b.turn(s > 0 ? n.earL : n.earR, 0, 0, s * this.spring('e' + s, -c.hat * 0.35 + bob * 4 - gb * 3 * seat, dt, 160, 9));
    const back = Math.min(1, this.speed / 3), lie = clamp(-c.pitch - 0.5); for (let i = 0; i < 3; i++) b.turn(n['cape' + i], this.spring('c' + i, (i ? 0.05 : 0.02) + back * (i ? 0.30 : 0.28) + Math.max(0, c.lift) * 0.5 + (i ? 0 : seat * 0.12) - c.pitch * (i ? 0 : 0.55) * (1 - lie) + 0.03 * Math.sin(this.t * 2 - i), dt, 60 - i * 12, 6), 0, this.spring('cz' + i, -dyaw * 0.05 + 0.03 * Math.sin(this.t * 1.6 - i), dt, 50, 6));
    for (let i = 0; i < 5; i++) b.turn(n['tail' + i], this.spring('t' + i, seat * (i === 0 ? 0.05 : 0.12) + (i > 2 ? 0.15 : 0) + 0.05 * Math.sin(this.t - i) - (i ? 0 : c.pitch * 0.8), dt, 80, 8), 0.24 * Math.sin(this.t * 1.5 - i * 0.7) * (c.sway || 1) - clamp(dyaw, -6, 6) * 0.06 + (i ? 0 : 0.5 * seat), 0);
    void R; void ph; void W;
  }
  lag() { const v = this.speed - (this.v0 || 0); this.v0 = this.speed; this.lean = (this.lean || 0) * 0.9 - clamp(v * 0.6, -0.12, 0.12); return this.lean; }
  carry() {                                  // boots: dangling while he rides
    const s = this.seat, b = this.b, h = this.n.hips * 3; this.feet.legs.forEach((l, i) => { l.free = s > 0.02 ? clamp(s * 1.4) : 0; const q = i ? -1 : 1, k = 0.03 * Math.sin(this.t * 3 + i * 1.9) + 0.05 * Math.sin(this.grill.phase * 6.28 + i) * Math.min(1, this.speed); l.hand[0] = b.P[h] + q * 0.27; l.hand[1] = b.P[h + 1] - 0.27 + k; l.hand[2] = b.P[h + 2] + 0.30 + k * 0.6; l.wrist = [-0.35 + k * 3, q * 0.25, 0]; });
  }
  update(dt, root, brain, m) {
    if (this.wreck && brain.act === 'arrive') this.begin(m);
    const want = poseOf(kingM, this.idles, brain, brain.u, this.t), two = brain.stage === 2 && brain.act !== 'shift'; if (want.seat === undefined) want.seat = two ? 0 : 1; this.speed = brain.speed / root.scale; lookAt(this, brain, m, root);
    if ((brain.act === 'shift' || two) && !this.wreck) this.wreck = { x: root.x, z: root.z, yaw: root.yaw, t: 0 }; if (this.wreck) { this.wreck.t += dt; want.gsplay = 1; if (two) Object.assign(want, { gup: -0.50, groll: 0.30, glid: 1.5, wings: -0.9, gheat: 0.12 }); this.gone = ss(4.2, 5.2, this.wreck.t); }
    this.seat = clamp(this.c.seat); const w = this.wreck, g = w ? { x: w.x, z: w.z, yaw: w.yaw, scale: root.scale } : root, vx = w ? 0 : brain.vx, vz = w ? 0 : brain.vz; this.gsp = w ? 0 : this.speed; const run = this.gsp > 1.9; this.grill.update(dt, g, run ? RUN4 : WALK4, vx, vz, w ? 0 : brain.spin);
    super.update(dt, root, want, { vx: two ? brain.vx : 0, vz: two ? brain.vz : 0, spin: brain.spin, quick: paceOf(brain) });
    // the grill's own legs, after its body has settled. Broken: they splay
    const L = this.grill.legs, sp = this.c.gsplay; L.forEach((l, i) => { l.lx = l.x; l.lz = l.z; l.ly = l.y; if (sp > 0.01) { const o = this.grill.world(g, l.home[0] * (1 + 0.75 * sp), l.home[2] * (1 + 0.6 * sp)); l.x = o[0]; l.z = o[1]; } else if (i < 2 && this.c.paw > 0.01 && !l.swing) l.y = this.c.paw * (i ? 0 : 1); });
    this.grill.apply(root, 0); L.forEach(l => { l.x = l.lx; l.z = l.lz; l.y = l.ly; });
    const k = 1 - this.gone, b = this.b; if (this.gone > 0) for (const q in this.n) if (/^(grill|lid|wing|hip[FB]|knee|paw)/.test(q)) { const i = this.n[q]; b.s[i] = Math.max(0.001, k); const c = this.n.grill * 3; for (let a = 0; a < 3; a++) { const at = a === 1 ? 0 : b.P[c + a]; b.P[i * 3 + a] = at + (b.P[i * 3 + a] - at) * k; } } else if (b.s[this.n[q]] !== 1) b.s[this.n[q]] = 1;
    b.write(); m.mat.uniforms.mbHeat.value = clamp(this.c.gheat, 0, 1.6); this.heat = this.c.gheat;
  }
  shadows(m, put, motes) { const s = 1 - this.seat, w = this.wreck, k = 1 - this.gone; if (!w) { put(0, 0, 1.35, 1.0); put(0, 0, 0.8, 0.6, 0.7); } else { motes.put(K.shadow, w.x, 0.013, w.z, m.size * 1.7 * k, '#000', 0.6 * k, 1.1, 0.85, 0, w.yaw); } if (s > 0.1) put(0, 0, 0.75, 0.75, s); }
}
void NONE;
export const ACTORS = { mouse: Mouse, rat: Rat, thorn: Thorn, king: King };
