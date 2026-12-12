// Movement for the anomalies of Dimensions 2-10. Same contract as BRAINS in js/sim/foes.js: set e.wx/e.wz (walking
// velocity), or move by W.hop / W.place; return true when it would like to attack. e.ghost = it cannot be touched now.
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const D = { x: 0, z: 0 };
const face = (e, x, z, k = 1) => { const a = wrap(Math.atan2(x - e.x, z - e.z) - e.yaw); e.yaw += a * Math.min(1, k); };
const dir = (W, e) => { W.nav.dir(e.x, e.z, W.tx, W.tz, D); return D; };
const go = (e, d, s) => { e.wx = d.x * s; e.wz = d.z * s; };
const range = (e) => e.def.attack.range;
const ghost = (W, e, on, t) => { if (!!e.ghost === on) return; e.ghost = on; W.emit({ t: on ? 'sink' : 'surface', id: e.id, x: e.x, z: e.z, how: t }); };
// Hold a ring `keep` metres out: come in, back off, drift sideways.
const hold = (W, e, d, keep, k = 1) => { const v = dir(W, e), want = d > keep + 1.5 ? 1 : d < keep - 1.5 ? -0.8 : 0, sd = e.seed > 0.5 ? 1 : -1, sx = want ? 0.25 : 0.7;
  e.wx = (v.x * want + v.z * sd * sx) * e.speed * k; e.wz = (v.z * want - v.x * sd * sx) * e.speed * k; };
const seenBy = (W, e, d) => Math.abs(wrap(Math.atan2(e.x - W.P.x, e.z - W.P.z) - W.P.yaw)) < 1.15 && d < 16;

export const BRAINS2 = {
  // Under the street while it is far; it comes up beside you.
  wade(W, e, d) {
    const sub = d > 5.5; ghost(W, e, sub, 'water'); const v = dir(W, e); face(e, e.x + v.x, e.z + v.z, sub ? 0.3 : 0.1);
    go(e, v, sub ? e.speed * 1.6 : e.speed * (0.3 + 0.9 * Math.abs(Math.sin(W.S.time * 2.3 + e.seed * 6)))); return !sub && d < range(e);
  },
  // Comes at you with its back turned; the turn is the tell.
  reverse(W, e, d) { const v = dir(W, e); face(e, e.x - v.x, e.z - v.z, 0.15); go(e, v, d > 1.5 ? e.speed : 0); return d < range(e); },
  // Holds off, sinks, bobs up somewhere else round you.
  bob(W, e, d) {
    e.wx = e.wz = 0; face(e, W.tx, W.tz, 0.2);
    if ((e.bt -= W.dt) > 0) { if (!e.ghost) hold(W, e, d, e.def.keep, 0.4); return !e.ghost && d < range(e); }
    if (!e.ghost) { ghost(W, e, true, 'water'); e.bt = 0.55; return false; }
    const a = Math.atan2(e.x - W.tx, e.z - W.tz) + W.R.range(-1.3, 1.3), r = e.def.keep * W.R.range(0.8, 1.1); W.place(e, W.tx + Math.sin(a) * r, W.tz + Math.cos(a) * r);
    ghost(W, e, false, 'water'); e.bt = W.R.range(2.2, 3.2); return false;
  },
  // Frame-skipping: nothing, then a metre further on.
  skip(W, e, d) {
    e.wx = e.wz = 0; const v = dir(W, e); face(e, e.x + v.x, e.z + v.z, 0.5);
    if ((e.bt -= W.dt * W.chill(e)) <= 0) { e.bt = 0.2; const a = Math.atan2(v.x, v.z) + Math.sin(W.S.time * 5 + e.seed * 9) * 0.6, k = e.def.keep && d < e.def.keep ? -1 : 1; W.hop(e, k > 0 ? a : a + Math.PI, Math.min(e.speed * 0.2 * e.spd, Math.max(0.2, d - 0.8)), true); }
    return d < range(e);
  },
  // Only there while the lights stutter. In the dark between, it gets closer.
  flicker(W, e, d) {
    const f = (W.S.time * 0.75 + Math.floor(e.seed * 3) * 0.33) % 1, on = f < 0.4; ghost(W, e, !on, 'neon'); face(e, W.tx, W.tz, 0.5);
    if (on) { e.wx = e.wz = 0; return d < range(e); }
    go(e, dir(W, e), d > 1.6 ? e.speed * 1.5 : 0); return false;
  },
  // Pops between sizes: big is slow and hard, small is quick.
  pop(W, e, d) {
    if ((e.bt -= W.dt) <= 0) { e.big = !e.big; e.bt = e.big ? W.R.range(1.8, 2.6) : W.R.range(1.4, 2); W.emit({ t: 'pop', id: e.id, x: e.x, z: e.z, big: e.big }); }
    const want = e.big ? 1.5 : 0.85; e.size = want; e.armour = (e.def.armour || 0) + (e.big ? 14 : 0);
    const v = dir(W, e); face(e, e.x + v.x, e.z + v.z, 0.1); go(e, v, d > 1.6 ? e.speed * (e.big ? 0.6 : 1.45) : 0); return d < range(e) * e.size;
  },
  // Teleport-stutter: two jumps on, one jump back.
  stutter(W, e, d) {
    e.wx = e.wz = 0; face(e, W.tx, W.tz, 0.3);
    if ((e.bt -= W.dt * W.chill(e)) <= 0) { e.bt = 0.34; e.n = (e.n || 0) + 1; const v = dir(W, e), a = Math.atan2(v.x, v.z), keep = e.def.keep || 2, fwd = d > keep ? 1 : -1, back = e.n % 3 === 0;
      if (Math.abs(d - keep) > 0.8 || back) W.hop(e, back ? a + (fwd > 0 ? Math.PI : 0) : fwd > 0 ? a : a + Math.PI, back ? 0.6 : 1.15 * e.spd); }
    return d < range(e);
  },
  // Hangs out of reach, slides over you, drops. On the ground for a moment after.
  claw(W, e, d) {
    if (e.up === undefined) e.up = true;
    if (e.downT > 0) { e.wx = e.wz = 0; if ((e.downT -= W.dt) <= 0) { e.up = true; W.emit({ t: 'hoist', id: e.id, x: e.x, z: e.z }); } ghost(W, e, false); return false; }
    ghost(W, e, e.up, 'hoist'); const v = dir(W, e); face(e, e.x + v.x, e.z + v.z, 0.2); go(e, v, d > 0.5 ? e.speed : 0); return e.up && d < range(e);
  },
  // On strings: hangs, then is yanked at you.
  yank(W, e, d) {
    e.wx = e.wz = 0; const v = dir(W, e); face(e, e.x + v.x, e.z + v.z, 0.25);
    if ((e.bt -= W.dt * W.chill(e)) <= 0 && d > 1.4) { e.bt = W.R.range(0.5, 0.9); const s = e.speed * 4.2 * e.spd, q = W.R.range(-0.5, 0.5); e.kx += (v.x + v.z * q) * s; e.kz += (v.z - v.x * q) * s; W.emit({ t: 'yank', id: e.id }); }
    return d < range(e);
  },
  // Holds a ring, but only moves while you face away.
  creep(W, e, d) { e.seen = seenBy(W, e, d); face(e, W.tx, W.tz, 0.2); if (e.seen) { e.wx = e.wz = 0; return d < range(e); } hold(W, e, d, e.def.keep, 1); return d < range(e); },
  // Circles at a distance with its head low.
  stalk(W, e, d) { const v = dir(W, e); face(e, e.x + v.x, e.z + v.z, 0.15); hold(W, e, d, 5.5, 0.7); return d < range(e); },
  keep(W, e, d) { face(e, W.tx, W.tz, 0.2); hold(W, e, d, e.def.keep, 1); return d < range(e); },
  // The departure board ticks over and everyone on the platform takes one step.
  tick(W, e, d) {
    e.wx = e.wz = 0; const n = Math.floor(W.S.time / 1.1); face(e, W.tx, W.tz, 0.3);
    if (e.tk !== n) { const fresh = e.tk === undefined; e.tk = n; if (!fresh) { const v = dir(W, e), a = Math.atan2(v.x, v.z), keep = e.def.keep || 0, back = keep && d < keep - 1.5; if (!keep || Math.abs(d - keep) > 1.5) W.hop(e, back ? a + Math.PI : a, Math.min(e.speed * 1.1 * e.spd, Math.max(0.3, d - 1)), true); W.emit({ t: 'gridStep', id: e.id }); e.ready = 0.45; } }
    return (e.ready -= W.dt) > 0 && d < range(e);
  },
  hopper(W, e, d) { e.wx = e.wz = 0; const v = dir(W, e); face(e, e.x + v.x, e.z + v.z, 0.6); if ((e.bt -= W.dt * W.chill(e)) <= 0 && d > 1) { e.bt = 0.38; W.hop(e, Math.atan2(v.x, v.z), e.speed * 0.38 * e.spd, true); W.emit({ t: 'gridStep', id: e.id }); } return d < range(e); },
  // Frame-skips, and leaves ice where it stood.
  trail(W, e, d) {
    const r = BRAINS2.skip(W, e, d);
    if ((e.it = (e.it || 0) - W.dt) <= 0) { e.it = 0.75; let n = 0; for (const h of W.S.hazards) if (h.owner === e && h.live) n++; if (n < 5) W.hazard({ team: 'foe', owner: e, name: e.kind, shape: 'circle', x: e.x, z: e.z, r: 1.2, live: 4, dps: 3 * W.zd.dmg, afflict: ['chill', 1], fx: 'ice', quiet: true }); }
    return r;
  },
  // Conveyor lines: along one axis until level with you, then the other.
  belt(W, e, d) {
    const dx = W.tx - e.x, dz = W.tz - e.z; if ((e.bt -= W.dt) <= 0) { e.bt = 0.7; e.ax = Math.abs(dx) > 0.6 && (Math.abs(dx) > Math.abs(dz) || Math.abs(dz) < 0.6); }
    const s = d > 1.2 ? e.speed : 0; e.wx = e.ax ? Math.sign(dx) * s : 0; e.wz = e.ax ? 0 : Math.sign(dz) * s; e.yaw = e.ax ? (dx > 0 ? 1.571 : -1.571) : dz > 0 ? 0 : 3.1416;
    if (!W.zone.walkable(e.x + e.wx * 0.15, e.z + e.wz * 0.15, e.r)) { const v = dir(W, e); go(e, v, s); }
    return d < range(e);
  },
  // Lead lines: diagonal steps only.
  diag(W, e, d) {
    e.yaw = 0; if ((e.bt -= W.dt * W.chill(e)) > 0) { const on = e.bt > 0.28; e.wx = on ? e.gx : 0; e.wz = on ? e.gz : 0; return !on && d < range(e); }
    e.bt = 0.55; const dx = W.tx - e.x, dz = W.tz - e.z, s = e.speed * 0.55 / 0.27 * 0.7071; e.gx = Math.sign(dx || 1) * s; e.gz = Math.sign(dz || 1) * s;
    if (!W.zone.walkable(e.x + e.gx * 0.27, e.z + e.gz * 0.27, e.r)) { const v = dir(W, e); e.gx = v.x * s * 1.41; e.gz = v.z * s * 1.41; } W.emit({ t: 'gridStep', id: e.id }); return false;
  },
  // Gets bigger every second; at full size it goes off wherever it is.
  inflate(W, e, d) { e.size = Math.min(2.2, (e.size || 1) + W.dt * 0.22); const v = dir(W, e); face(e, e.x + v.x, e.z + v.z, 0.1); go(e, v, e.speed / Math.sqrt(e.size)); return d < range(e) * e.size || e.size >= 2.2; },
  // Stands where the Mirror Man would be if you were a mirror.
  reflect(W, e) {
    const o = W.S.foes.find((f) => f.id === e.by && f.hp > 0); if (!o) { W.killFoe(e, { silent: true }); return false; }
    const a = e.side * 2.094, c = Math.cos(a), s = Math.sin(a), rx = o.x - W.tx, rz = o.z - W.tz, x = W.tx + rx * c - rz * s, z = W.tz + rx * s + rz * c;
    e.wx = e.wz = 0; if (W.zone.walkable(x, z, e.r)) { e.wx = (x - e.x) / W.dt * 0.25; e.wz = (z - e.z) / W.dt * 0.25; } e.yaw = o.yaw + a; e.cd = 0;
    return o.act === 'wind' && o.t < 0.1;
  },
  // Round and round on its pole, then cuts across.
  orbit(W, e, d) {
    const dx = e.x - W.tx, dz = e.z - W.tz, l = Math.hypot(dx, dz) || 1, sd = e.seed > 0.5 ? 1 : -1, rr = (4.6 - l) * 0.9;
    e.wx = (-dz / l * sd + dx / l * rr * 0.4) * e.speed; e.wz = (dx / l * sd + dz / l * rr * 0.4) * e.speed; face(e, e.x + e.wx, e.z + e.wz, 0.3);
    if (!W.zone.walkable(e.x + e.wx * 0.2, e.z + e.wz * 0.2, e.r)) { const v = dir(W, e); go(e, v, e.speed); }
    return d < range(e) && Math.abs(l - 4.6) < 1.6;
  },
  // A rook: one long straight line, then it stops and thinks.
  rook(W, e, d) {
    e.yaw = 0; if ((e.bt -= W.dt * W.chill(e)) > 0) { const on = e.bt > 1; e.wx = on ? e.gx : 0; e.wz = on ? e.gz : 0; return !on && d < range(e); }
    const dx = W.tx - e.x, dz = W.tz - e.z, ax = Math.abs(dx) > Math.abs(dz), far = Math.min(Math.abs(ax ? dx : dz), 9), t = Math.max(0.15, far / e.speed);
    e.bt = 1 + t; e.gx = ax ? Math.sign(dx) * e.speed : 0; e.gz = ax ? 0 : Math.sign(dz) * e.speed; W.emit({ t: 'gridStep', id: e.id }); return false;
  },
  // A chest. While you look at it, it is only a chest.
  chest(W, e, d) {
    e.seen = seenBy(W, e, d);
    if (e.awake > 0) { if ((e.awake -= W.dt) <= 0) W.emit({ t: 'shut', id: e.id }); const v = dir(W, e); face(e, e.x + v.x, e.z + v.z, 0.3); go(e, v, d > 1.5 ? e.speed : 0); return d < range(e); }
    e.wx = e.wz = 0; if (d < 3.2 || (W.S.time - e.hitAt < 0.2)) { e.awake = 5; W.emit({ t: 'wake', id: e.id, x: e.x, z: e.z }); return false; }
    if (!e.seen) { const v = dir(W, e); go(e, v, e.speed * 0.45); } return false;
  },
  // Folds flat (quick, edge-on, and nothing gets through its face), unfolds to strike.
  fold(W, e, d) {
    if ((e.bt -= W.dt) <= 0) { e.flat = !e.flat; e.bt = e.flat ? W.R.range(2.2, 3) : W.R.range(1.8, 2.4); W.emit({ t: 'fold', id: e.id, x: e.x, z: e.z, flat: e.flat }); }
    const v = dir(W, e); face(e, W.tx, W.tz, 0.25); go(e, v, d > 1.6 ? e.speed * (e.flat ? 1.6 : 0.7) : 0); return !e.flat && d < range(e);
  },
  shade(W, e, d) { e.ghost = true; e.life = (e.life || 0) + W.dt; const v = dir(W, e); face(e, W.tx, W.tz, 0.3); go(e, v, d > 0.6 ? e.speed : 0); e.cd = 0; return d < range(e) || e.life > 3.4; },
};
