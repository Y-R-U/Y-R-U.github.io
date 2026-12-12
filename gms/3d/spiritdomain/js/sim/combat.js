import { mitigate } from './stats.js';

// Damage, statuses, hazards and shots. Everything here hangs off W, the world handed to every data-side behaviour:
//   W.S state   W.P player   W.st final stats   W.R rng   W.dt   W.domain   W.emit(e)
//   W.hurtFoe(e, dmg, {src:'hit'|'skill'|'boon'|'dot', el, knock, kx, kz, heavy, crit})    W.hurtPlayer(dmg, {by, x, z, knock, status, dot})
//   W.afflict(e, 'burn'|'chill'|'bleed'|'shock'|'wither', power)    W.afflictPlayer(kind, power)    W.heal(n)
//   W.blast({x, z, r, dmg, knock, el, afflict:[kind, power], stun})   instant disc around a point (default: the player)
//   W.hazard({team:'foe'|'player', shape, x, z, yaw, r|arc|len|w, wind, live, dmg, dps, status, pool, owner})   telegraphed or lasting area
//   W.shoot({kind, x, z, yaw, speed, life, r, dmg, pierce, homing, el, afflict})    W.foesIn(x, z, r)    W.nearFoe(x, z, r)
//   W.chainFrom(e, n, dmg)   W.strike(e, dmg)   W.buff(id, mods | null)   W.spawnFoe(kind, x, z, opts)   W.hop(e, yaw, dist)
export const STATUS = ['burn', 'chill', 'bleed', 'shock', 'wither'];
export const freshStatus = () => ({ burn: { t: 0, p: 0, k: 0 }, chill: { t: 0, n: 0 }, bleed: { t: 0, n: 0, p: 0, k: 0 }, shock: { t: 0 }, wither: { t: 0 } });
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Is a circle (px, pz, pr) touched by shape h? Shared by hazards, swings, the bot and breakable hits.
export function touches(h, px, pz, pr) {
  const dx = px - h.x, dz = pz - h.z, d = Math.hypot(dx, dz);
  if (h.shape === 'circle') return d < h.r + pr;
  if (h.shape === 'ring') return Math.abs(d - h.r) < h.w / 2 + pr * 0.6;
  if (h.shape === 'cone') { if (d > h.r + pr) return false; if (d < pr + 0.5) return true; return Math.abs(wrap(Math.atan2(dx, dz) - h.yaw)) < h.arc / 2 + Math.asin(Math.min(1, pr / d)); }
  const s = Math.sin(h.yaw), c = Math.cos(h.yaw), f = dx * s + dz * c, q = dx * c - dz * s;
  if (h.shape === 'line') return f > -pr && f < h.len + pr && Math.abs(q) < h.w / 2 + pr;
  if (h.shape === 'cross') return (Math.abs(f) < h.len + pr && Math.abs(q) < h.w / 2 + pr) || (Math.abs(q) < h.len + pr && Math.abs(f) < h.w / 2 + pr);
  return false;
}

export function installCombat(W) {
  const { S, P, R } = W, pools = Array.from({ length: 12 }, () => []); let pk = 0;
  const burnK = () => W.flag('burn', 1), bleedK = () => W.flag('bleed', 1);

  W.foesIn = (x, z, r) => { const a = pools[pk++ % pools.length]; a.length = 0; for (const e of S.foes) if (e.hp > 0 && !e.ghost && Math.hypot(e.x - x, e.z - z) < r + e.r) a.push(e); return a; };
  W.nearFoe = (x, z, r, skip) => { let b = null, bd = r; for (const e of S.foes) { if (e.hp <= 0 || e.ghost || e === skip) continue; const d = Math.hypot(e.x - x, e.z - z) - e.r; if (d < bd) { bd = d; b = e; } } return b; };

  W.hurtFoe = (e, base, o = {}) => {
    if (e.hp <= 0 || e.ghost) return 0;
    const st = W.st, src = o.src || 'hit', dot = src === 'dot';
    if (e.immune) { if (!dot) W.emit({ t: 'block', x: e.x, z: e.z, r: e.r }); return 0; }
    const ctx = { e, src, heavy: !!o.heavy, el: o.el, dmg: base, crit: false };
    let d = base * (P.inside ? 1 + st.domDmg : 1) * (e.open ? 1.5 : 1);
    if (e.st.shock.t > 0) d *= 1 + st.shockAmp;
    if (e.st.wither.t > 0) d *= 1.1;
    if (!dot) { d *= W.mult(ctx); if (R.chance(st.crit) || e.frozen > 0 && src === 'hit' && R.chance(0.5)) { ctx.crit = true; d *= st.critMul; } d *= R.range(0.92, 1.08); }
    d = Math.max(1, mitigate(d, e.armour)); if (e.weakCut) d *= e.weakCut;
    if (e.elite?.guard) d *= e.elite.guard(W, e, o); if (e.def.guard) d *= e.def.guard(W, e, o);
    ctx.dmg = d; e.hp -= d; e.flash = e.boss ? 0.55 : 1; e.hitAt = S.time; S.run.dealt += d;
    const k = (o.knock || 0) * st.knock / e.mass;
    if (k && !e.boss) { let kx = o.kx ?? e.x - P.x, kz = o.kz ?? e.z - P.z; const l = Math.hypot(kx, kz) || 1; e.kx += (kx / l) * k; e.kz += (kz / l) * k; if (Math.abs(k) > 5 && e.act === 'wind' && e.mass < 3 && !e.elite) W.interrupt(e, 0.25); }
    W.emit({ t: 'hit', id: e.id, x: e.x, z: e.z, r: e.r, h: e.h, dmg: d, crit: ctx.crit, el: o.el || (dot ? o.el : ''), src, heavy: ctx.heavy, boss: !!e.boss });
    if (!dot) W.fire('hit', ctx);
    const L = e.link; if (L && !L.dead) { L.hp = e.hp; L.flash = e.flash; L.hitAt = S.time; }
    if (e.elite) e.elite.hurt?.(W, e); if (e.hp > 0) e.def.hurt?.(W, e);
    if (e.hp <= 0) { W.killFoe(e, o); if (L && !L.dead) W.killFoe(L, { silent: true }); }
    return d;
  };

  W.killFoe = (e, o = {}) => {
    if (e.dead) return; e.dead = true; e.hp = 0; e.act = 'dead';
    if (e.boss) { W.bossDown(e); return; }
    S.kills++; S.run.kills[e.kind] = (S.run.kills[e.kind] || 0) + 1;
    for (const h of S.hazards) if (h.owner === e && h.t < h.wind) h.off = true;
    W.emit({ t: 'kill', id: e.id, kind: e.kind, x: e.x, z: e.z, yaw: e.yaw, elite: e.eliteId, el: o.el, crit: o.crit, purify: !!o.purify, big: e.mass >= 3 || !!e.elite });
    if (!o.silent) { W.drop(e, !!o.purify); if (W.st.killHeal) W.heal(W.st.killHeal, true); W.fire('kill', { e, purify: !!o.purify }); }
    e.elite?.death?.(W, e); if (!o.silent) e.def.death?.(W, e);
  };

  W.afflict = (e, kind, power = 1) => {
    if (e.hp <= 0 || e.immune) return; const s = e.st[kind], k = W.st.status;
    if (kind === 'burn') { s.t = 3 * k; s.p = Math.max(s.p, power * burnK()); }
    else if (kind === 'chill') { s.t = 2.6 * k; s.n = Math.min(5, s.n + power); const f = W.flag('freeze', 0); if (f && s.n >= 5 && e.frozen <= 0 && (e.thaw || 0) < S.time) { s.n = 0; if (e.boss) { e.thaw = S.time + 8; e.frozen = f * 0.3; } else { e.thaw = S.time + f + 2; e.frozen = f; } W.emit({ t: 'freeze', id: e.id, x: e.x, z: e.z }); } }
    else if (kind === 'bleed') { s.t = 4 * k; s.n = Math.min(8, s.n + 1); s.p = Math.max(s.p, power * bleedK()); }
    else if (kind === 'shock') s.t = 4 * k; else s.t = 4 * k;
  };
  W.afflictPlayer = (kind, power = 1) => { if (P.inv > 0.3 || W.god) return; const s = P.st[kind]; s.t = 3; if (kind === 'burn') s.p = Math.max(s.p, power); if (kind === 'chill') s.n = Math.min(5, s.n + power); W.emit({ t: 'afflict', kind }); };

  W.tickStatus = (e) => {
    const s = e.st, dt = W.dt;
    if (s.burn.t > 0) { s.burn.t -= dt; if ((s.burn.k += dt) >= 0.5) { s.burn.k -= 0.5; W.hurtFoe(e, s.burn.p * 0.5, { src: 'dot', el: 'burn' }); } if (s.burn.t <= 0) s.burn.p = 0; }
    if (s.bleed.t > 0 && e.hp > 0) { s.bleed.t -= dt; if ((s.bleed.k += dt) >= 0.5) { s.bleed.k -= 0.5; const d = W.hurtFoe(e, s.bleed.p * s.bleed.n, { src: 'dot', el: 'bleed' }); if (d && W.flag('tithe', 0)) W.heal(d * 0.04, true); } if (s.bleed.t <= 0) { s.bleed.n = 0; s.bleed.p = 0; } }
    if (s.chill.t > 0 && (s.chill.t -= dt) <= 0) s.chill.n = 0;
    if (s.shock.t > 0) s.shock.t -= dt; if (s.wither.t > 0) s.wither.t -= dt;
    if (e.frozen > 0) e.frozen -= dt; if (e.stun > 0) e.stun -= dt;
  };

  W.heal = (n, quiet) => { if (P.hp <= 0) return; if (P.st.wither.t > 0) n *= 0.4; const h = Math.min(n, W.st.maxHp - P.hp); if (h <= 0) return; P.hp += h; if (!quiet) W.emit({ t: 'heal', n: h }); };

  W.hurtPlayer = (raw, o = {}) => {
    if (P.hp <= 0 || S.over || W.god || S.cine) return false;
    if (!o.dot && P.inv > 0) { if (P.action === 'dash') W.emit({ t: 'dodge', x: P.x, z: P.z }); return false; }
    let d = mitigate(raw * W.st.taken, W.st.armour); if (P.guard > 0) d *= 1 - P.guardK;
    let broke = false;
    if (P.shield > 0) { const a = Math.min(P.shield, d); P.shield -= a; d -= a; if (P.shield <= 0) { broke = true; W.emit({ t: 'shield', on: false }); } }
    P.hp -= d; S.run.taken += d; S.run.by[o.name || o.by?.kind || 'dark'] = (S.run.by[o.name || o.by?.kind || 'dark'] || 0) + d;
    if (!o.dot) {
      P.inv = 0.55; P.flash = 1; P.hurtAt = S.time;
      let kx = P.x - (o.x ?? P.x), kz = P.z - (o.z ?? P.z - 1); const l = Math.hypot(kx, kz) || 1, k = o.knock ?? 4;
      P.kx = (kx / l) * k; P.kz = (kz / l) * k;
      if (d > 5 && P.action !== 'dash') W.act('hurt', 0.2);
      W.emit({ t: 'hurt', dmg: d, x: P.x, z: P.z, big: d > W.st.maxHp * 0.2 }); W.stop(d > W.st.maxHp * 0.2 ? 7 : 4, true);
      if (o.status) W.afflictPlayer(o.status[0], o.status[1]);
      W.fire('hurt', { dmg: d, by: o.by, broke });
    }
    if (P.hp <= 0) {
      const up = P.stood ? 0 : W.flag('lastStand', 0);
      if (up) { P.stood = true; P.hp = W.st.maxHp * up; P.inv = 1.8; W.emit({ t: 'stand', x: P.x, z: P.z }); W.blast({ r: 6, dmg: W.st.dmg * 3, knock: 16, el: 'light' }); }
      else { P.hp = 0; S.run.cause = o.name || o.by?.kind || 'dark'; W.die(); }
    }
    return true;
  };

  W.chill = (e) => { let k = 1 - Math.min(5, e.st.chill.n) * 0.1; const h = W.flag('hoar', 0); if (h && Math.hypot(e.x - P.x, e.z - P.z) < 5.5) k *= 1 - h; return k; };

  W.blast = ({ x = P.x, z = P.z, r, dmg, knock = 0, el = '', afflict, src = 'boon', stun = 0 }) => {
    W.emit({ t: 'blast', x, z, r, el }); W.impact({ shape: 'circle', x, z, r, el }, dmg, 'player');
    for (const e of W.foesIn(x, z, r)) { if (afflict) W.afflict(e, afflict[0], afflict[1]); if (stun && !e.boss) e.stun = Math.max(e.stun, stun); W.hurtFoe(e, dmg, { src, el, knock, kx: e.x - x, kz: e.z - z }); }
  };
  W.strike = (e, dmg) => { W.emit({ t: 'strike', x: e.x, z: e.z, r: e.r }); W.hurtFoe(e, dmg, { src: 'boon', el: 'shock', knock: 1 }); W.afflict(e, 'shock', 1); };
  W.chainFrom = (e, n, dmg) => {
    const seen = [e]; let a = e;
    for (let i = 0; i < n; i++) { let b = null, bd = 5.2; for (const f of S.foes) { if (f.hp <= 0 || f.ghost || seen.includes(f)) continue; const d = Math.hypot(f.x - a.x, f.z - a.z); if (d < bd) { bd = d; b = f; } } if (!b) break; W.emit({ t: 'bolt', x0: a.x, z0: a.z, x1: b.x, z1: b.z, color: 'c890ff' }); seen.push(b); a = b; W.hurtFoe(b, dmg, { src: 'boon', el: 'shock', knock: 1 }); }
  };

  // Breakables touched by an attack: replaced by js/sim/breakage.js.
  W.impact = () => {};

  let hid = 0;
  W.hazard = (o) => {
    const h = { id: ++hid, team: 'foe', shape: 'circle', yaw: 0, r: 1, arc: 1.5, len: 3, w: 1, wind: 0, live: 0, dmg: 0, dps: 0, t: 0, k: 0, knock: 3, grow: 0, owner: null, off: false, fired: false, ...o };
    S.hazards.push(h); if (h.wind > 0) W.emit({ t: 'tell', id: h.id, shape: h.shape, x: h.x, z: h.z, r: h.r, wind: h.wind, team: h.team, lob: h.lob, from: h.from });
    return h;
  };
  const land = (h) => {
    h.fired = true;
    if (h.dmg) {
      W.emit({ t: 'land', id: h.id, shape: h.shape, x: h.x, z: h.z, yaw: h.yaw, r: h.r, arc: h.arc, len: h.len, w: h.w, team: h.team, el: h.el, lob: h.lob, shake: h.shake || 0, fx: h.fx }); if (h.shape !== 'ring') W.impact(h, h.dmg, h.team);
      if (h.team === 'foe') { if (touches(h, P.x, P.z, P.r * 0.75)) W.hurtPlayer(h.dmg, { by: h.owner, name: h.name, x: h.from ? h.x : h.owner?.x ?? h.x, z: h.from ? h.z : h.owner?.z ?? h.z, knock: h.knock, status: h.status }); }
      else for (const e of W.foesIn(h.x, h.z, h.r)) { if (h.status) W.afflict(e, h.status[0], h.status[1]); W.hurtFoe(e, h.dmg, { src: 'boon', el: h.el, knock: h.knock, kx: e.x - h.x, kz: e.z - h.z }); }
    }
    if (h.pool) W.hazard({ team: h.team, shape: 'circle', x: h.x, z: h.z, r: h.r * 0.8, live: h.pool.live, dps: h.pool.dps * (h.team === 'foe' ? W.zd.dmg : 1), drag: h.pool.drag, fx: h.pool.fx || 'fire', name: h.name, owner: h.owner, quiet: true });
  };
  W.stepHazards = () => {
    const L = S.hazards, dt = W.dt;
    for (let i = 0; i < L.length; i++) {
      const h = L[i]; if (h.off) continue; h.t += dt;
      if (h.t < h.wind) continue;
      if (!h.fired) { land(h); if (h.live > 0) W.emit({ t: 'live', id: h.id, x: h.x, z: h.z, r: h.r, fx: h.fx, live: h.live }); }
      if (h.t >= h.wind + h.live) { h.off = true; continue; }
      if (h.drag && h.team === 'foe' && P.action !== 'dash') { const dx = h.x - P.x, dz = h.z - P.z, d = Math.hypot(dx, dz); if (d < h.r + 0.6 && d > 0.2) { W.dragX += dx / d * h.drag; W.dragZ += dz / d * h.drag; } }
      if (h.grow) { h.r += h.grow * dt; if (!h.hit && touches(h, P.x, P.z, P.r * 0.6)) { if (W.hurtPlayer(h.dmg, { by: h.owner, name: h.name, x: h.x, z: h.z, knock: h.knock })) h.hit = true; } }
      if (h.dps && (h.k += dt) >= 0.4) { h.k -= 0.4;
        if (h.team === 'foe') { if (touches(h, P.x, P.z, P.r * 0.5) && P.inv <= 0) { W.hurtPlayer(h.dps * 0.4, { dot: true, name: h.name || 'fire' }); if (h.afflict) W.afflictPlayer(h.afflict[0], h.afflict[1]); } }
        else for (const e of W.foesIn(h.x, h.z, h.r)) { W.hurtFoe(e, h.dps * 0.4, { src: 'dot', el: h.el }); if (h.el === 'burn') W.afflict(e, 'burn', h.dps * 0.25); } }
    }
    let n = 0; for (const h of L) if (!h.off) L[n++] = h; L.length = n;
  };

  let sid = 0;
  W.shoot = (o) => {
    if (S.shots.length > 160) return null;
    const s = { id: ++sid, kind: 'spark', x: P.x, z: P.z, yaw: 0, speed: 12, life: 1, r: 0.4, dmg: 5, pierce: 0, homing: 0, el: '', src: 'boon', knock: 2, t: 0, seen: [], off: false, ...o };
    s.px = s.x; s.pz = s.z; S.shots.push(s); return s;
  };
  W.stepShots = () => {
    const L = S.shots, dt = W.dt;
    for (const s of L) {
      s.t += dt; s.px = s.x; s.pz = s.z;
      if (s.homing) { const e = W.nearFoe(s.x, s.z, 9, s.seen.length ? S.foes.find((f) => f.id === s.seen[s.seen.length - 1]) : null); if (e) s.yaw += Math.max(-s.homing * dt, Math.min(s.homing * dt, wrap(Math.atan2(e.x - s.x, e.z - s.z) - s.yaw))); }
      s.x += Math.sin(s.yaw) * s.speed * dt; s.z += Math.cos(s.yaw) * s.speed * dt;
      if (s.team === 'foe') {
        if (Math.hypot(P.x - s.x, P.z - s.z) < s.r + P.r * 0.8 && P.hp > 0) { W.hurtPlayer(s.dmg, { by: s.owner, name: s.name, x: s.x - Math.sin(s.yaw), z: s.z - Math.cos(s.yaw), knock: s.knock, status: s.status }); s.off = true; }
        if (s.t >= s.life || !W.zone.walkable(s.x, s.z, 0.05)) s.off = true;
        if (s.off) W.emit({ t: 'shotEnd', kind: s.kind, x: s.x, z: s.z }); continue;
      }
      for (const e of W.foesIn(s.x, s.z, s.r)) {
        if (s.seen.includes(e.id)) continue; s.seen.push(e.id);
        if (s.afflict) W.afflict(e, s.afflict[0], s.afflict[1]);
        W.hurtFoe(e, s.dmg, { src: s.src, el: s.el, knock: s.knock, kx: Math.sin(s.yaw), kz: Math.cos(s.yaw), heavy: s.heavy });
        if (s.seen.length > s.pierce) { s.off = true; break; }
      }
      if (s.t >= s.life || !W.zone.inside(s.x, s.z)) s.off = true;
      if (s.off) W.emit({ t: 'shotEnd', kind: s.kind, x: s.x, z: s.z });
    }
    let n = 0; for (const s of L) if (!s.off) L[n++] = s; L.length = n;
  };
}
