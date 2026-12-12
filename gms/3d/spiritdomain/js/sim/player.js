import { PLAYER } from '../config.js';
import { WEAPONS } from '../data/weapons.js';
import { SKILLS } from '../data/skills.js';
import { freshStatus, touches } from './combat.js';

// The wanderer: movement, the swing machine, dash and skills. Presses are buffered for a moment, so a button hit a hair
// early (or during hit-stop) still counts.
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), pos = { x: 0, z: 0 };
export const freshPlayer = (spawn) => ({
  x: spawn.x, z: spawn.z, px: spawn.x, pz: spawn.z, vx: 0, vz: 0, kx: 0, kz: 0, r: PLAYER.r, yaw: 0, speed: 0, phase: 0, action: 'idle', t: 0, dur: 0, combo: 0, flash: 0, inside: true,
  hp: 100, shield: 0, inv: 0, guard: 0, guardK: 0, hurtAt: -9, dashes: 1, dashT: 0, dash0: null, swing: null, next: 0, comboT: 0, st: freshStatus(),
  level: 1, xp: 0, runLevel: 1, runXp: 0, coins: 0, dread: 0, skills: [], weapon: 'sword', rerolls: 2, readied: false, stood: false,
});

export function installPlayer(W) {
  const { S, P, R, zone } = W, buf = { attack: 0, dash: 0, skill1: 0, skill2: 0 };
  W.act = (a, dur) => { P.action = a; P.t = 0; P.dur = dur; if (a !== 'slash') P.swing = null; };
  W.slide = (yaw, dist) => { for (let i = 0; i < 24; i++) { pos.x = P.x + Math.sin(yaw) * dist / 24; pos.z = P.z + Math.cos(yaw) * dist / 24; zone.collider.push(pos, P.r); if (!zone.inside(pos.x, pos.z, 1.6)) break; P.x = pos.x; P.z = pos.z; } P.px = P.x; P.pz = P.z; };

  // With no aim given: the nearest thing worth hitting, weighted towards where you are already going.
  W.pickTarget = (range, mx, mz) => {
    let best = null, bs = 1e9; const l = Math.hypot(mx, mz);
    for (const e of S.foes) { if (e.hp <= 0 || e.ghost || e.immune) continue; const dx = e.x - P.x, dz = e.z - P.z, d = Math.max(0, Math.hypot(dx, dz) - e.r); if (d > range) continue; let s = d; if (l > 0.2) s -= ((dx * mx + dz * mz) / ((Math.hypot(dx, dz) || 1) * l)) * 1.3; if (e.hp < e.maxHp * 0.3) s -= 0.3; if (s < bs) { bs = s; best = e; } }
    return best;
  };
  const aim = (inp, range) => {
    if (inp.aimX || inp.aimZ) { P.yaw = Math.atan2(inp.aimX, inp.aimZ); return null; }
    const e = W.pickTarget(range, inp.mx, inp.mz);
    if (e) P.yaw = Math.atan2(e.x - P.x, e.z - P.z); else if (Math.hypot(inp.mx, inp.mz) > 0.1) P.yaw = Math.atan2(inp.mx, inp.mz);
    return e;
  };

  function startSwing(inp) {
    const w = WEAPONS[P.weapon] || WEAPONS.sword, n = w.swings.length;
    let i = P.comboT > 0 ? P.next % n : 0; if (P.readied) i = n - 1;
    const d = w.swings[i], k = 1 / W.st.atkSpeed, e = aim(inp, w.range * W.st.reach + 2.6);
    W.act('slash', (d.wind + d.active + d.recover) * k); P.combo = i; P.next = i + 1; P.comboT = P.dur + 0.4;
    const gap = e ? Math.max(0, Math.hypot(e.x - P.x, e.z - P.z) - e.r - 0.9) : 1;
    P.swing = { i, d, k, hit: new Set(), fired: false, twice: P.readied, lunge: d.lunge < 0 ? d.lunge : Math.min(gap, d.lunge + (e ? 0.7 : 0)), range: w.range * (d.reach || 1) * W.st.reach, color: w.color }; P.readied = false;
    P.wind = d.wind * k / P.dur; P.shape = d.shape;
    W.emit({ t: 'windup', combo: i, shape: d.shape, dur: P.dur });
  }
  const sh = { shape: 'cone', x: 0, z: 0, yaw: 0, r: 0, arc: 0, len: 0, w: 0 };
  function stepSwing() {
    const s = P.swing, d = s.d, a0 = d.wind * s.k, a1 = a0 + d.active * s.k; if (P.t < a0 || s.done) return;
    sh.x = P.x; sh.z = P.z; sh.yaw = P.yaw; sh.r = s.range; sh.arc = d.arc; sh.len = s.range; sh.w = d.width; sh.shape = d.shape === 'thrust' ? 'line' : d.shape === 'slam' ? 'circle' : 'cone';
    if (d.shape === 'slam') { sh.x += Math.sin(P.yaw) * d.fwd; sh.z += Math.cos(P.yaw) * d.fwd; }
    if (!s.fired) {
      s.fired = true; W.emit({ t: 'slash', x: P.x, z: P.z, yaw: P.yaw, combo: s.i, shape: d.shape, range: s.range, arc: d.arc, width: d.width, fwd: d.fwd, heavy: !!d.heavy, color: s.color, cls: P.weapon });
      W.fire('swing', { yaw: P.yaw, heavy: !!d.heavy, i: s.i });
      if (d.shape === 'shot') { for (let i = 0; i < d.count; i++) W.shoot({ kind: 'bolt', yaw: P.yaw + (i - (d.count - 1) / 2) * (d.spread || 0), speed: d.speed, life: s.range / d.speed, r: 0.45, dmg: W.st.power * d.dmg, src: 'hit', el: 'light', knock: d.knock, heavy: !!d.heavy }); s.done = true; return; }
      W.impact(sh, W.st.power * d.dmg, 'player');
    }
    let n = 0;
    for (const e of S.foes) {
      if (e.hp <= 0 || e.ghost || s.hit.has(e.id) || !touches(sh, e.x, e.z, e.r)) continue;
      s.hit.add(e.id); n++;
      const o = { src: 'hit', heavy: !!d.heavy, knock: d.knock, kx: e.x - P.x, kz: e.z - P.z }; W.hurtFoe(e, W.st.power * d.dmg, o); if (s.twice) W.hurtFoe(e, W.st.power * d.dmg, o);
    }
    if (n) W.stop(d.stop);
    if (P.t > a1) s.done = true;
  }

  W.stepPlayer = (inp) => {
    const dt = W.dt, st = W.st;
    P.px = P.x; P.pz = P.z; P.flash = Math.max(0, P.flash - dt * 5); P.t += dt; P.comboT -= dt; P.inv = Math.max(0, P.inv - dt); P.guard = Math.max(0, P.guard - dt);
    if (P.dashes < st.dashes) { P.dashT += dt; if (P.dashT >= st.dashCd) { P.dashT = 0; P.dashes++; } } else P.dashes = st.dashes;
    for (const s of P.skills) if (s.left > 0) s.left = Math.max(0, s.left - dt * (P.inside ? 1.25 : 1) / (1 - st.cdr));
    for (const k in buf) { if (inp[k]) buf[k] = k === 'attack' ? 0.16 : 0.2; else buf[k] -= dt; }
    if (P.action !== 'idle' && P.action !== 'dead' && P.t >= P.dur) {
      if (P.action === 'dash' && P.dash0) { W.fire('dashEnd', { x0: P.dash0.x, z0: P.dash0.z, x: P.x, z: P.z, yaw: P.yaw }); P.dash0 = null; }
      P.action = 'idle'; P.t = 0; P.dur = 0; P.swing = null;
    }
    let { mx, mz } = inp; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
    if (P.action === 'dead' || S.cine) { mx = mz = 0; for (const k in buf) buf[k] = 0; }
    const free = P.action === 'idle' || P.action === 'slash';
    if (buf.dash > 0 && P.dashes > 0 && P.action !== 'dash' && P.action !== 'cast') {
      buf.dash = 0; P.dashes--; W.act('dash', PLAYER.dashTime); if (l > 0.1) P.yaw = Math.atan2(mx, mz); P.inv = Math.max(P.inv, PLAYER.dashTime + 0.08); P.dash0 = { x: P.x, z: P.z };
      W.emit({ t: 'dash', x: P.x, z: P.z, yaw: P.yaw }); W.fire('dash', { x: P.x, z: P.z, yaw: P.yaw });
    }
    for (let i = 0; i < 2; i++) { const s = P.skills[i], k = i ? 'skill2' : 'skill1'; if (!s || buf[k] <= 0 || !free || P.action === 'dash') continue; if (s.left > 0) { if (inp[k]) W.emit({ t: 'denied', what: 'skill', i }); buf[k] = 0; continue; } buf[k] = 0; aim(inp, 12); W.act('cast', SKILLS[s.id].dur); s.left = s.cd = SKILLS[s.id].cd; W.emit({ t: 'skill', id: s.id, i, x: P.x, z: P.z, yaw: P.yaw }); SKILLS[s.id].cast(W); W.fire('skill', { id: s.id }); S.run.skills++; }
    if (buf.attack > 0 && (P.action === 'idle' || (P.action === 'slash' && P.swing?.done && P.t > P.dur * 0.8))) { buf.attack = 0; startSwing(inp); }

    let tx, tz, k = PLAYER.accel; const chill = 1 - Math.min(5, P.st.chill.t > 0 ? P.st.chill.n : 0) * 0.08, spd = st.speed * chill * (P.dread >= 100 ? 0.85 : 1);
    if (P.action === 'dash') { const v = PLAYER.dashSpeed * (1 + (st.speed / 6.2 - 1) * 0.5); tx = Math.sin(P.yaw) * v; tz = Math.cos(P.yaw) * v; k = 400; }
    else if (P.swing && !P.swing.done && P.t >= P.swing.d.wind * P.swing.k * 0.5) { const v = P.swing.lunge / ((P.swing.d.wind * 0.5 + P.swing.d.active) * P.swing.k); tx = Math.sin(P.yaw) * v; tz = Math.cos(P.yaw) * v; k = 260; }
    else { const s = spd * (P.action === 'slash' ? 0.42 : P.action === 'cast' ? 0.2 : P.action === 'hurt' ? 0.4 : 1); tx = mx * s; tz = mz * s; }
    const dx = tx - P.vx, dz = tz - P.vz, d = Math.hypot(dx, dz), m = Math.min(1, (k * dt) / (d || 1)); P.vx += dx * m; P.vz += dz * m;
    if (P.action === 'idle' && l > 0.1) P.yaw += wrap(Math.atan2(mx, mz) - P.yaw) * Math.min(1, dt * 16);
    const f = Math.exp(-dt * 9); P.kx *= f; P.kz *= f;
    const pull = W.pull, dg = Math.min(1, 5.5 / (Math.hypot(W.dragX || 0, W.dragZ || 0) || 1)), qx = (pull ? pull.x : 0) + (W.dragX || 0) * dg, qz = (pull ? pull.z : 0) + (W.dragZ || 0) * dg;
    pos.x = P.x + (P.vx + P.kx + qx) * dt; pos.z = P.z + (P.vz + P.kz + qz) * dt; zone.collider.push(pos, P.r);
    if (S.boss && S.boss.solid && P.action !== 'dash') { const bx = pos.x - S.boss.x, bz = pos.z - S.boss.z, bd = Math.hypot(bx, bz) || 1, bm = S.boss.r * 0.86 + P.r; if (bd < bm) { pos.x = S.boss.x + bx / bd * bm; pos.z = S.boss.z + bz / bd * bm; zone.collider.push(pos, P.r); } }
    const a = Math.atan2(pos.z - zone.anchor.z, pos.x - zone.anchor.x), far = zone.edge(a) - 1.6; if (Math.hypot(pos.x - zone.anchor.x, pos.z - zone.anchor.z) > far) { pos.x = zone.anchor.x + Math.cos(a) * far; pos.z = zone.anchor.z + Math.sin(a) * far; }
    P.speed = Math.hypot(pos.x - P.x, pos.z - P.z) / dt; P.x = pos.x; P.z = pos.z; P.phase += P.speed * dt * 1.75;
    if (P.swing) stepSwing();

    P.inside = W.domain.contains(P.x, P.z);
    if (P.hp > 0 && !S.over) {
      const s = P.st, calm = S.time - P.hurtAt;
      P.hp = Math.min(st.maxHp, P.hp + (st.regen + (P.inside && s.wither.t <= 0 ? st.domRegen * (calm > 3 ? 1 : 0.35) : 0)) * dt);
      P.dread = Math.max(0, Math.min(100, P.dread + (P.inside ? -26 : 4.6 * st.dreadIn * (1 + S.lean * 0.5)) * dt));
      if (P.dread >= 100 && !W.god && !S.cine) { P.drain = (P.drain || 0) + dt; W.hurtPlayer((3 + P.drain * 0.7) * dt, { dot: true, name: 'dread' }); } else P.drain = 0;
      if (s.burn.t > 0) { s.burn.t -= dt; if ((s.burn.k += dt) >= 0.5) { s.burn.k -= 0.5; W.hurtPlayer(s.burn.p * 0.5, { dot: true, name: 'burn' }); } if (s.burn.t <= 0) s.burn.p = 0; }
      for (const k of ['chill', 'shock', 'wither']) if (s[k].t > 0 && (s[k].t -= dt) <= 0) s[k].n = 0;
    }
  };
  void R;
}
