// What the creatures want and what they do about it. No three.js, no Math.random: the same seed and the same player give the same fight.
// Everything that is drawn reads mob.act / mob.sub / mob.phase / mob.u; everything that hurts goes out through `out`.
import { KINDS, BRAIN, LEVEL, stats } from './data.js';
import { createNav, boundsOf, rectDistance } from './nav.js';
const { sin, cos, PI, min, max, hypot, atan2, abs } = Math;
export const wrap = a => a - 2 * PI * Math.floor((a + PI) / (2 * PI));
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const TEMPER = BRAIN.temper, BUSY = new Set(['attack', 'hit', 'stagger', 'defeat', 'notice', 'arrive', 'shift', 'gone', 'taunt']);

// out: { attack(info), entity(id, amount, dir, info), defeat(mob), event(e) }, all optional
export function createBrain({ world, sim = null, out = {}, seed = 1, idles = {}, shots = true }) {
  let rest = 0, last = null;       // nobody starts before this: a breath between one creature's turn and the next
  const { halfW, halfD } = boundsOf(world), nav = createNav({ world, halfW, halfD, cell: Math.max(BRAIN.cell, Math.sqrt(halfW * halfD) / 100) }), mobs = [], flying = [], pools = []; let t = 0, serial = 0, queue = [], turn = 0, checkAt = 0;
  const emit = (type, m, more) => out.event?.({ type, mob: m, ...more });
  const low = r => !!(r.tag && sim?.get?.(r.tag)) || r.tag === 'npc';
  const act = (m, state, a = state, dur = 1, sub = null) => { m.state = state; m.act = a; m.sub = sub; m.t = 0; m.dur = dur; m.u = 0; m.phase = null; };
  const D = (m, p) => hypot(p.x - m.x, p.z - m.z), say = (m, s) => { m.note = s; };
  const val = (m, k) => m.stage === 2 && m.def.phase2[k] !== undefined ? m.def.phase2[k] : m.def[k];
  const R = m => val(m, 'radius') * m.size;
  // m.own(m, dt, player, hands): somebody else decides what it does (js/game/happen). m.foe: another creature it is after instead of the hero, m.side: whose side it is on
  const hands = { go: (...a) => go(...a), slow: (...a) => slow(...a), turn: (...a) => turnTo(...a), act: (...a) => act(...a) }, asFoe = o => Object.assign(o.seen1 ||= {}, { x: o.x, z: o.z, r: o.radius, y: 0.6, h: o.def.height * o.size, speed: o.speed, vx: o.vx, vz: o.vz, mob: o });

  function spawn(kind, { twin = null, x, z, level = 1, seed: s = ++serial * 7919 + seed, home = null, up = true } = {}) {
    const def = KINDS[kind], S = stats(kind, level), e = twin ? sim?.get(twin) : null; if (twin && !e) throw new Error('no such thing: ' + twin);
    const m = { id: ++serial, name: `${kind}-${serial}`, kind, def, stats: S, level: S.level, size: S.size, seed: s, rnd: rng(s), twin, x: x ?? e?.x ?? 0, z: z ?? e?.z ?? 0, yaw: 0, vx: 0, vz: 0, spin: 0, speed: 0, air: 0, hp: 1, health: S.hp, max: S.hp, temper: def.boss || S.level < BRAIN.temper.from ? '' : ['sly', 'bold', ''][(s >>> 0) % 3], again: false, tricked: false, held: 0, poise: 0, stage: def.boss ? 1 : 0, state: 'idle', act: 'idle', sub: null, phase: null, t: 0, u: 0, dur: 1, face: 0, hitB: 0, hitS: 0, sneak: false, bare: false, up: true,
      path: null, leg: 0, want: null, planAt: 0, search: null, stuck: 0, lost: 0, aware: 0, cool: 0, cools: {}, slot: s % 628 / 100, slotAt: 0, token: false, player: null, idleAt: 0, attack: null };
    const spot = nav.openSpot(m.x, m.z, R(m) + 0.02); if (spot) Object.assign(m, spot);
    m.home = home || { x: m.x, z: m.z }; m.yaw = m.rnd() * 6.28 - PI; m.radius = R(m); m.link = twin && sim?.addMob ? sim.addMob({ id: 'mob:' + m.name, twin, boss: !!def.boss, up }) : null; if (m.link && e.step === 3) m.link.up = false;
    if (!up || m.link && !m.link.up) { act(m, 'gone', 'gone', 1e9); m.up = false; m.health = 0; m.hp = 0; } else act(m, 'arrive', 'arrive', 1.4); mobs.push(m); emit('spawn', m); return m;
  }
  const remove = m => { const i = mobs.indexOf(m); if (i >= 0) mobs.splice(i, 1); queue = queue.filter(q => q !== m); if (m.link) sim.mobs.delete(m.link.id); emit('remove', m); };

  // ---- getting about
  function plan(m, x, z) { m.want = { x, z }; if (nav.straight(m.x, m.z, x, z, R(m) + 0.02)) { m.path = [[x, z]]; m.leg = 0; m.search = null; m.planAt = t + 0.35; return; } if (!m.search) { m.search = nav.search(m.x, m.z, x, z, R(m)); if (!queue.includes(m)) queue.push(m); } m.planAt = t + 0.6; }
  function think() { let left = BRAIN.search; while (queue.length && left > 0) { const m = queue[0]; if (!m.search) { queue.shift(); continue; } left -= nav.step(m.search, left) + 20; if (m.search.done) { queue.shift(); if (m.search.path) { m.path = m.search.path; m.leg = m.path.length > 1 ? 1 : 0; m.reached = m.search.reached; } else m.path = null; m.search = null; } } }
  // heads for x, z at the given pace; true once there
  function go(m, dt, x, z, pace, { near = 0.12, face = null } = {}) {
    if (hypot(x - m.x, z - m.z) < near) { slow(m, dt); m.stuck = 0; if (face) turnTo(m, dt, face); return true; }
    if (!m.want || hypot(m.want.x - x, m.want.z - z) > 0.35 || t > m.planAt + (m.path ? 1.5 : 0)) if (t > m.planAt || !m.path) plan(m, x, z);
    const p = m.path; if (!p) { slow(m, dt); return false; } while (m.leg < p.length - 1 && (hypot(p[m.leg][0] - m.x, p[m.leg][1] - m.z) < 0.16 || nav.straight(m.x, m.z, p[m.leg + 1][0], p[m.leg + 1][1], R(m) + 0.01))) m.leg++;
    const q = p[m.leg], last = m.leg === p.length - 1; let dx = q[0] - m.x, dz = q[1] - m.z, d = hypot(dx, dz); if (last && d < near) { slow(m, dt); return hypot(x - m.x, z - m.z) < near * 2; } dx /= d || 1; dz /= d || 1;
    if (last) pace = min(pace, 0.35 + d * 3.2); const off = abs(wrap(atan2(dx, dz) - m.yaw)); if (!face && off > 0.9) pace *= max(0.12, 1 - (off - 0.9) * 0.8);
    steer(m, dt, dx * pace, dz * pace); turnTo(m, dt, face || { x: m.x + dx, z: m.z + dz });
    const x0 = m.x, z0 = m.z; step(m, dt); const got = hypot(m.x - x0, m.z - z0); if (pace > 0.2 && got < m.speed * dt * 0.25 + 1e-5 && off < 1.2) { m.stuck += dt; if (m.stuck > 0.35) { m.path = null; m.search = null; m.planAt = 0; if (m.stuck > 1.0) { unstick(m); m.stuck = 0; } } } else m.stuck = max(0, m.stuck - dt * 2); return false;
  }
  const steer = (m, dt, vx, vz) => { const a = m.def.accel * dt, dx = vx - m.vx, dz = vz - m.vz, d = hypot(dx, dz), k = d > a ? a / d : 1; m.vx += dx * k; m.vz += dz * k; };
  const slow = (m, dt) => { steer(m, dt, 0, 0); if (hypot(m.vx, m.vz) > 1e-3) step(m, dt); };
  function step(m, dt) { nav.move(m, m.vx * dt, m.vz * dt, R(m)); }
  function turnTo(m, dt, p, k = 1) { const d = wrap(atan2(p.x - m.x, p.z - m.z) - m.yaw), w = val(m, 'turn') * k, s = max(-w, min(w, d * 7)); m.spin = s; m.yaw = wrap(m.yaw + (abs(s * dt) > abs(d) ? d : s * dt)); return abs(d); }
  function unstick(m) { const p = nav.nearestFree(m.x + (m.rnd() - 0.5) * 0.3, m.z + (m.rnd() - 0.5) * 0.3, R(m)); if (p && hypot(p.x - m.x, p.z - m.z) < 1.2) { m.x = p.x; m.z = p.z; m.unstuck = (m.unstuck || 0) + 1; } m.path = null; m.search = null; }

  // ---- senses
  function perceive(m, p) {
    if (!p || p.hidden) return 0; const d = D(m, p), def = m.def, q = m.aware ? 1 : p.quiet ?? 1; if (d > def.sight * (m.aware ? 1.5 : q)) return 0; if (d < def.hearing * q * (p.speed > 1.8 ? 1.4 : p.speed > 0.1 ? 1 : 0.8)) return nav.sees(m.x, m.z, p.x, p.z, low) ? 1 : 0.4;
    if (!m.aware && abs(wrap(atan2(p.x - m.x, p.z - m.z) - m.yaw)) > def.cone) return 0; return nav.sees(m.x, m.z, p.x, p.z, low) ? 1 : 0;
  }
  function alarm(m) { for (const o of mobs) if (o !== m && o.up && !o.aware && !BUSY.has(o.state) && D(o, m) < BRAIN.alert) { o.aware = 1; o.lost = 0; o.cool = 0.8 + o.rnd(); notice(o); } }
  function notice(m) { m.aware = 1; m.lost = 0; act(m, 'notice', 'notice', m.def.notice * (0.85 + 0.3 * m.rnd())); emit('notice', m); }

  // ---- fighting
  const fighting = () => mobs.filter(m => m.up && m.aware && m.state !== 'return');
  // from how far a blow is worth starting: a small one has short arms
  const far = (m, a) => a.lunge || a.shots ? a.range[1] : min(a.range[1], a.reach * m.size * 0.95);
  function choose(m, p, d) {
    const A = val(m, 'attacks'), l = []; let sum = 0;
    for (const k in A) { const a = A[k]; if (a.from > m.level || a.phase && a.phase !== m.stage || (m.cools[k] || 0) > t) continue; const e = d - (p.r ?? 0.24); if (e < a.range[0] || e > far(m, a)) continue; if ((a.lunge || a.shots) && !nav.sees(m.x, m.z, p.x, p.z, a.shots ? low : () => false)) continue; sum += a.weight; l.push([k, sum]); }
    if (!l.length) return null; const r = m.rnd() * sum; return l.find(q => r <= q[1])[0];
  }
  function begin(m, name) { const a = m.def.attacks[name]; act(m, 'attack', name, 1); m.attack = a; m.phase = 'wind'; m.dealt = false; m.shot = 0; m.token = true; m.vx *= 0.3; m.vz *= 0.3; emit('wind', m, { attack: name }); }
  function hitPlayer(m, p, a, dir) { if (m.dealt || !p || p.safe) return false; m.dealt = true; const l = hypot(dir.x, dir.z) || 1; if (p.mob) { hit(p.mob, a.dmg * m.stats.dmg, dir, { by: m.name, push: a.push }); emit('landed', m, { attack: m.act, on: p.mob }); return true; } out.attack?.({ mob: m, attack: m.act, amount: Math.round(a.dmg * m.stats.dmg * 10) / 10, dir: { x: dir.x / l, z: dir.z / l }, push: a.push, venom: a.venom || 0, x: p.x, z: p.z }); emit('landed', m, { attack: m.act }); return true; }
  // what else the blow reaches: this is how rooms get wrecked
  function hitThings(m, a, x, z, r, dir) { if (!sim) return; const l = hypot(dir.x, dir.z) || 1, d = { x: dir.x / l, z: dir.z / l }; for (const e of sim.list()) { if (e.id === m.twin || e.health <= 0 || e.state === 'away' || m.struck?.has(e.id) || abs(e.x - x) > r + 1.6 || abs(e.z - z) > r + 1.6) continue; const q = sim.rectsOf(e); if (!(q.length ? q.some(k => rectDistance(k, x, z) < r) : hypot(e.x - x, e.z - z) < r * 0.7)) continue; (m.struck ||= new Set()).add(e.id); const amount = Math.round(a.dmg * m.stats.dmg * BRAIN.furniture * (m.def.boss ? 1.6 : 1) * 10) / 10; if (out.entity) out.entity(e.id, amount, d, { mob: m, attack: m.act }); else sim.hit(e.id, amount, d, m.name); emit('smash', m, { entity: e.id }); if (m.struck.size > 2) break; } }
  function fire(m, a, p, i) {
    const s = a.shots, n = s.n, ex = p ? p.x + (p.vx || 0) * 0.25 : m.x + sin(m.yaw), ez = p ? p.z + (p.vz || 0) * 0.25 : m.z + cos(m.yaw), h = m.size * (m.kind === 'king' ? 1.0 : m.def.height * 0.85), k = n > 1 ? i / (n - 1) - 0.5 : 0, x = m.x + sin(m.yaw) * R(m), z = m.z + cos(m.yaw) * R(m);
    let yaw = atan2(ex - x, ez - z), d = max(0.6, hypot(ex - x, ez - z)); if (abs(wrap(yaw - m.yaw)) > 0.9) yaw = m.yaw; yaw += k * s.spread + (m.rnd() - 0.5) * 0.06; if (s.lob) d *= 0.75 + 0.5 * m.rnd();
    const g = s.lob ? 7.5 : 5.5, aim = s.lob ? 0 : 0.95; let vy = s.up, time; if (s.lob) time = (vy + Math.sqrt(vy * vy + 2 * g * h)) / g; else { time = d / s.speed; vy = (aim - h) / time + 0.5 * g * time; } const v = d / time, b = { kind: s.kind, mob: m, a, x, y: h, z, vx: sin(yaw) * v, vy, vz: cos(yaw) * v, g, r: s.r, t: 0, life: 3.5, seed: m.rnd(), land: s.lob ? { x: x + sin(yaw) * d, z: z + cos(yaw) * d, time } : null }; flying.push(b); emit('shot', m, { shot: b });
  }
  function strike(m, dt, p) {
    const a = m.attack, reach = a.reach * m.size, r = p?.r ?? 0.24;
    if (a.shots) { while (m.shot < a.shots.n && m.u >= (a.shots.n > 1 ? m.shot / a.shots.n * 0.8 + 0.1 : 0.3)) fire(m, a, p, m.shot++); return; }
    if (a.lunge) { const near = p ? max(0, D(m, p) - R(m) - r - (a.stop ?? BRAIN.stop)) : 9, ahead = p && (p.x - m.x) * m.lx + (p.z - m.z) * m.lz > 0, v = ahead ? min(a.lunge / a.strike, near / max(dt, 1e-3)) : a.lunge / a.strike, x = m.x, z = m.z; m.vx = m.lx * v; m.vz = m.lz * v; const clear = nav.move(m, m.vx * dt, m.vz * dt, R(m)); m.air = (a.hop || 0) * sin(PI * m.u); void clear; if (v * dt > 1e-3 && hypot(m.x - x, m.z - z) < v * dt * 0.4) { if (!m.bumped) { m.bumped = true; m.struck = null; hitThings(m, a, m.x + m.lx * R(m) * 1.2, m.z + m.lz * R(m) * 1.2, R(m) * 0.9, { x: m.lx, z: m.lz }); emit('bump', m); } if (!a.hop && !a.sweep) m.t = m.dur; } }
    if (p) { const dx = p.x - m.x, dz = p.z - m.z, d = hypot(dx, dz), off = abs(wrap(atan2(dx, dz) - m.yaw)); if (d - r < reach && (off < a.arc || d < R(m) + r) && (a.sweep || a.lunge || m.u > 0.25) && nav.sees(m.x, m.z, p.x, p.z, low)) hitPlayer(m, p, a, d > 0.01 ? { x: dx, z: dz } : { x: sin(m.yaw), z: cos(m.yaw) }); }
    if (!m.swept && m.u > 0.45) { m.swept = true; if (a.sweep) { m.struck = null; hitThings(m, a, m.x, m.z, reach, { x: sin(m.yaw), z: cos(m.yaw) }); } else if (!m.dealt) { m.struck = null; hitThings(m, a, m.x + sin(m.yaw) * reach * 0.65, m.z + cos(m.yaw) * reach * 0.65, reach * 0.8, { x: sin(m.yaw), z: cos(m.yaw) }); } }
  }
  function attack(m, dt, p) {
    const a = m.attack, W = a.wind * m.stats.wind;
    if (m.phase === 'wind' && !m.tricked && m.level >= TEMPER.feint && !m.def.boss && m.u > 0.42) { m.tricked = true; if (p && !a.shots && m.rnd() < TEMPER.trick) { m.token = false; m.attack = null; m.cool = t + TEMPER.after; rest = t; last = m; m.slotAt = 0; act(m, 'circle', 'wait'); emit('feint', m); return; } }
    if (m.phase === 'wind') { m.dur = W; if (p && m.u < 0.75) turnTo(m, dt, p, 0.8); else m.spin = 0; slow(m, dt); m.face = p ? max(-0.9, min(0.9, wrap(atan2(p.x - m.x, p.z - m.z) - m.yaw))) : 0; if (m.t >= W) { m.phase = 'strike'; m.t = 0; m.u = 0; m.dur = a.strike; m.swept = m.bumped = false; m.struck = null; m.spin = 0; m.lx = sin(m.yaw); m.lz = cos(m.yaw); emit('strike', m, { attack: m.act }); } }
    else if (m.phase === 'strike') { m.dur = a.strike; m.u = min(1, m.t / m.dur); strike(m, dt, p); if (m.t >= m.dur) { m.phase = 'recover'; m.t = 0; m.u = 0; m.dur = a.recover; m.air = 0; if (a.lunge) { m.vx *= 0.25; m.vz *= 0.25; } emit('recover', m, { attack: m.act, missed: !m.dealt && !a.shots }); } }
    else { m.dur = a.recover; slow(m, dt); m.spin = 0; if (m.t >= m.dur) { m.cools[m.act] = t + a.cool * (0.8 + 0.5 * m.rnd()); m.cool = t + BRAIN.again[m.def.boss ? 1 : 0] * (0.7 + 0.6 * m.rnd()); m.token = false; m.attack = null; m.slotAt = 0; last = m; rest = t + BRAIN.rest * max(0.35, 1 - m.level / 20); m.tricked = false; m.held = 0; m.again = m.temper === 'bold' && !m.again && m.rnd() < TEMPER.twice; if (m.again) { m.cool = t + 0.15; m.cools[m.act] = t; } act(m, 'circle', 'wait'); } }
  }

  // ---- one creature, one tick
  function live(m, dt, p) {
    m.t += dt; m.u = min(1, m.t / m.dur); m.spin = 0; m.poise = max(0, m.poise - dt * 0.10 * m.max); m.radius = R(m); const d = p ? D(m, p) : 99; m.player = p ? { x: p.x, y: p.y ?? 1.5, z: p.z } : null; m.sneak = false;
    if (!BUSY.has(m.state)) { const see = perceive(m, p); if (see) { m.lost = 0; m.seen = { x: p.x, z: p.z }; if (!m.aware && m.state !== 'return') { m.wary = (m.wary || 0) + dt * see * (d < m.def.hearing ? 4 : 2); if (m.wary > 0.45) { notice(m); alarm(m); return; } } } else { m.wary = max(0, (m.wary || 0) - dt); if (m.aware) m.lost += dt; } }
    if (m.own && !BUSY.has(m.state)) { m.aware = 0; m.wary = 0; m.token = false; m.state = 'idle'; m.own(m, dt, p, hands); m.speed = hypot(m.vx, m.vz); return; }
    const far = p ? hypot(p.x - m.home.x, p.z - m.home.z) : 99; if (m.aware && !BUSY.has(m.state) && m.state !== 'return' && (!p || m.lost > BRAIN.forget || far > m.def.leash + 1 && hypot(m.x - m.home.x, m.z - m.home.z) > m.def.leash * 0.75)) { m.aware = 0; m.token = false; act(m, 'return', 'move'); emit('giveup', m); }
    m.face = p && m.aware ? max(-0.9, min(0.9, wrap(atan2(p.x - m.x, p.z - m.z) - m.yaw))) : 0; const pace = m.stats.speed * (m.slow > 0 ? 1 - m.slowBy : 1), walk = m.def.walk && val(m, 'walk') * pace, run = val(m, 'run') * pace; if (m.slow > 0) m.slow -= dt;
    switch (m.state) {
      case 'idle': if (m.aware) act(m, 'chase', 'move'); else idle(m, dt, walk); break;
      case 'notice': slow(m, dt); if (p) turnTo(m, dt, p, 0.7); if (m.t >= m.dur) { act(m, 'chase', 'move'); m.cool = max(m.cool, t + m.rnd() * 0.6); } break;
      case 'chase': case 'circle': hunt(m, dt, p, d, walk, run); break;
      case 'taunt': slow(m, dt); if (p) turnTo(m, dt, p); if (m.t >= m.dur) act(m, 'circle', 'wait'); break;
      case 'attack': attack(m, dt, p); break;
      case 'hit': slide(m, dt); if (m.t >= m.dur) act(m, m.aware ? 'chase' : 'idle', 'move'); break;
      case 'stagger': slide(m, dt); if (m.t >= m.dur) { m.poise = 0; act(m, 'chase', 'move'); m.cool = t + 0.5; } break;
      case 'shift': { const hop = m.u > 0.24 && m.u < 0.46; if (hop) nav.move(m, m.lx * 1.9 * m.size / (0.22 * m.dur) * dt, m.lz * 1.9 * m.size / (0.22 * m.dur) * dt, R(m)); m.vx = m.vz = 0; if (p && m.u > 0.7) turnTo(m, dt, p); if (m.t >= m.dur) { act(m, 'chase', 'move'); m.cool = t + 0.3; } break; }
      case 'return': { const at = go(m, dt, m.home.x, m.home.z, run * 0.55, { near: 0.35 }); m.act = 'move'; m.health = min(m.max, m.health + m.max * 0.12 * dt); m.hp = m.health / m.max; if (at || m.t > 40) { m.idleAt = 0; act(m, 'idle', 'idle', 0); } break; }
      case 'arrive': m.vx = m.vz = 0; if (m.t >= m.dur) { act(m, 'idle', 'idle', 0); } break;
      case 'defeat': defeated(m, dt, p); break;
      case 'gone': m.vx = m.vz = 0; break;
    }
    m.speed = hypot(m.vx, m.vz); if (m.act === 'wait' && m.speed > 0.25) m.act = 'move'; else if (m.act === 'move' && m.speed < 0.12 && (m.state === 'chase' || m.state === 'circle')) m.act = 'wait';
  }
  function idle(m, dt, walk) {
    if (m.t >= m.dur) { const l = idles[m.kind] || { sniff: 3 }, r = m.rnd(); if (r < 0.32) { const a = m.rnd() * 6.28, q = 0.5 + m.rnd() * 1.3, c = nav.openCell(m.home.x + sin(a) * q, m.home.z + cos(a) * q, R(m) + 0.04); if (c >= 0) { m.stroll = { x: (c % nav.W + 0.5) * nav.cell - halfW, z: ((c / nav.W | 0) + 0.5) * nav.cell - halfD }; act(m, 'idle', 'move', 6); return; } } m.stroll = null; const names = Object.keys(l), n = names[m.rnd() * names.length | 0]; act(m, 'idle', 'idle', l[n], n); }
    if (m.stroll) { if (go(m, dt, m.stroll.x, m.stroll.z, walk)) { m.stroll = null; m.t = m.dur; } } else slow(m, dt);
  }
  // the ring round the player: everyone keeps an angle of their own, only a few may come in
  function hunt(m, dt, p, d, walk, run) {
    if (!p) return; const pack = fighting().filter(o => o.side === m.side), most = max(...pack.map(o => LEVEL.attackers(o.level))), busy = pack.filter(o => o.token).length, keep = val(m, 'keep') * (0.9 + 0.1 * m.size) * (m.temper === 'bold' ? TEMPER.near : 1), seen = m.temper === 'sly' && p.face && (m.x - p.x) * p.face.x + (m.z - p.z) * p.face.z > 0.5 * d && pack.length > 1 && (m.held += dt) < TEMPER.wait, see = m.lost === 0, ready = !seen && t > m.cool && (t > rest || last === m || p.mob) && see && (m.token || busy < most);
    if (ready) { const n = choose(m, p, d); if (n && abs(wrap(atan2(p.x - m.x, p.z - m.z) - m.yaw)) < 0.6) { begin(m, n); return; } }
    if (!see) { const g = m.seen || m.home; m.state = 'chase'; m.act = 'move'; if (go(m, dt, g.x, g.z, run, { near: 0.5 })) { m.lost += dt * 2; m.act = 'wait'; } return; }
    if (ready && !pack.some(o => o !== m && !o.token && o.cool < m.cool - 0.4 && D(o, p) < d)) {        // come in close
      const A = val(m, 'attacks'); let best = 0, away = 0; for (const k in A) if (!(A[k].from > m.level) && !(A[k].phase && A[k].phase !== m.stage) && (m.cools[k] || 0) <= t) { if (A[k].range[0] < 1) best = max(best, far(m, A[k]) * 0.86); else away = max(away, A[k].range[0] + 0.3); }
      best ||= away || 1.0;       // close enough for the bite, or just far enough for the jump: never in between, where neither works
      m.state = 'chase'; m.act = 'move'; const w = p.r ?? 0.24, near = best > 1.6 ? best : min(best, 1.5), k = (near + w) / max(d, 0.01); if (d > near + w) { go(m, dt, p.x + (m.x - p.x) * k * 0.92, p.z + (m.z - p.z) * k * 0.92, run, { near: 0.1, face: d < 1.8 ? p : null }); } else { slow(m, dt); turnTo(m, dt, p); } return;
    }
    m.state = 'circle'; const mine = atan2(m.x - p.x, m.z - p.z);
    if (t > m.slotAt) { m.slotAt = t + BRAIN.settle * (0.6 + 0.9 * m.rnd()); let best = null, bs = -1e9; for (let i = 0; i < 12; i++) { const a = mine + (i - 5.5) * 0.52 + (m.rnd() - 0.5) * 0.3, q = keep * (0.9 + 0.35 * m.rnd()), x = p.x + sin(a) * q, z = p.z + cos(a) * q; if (nav.space(x, z) < R(m) + 0.03) continue; let s = -abs(wrap(a - mine)) * 0.5 - max(0, hypot(x - m.home.x, z - m.home.z) - m.def.leash) * 2; for (const o of pack) if (o !== m) s -= 1.6 * max(0, 1 - hypot(o.x - x, o.z - z) / 1.5) + (o.spot ? 1.6 * max(0, 1 - hypot(o.spot.x - x, o.spot.z - z) / 1.4) : 0); if (!nav.sees(x, z, p.x, p.z, low)) s -= 1.5; if (m.temper === 'sly' && p.face) s -= 3 * max(0, sin(a) * p.face.x + cos(a) * p.face.z + 0.4); else if (p.look) s -= 1.3 * max(0, 0.45 - (sin(a) * p.look.x + cos(a) * p.look.z)); if (s > bs) { bs = s; best = { x, z, a, q }; } } m.spot = best; if (m.rnd() < 0.18 && d > 1.8) { act(m, 'taunt', 'taunt', 1.6); m.spot = null; emit('taunt', m); return; } }
    const sp = m.spot; if (!sp) { slow(m, dt); turnTo(m, dt, p); m.act = 'wait'; return; } m.sneak = d < keep * 1.6; m.act = 'move'; const near = d < keep * 0.6; if (go(m, dt, sp.x, sp.z, near ? run * 0.8 : d > keep * 1.7 ? run : m.temper === 'sly' && d < keep * 1.6 ? run * TEMPER.sneak : walk * 1.35, { near: 0.18, face: d < keep * 1.5 ? p : null })) { m.act = 'wait'; turnTo(m, dt, p); }
  }
  const slide = (m, dt) => { const k = Math.exp(-dt * 7); m.vx = m.vz = 0; m.kx = (m.kx || 0) * k; m.kz = (m.kz || 0) * k; nav.move(m, m.kx * dt, m.kz * dt, R(m)); };
  function defeated(m, dt, p) {
    slide(m, dt); if (m.def.shed) { if (m.u > 0.42 && !m.bare) { m.bare = true; const dx = m.x - (p?.x ?? m.x), dz = m.z - (p?.z ?? m.z - 1), a = atan2(dx, dz); let best = null, bs = -9; for (let i = 0; i < 10; i++) { const q = a + (i - 4.5) * 0.35, x = m.x + sin(q) * 1.6, z = m.z + cos(q) * 1.6, s = (nav.straight(m.x, m.z, x, z, 0.16) ? 2 : 0) - abs(wrap(q - a)); if (s > bs) { bs = s; best = { x, z }; } } m.exit = best; }
      if (m.bare) { m.act = 'move'; const e = m.exit, l = hypot(e.x - m.x, e.z - m.z) || 1, v = m.u > 0.5 ? 0.62 : 0; m.vx = (e.x - m.x) / l * v * min(1, l * 3); m.vz = (e.z - m.z) / l * v * min(1, l * 3); turnTo(m, dt, e, 0.8); nav.move(m, m.vx * dt, m.vz * dt, 0.16); } }
    if (m.t >= m.dur) { m.bare = false; m.vx = m.vz = 0; m.air = 0; act(m, 'gone', 'gone', 1e9); emit('gone', m); if (!m.link) m.back = t + 12; }
  }
  function fall(m, dir, by) { if (!m.up) return; m.up = false; m.token = false; m.aware = 0; m.health = 0; m.hp = 0; m.air = 0; m.attack = null; m.search = null; m.path = null; act(m, 'defeat', 'defeat', m.def.defeat); if (dir) { m.kx = dir.x * 1.6; m.kz = dir.z * 1.6; } if (m.link) m.link.up = false; emit('defeat', m, { by }); out.defeat?.(m); }
  function rise(m) { if (m.up) return; m.home = { ...m.home }; const p = nav.openSpot(m.home.x, m.home.z, m.def.radius * m.size + 0.02) || m.home; Object.assign(m, { x: p.x, z: p.z, up: true, health: m.max, hp: 1, stage: m.def.boss ? 1 : 0, bare: false, aware: 0, wary: 0, poise: 0, lost: 0, cools: {}, cool: t + 1, kx: 0, kz: 0, vx: 0, vz: 0, back: 0 }); if (m.link) m.link.up = true; act(m, 'arrive', 'arrive', BRAIN.respawn); emit('arrive', m); }

  // A blow from the player or a spell. dir = the way it travels. info: { stagger, push, by, twin: false to leave the real thing alone }
  let tied = false;
  function hit(m, amount, dir = { x: 0, z: 1 }, info = {}) {
    if (typeof m !== 'object') m = mobs.find(q => q.id === m || q.name === m); if (!m || !m.up || !(amount > 0) || m.state === 'shift') return null; const l = hypot(dir.x, dir.z) || 1, d = { x: dir.x / l, z: dir.z / l }; const dealt = min(amount, m.health); m.health -= dealt; m.hp = m.health / m.max; m.poise += dealt * (m.phase === 'recover' ? 1.5 : 1); m.lost = 0; if (info.from) m.seen = { x: info.from.x, z: info.from.z };
    const s = sin(m.yaw), c = cos(m.yaw), fx = d.x * s + d.z * c, sx = d.x * c - d.z * s; m.hitB = fx; m.hitS = sx; const res = { mob: m, dealt, defeated: false, staggered: false, dir: d };
    if (m.twin && sim && info.twin !== false) { const e = sim.get(m.twin); if (e && e.health > 0) { const want = max(0, e.health - m.hp * e.max), n = m.hp <= 0 ? e.health : want; if (n > 0.01) { tied = true; if (out.entity) out.entity(e.id, n, d, { mob: m, tied: true, by: info.by }); if (sim.get(m.twin).health > e.max * m.hp + 0.02) sim.hit(e.id, sim.get(m.twin).health - e.max * m.hp, d, 'player'); tied = false; } } }
    if (m.health <= 0) { res.defeated = true; fall(m, d, info.by || 'player'); return res; }
    if (m.stage === 1 && m.hp <= m.def.phase2.at) { m.stage = 2; m.token = false; m.attack = null; m.lx = s; m.lz = c; const sp = [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4, PI].map(a => m.yaw + a).find(a => nav.straight(m.x, m.z, m.x + sin(a) * 1.9 * m.size, m.z + cos(a) * 1.9 * m.size, m.def.phase2.radius)) ?? m.yaw; m.lx = sin(sp); m.lz = cos(sp); m.path = null; act(m, 'shift', 'shift', m.def.phase2.time); emit('phase', m); return res; }
    const k = (info.push ?? 0.6) * (m.def.boss ? 0.3 : 1); m.kx = d.x * k * 5; m.kz = d.z * k * 5; if (!m.aware) { m.aware = 1; if (!m.own) alarm(m); } if (m.state === 'idle' || m.state === 'return') { act(m, 'chase', 'move'); m.cool = t + 0.4; } const armour = m.attack && m.phase !== 'recover' && m.def.boss;
    if (t < (m.steady || 0) && !info.hold) m.poise = 0; else if (m.poise > m.def.poise * m.max || info.stagger) { m.steady = t + (info.hold || m.def.stagger) + BRAIN.steady[m.def.boss ? 1 : 0]; m.poise = 0; m.token = false; m.attack = null; m.air = 0; res.staggered = true; act(m, 'stagger', 'stagger', info.hold || m.def.stagger); emit('stagger', m); } 
    if (!res.staggered && !armour && m.phase !== 'strike' && !(m.phase === 'wind' && m.u > BRAIN.commit) && t > (m.firm || 0) && m.state !== 'stagger' && dealt > m.max * (m.def.boss ? 0.04 : 0.015)) { m.token = false; m.attack = null; m.firm = t + BRAIN.firm * (0.8 + 0.4 * m.rnd()); act(m, 'hit', 'hit', m.def.flinch); m.cool = min(max(m.cool, t + 0.25), t + 0.9); }
    emit('hit', m, { amount: dealt, dir: d }); return res;
  }
  const off = sim?.on?.(ev => { if (ev.type === 'respawn') { const m = mobs.find(q => q.link === ev.mob); if (m) { m.up = false; rise(m); } } else if (!tied && ev.entity) for (const m of mobs) if (m.link && !m.link.up && m.up && m.twin === ev.entity.id) fall(m, ev.dir || null, 'twin'); if (ev.type === 'load') for (const m of mobs) if (m.link) { if (m.link.up && !m.up) rise(m); else if (!m.link.up && m.up) { m.up = false; m.health = m.hp = 0; act(m, 'gone', 'gone', 1e9); emit('gone', m); } } if (ev.changed || ev.type === 'repair' || ev.type === 'load') checkAt = 0; });

  function flights(dt, p) {
    for (let i = flying.length - 1; i >= 0; i--) {
      const b = flying[i], x = b.x, z = b.z; b.t += dt; b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; let end = null; const r = p?.r ?? 0.24;
      if (p && !p.safe && b.y < (p.h ?? 1.75) && b.y > -0.1 && hypot(b.x - p.x, b.z - p.z) < r + b.r) { const l = hypot(b.vx, b.vz) || 1; out.attack?.({ mob: b.mob, attack: b.mob.def.attacks ? Object.keys(b.mob.def.attacks).find(k => b.mob.def.attacks[k] === b.a) : '', amount: Math.round(b.a.dmg * b.mob.stats.dmg * 10) / 10, dir: { x: b.vx / l, z: b.vz / l }, push: b.a.push, venom: b.a.venom || 0, shot: b.kind, x: b.x, y: b.y, z: b.z }); end = 'player'; }
      else if (b.mob.foe?.up && b.y < 1.2 && hypot(b.x - b.mob.foe.x, b.z - b.mob.foe.z) < b.mob.foe.radius + b.r) { hit(b.mob.foe, b.a.dmg * b.mob.stats.dmg, { x: b.vx, z: b.vz }, { by: b.mob.name, push: b.a.push }); end = 'foe'; } else if (b.y <= 0.03) end = 'floor'; else if (b.t > b.life) end = 'spent'; else { for (const q of world.rects) { if (q.x > 900 || abs(q.x - b.x) > 6 && abs(q.z - b.z) > 6) continue; if (rectDistance(q, b.x, b.z) > b.r * 0.4) continue; const e = q.tag && sim?.get?.(q.tag); if (!e) { if (b.y < 2.6) { end = 'wall'; break; } } else if (b.y < 0.75 && e.id !== b.mob.twin) { const l = hypot(b.vx, b.vz) || 1, n = Math.round(b.a.dmg * b.mob.stats.dmg * BRAIN.furniture * 10) / 10; if (out.entity) out.entity(e.id, n, { x: b.vx / l, z: b.vz / l }, { mob: b.mob, attack: b.kind }); else sim.hit(e.id, n, { x: b.vx / l, z: b.vz / l }, b.mob.name); end = 'thing'; break; } } if (!end && (abs(b.x) > halfW || abs(b.z) > halfD)) end = 'wall'; }
      if (end) { if (end === 'wall') { b.x = x; b.z = z; } flying.splice(i, 1); if (b.a.shots.puddle && end === 'floor') pools.push({ x: b.x, z: b.z, r: 0.34 * b.mob.size, life: b.a.shots.puddle, t: 0, mob: b.mob, tick: 0, dmg: b.a.dmg * b.mob.stats.dmg * 0.25, seed: b.seed }); emit('splat', b.mob, { shot: b, on: end }); }
    }
    for (let i = pools.length - 1; i >= 0; i--) { const q = pools[i]; q.t += dt; if (q.t > q.life) { pools.splice(i, 1); continue; } q.tick -= dt; if (p && !p.safe && q.tick <= 0 && hypot(q.x - p.x, q.z - p.z) < q.r) { q.tick = 0.6; out.attack?.({ mob: q.mob, attack: 'puddle', amount: Math.round(q.dmg * 10) / 10, dir: { x: 0, z: 1 }, push: 0, venom: 1, shot: 'puddle', x: q.x, z: q.z }); } }
  }

  const brain = {
    mobs, shots: flying, pools, nav, spawn, remove, hit, bounds: { halfW, halfD }, get t() { return t; },
    // player: { x, z, r?, y? eyes, h? height, speed?, vx?, vz?, hidden?, safe?, look? { x, z } where the player faces: they prefer to be seen } or null
    update(dt, player) {
      dt = min(dt, 0.1); t += dt; checkAt -= dt; if (checkAt <= 0) { checkAt = 0.4; nav.check(); } nav.tick(); think();
      for (const m of mobs) { if (!m.up && m.state === 'gone') { if (m.back && t > m.back) rise(m); continue; } if (m.up || m.state === 'defeat') live(m, dt, m.foe?.up ? asFoe(m.foe) : player); }
      // elbow room
      for (let i = 0; i < mobs.length; i++) { const a = mobs[i]; if (!a.up) continue; for (let j = i + 1; j < mobs.length; j++) { const b = mobs[j]; if (!b.up) continue; const dx = b.x - a.x, dz = b.z - a.z, d = hypot(dx, dz), w = (a.radius + b.radius) * 1.12; if (d >= w || d < 1e-4) continue; const k = (w - d) * min(1, dt * 9) / d / 2, ka = a.def.boss ? 0.3 : 1, kb = b.def.boss ? 0.3 : 1; nav.move(a, -dx * k * ka, -dz * k * ka, a.radius); nav.move(b, dx * k * kb, dz * k * kb, b.radius); } if (player && a.phase !== 'strike') { const dx = a.x - player.x, dz = a.z - player.z, d = hypot(dx, dz), w = a.radius + (player.r ?? 0.24) + (a.tame ? 0.08 : a.foe ? 0.2 : a.def.boss ? BRAIN.elbowBoss : BRAIN.elbow); if (d < w && d > 1e-4) nav.move(a, dx / d * (w - d), dz / d * (w - d), a.radius); } }
      // pushed into by something that fell over
      const m = mobs[turn++ % (mobs.length || 1)]; if (m?.up && nav.room(m.x, m.z) < m.radius - 0.03) { nav.move(m, 0, 0, m.radius); if (nav.room(m.x, m.z) < m.radius - 0.03) unstick(m); }
      if (shots) flights(dt, player);
    },
    // nearest mob a ray meets within `far`. o, d: { x, y, z }, d of length 1. fat widens it for thick bolts
    raycast(o, d, far = 30, fat = 0) { let best = null; for (const m of mobs) { if (!m.up) continue; const rr = m.radius * 1.25 + fat, h = val(m, 'height') * m.size + fat, ax = o.x - m.x, az = o.z - m.z, a = d.x * d.x + d.z * d.z, b = ax * d.x + az * d.z, c = ax * ax + az * az - rr * rr; let k; if (c <= 0) k = 0; else { if (a < 1e-9) continue; const q = b * b - a * c; if (q < 0) continue; k = (-b - Math.sqrt(q)) / a; if (k < 0) continue; } let y = o.y + d.y * k; if (y > h) { if (d.y >= 0) continue; k = (h - o.y) / d.y; const x = ax + d.x * k, z = az + d.z * k; if (x * x + z * z > rr * rr) continue; y = h; } if (y < -0.05 || k > far || best && k >= best.distance) continue; best = { mob: m, distance: k, point: { x: o.x + d.x * k, y, z: o.z + d.z * k } }; } return best; },
    // every mob touching a circle; with dir and arc (half angle) only those in front. Nearest first
    overlap(x, z, r, { dir = null, arc = PI } = {}) { const l = []; for (const m of mobs) { if (!m.up) continue; const dx = m.x - x, dz = m.z - z, d = hypot(dx, dz); if (d - m.radius > r) continue; if (dir && d > m.radius && abs(wrap(atan2(dx, dz) - atan2(dir.x, dir.z))) > arc + Math.asin(min(1, m.radius / d))) continue; l.push({ mob: m, distance: d }); } return l.sort((a, b) => a.distance - b.distance); },
    // circles nothing may fall on (sim avoid)
    bodies: () => mobs.filter(m => m.up).map(m => ({ x: m.x, z: m.z, r: m.radius * 0.8 })),
    clear() { rest = 0; while (mobs.length) remove(mobs[0]); flying.length = pools.length = 0; }, dispose() { brain.clear(); off?.(); },
  };
  return brain;
}
