// A small skeleton: every bone rests unturned, so its pose is one turn (and a nudge) relative to its parent. Legs are solved afterwards from where the feet stand.
import * as THREE from 'three';
const { sin, cos, sqrt, hypot, max, min, acos } = Math;

export class Bones {
  constructor(body) {
    const B = body.bones, n = B.length; this.n = n; this.name = {}; B.forEach((b, i) => { this.name[b[0]] = i; });
    this.par = B.map(b => b[1]); this.rest = new Float32Array(n * 3); B.forEach((b, i) => this.rest.set(b[2], i * 3));
    this.q = new Float32Array(n * 4); this.t = new Float32Array(n * 3); this.s = new Float32Array(n).fill(1); this.Q = new Float32Array(n * 4); this.P = new Float32Array(n * 3);
    const stubs = B.map(() => ({ matrixWorld: new THREE.Matrix4() })), inv = B.map(b => new THREE.Matrix4().makeTranslation(-b[2][0], -b[2][1], -b[2][2])); this.skeleton = new THREE.Skeleton(stubs, inv); this.reset();
  }
  reset() { this.q.fill(0); this.t.fill(0); this.s.fill(1); for (let i = 3; i < this.q.length; i += 4) this.q[i] = 1; }
  // order: pitch first, then yaw, then roll on top (YXZ)
  turn(i, x, y = 0, z = 0) { const a = sin(x / 2), b = cos(x / 2), c = sin(y / 2), d = cos(y / 2), e = sin(z / 2), f = cos(z / 2), o = i * 4, q = this.q; q[o] = a * d * f + b * c * e; q[o + 1] = b * c * f - a * d * e; q[o + 2] = b * d * e - a * c * f; q[o + 3] = b * d * f + a * c * e; }
  move(i, x, y, z) { this.t[i * 3] = x; this.t[i * 3 + 1] = y; this.t[i * 3 + 2] = z; }
  solve() {
    const { par, rest: R, q, t, Q, P } = this;
    for (let i = 0; i < this.n; i++) {
      const p = par[i], o = i * 4, v = i * 3; if (p < 0) { for (let k = 0; k < 4; k++) Q[o + k] = q[o + k]; for (let k = 0; k < 3; k++) P[v + k] = R[v + k] + t[v + k]; continue; }
      const u = p * 4, w = p * 3; mul(Q, u, q, o, Q, o); rot(Q, u, R[v] - R[w] + t[v], R[v + 1] - R[w + 1] + t[v + 1], R[v + 2] - R[w + 2] + t[v + 2]); P[v] = P[w] + V[0]; P[v + 1] = P[w + 1] + V[1]; P[v + 2] = P[w + 2] + V[2];
    }
  }
  // Bends bones a and b so that c (their child) arrives at x, y, z; pole = the way the middle joint points. Returns how far it fell short.
  reach(a, b, c, x, y, z, pole, restPole) {
    const R = this.rest, P = this.P, Q = this.Q, A = a * 3, B = b * 3, C = c * 3, l1 = hypot(R[B] - R[A], R[B + 1] - R[A + 1], R[B + 2] - R[A + 2]), l2 = hypot(R[C] - R[B], R[C + 1] - R[B + 1], R[C + 2] - R[B + 2]);
    let dx = x - P[A], dy = y - P[A + 1], dz = z - P[A + 2], d = hypot(dx, dy, dz) || 1e-6; const L = max(Math.abs(l1 - l2) + 0.002, min(l1 + l2 - 0.0015, d)); dx /= d; dy /= d; dz /= d;
    let k = pole[0] * dx + pole[1] * dy + pole[2] * dz, px = pole[0] - k * dx, py = pole[1] - k * dy, pz = pole[2] - k * dz, l = hypot(px, py, pz) || 1; px /= l; py /= l; pz /= l;
    const ca = max(-1, min(1, (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L))), sa = sqrt(1 - ca * ca), ux = dx * ca + px * sa, uy = dy * ca + py * sa, uz = dz * ca + pz * sa, bx = P[A] + ux * l1, by = P[A + 1] + uy * l1, bz = P[A + 2] + uz * l1, ex = P[A] + dx * L, ey = P[A + 1] + dy * L, ez = P[A + 2] + dz * L;
    frame(ux, uy, uz, px, py, pz, F1); frame((R[B] - R[A]) / l1, (R[B + 1] - R[A + 1]) / l1, (R[B + 2] - R[A + 2]) / l1, ...restPole, F2); conjMul(F1, F2, Q, a * 4);
    frame((ex - bx) / l2, (ey - by) / l2, (ez - bz) / l2, px, py, pz, F1); frame((R[C] - R[B]) / l2, (R[C + 1] - R[B + 1]) / l2, (R[C + 2] - R[B + 2]) / l2, ...restPole, F2); conjMul(F1, F2, Q, b * 4);
    P[B] = bx; P[B + 1] = by; P[B + 2] = bz; P[C] = ex; P[C + 1] = ey; P[C + 2] = ez; return d - L;
  }
  // a limb end with a turn of its own: yaw, pitch, roll in the creature's space
  aim(i, x, y, z) { const o = i * 4, t = this.q.slice(o, o + 4); this.turn(i, x, y, z); this.Q.set(this.q.subarray(o, o + 4), o); this.q.set(t, o); }
  follow(i, p, x = 0, y = 0, z = 0) { this.turn(i, x, y, z); mul(this.Q, p * 4, this.q, i * 4, this.Q, i * 4); }
  // children of a solved limb
  carry(i) { const p = this.par[i], v = i * 3, w = p * 3, R = this.rest, P = this.P; mul(this.Q, p * 4, this.q, i * 4, this.Q, i * 4); rot(this.Q, p * 4, R[v] - R[w] + this.t[v], R[v + 1] - R[w + 1] + this.t[v + 1], R[v + 2] - R[w + 2] + this.t[v + 2]); P[v] = P[w] + V[0]; P[v + 1] = P[w + 1] + V[1]; P[v + 2] = P[w + 2] + V[2]; }
  write() {
    const { Q, P, s } = this, L = this.skeleton.bones;
    for (let i = 0; i < this.n; i++) { const o = i * 4, x = Q[o], y = Q[o + 1], z = Q[o + 2], w = Q[o + 3], k = s[i], e = L[i].matrixWorld.elements, v = i * 3; e[0] = (1 - 2 * (y * y + z * z)) * k; e[1] = 2 * (x * y + w * z) * k; e[2] = 2 * (x * z - w * y) * k; e[4] = 2 * (x * y - w * z) * k; e[5] = (1 - 2 * (x * x + z * z)) * k; e[6] = 2 * (y * z + w * x) * k; e[8] = 2 * (x * z + w * y) * k; e[9] = 2 * (y * z - w * x) * k; e[10] = (1 - 2 * (x * x + y * y)) * k; e[12] = P[v]; e[13] = P[v + 1]; e[14] = P[v + 2]; }
  }
  // where a point given in rest space is now
  point(i, p, out) { const v = i * 3, R = this.rest; rot(this.Q, i * 4, p[0] - R[v], p[1] - R[v + 1], p[2] - R[v + 2]); return out.set(this.P[v] + V[0], this.P[v + 1] + V[1], this.P[v + 2] + V[2]); }
}
const V = [0, 0, 0], F1 = new Float32Array(4), F2 = new Float32Array(4);
function mul(A, a, B, b, O, o) { const ax = A[a], ay = A[a + 1], az = A[a + 2], aw = A[a + 3], bx = B[b], by = B[b + 1], bz = B[b + 2], bw = B[b + 3]; O[o] = aw * bx + ax * bw + ay * bz - az * by; O[o + 1] = aw * by - ax * bz + ay * bw + az * bx; O[o + 2] = aw * bz + ax * by - ay * bx + az * bw; O[o + 3] = aw * bw - ax * bx - ay * by - az * bz; }
function rot(Q, o, x, y, z) { const a = Q[o], b = Q[o + 1], c = Q[o + 2], w = Q[o + 3], tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x); V[0] = x + w * tx + b * tz - c * ty; V[1] = y + w * ty + c * tx - a * tz; V[2] = z + w * tz + a * ty - b * tx; }
// turn that brings x to d and y towards p
function frame(dx, dy, dz, px, py, pz, o) {
  const k = px * dx + py * dy + pz * dz; px -= k * dx; py -= k * dy; pz -= k * dz; const l = hypot(px, py, pz) || 1; px /= l; py /= l; pz /= l; const zx = dy * pz - dz * py, zy = dz * px - dx * pz, zz = dx * py - dy * px, t = dx + py + zz;
  if (t > 0) { const s = sqrt(t + 1) * 2; o[3] = s / 4; o[0] = (pz - zy) / s; o[1] = (zx - dz) / s; o[2] = (dy - px) / s; } else if (dx > py && dx > zz) { const s = sqrt(1 + dx - py - zz) * 2; o[3] = (pz - zy) / s; o[0] = s / 4; o[1] = (px + dy) / s; o[2] = (zx + dz) / s; } else if (py > zz) { const s = sqrt(1 + py - dx - zz) * 2; o[3] = (zx - dz) / s; o[0] = (px + dy) / s; o[1] = s / 4; o[2] = (zy + pz) / s; } else { const s = sqrt(1 + zz - dx - py) * 2; o[3] = (dy - px) / s; o[0] = (zx + dz) / s; o[1] = (zy + pz) / s; o[2] = s / 4; }
}
function conjMul(A, B, O, o) { const c = [-B[0], -B[1], -B[2], B[3]]; mul(A, 0, c, 0, O, o); }
void acos;

// Feet that stay where they are put. legs: [{ hip, knee, foot, toe: metres from the ankle to the ball of the foot, pole, restPole }]
export class Feet {
  constructor(bones, legs) { this.b = bones; this.legs = legs.map(l => ({ ...l, home: [...bones.rest.subarray(l.foot * 3, l.foot * 3 + 3)], x: 0, z: 0, y: 0, from: [0, 0], to: [0, 0], u: 1, swing: false, roll: 0, set: false, free: 0, hand: [0, 0, 0], yaw: 0 })); this.phase = 0; }
  place(root) { for (const l of this.legs) { const w = this.world(root, l.home[0], l.home[2]); l.x = w[0]; l.z = w[1]; l.y = 0; l.swing = false; l.roll = 0; l.u = 1; l.set = true; l.yaw = root.yaw; } }
  world(r, x, z) { const s = sin(r.yaw), c = cos(r.yaw), k = r.scale; return [r.x + (x * c + z * s) * k, r.z + (z * c - x * s) * k]; }
  // g: { offsets, duty, stride, lift }. vx, vz: metres a second in the world, spin: radians a second
  update(dt, r, g, vx, vz, spin) {
    const sp = hypot(vx, vz), k = r.scale; const going = sp > 0.08; this.going = going; if (going) this.phase = (this.phase + dt * sp / (g.stride * k)) % 1; const cycle = going ? g.stride * k / sp : 0.5;
    let busy = this.legs.some(l => l.swing); this.landed = 0;
    for (let i = 0; i < this.legs.length; i++) {
      const l = this.legs[i], h = this.world(r, l.home[0], l.home[2]); if (!l.set) { l.x = h[0]; l.z = h[1]; l.set = true; l.yaw = r.yaw; }
      const off = hypot(l.x - h[0], l.z - h[1]), ph = (this.phase + g.offsets[i]) % 1;
      if (going) {
        const inSwing = ph > g.duty; if (inSwing && !l.swing && l.u >= 1 || !inSwing && !l.swing && off > (g.stride * g.duty * 0.5 + 0.22) * k) { l.swing = true; l.u = inSwing ? 0 : 0; l.from[0] = l.x; l.from[1] = l.z; l.fy = l.yaw; }
        if (l.swing) { const T = cycle * (1 - g.duty); l.u = min(1, l.u + dt / max(0.07, T)); const left = (1 - l.u) * T + cycle * g.duty * 0.5; l.to[0] = h[0] + vx * left; l.to[1] = h[1] + vz * left; }
      } else if (!l.swing && l.free < 0.5 && (off > 0.10 * k || Math.abs(wrap(l.yaw - r.yaw)) > 0.45) && !busy) { l.swing = true; busy = true; l.u = 0; l.from[0] = l.x; l.from[1] = l.z; l.fy = l.yaw; }
      if (l.swing) {
        if (!going) { l.u = min(1, l.u + dt / 0.17); const e = this.world({ ...r, yaw: r.yaw + spin * (1 - l.u) * 0.17 }, l.home[0], l.home[2]); l.to[0] = e[0]; l.to[1] = e[1]; }
        const u = l.u, e = u * u * (3 - 2 * u); l.x = l.from[0] + (l.to[0] - l.from[0]) * e; l.z = l.from[1] + (l.to[1] - l.from[1]) * e; l.y = sin(Math.PI * Math.pow(u, 0.8)) * g.lift * (going ? 1 : 0.45) * k; l.yaw = l.fy + wrap(r.yaw - l.fy) * e; l.roll = u < 0.5 ? 0.75 * (1 - u) : -0.35 * sin((u - 0.5) * 2 * Math.PI);
        if (u >= 1) { l.swing = false; l.y = 0; l.roll = 0; this.landed |= 1 << i; }
      } else if (going) { const s = ph / g.duty; l.roll = s > 0.62 && s <= 1 ? (s - 0.62) * 1.7 : 0; } else l.roll *= Math.exp(-dt * 14);
    }
  }
  // after the body has been posed: brings every leg to its foot. lift: the whole creature is this far off the ground
  apply(r, lift = 0) {
    const b = this.b, s = sin(r.yaw), c = cos(r.yaw), k = r.scale, R = b.rest;
    for (const l of this.legs) {
      const dx = l.x - r.x, dz = l.z - r.z; let x = (dx * c - dz * s) / k, z = (dx * s + dz * c) / k, y = l.home[1] + l.y / k, p = l.roll, w = wrap(l.yaw - r.yaw);
      if (lift > 0) { const a = min(1, lift * 4); x += (l.home[0] - x) * a; z += (l.home[2] + (l.air || 0) - z) * a; y += lift * 0.6 * 0; p += 0.7 * a; w *= 1 - a; }
      y += l.toe * sin(p) * 0.9; z += l.toe * (1 - cos(p)) * 0.9;
      if (l.free > 0) { const f = l.free; x += (l.hand[0] - x) * f; y += (l.hand[1] - y) * f; z += (l.hand[2] - z) * f; }
      const short = b.reach(l.hip, l.knee, l.foot, x, y, z, l.free > 0.02 && l.poleHand ? mixPole(l.pole, l.poleHand, l.free) : l.pole, l.restPole); l.short = short;
      if (l.free > 0.5) b.follow(l.foot, l.knee, l.wrist?.[0] || 0, l.wrist?.[1] || 0, l.wrist?.[2] || 0); else b.aim(l.foot, p, w, 0);
      if (l.toes) b.carry(l.toes); void R;
    }
  }
}
const PM = [0, 0, 0], mixPole = (a, b, k) => { for (let i = 0; i < 3; i++) PM[i] = a[i] + (b[i] - a[i]) * k; return PM; };
export const wrap = a => Math.atan2(sin(a), cos(a));
