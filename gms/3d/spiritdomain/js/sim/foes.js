import { FOES, ELITES } from '../data/foes.js';
import { freshStatus } from './combat.js';
import { BRAINS2 } from './brains.js';

// Anomalies: spawning, the shared act machine (spawn -> move -> wind -> rec), and one small movement brain per species.
// A brain only sets e.wx/e.wz (walking velocity) or calls W.hop; it returns true when it would like to attack.
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const D = { x: 0, z: 0 }, pos = { x: 0, z: 0 };
const face = (e, x, z, k = 1) => { const a = wrap(Math.atan2(x - e.x, z - e.z) - e.yaw); e.yaw += a * Math.min(1, k); };

export const BRAINS = {
  // Lurches: still, then too fast, then still.
  lurch(W, e, d) {
    const c = (W.S.time * 1.9 + e.seed) % 1, go = c < 0.58; W.nav.dir(e.x, e.z, W.tx, W.tz, D); face(e, e.x + D.x, e.z + D.z, 0.2);
    const s = go ? e.speed / 0.58 : 0; e.wx = D.x * s; e.wz = D.z * s; return d < e.def.attack.range;
  },
  // Never walks. Is somewhere, then is somewhere else.
  blink(W, e, d) {
    if ((e.bt -= W.dt * W.chill(e)) <= 0) {
      e.bt = 0.3; e.side = -(e.side || 1); W.nav.dir(e.x, e.z, W.tx, W.tz, D); const a = Math.atan2(D.x, D.z) + (d > 3 ? e.side * 0.75 : 0);
      if (d > 2.4) W.hop(e, a, Math.min(e.speed * 0.36, d)); face(e, W.tx, W.tz);
    }
    return d < e.def.attack.range;
  },
  stomp(W, e, d) {
    W.nav.dir(e.x, e.z, W.tx, W.tz, D); face(e, e.x + D.x, e.z + D.z, 0.06);
    const s = d > 1.6 ? e.speed * (0.55 + 0.9 * Math.abs(Math.sin(W.S.time * 3.1 + e.seed * 6))) : 0; e.wx = D.x * s; e.wz = D.z * s; return d < e.def.attack.range;
  },
  // Only moves while you are looking somewhere else.
  unseen(W, e, d) {
    const a = wrap(Math.atan2(e.x - W.P.x, e.z - W.P.z) - W.P.yaw); e.seen = Math.abs(a) < 1.15 && d < 15;
    if (e.seen) { e.calm = (e.calm || 0) + W.dt; return d < 1.6 && e.calm > 2.2; }
    e.calm = 0; W.nav.dir(e.x, e.z, W.tx, W.tz, D); face(e, W.tx, W.tz, 0.5); if (d > 1.3) { e.wx = D.x * e.speed; e.wz = D.z * e.speed; } return d < e.def.attack.range;
  },
  // Approaches with its back to you, and keeps its distance.
  backwards(W, e, d) {
    W.nav.dir(e.x, e.z, W.tx, W.tz, D); const want = d > 9 ? 1 : d < 6 ? -1 : 0, k = e.seed > 0.5 ? 1 : -1;
    const x = D.x * want + D.z * k * (want ? 0.2 : 0.6), z = D.z * want - D.x * k * (want ? 0.2 : 0.6); e.wx = x * e.speed; e.wz = z * e.speed; face(e, e.x - (want < 0 ? -D.x : D.x), e.z - (want < 0 ? -D.z : D.z), 0.12); return d < e.def.attack.range;
  },
  // One square at a time.
  grid(W, e, d) {
    e.yaw = 0; if ((e.bt -= W.dt * W.chill(e)) > 0) { const on = e.bt > 0.24; e.wx = on ? e.gx : 0; e.wz = on ? e.gz : 0; return !on && d < e.def.attack.range && (Math.abs(W.tx - e.x) < 1.2 || Math.abs(W.tz - e.z) < 1.2); }
    e.bt = 0.42; W.nav.dir(e.x, e.z, W.tx, W.tz, D); const ax = Math.abs(D.x) > Math.abs(D.z) !== W.R.chance(0.2), s = e.speed * 0.42 / 0.18; e.gx = ax ? Math.sign(D.x) * s : 0; e.gz = ax ? 0 : Math.sign(D.z) * s; W.emit({ t: 'gridStep', id: e.id }); return false;
  },
};

Object.assign(BRAINS, BRAINS2);

// Rewind memory: 40 samples of x, z, hp every 0.1 s.
const HN = 40;
function record(e, tick) { if (tick % 6) return; const H = e.H ||= new Float32Array(HN * 3); e.hi = ((e.hi ?? -1) + 1) % HN; e.hn = Math.min(HN, (e.hn || 0) + 1); H[e.hi * 3] = e.x; H[e.hi * 3 + 1] = e.z; H[e.hi * 3 + 2] = e.hp; }

export function installFoes(W) {
  const { S, P, R, zone } = W; let fid = 0;

  W.spawnFoe = (kind, x, z, o = {}) => {
    const def = FOES[kind]; if (!def || S.foes.length >= 180) return null;
    const el = o.elite ? ELITES[o.elite] : null, k = W.scale(), dk = 1 + (W.zd.id - 1) * 0.12;
    pos.x = x; pos.z = z; zone.collider.push(pos, def.r);
    const e = {
      id: ++fid, kind, def, body: def.body, scale: (def.scale || 1) * (el ? 1.22 : 1), x: pos.x, z: pos.z, px: pos.x, pz: pos.z, wx: 0, wz: 0, kx: 0, kz: 0, yaw: Math.atan2(P.x - x, P.z - z), r: def.r * (el ? 1.15 : 1), h: (def.r > 0.9 ? 2.6 : 1.7) * (def.scale || 1),
      hp: def.hp * k.hp * (el ? el.hp * dk : 1), maxHp: 0, dmg: k.dmg * (el ? el.dmg * (1 + (dk - 1) * 0.4) : 1), speed: def.speed * (el?.speed || 1) * (W.zd.speed || 1) * R.range(0.92, 1.08), spd: 1, ghost: !!def.ghost, by: o.by || 0, mass: def.mass * (el ? 1.8 : 1), armour: (def.armour || 0),
      act: 'spawn', t: 0, dur: o.pop ? 0.3 : 0.7, cd: R.range(0.3, 1.2), st: freshStatus(), frozen: 0, stun: 0, flash: 0, seed: R(), bt: R.range(0, 0.3), elite: el, eliteId: o.elite || null, eliteT: 1, dead: false, swept: -1, hitAt: -9, lean: !!o.lean,
    };
    e.maxHp = e.hp; if (def.rewind) e.hist = true; S.foes.push(e); W.emit({ t: 'spawn', id: e.id, kind, x: e.x, z: e.z, elite: e.eliteId, pop: !!o.pop, from: o.from });
    el?.spawn?.(W, e); def.spawn?.(W, e); e.maxHp = Math.max(e.maxHp, e.hp);
    return e;
  };
  // quiet: a frame-skip, not a blink (no afterimages)
  W.hop = (e, yaw, dist, quiet) => {
    for (let k = 1; k > 0.3; k -= 0.3) { const x = e.x + Math.sin(yaw) * dist * k, z = e.z + Math.cos(yaw) * dist * k; if (!zone.walkable(x, z, e.r) || !zone.inside(x, z, 1.2)) continue; W.emit({ t: 'hop', id: e.id, x0: e.x, z0: e.z, x, z, q: !!quiet }); e.x = e.px = x; e.z = e.pz = z; return true; }
    return false;
  };
  W.place = (e, x, z) => { if (!zone.walkable(x, z, e.r) || !zone.inside(x, z, 1.2)) return false; W.emit({ t: 'hop', id: e.id, x0: e.x, z0: e.z, x, z }); e.x = e.px = x; e.z = e.pz = z; return true; };
  W.foeDmg = (e) => e.dmg * (1 + S.lean * 0.3) * (e.rally > S.time ? 1.2 : 1) * (e.frenzy ? 1 + (e.frenzy - 1) * 0.3 : 1);
  W.dragX = W.dragZ = 0;
  W.interrupt = (e, stun = 0.3) => { for (const h of S.hazards) if (h.owner === e && h.t < h.wind) h.off = true; e.act = 'move'; e.t = 0; e.cd = Math.max(e.cd, 0.7); e.stun = Math.max(e.stun, stun); };

  const attack = (e) => {
    const a = e.def.attack, dx = W.tx - e.x, dz = W.tz - e.z; let yaw = a.snap ? 0 : Math.atan2(dx, dz);
    e.act = 'wind'; e.t = 0; e.dur = a.wind; e.yaw = yaw; e.wx = e.wz = 0;
    if (a.act) { a.act(W, e, a); return; }
    let x = e.x, z = e.z; const rk = e.reach || 1;
    if (a.lob) { x = W.tx + (W.decoy ? 0 : P.vx * a.lead) + R.range(-0.7, 0.7); z = W.tz + (W.decoy ? 0 : P.vz * a.lead) + R.range(-0.7, 0.7); }
    else if (a.fwd) { x += Math.sin(yaw) * a.fwd; z += Math.cos(yaw) * a.fwd; }
    W.hazard({ team: 'foe', shape: a.shape, x, z, yaw, r: a.r * rk, arc: a.arc, len: (a.len || 3) * rk, w: a.w, wind: a.wind, dmg: a.dmg * W.foeDmg(e), knock: a.knock, status: a.status, pool: a.pool, owner: e, name: e.kind, lob: a.lob ? (a.lob === true ? 'ember' : a.lob) : undefined, from: a.lob ? { x: e.x, z: e.z } : undefined, shake: a.shake });
  };
  const strike = (e) => {
    const a = e.def.attack; e.act = 'rec'; e.t = 0; e.dur = a.rec; e.cd = a.cd * R.range(0.8, 1.3); W.emit({ t: 'foeStrike', id: e.id, kind: e.kind, x: e.x, z: e.z, yaw: e.yaw });
    if (a.dash) W.hop(e, e.yaw, a.len * 0.9);
    a.after?.(W, e, a);
    if (e.elite?.strike && (touchesPlayer(e) || e.eliteId !== 'burning')) e.elite.strike(W, e);
  };
  const touchesPlayer = (e) => Math.hypot(P.x - e.x, P.z - e.z) < (e.def.attack.r || 2) + 0.6;

  // Play the recorded path backwards, two samples a tick; a rewinding elite gets the life back it had then.
  const rewind = (e) => {
    if (!e.rwOn) { e.rwOn = true; e.act = 'move'; e.t = 0; W.emit({ t: 'rewind', id: e.id, x: e.x, z: e.z }); for (const h of S.hazards) if (h.owner === e && h.t < h.wind) h.off = true; }
    e.wx = e.wz = 0; e.ghost = false; e.rw -= W.dt; const H = e.H;
    for (let i = 0; i < 2 && H && e.hn > 1; i++) { e.hn--; e.hi = (e.hi - 1 + HN) % HN; const x = H[e.hi * 3], z = H[e.hi * 3 + 1]; if (zone.walkable(x, z, e.r * 0.8)) { e.x = x; e.z = z; } if (e.rwHeal) e.hp = Math.max(e.hp, Math.min(e.maxHp, H[e.hi * 3 + 2])); }
    if (e.rw <= 0 || !H || e.hn <= 1) { e.rw = 0; e.rwOn = false; e.rwHeal = false; e.cd = Math.max(e.cd, 0.4); }
  };

  W.stepFoes = () => {
    const L = S.foes, dt = W.dt; let tokens = 2 + S.stage * 0.6 + S.lean * 2; W.dragX = W.dragZ = 0;
    for (const e of L) if (e.act === 'wind' && e.hp > 0) tokens -= e.def.token || 0;
    for (const e of L) {
      if (e.hp <= 0) continue;
      e.px = e.x; e.pz = e.z; e.flash = Math.max(0, e.flash - dt * 7); e.wx = e.wz = 0;
      W.tickStatus(e); if (e.hp <= 0) continue;
      if (e.boss) { W.runBoss(e); continue; }
      const held = e.frozen > 0 || e.stun > 0 || S.cine;
      if (e.hist) record(e, S.tick);
      if (!held) {
        e.t += dt; e.cd -= dt * (1 + S.lean * 0.4); e.elite?.tick?.(W, e); e.def.tick?.(W, e); if (e.hp <= 0) continue;
        e.spd = (e.rally > S.time ? 1.25 : 1) * (e.frenzy || 1);
        const d = Math.hypot(W.tx - e.x, W.tz - e.z);
        if (e.rw > 0) rewind(e);
        else if (e.act === 'spawn') { if (e.t >= e.dur) { e.act = 'move'; e.t = 0; } }
        else if (e.act === 'move') { const want = BRAINS[e.def.brain](W, e, d); if (want && e.cd <= 0 && !S.over && (!e.def.token || tokens >= e.def.token)) { tokens -= e.def.token || 0; attack(e); } }
        else if (e.act === 'wind') { if (e.t >= e.dur) strike(e); }
        else if (e.t >= e.dur) { e.act = 'move'; e.t = 0; }
      }
      const c = W.chill(e) * (1 + S.lean * 0.15) * e.spd; pos.x = e.x + (e.wx * c + e.kx) * dt; pos.z = e.z + (e.wz * c + e.kz) * dt;
      const f = Math.exp(-dt * 7); e.kx *= f; e.kz *= f;
      zone.collider.push(pos, e.r * 0.85); if (!zone.inside(pos.x, pos.z, 1.2)) { pos.x = e.x; pos.z = e.z; }
      e.moved = Math.hypot(pos.x - e.x, pos.z - e.z) / dt; e.x = pos.x; e.z = pos.z;
      if (Math.hypot(e.x - P.x, e.z - P.z) > 30 && W.spawnPoint(pos, true)) { e.x = e.px = pos.x; e.z = e.pz = pos.z; e.act = 'spawn'; e.t = 0; e.dur = 0.4; }
    }
    for (let i = 0; i < L.length; i++) { const a = L[i]; if (a.hp <= 0) continue;
      for (let j = i + 1; j < L.length; j++) { const b = L[j]; if (b.hp <= 0) continue; const dx = b.x - a.x, dz = b.z - a.z, m = a.r + b.r; if (dx > m || dx < -m || dz > m || dz < -m) continue; const d = Math.hypot(dx, dz); if (d >= m) continue; const n = d || 1, o = (m - d) * 0.3 / n, t = a.mass + b.mass, ka = a.boss ? 0 : b.boss ? 1 : b.mass / t, kb = b.boss ? 0 : a.boss ? 1 : a.mass / t; a.x -= (dx || 0.01) * o * ka; a.z -= dz * o * ka; b.x += (dx || 0.01) * o * kb; b.z += dz * o * kb; } }
    let n = 0; for (const e of L) if (!e.dead) L[n++] = e; L.length = n;
  };
}
