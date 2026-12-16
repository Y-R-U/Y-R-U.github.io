import { BOSSES } from '../data/bosses.js';
import { freshStatus } from './combat.js';

// Boss runner. A boss is an ordinary foe (so every hit, status and boon works on it) driven by a script from
// js/data/bosses.js:  intro -> walk <-> move -> stagger at each phase threshold -> dying.
//   moves[id] = { dur, rest, need?(W,b,dist), cues:[[seconds, (W,b)=>{}], ...], each?(W,b,t) }
//   phases[n] = { at: hp fraction it ends at, moves:[[id, weight]], rest, speed }
// Everything the renderer needs is on the foe: b.act, b.move, b.t, b.dur, b.phase, b.y, b.open.
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), D = { x: 0, z: 0 }, pos = { x: 0, z: 0 };
export function installBoss(W) {
  const { S, P, R, zone } = W;
  W.spawnBoss = (id, x, z, o = {}) => {
    const def = BOSSES[id], k = W.scale(); if (def.at) { x = def.at.x; z = def.at.z; }
    const b = { id: o.id ?? -1 - (def.mini ? 1 : 0), kind: id, def, body: def.body || id, boss: true, mini: !!def.mini, solid: def.solid !== false, scale: def.scale || 1, x, z, px: x, pz: z, y: def.drop ? 40 : def.seatY || 0, wx: 0, wz: 0, kx: 0, kz: 0, yaw: 0, r: def.r, h: def.h, hp: def.hp * (def.flat ? W.zd.hp : k.hp) * (def.hpK || 1), maxHp: 0, dmg: (def.flat ? W.zd.dmg * 1.3 : k.dmg) * (def.dmgK || 1), speed: def.speed, mass: 40, armour: def.armour || 0,
      act: 'intro', t: 0, dur: def.intro, sc: 1, bt: 0, cd: 0, st: freshStatus(), frozen: 0, stun: 0, flash: 0, seed: 0.5, elite: null, eliteId: null, dead: false, swept: -1, hitAt: -9, phase: 0, move: null, last: '', rest: 1, cue: 0, open: false, immune: true, lift: 0 };
    if (W.zd.bossHp && id === W.zd.boss) { b.hp = W.zd.bossHp; b.dmg = W.zd.bossDmg; }   // endless sets its own
    b.maxHp = b.hp; S.foes.push(b); if (def.mini) S.mini = b; else S.boss = b; if (def.solid !== false && def.mini) S.boss ??= null;
    if (o.quiet) return b;
    S.cine = { kind: def.mini ? 'mini' : 'boss', t: 0, dur: def.intro, x, z: z + (def.camZ || 0), name: def.name, title: def.title };
    W.emit({ t: 'bossIntro', id, x, z, name: def.plate || def.name, title: def.title, line: def.line || '', mini: !!def.mini, dur: def.intro }); return b;
  };
  W.runBoss = (b) => {
    b.flash = Math.max(0, b.flash - W.dt * 9);
    const def = b.def, dt = W.dt, ph = def.phases[b.phase]; b.t += dt;
    const dx = P.x - b.x, dz = P.z - b.z, dist = Math.hypot(dx, dz), turn = (k) => { b.yaw += wrap(Math.atan2(P.x - b.x, P.z - b.z) - b.yaw) * Math.min(1, dt * k); };
    if (b.act === 'husk') { def.husk(W, b, dt); return; }
    if (b.act === 'emerge') return;
    if (b.act === 'intro') {
      def.introStep?.(W, b, dt);
      if (def.drop) { const k = Math.min(1, b.t / 0.85); const was = b.y; b.y = 40 * (1 - k * k); if (was > 0 && b.y <= 0) { W.emit({ t: 'quake', x: b.x, z: b.z, k: 1 }); W.crush(b); } } else turn(6);
      if (b.t >= b.dur) { b.act = 'walk'; b.t = 0; b.rest = 0.7; b.immune = !!def.shell; b.y = 0; }
      return;
    }
    if (b.act === 'dying') { if (b.t >= b.dur) { b.dead = true; W.bossGone(b); } return; }
    if (S.over) return;
    if (def.beat) { const L = def.beat(b), n = Math.floor((b.bt += dt) / L); if (n !== b.beatN) { b.beatN = n; W.emit({ t: 'beat', id: b.kind, n, bar: n % 4 === 0, x: b.x, z: b.z }); } }
    def.tick?.(W, b, dt);
    if (b.frozen > 0) return;
    if (b.phase < def.phases.length - 1 && b.hp < b.maxHp * ph.at && b.act !== 'stagger') {
      b.phase++; b.act = 'stagger'; b.t = 0; b.dur = def.stagger || 1.9; b.immune = true; b.open = false; W.pull = null; b.move = null; b.wx = b.wz = 0;
      for (const h of S.hazards) if (h.owner === b && h.t < h.wind) h.off = true;
      W.emit({ t: 'bossPhase', id: b.kind, phase: b.phase, x: b.x, z: b.z }); if (dist < b.r + 6) { P.kx = dx / (dist || 1) * 17; P.kz = dz / (dist || 1) * 17; } def.onPhase?.(W, b); return;
    }
    if (b.act === 'stagger') { if (b.t >= b.dur) { b.act = 'walk'; b.t = 0; b.rest = 0.5; b.immune = !!def.shell; } return; }
    const fury = 1 + (S.fightT > (def.enrage || 150) ? Math.min(2, (S.fightT - (def.enrage || 150)) / 60) : 0);
    if (b.act === 'walk') {
      turn(2.6); b.rest -= dt * fury;
      if (dist > b.r + 1.6) { if (def.arena) { D.x = dx / dist; D.z = dz / dist; } else W.nav.dir(b.x, b.z, P.x, P.z, D); b.wx = D.x * b.speed * ph.speed; b.wz = D.z * b.speed * ph.speed; }
      if (b.rest <= 0 && (!def.beat || b.bt - b.beatN * def.beat(b) < dt * 1.01)) {
        const l = ph.moves.filter(([id]) => id !== b.last && (!def.moves[id].need || def.moves[id].need(W, b, dist))); let sum = 0; for (const m of l) sum += m[1];
        if (b.force && def.moves[b.force]) { l.length = 0; l.push([b.force, 1]); sum = 1; b.force = null; }
        if (l.length) { let r = R() * sum, id = l[0][0]; for (const m of l) { if ((r -= m[1]) <= 0) { id = m[0]; break; } } b.move = id; b.last = id; b.act = 'move'; b.t = 0; b.cue = 0; b.sc = def.beat ? def.beat(b) : 1; b.dur = def.moves[id].dur * b.sc; b.aimX = P.x; b.aimZ = P.z; W.emit({ t: 'bossMove', id: b.kind, move: id, x: b.x, z: b.z }); } else b.rest = 0.3;
      }
    } else if (b.act === 'move') {
      const m = def.moves[b.move]; if (m.turn) turn(m.turn);
      while (b.cue < m.cues.length && b.t >= m.cues[b.cue][0] * b.sc) m.cues[b.cue++][1](W, b, fury);
      m.each?.(W, b, b.t / b.sc);
      if (b.t >= b.dur) { b.act = 'walk'; b.t = 0; b.y = 0; b.rest = ph.rest * (m.rest ?? 1); b.move = null; b.open = false; b.lift = 0; W.pull = null; }
    }
    // Run-away clock: a boss nobody is fighting gets better.
    if (dist > 26 && !def.mini && !def.final) { b.hp = Math.min(b.maxHp, b.hp + b.maxHp * 0.012 * dt); }
    pos.x = b.x + b.wx * dt; pos.z = b.z + b.wz * dt;
    if (def.arena) { const a = W.zd.arena; pos.x = Math.max(a.x0, Math.min(a.x1, pos.x)); pos.z = Math.max(a.z0, Math.min(a.z1, pos.z)); } else zone.collider.push(pos, b.r * 0.7);
    b.moved = Math.hypot(pos.x - b.x, pos.z - b.z) / dt; b.x = pos.x; b.z = pos.z; if (def.arena && b.moved > 0.2) W.crush(b);
  };
  // A house walks through street furniture. Buildings and the Anchor survive; lane 3 may take over.
  W.crush = (b) => { const L = []; zone.collider.near(b.x, b.z, b.r * 0.95, (k) => { if (k.bld === undefined && k.kind !== 'anchor' && !k.secret) L.push(k); }); for (const k of L) { zone.collider.remove(k); k.solid = false; k.stage = 3; W.emit({ t: 'crush', id: k.id, x: k.x, z: k.z }); } if (L.length) W.nav.rebuild(b.x - 8, b.z - 8, b.x + 8, b.z + 8); };
  W.bossDown = (b) => {
    if (b.def.onDown?.(W, b)) return;
    b.dead = false; b.hp = 0.0001; b.act = 'dying'; b.t = 0; b.dur = b.def.death || 3; b.immune = true; b.open = false; b.lift = 0; W.pull = null; b.move = null;
    S.hazards.length = 0; S.safe = null; S.tether = null; S.invert = 0; W.pull = null; S.strobe = 0; b.hidden = false; for (const e of S.foes) if (e !== b && !e.boss) W.killFoe(e, { purify: true });
    W.emit({ t: 'bossDying', id: b.kind, x: b.x, z: b.z, dur: b.dur, mini: b.mini }); S.run.kills[b.kind] = 1; if (!b.mini) { P.inv = 99; S.run.bossT = S.fightT; }
  };
}
