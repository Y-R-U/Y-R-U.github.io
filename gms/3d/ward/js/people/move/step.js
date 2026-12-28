// Feet that stand still. Whoever moves a person (npcs.js, family.js) sets the object's place and turn as before; the body follows a moment later on steps of its own:
// it leans on one leg, lifts the other foot and sets it down where it will be needed. A foot on the floor stays where it is, whatever the object does.
// plan(dt) before the rig, pose(k) after it; k: 1 on the feet, 0 sitting or lying.
import * as THREE from 'three';
import { bend } from './limb.js';
import { exact, note } from './fingers.js';
const V = THREE.Vector3, Q = THREE.Quaternion, { min, max, abs, sin, cos, exp, atan2, hypot, sqrt, sign, PI } = Math, clamp = (x, a, b) => x < a ? a : x > b ? b : x, wrap = a => atan2(sin(a), cos(a)), lerp = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, ease = u => { u = clamp(u, 0, 1); return u * u * u * (10 + u * (6 * u - 15)); }, X = new V(1, 0, 0), Y = new V(0, 1, 0);
const SMALL = 0.436, DONE = 0.56, OUT = 1.62, IN = 1.0, STANCE = 0.62, FOLLOW = 5.2, HIN = 0.70, HOUT = 0.92, AHEAD = 0.35, BESIDE = 0.13;      // 25 degrees: up to there only trunk and head turn | a foot may stay that far off | most between the feet, toes out and in | share of a stride on the floor

export function createSteps(person, { ground = null, side = 1 } = {}) {
  const { rig, object } = person, B = rig.B, body = person.meshes[0].parent, S = body.scale.x, sole = -body.position.y / S, up = (b, v) => { while (b.parent.isBone) { v.add(b.position); b = b.parent; } return v; };
  const leg = ['l', 'r'].map((s, i) => { const g = i ? -1 : 1, f = up(B['foot_' + s], new V()), ball = B['ball_' + s].position; return { g, thigh: B['thigh_' + s], calf: B['calf_' + s], foot: B['foot_' + s], ball: B['ball_' + s], h: f.y, hx: abs(f.x) * 0.98, hz: f.z - 0.012, toe: new V(0, ball.y, ball.z), heel: new V(0, sole - f.y, -0.036), max: (B['calf_' + s].position.length() + B['foot_' + s].position.length()) * 0.990,
    x: 0, z: 0, y: 0, yaw: 0, fx: 0, fz: 0, fy: 0, fyaw: 0, tx: 0, tz: 0, tyaw: 0, lift: 0, pitch: 0, p0: 0, strike: 0, since: 9, on: true, at: new V(), q: new Q(), q1: new Q(), q2: new Q(), gx: 0, gz: 0, ox: 0, oz: 0, nx: 0, nz: 0, tilt: new Q(), splay: g * (0.09 + (g === side ? 0.07 : 0)), ahead: g === side ? 0.018 : -0.012 }; });
  // the toe of some shoes hangs on the foot instead of the toes and would go through the floor when the heel comes up
  { const g = person.meshes[0].geometry, P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight, bones = person.meshes[0].skeleton.bones; for (const l of leg) { const f = bones.indexOf(l.foot), b = bones.indexOf(l.ball), z0 = l.hz + 0.012 + l.ball.position.z; for (let i = 0; i < P.count; i++) { if (P.getZ(i) < z0 - 0.012 || P.getY(i) > sole + 0.10) continue; let a = -1, c = -1, free = -1, w = 0; for (let j = 0; j < 4; j++) { const x = W.getComponent(i, j), n = I.getComponent(i, j); if (n === f && x > 0) { a = j; w += x; } else if (n === b && x > 0) { c = j; w += x; } else if (x < 0.004) free = j; }
    if (a < 0 || w < 0.9 || c < 0 && free < 0) continue; const k = w * sm(z0 - 0.012, z0 + 0.026, P.getZ(i)); if (c < 0) { c = free; I.setComponent(i, c, b); W.setComponent(i, c, 0); } if (W.getComponent(i, c) >= k) continue; W.setComponent(i, c, k); W.setComponent(i, a, w - k); exact(W, i); } } W.needsUpdate = I.needsUpdate = true; }
  // the shoe rolls over the point of its own heel, and that is not quite as low as the sole
  if (person.marks?.heels) person.marks.heels.forEach(([z, round], i) => { leg[i].heel.set(0, sole - leg[i].h, z); leg[i].round = round; }); else { const m = person.meshes[0], P = m.geometry.attributes.position, I = m.geometry.attributes.skinIndex, W = m.geometry.attributes.skinWeight, id = leg.map(l => m.skeleton.bones.indexOf(l.foot)), best = [9, 9]; leg[0].round = leg[1].round = 0;
    for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (y > sole + 0.05) continue; for (let j = 0; j < 4; j++) { const k = id.indexOf(I.getComponent(i, j)); if (k < 0 || W.getComponent(i, j) < 0.6) continue; const l = leg[k], z = P.getZ(i) - l.hz - 0.012, h = y * 0.98 + z * 0.2; if (h < best[k]) { best[k] = h; l.heel.set(0, sole - l.h, z); l.round = max(0, y - sole); } } } note(person, 'heels', leg.map(l => [l.heel.z, l.round])); }
  const st = { x: 0, z: 0, yaw: 0, speed: 0, twist: 0, lead: 0, amp: 0, phase: 0, busy: false, steps: 0, dt: 0, back: 0, stay: false, swing: -1, y: 0, slope: 0, pull: 1 }, b = { vx: 0, vz: 0, vyaw: 0, sx: 0, sz: 0, svx: 0, svz: 0, tv: 0, f: 1, top: 0.7 }, o = { x: 0, z: 0, vx: 0, vz: 0 }, goal = { x: 0, z: 0, yaw: 0 };
  let ready = false, swing = -1, u = 0, Ts = 0.4, Td = 0.1, ds = 9, last = side > 0 ? 1 : 0, turning = false, first = -1, sink = 0, dip = 0, T = 1.1, hop = 0;
  // where the body wants to be: the object, or a little behind it with the calves at a seat; stay: go there backwards, do not turn round for it
  const spot = { x: 0, y: 0, z: 0 }, place = () => { const p = object.position, w = object.rotation.y; spot.x = p.x - st.back * sin(w); spot.z = p.z - st.back * cos(w); spot.y = p.y; return spot; };
  // a sharp corner of the way (more than 50 degrees): the body goes nearly up to it before it follows round, and does not cut across
  const SLOW = 0.8, TA = 0.6, TB = 1.2, TURN = 0.64, NEAR = 0.24, bends = [0, 1, 2].map(() => ({ x: 0, z: 0 })), way = { n: 0, x: 0, z: 0, dx: 0, dz: 0, known: false };
  function follow(p) {
    const mx = p.x - way.x, mz = p.z - way.z, m = hypot(mx, mz); if (m > 0.012) { const c = mx / m, s = mz / m; if (way.known && !st.stay && c * way.dx + s * way.dz < TURN && way.n < 3) { const q = bends[way.n++]; q.x = way.x; q.z = way.z; } way.dx = c; way.dz = s; way.known = true; way.x = p.x; way.z = p.z; }
    while (way.n && (st.stay || hypot(bends[0].x - st.x, bends[0].z - st.z) < NEAR * S)) { const q = bends.shift(); bends.push(q); way.n--; }
    return way.n ? bends[0] : p;
  }
  const home = (l, x, z, yaw, k, out) => { const lx = l.g * l.hx * k * S, lz = (l.hz + l.ahead) * S, c = cos(yaw), s = sin(yaw); out.x = x + lx * c + lz * s; out.z = z - lx * s + lz * c; out.yaw = yaw + l.splay * (k > 0.9 ? 1 : 0.4); return out; };
  // the rise of the ground under a foot, as wide as a foot is long: metres up for a metre east and south, at most 27 degrees
  const slope = (l, x, z) => { if (!ground) return; const d = 0.10; let a = (ground(x + d, z) - ground(x - d, z)) / (2 * d), b = (ground(x, z + d) - ground(x, z - d)) / (2 * d); const m = hypot(a, b); if (m > 0.5) { a *= 0.5 / m; b *= 0.5 / m; } l.nx = a; l.nz = b; };
  function snap() {
    const p = place(); way.n = 0; way.known = false; way.x = p.x; way.z = p.z; way.rx = p.x; way.rz = p.z; st.x = o.x = p.x; st.z = o.z = p.z; st.yaw = object.rotation.y; o.vx = o.vz = b.vx = b.vz = b.vyaw = b.sx = b.sz = b.svx = b.svz = b.tv = st.twist = st.speed = st.amp = sink = dip = 0; st.pull = 1; swing = -1; ds = 9; turning = false; first = -1; ready = true; st.y = ground ? ground(p.x, p.z) : p.y; st.slope = 0;
    for (const l of leg) { home(l, p.x, p.z, st.yaw, 1, goal); l.x = goal.x; l.z = goal.z; l.yaw = goal.yaw; l.y = ground ? ground(l.x, l.z) : p.y; slope(l, l.x, l.z); l.gx = l.nx; l.gz = l.nz; l.lift = l.pitch = l.strike = 0; l.since = 9; l.on = true; }
  }
  const mean = () => { const d = wrap(leg[1].yaw - leg[0].yaw); return leg[0].yaw - leg[0].splay + wrap(d - leg[1].splay + leg[0].splay) / 2; };
  // where a foot has to be when it comes down `t` seconds from now: under the body half a stance later
  function aim(i, t, out) {
    const l = leg[i], other = leg[1 - i], still = hypot(o.vx, o.vz) < 0.05, w = FOLLOW, h = t + STANCE * T * 0.43 + (still ? 0.5 : 0), e = exp(-w * h), kx = 2 * o.vx / w, kz = 2 * o.vz / w, zx = st.x - o.x + kx, zz = st.z - o.z + kz;
    let px = o.x + o.vx * h - kx + (zx + (b.vx - o.vx + w * zx) * h) * e, pz = o.z + o.vz * h - kz + (zz + (b.vz - o.vz + w * zz) * h) * e, go = sm(0.2, 0.6, max(st.speed, hypot(o.vx, o.vz))), yaw = face();
    { const dx = px - st.x, dz = pz - st.z, d = hypot(dx, dz), most = st.speed * h + 0.9 * b.f * h * h + 0.03; if (d > most) { px = st.x + dx * most / d; pz = st.z + dz * most / d; } }      // no farther than the body can come
    if (!still || hypot(px - st.x, pz - st.z) > 0.12) { const k = 1 - 0.85 * sm(0.6, 1.7, abs(wrap(yaw - st.yaw - clamp(b.vyaw * t, -0.7, 0.7)))); px = st.x + (px - st.x) * k; pz = st.z + (pz - st.z) * k; }      // first round, then away
    home(l, 0, 0, yaw, 1, out); const see = st.yaw + clamp(b.vyaw * t * 0.6, -0.5, 0.5), at = see + clamp(wrap(out.yaw - l.splay - see) * l.g, -HIN, HOUT) * l.g + l.splay, rel = clamp(wrap(at - other.yaw) * l.g, -IN, OUT), turn = other.yaw + rel * l.g - l.splay; home(l, px, pz, turn, lerp(turning ? 1.3 : 1, 0.66, still ? 0 : go), out); { const dx = out.x - other.x, dz = out.z - other.z, d = hypot(dx, dz), most = (0.40 + 0.25 * min(1.05, l.on ? st.speed : l.v)) * S; if (d > most) { out.x = other.x + dx * most / d; out.z = other.z + dz * most / d; } } { const bx = st.x + b.vx * t * 0.9, bz = st.z + b.vz * t * 0.9, dx = out.x - bx, dz = out.z - bz, d = hypot(dx, dz), most = (0.26 + 0.08 * st.speed) * S; if (d > most) { out.x = bx + dx * most / d; out.z = bz + dz * most / d; } }      // nor far ahead of the hips that come after it
    for (let i = 0; i < 2; i++) { const m = i ? see : other.yaw - other.splay + rel * l.g * 0.5, c = cos(m), s = sin(m), a = ((out.x - other.x) * c - (out.z - other.z) * s) * l.g, low = BESIDE * S; if (a < low) { out.x += c * l.g * (low - a); out.z -= s * l.g * (low - a); } } return out;
  }
  // where the way goes: after the object, not where the body happens to be moving
  const face = () => { const x = o.x - st.x, z = o.z - st.z, w = object.rotation.y, far = st.stay ? 0.45 : 0.12; return w + wrap(atan2(x, z) - w) * sm(far, far + 0.18, hypot(x, z)); };
  // how far the pelvis may turn from where it is, with both feet where they are: a hip turns about 40 degrees in and 55 out, and the left foot stays on the left
  function free(yaw) { let lo = -9, hi = 9; for (const l of leg) { const d = wrap(l.yaw - l.splay - st.yaw), a = l.g > 0 ? d - HOUT : d - HIN, b = l.g > 0 ? d + HIN : d + HOUT; if (a > lo) lo = a; if (b < hi) hi = b; } const dx = leg[0].x - leg[1].x, dz = leg[0].z - leg[1].z; if (hypot(dx, dz) > 0.16 * S) { const d = wrap(atan2(-dz, dx) - st.yaw); lo = max(lo, d - 1.40); hi = min(hi, d + 1.40); } const t = wrap(yaw - st.yaw); return lo > hi ? (lo + hi) / 2 : clamp(t, lo, hi); }
  function off(i) { aim(i, 0.4, goal); return max(hypot(goal.x - leg[i].x, goal.z - leg[i].z) / 0.055, abs(wrap(goal.yaw - leg[i].yaw)) / DONE); }
  function lift(i) { const l = leg[i]; swing = i; u = 0; l.on = false; l.pass = 0; l.v = st.speed; l.fx = l.x; l.fz = l.z; l.fy = l.y; l.fyaw = l.yaw; l.p0 = l.pitch; aim(i, Ts, goal); l.tx = goal.x; l.tz = goal.z; l.tyaw = l.yaw + wrap(goal.yaw - l.yaw); l.ox = l.gx; l.oz = l.gz; l.late = false; slope(l, l.tx, l.tz); st.steps++; }

  function plan(dt) {
    const p = place(); if (!ready || hypot(p.x - way.rx, p.z - way.rz) > 0.4) snap(); way.rx = p.x; way.rz = p.z; const to = follow(p); st.dt = dt; if (dt <= 0) return st; if (st.back && !st.stay && hypot(o.vx, o.vz) > 0.3) st.back *= exp(-dt * 2.5);
    { const k = 1 - exp(-dt * 25), jump = hypot(to.x - o.x, to.z - o.z) > 0.12, vx = jump ? 0 : (to.x - o.x) / dt, vz = jump ? 0 : (to.z - o.z) / dt, go = hypot(vx, vz) > 0.03; o.vx = go ? o.vx + (vx - o.vx) * k : 0; o.vz = go ? o.vz + (vz - o.vz) * k : 0; o.x = to.x; o.z = to.z; }
    const pace = hypot(o.vx, o.vz), ex = o.x - st.x, ez = o.z - st.z, away = hypot(ex, ez), moving = pace > 0.05 || away > 0.10;
    // the body: a spring that is slow to start while it still faces the wrong way
    { const f = moving && away > 0.02 && st.speed < 0.5 ? 0.30 + 0.70 * sm(-0.2, 0.8, cos(wrap(atan2(ex, ez) - st.yaw))) : 1, k = lerp(f, 1, sm(0.6, 1.2, away)), w = FOLLOW; b.f = k; let ax = w * w * ex * k - 2 * w * b.vx, az = w * w * ez * k - 2 * w * b.vz; const a = hypot(ax, az), lim = ax * b.vx + az * b.vz > 0 || st.speed < 0.1 ? 1.7 : 2.6, q = a > lim ? lim / a : 1; b.vx += ax * q * dt; b.vz += az * q * dt; { const round = st.stay || away < 0.15 || !way.n && pace < 0.05 ? 0 : sm(TA, TB, abs(wrap(atan2(ex, ez) - st.yaw))), q = lerp(way.n ? SLOW : max(0.7, pace * 1.12), 0.22, round); b.top += (q - b.top) * (1 - exp(-dt * (q < b.top ? 10 : 5))); } const v = hypot(b.vx, b.vz), top = b.top; if (v > top) { b.vx *= top / v; b.vz *= top / v; } 
      // legs go where the hips point: sideways and back only very slowly
      { const s = min(v, top), d = s > 0.02 ? wrap(atan2(b.vx, b.vz) - st.yaw) : 0, past = abs(d) - AHEAD; if (past > 0 && s > (st.stay ? 0.34 : 0.16)) { const y = st.yaw + sign(d) * (st.stay ? abs(d) : AHEAD), slow = st.stay ? 0.34 : 0.16, m = max(slow, s * max(0, cos(past)) ** 3), q = 1 - exp(-dt * 9); b.vx += (sin(y) * m - b.vx) * q; b.vz += (cos(y) * m - b.vz) * q; } }
      // and not out over the edge of a foot that stands: that is how legs get crossed
      for (const l of leg) if (l.on) { const c = cos(st.yaw) * l.g, s = -sin(st.yaw) * l.g, off = (st.x - l.x) * c + (st.z - l.z) * s, out = b.vx * c + b.vz * s; if (out > 0) { const q = out * sm(0.0, 0.12 * S, off) * (1 - exp(-dt * 20)); b.vx -= c * q; b.vz -= s * q; } }
      // nor farther ahead of the front foot than a stride allows
      { const s = hypot(b.vx, b.vz); if (s > 0.04) { let off = 9; const near = pace < 0.05 ? 0.16 : 0; for (const l of leg) if (l.on) off = min(off, ((st.x - l.x) * b.vx + (st.z - l.z) * b.vz) / s); const q = 1 - sm(0.26 - near, 0.48 - near * 1.7 - 0.42 * min(0.3, abs(st.slope)), off / S) * (1 - exp(-dt * 14)); if (off < 9) { b.vx *= q; b.vz *= q; } } }
      st.x += b.vx * dt; st.z += b.vz * dt; st.speed = hypot(b.vx, b.vz); }
    const go = sm(0.12, 0.55, st.speed); st.amp += (go - st.amp) * (1 - exp(-dt * 9)); T = clamp(106 / sqrt(9230 * max(0.35, st.speed, pace * 0.85) / S), 0.80, 1.4) * (1 - 0.95 * min(0.35, max(abs(st.slope), ground ? abs(ground(st.x + sin(st.yaw) * 0.5, st.z + cos(st.yaw) * 0.5) - ground(st.x, st.z)) * 2 : 0)));      // shorter steps on a slope, and just before it

    // which foot, and when
    const want = face(), m = mean(), e = wrap(want - m); let need = false;
    if (swing < 0) {
      ds += dt; const next = 1 - last;
      if (moving) { need = true; turning = abs(e) > SMALL; if (first < 0 && ds > 0.5) { first = abs(e) > 0.5 ? (e > 0 ? 0 : 1) : (ex * cos(st.yaw) - ez * sin(st.yaw)) * leg[0].g > 0.05 ? 0 : next; last = 1 - first; ds = 0; Td = 0.10; } else if (first < 0) first = next; }
      else if (!turning && abs(e) > SMALL && ds > 0.2) { turning = true; first = e > 0 ? 0 : 1; last = 1 - first; ds = 0; Td = 0.20; }
      else if (st.stay && !turning && first < 0 && ds > 0.2 && max(off(0), off(1)) > 1) { first = off(0) > off(1) ? 0 : 1; last = 1 - first; ds = 0; Td = 0.12; }
      if (turning && !moving || !moving && first >= 0) { const a = off(1 - last), c = off(last); if (a > 1) need = true; else if (c > 1) { last = 1 - last; need = true; } else { turning = false; first = -1; } }
      const n = 1 - last; if (need && (ds >= Td || hypot(leg[n].x - st.x, leg[n].z - st.z) > 0.46 * S)) { Ts = moving && pace > 0.05 ? (1 - STANCE) * T : clamp(0.36 + 0.09 * abs(wrap(aim(n, 0.4, goal).yaw - leg[n].yaw)) + 0.25 * hypot(goal.x - leg[n].x, goal.z - leg[n].z), 0.38, 0.56); lift(n); hop = lerp(0.034, 0.026, go); }
    }
    if (swing >= 0) {
      const l = leg[swing]; u = min(1, u + dt / Ts); if (u < 0.8) { aim(swing, (1 - u) * Ts, goal); const k = 1 - exp(-dt * 16); l.tx += (goal.x - l.tx) * k; l.tz += (goal.z - l.tz) * k; l.tyaw += wrap(goal.yaw - l.tyaw) * k; }
      const k = ease(max(0, u * 1.18 - 0.03)), s = sin(PI * min(1, u ** 0.74)), dx = l.tx - l.fx, dz = l.tz - l.fz; l.x = l.fx + dx * k; l.z = l.fz + dz * k; l.yaw = l.fyaw + (l.tyaw - l.fyaw) * ease(u * 1.17);
      // round the standing foot, not through it
      { const c = leg[1 - swing], L = hypot(dx, dz); if (L > 0.08) { const nx = dz / L, nz = -dx / L, by = (l.fx - c.x) * nx + (l.fz - c.z) * nz, m = ((c.x - l.fx) * dx + (c.z - l.fz) * dz) / (L * L); if (!l.pass) l.pass = abs(by) > 0.03 ? sign(by) : l.g; const a = max(0, 0.160 * S - by * l.pass) * l.pass * sm(-0.1, 0.25, m) * (1 - sm(0.75, 1.1, m)) * s * s * sm(0.1, 0.4, u); l.x += nx * a; l.z += nz * a; } }
      if (ground) { if (u >= 0.8 && !l.late) { l.late = true; slope(l, l.tx, l.tz); } const g = sm(0.25, 1, u); l.gx = lerp(l.ox, l.nx, g); l.gz = lerp(l.oz, l.nz, g); } const y1 = ground ? ground(l.tx, l.tz) : p.y; l.y = lerp(l.fy, y1, k); if (ground) l.y = max(l.y, ground(l.x, l.z)); l.lift = (hop + min(0.03, 0.02 * abs(l.tyaw - l.fyaw))) * s * (0.55 + 0.45 * s);
      const ahead = (dx * sin(l.yaw) + dz * cos(l.yaw)) / S; l.strike = -0.30 * sm(0.22, 0.60, ahead); l.pitch = lerp(l.p0, l.strike, sm(0, 0.92, u));
      if (u >= 1) { l.x = l.tx; l.z = l.tz; l.yaw = l.tyaw; l.y = y1; l.lift = 0; l.on = true; l.since = 0; last = swing; swing = -1; ds = 0; Td = moving && pace > 0.05 ? (STANCE - 0.5) * T : 0.13; }
    }

    // the hips follow the ground under the body, not the one under the object that has gone ahead
    if (ground) { st.y += (ground(st.x, st.z) - st.y) * (1 - exp(-dt * 9)); const a = (leg[0].gx + leg[1].gx) / 2, b = (leg[0].gz + leg[1].gz) / 2; st.slope += (a * sin(st.yaw) + b * cos(st.yaw) - st.slope) * (1 - exp(-dt * 4)); } else st.y = p.y;
    // hips over the leg that carries; in a walk the rig's own sway does it
    { let tx = 0, tz = 0; const c = swing >= 0 ? 1 - swing : (need || turning && first >= 0) ? last : -1; if (c >= 0) { const l = leg[c], k = (swing >= 0 ? 0.62 : 0.45) * (1 - st.amp); tx = clamp(l.x - st.x, -0.14, 0.14) * k; tz = clamp(l.z - st.z, -0.14, 0.14) * k; } else if (!moving) { const cx = (leg[0].x + leg[1].x) / 2 - st.x, cz = (leg[0].z + leg[1].z) / 2 - st.z; tx = clamp(cx, -0.05, 0.05) * 0.5; tz = clamp(cz, -0.05, 0.05) * 0.5; }
      const w = 9.5; b.svx += (w * w * (tx - b.sx) - 2 * w * b.svx) * dt; b.svz += (w * w * (tz - b.sz) - 2 * w * b.svz) * dt; b.sx += b.svx * dt; b.sz += b.svz * dt; }
    // hips turn between the feet, the chest is ahead of them and the head ahead of both
    { const f = mean(), a = clamp(wrap(want - f) * 0.5, -0.62, 0.62), stand = f + a, run = want, k = go, w1 = wrap(stand - st.yaw), w2 = wrap(run - st.yaw), t = free(st.yaw + lerp(w1, w2, k)), w = 7.5; b.vyaw += (w * w * t - 2 * w * b.vyaw) * dt; st.yaw += b.vyaw * dt; const rest = wrap(want - st.yaw), wt = 7; st.lead = rest; b.tv += (wt * wt * (clamp(rest, -0.52, 0.52) - st.twist) - 2 * wt * b.tv) * dt; st.twist += b.tv * dt; }

    // heels: down after the strike, up again when the body has gone past or the hip has turned further than the leg can follow
    for (const l of leg) if (l.on) { l.since += dt; const past = ((st.x - l.x) * sin(l.yaw) + (st.z - l.z) * cos(l.yaw)) / S + l.hz, tw = abs(wrap(st.yaw - l.yaw + l.splay)), want = 0.78 * clamp((past - 0.06) / 0.30, 0, 1) ** 1.35 + 0.55 * max(0, tw - 0.62), down = l.strike * (1 - sm(0, 0.13, l.since)); l.pitch = down < -1e-3 ? down : l.since < 9 && l.pitch < 0 ? 0 : l.pitch + (want - l.pitch) * (1 - exp(-dt * 22)); }
    // one stride, counted from the left heel coming down, for the arms and the hips of the rig
    { const f = last === 0 ? 0 : 0.5; const goal = swing >= 0 ? ((swing === 0 ? 0 : 0.5) + STANCE + u * (1 - STANCE)) % 1 : (f + min(STANCE - 0.5, ds / max(T, 0.1))) % 1; if (st.amp < 0.03) st.phase = goal; else { st.phase += dt / T * go; const d = goal - st.phase - Math.round(goal - st.phase); st.phase = (st.phase + d * (1 - exp(-dt * 14)) + 1) % 1; } }
    st.pull = 1 - sm(0.42, 0.72, hypot(p.x - st.x, p.z - st.z)); st.swing = swing; st.busy = moving || turning || swing >= 0; return st;
  }

  const root = new V(), hip = new V(), qr = new Q(), qp = new Q(), qb = new Q(), qi = new Q(), qt = new Q(), v = new V(), pole = new V();
  let cc = 1, ss = 0; const put = (x, z, y, out) => { const p = object.position, dx = (x - p.x) / S, dz = (z - p.z) / S; return out.set(dx * cc - dz * ss, y, dx * ss + dz * cc); };
  function pose(k) {
    const p = object.position, oy = object.rotation.y, R = B.Root, yaw = st.yaw - oy; cc = cos(oy); ss = sin(oy);
    qr.setFromAxisAngle(Y, yaw); root.set(R.position.x, 0, R.position.z).applyQuaternion(qr); put(st.x + b.sx, st.z + b.sz, 0, v); root.add(v); root.y = R.position.y * lerp(1, 0.55, st.amp) + (st.y - p.y) / S;
    qp.copy(qr).multiply(B.pelvis.quaternion);
    for (const l of leg) if (l.gx || l.gz) { v.set(-(l.gx * cc - l.gz * ss), 1, -(l.gx * ss + l.gz * cc)).normalize(); l.tilt.setFromUnitVectors(Y, v); } else l.tilt.identity();
    let need = 0; for (const l of leg) {
      const f = l.yaw - oy; hip.copy(l.thigh.position).applyQuaternion(qp).add(v.copy(B.pelvis.position).applyQuaternion(qr)).add(root); let n = 0;
      for (let turn = 0; turn < 3; turn++) {
        put(l.x, l.z, (l.y - p.y) / S, l.at); const piv = l.pitch > 0 ? l.toe : l.heel; l.q.setFromAxisAngle(Y, f); v.copy(piv).applyQuaternion(qt.setFromAxisAngle(X, l.pitch)).negate().add(piv).applyQuaternion(l.q); v.y += l.h - sole; v.applyQuaternion(l.tilt); l.at.add(v); l.at.y += sole + l.lift - l.round * clamp(l.pitch / -0.2, 0, 1); l.q.premultiply(l.tilt).multiply(qt);
        const r = hypot(l.at.x - hip.x, l.at.z - hip.z); n = hip.y - l.at.y - sqrt(max(0.01, l.max * l.max - r * r)); if (n < 0.035 || !l.on || l.pitch < 0 || l.since < 0.3 || l.pitch > 0.87) break; l.pitch = min(0.88, l.pitch + (n - 0.034) * 9);      // a leg left behind goes up on its toes before it pulls the hips down
      }
      need = max(need, n * (l.on ? 1 : sm(0.55, 0.95, u)));
    }
    { const was = sink; dip += (196 * (need - sink) - 28 * dip) * st.dt; sink += dip * st.dt; if (sink < need) { dip = st.dt > 0 ? clamp((need - was) / st.dt, 0, 1) : 0; sink = need; } } root.y -= sink;
    for (const l of leg) {
      hip.copy(l.thigh.position).applyQuaternion(qp).add(v.copy(B.pelvis.position).applyQuaternion(qr)).add(root);
      // a swinging leg never quite reaches its full length, or the knee snaps
      if (!l.on) { v.subVectors(l.at, hip); const d = v.length(), full = l.max / 0.990, a = 0.955 * full, m = 0.045 * full, k = sm(0, 0.22, u) * (1 - sm(0.78, 1, u)); if (d > a && k > 0) l.at.addScaledVector(v, (a + m * (1 - exp(-(d - a) / m)) - d) / d * k); }
      const tw = clamp(wrap(l.yaw - st.yaw), -1.2, 1.2), f = yaw + tw * 0.75; qb.setFromAxisAngle(Y, tw * 0.7).multiply(qp); pole.set(sin(f) , 0, cos(f)); bend(qb, hip, l.calf.position, l.foot.position, l.at, pole, l.q1, l.q2);
      qi.copy(qp).invert().multiply(l.q1); if (k >= 1) l.thigh.quaternion.copy(qi); else l.thigh.quaternion.slerp(qi, k); qi.copy(l.q1).invert().multiply(l.q2); if (k >= 1) l.calf.quaternion.copy(qi); else l.calf.quaternion.slerp(qi, k);
      qi.copy(l.q2).invert().multiply(l.q); if (k >= 1) l.foot.quaternion.copy(qi); else l.foot.quaternion.slerp(qi, k); qi.setFromAxisAngle(X, l.pitch > 0 ? -l.pitch : 0); if (k >= 1) l.ball.quaternion.copy(qi); else l.ball.quaternion.slerp(qi, k);
    }
    if (k >= 1) { R.position.copy(root); R.quaternion.copy(qr); } else { R.position.lerp(root, k); R.quaternion.identity().slerp(qr, k); }
  }
  return Object.assign(st, { plan, pose, snap: () => { ready = false; }, stand: snap, settled: () => swing < 0 && st.speed < 0.12 && max(off(0), off(1)) < 1.25, nudge: (x, z) => { b.sx += x; b.sz += z; b.svx = b.svz = 0; }, here: () => { const p = place(); o.x = way.x = way.rx = p.x; o.z = way.z = way.rz = p.z; way.n = 0; way.known = false; }, leg, ground: f => { ground = f; } });
}
