// Decides what the old bear does. No three.js, no drawing: positions in, events out, so scripted heroes can try him in Node.
//   const b = createBearBrain({ world, ring: { x, z, r }, out: { attack(info), entity(id, amount, dir), event(e) } });
//   b.update(dt, { x, z, r });  b.hit(amount, dir)  b.begin()  b.reset()  b.giveUp()
// states: asleep, wake, face, wind, strike, recover, guardless, bonk, putout, sulk, sit, pass, doze.   Events: { type, ... } with type =
//   wake, begin, wind, strike, stamp, roar, recover, dodge, touched, chip, guard, bonk, thing, putout, out, respect, gift, pass, left, sleep, line
import { BEAR, LINES, ALWAYS, HUSH } from './data.js';
const { sin, cos, hypot, min, max, abs, atan2, PI } = Math, wrap = a => atan2(sin(a), cos(a)), mix = (a, b, t) => a + (b - a) * t;
export function createBearBrain({ world = null, ring = { x: 0, z: 0 }, out = {}, data = BEAR, seed = data.seed, home = null, exit = null } = {}) {
  const D = data, R = { x: ring.x, z: ring.z, r: ring.r || D.ring.r }, bed = home || { x: R.x, z: R.z - 1.2, yaw: 0 }; let s = seed * 7919 + 17; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const b = { x: bed.x, z: bed.z, yaw: bed.yaw, vx: 0, vz: 0, spin: 0, speed: 0, state: 'asleep', t: 0, u: 0, attack: null, name: null, side: 1, respect: 0, guard: D.guard.max, patience: D.patience, face: 0, tries: 0, done: false, carry: null, def: D, ring: R, lookAt: null, combo: 0 };
  let idle = 99, breath = 0, away = 0, struck = false, avoided = false, closest = 9, circle = 1, last = {}, chipped = 0, spoke = 0, moved = 0, rest = 9, was = null; const cool = {};
  const tell = (type, o = {}) => out.event?.({ type, bear: b, ...o }), say = (when, chance = 1) => { const l = LINES[when]; if (!l?.length || !ALWAYS.includes(when) && (spoke > 0 || rnd() > chance)) return; let i = rnd() * l.length | 0; if (i === last[when]) i = (i + 1) % l.length; last[when] = i; spoke = HUSH; tell('line', { when, index: i, text: l[i] }); };
  const go = (state, more) => { b.state = state; b.t = 0; b.u = 0; Object.assign(b, more); }, share = () => min(1, b.respect / D.respect.need), hurry = () => 1 - D.hurry * share();
  function earn(n) { if (b.done || !['face', 'wind', 'strike', 'recover', 'guardless', 'bonk'].includes(b.state)) return; b.respect = min(D.respect.need, b.respect + n); }
  // what stands in the way of a body this big: trees and rocks stop him, things in the ring do not; at the edge of it they stop a charge
  const touching = new Set();
  function solid(x, z, r) { if (!world) return null; let hitThing = null; for (const q of world.rects) { const dx = x - q.x, dz = z - q.z; if (abs(dx) > r + q.hw + q.hd || abs(dz) > r + q.hw + q.hd) continue; const lx = abs(dx * q.c - dz * q.s) - q.hw, lz = abs(dx * q.s + dz * q.c) - q.hd, d = lx <= 0 && lz <= 0 ? max(lx, lz) : hypot(max(lx, 0), max(lz, 0)); if (d >= r) continue; if (q.tag && q.tag !== 'room' && isThing(q.tag)) { if (!touching.has(q.tag)) { touching.add(q.tag); out.entity?.(q.tag, D.furniture, { x: sin(b.yaw), z: cos(b.yaw) }); tell('thing', { id: q.tag, x: q.x, z: q.z }); } if (b.speed > 2.5 && hypot(q.x - R.x, q.z - R.z) > R.r - 0.6) hitThing = q; continue; } hitThing = q; } return hitThing; }
  let isThing = t => /\d/.test(t);
  function step(dt, vx, vz, limit) { let nx = b.x + vx * dt, nz = b.z + vz * dt; const d = hypot(nx - R.x, nz - R.z); if (d > limit) { nx = R.x + (nx - R.x) / d * limit; nz = R.z + (nz - R.z) / d * limit; } const q = solid(nx, nz, D.radius * 0.8), was = solid(b.x, b.z, D.radius * 0.8); if (q && !was) return q; b.vx = dt > 0 ? (nx - b.x) / dt : 0; b.vz = dt > 0 ? (nz - b.z) / dt : 0; b.x = nx; b.z = nz; return null; }
  function turnTo(yaw, rate, dt) { const w = wrap(yaw - b.yaw), m = max(-rate, min(rate, w * 4)); b.spin += (m - b.spin) * min(1, dt * 7); b.yaw = wrap(b.yaw + b.spin * dt); return abs(w); }
  const reaches = (a, h, slack = 0) => { const dx = h.x - b.x, dz = h.z - b.z, d = hypot(dx, dz); return d - (h.r || 0.24) < a.reach + slack && abs(wrap(atan2(dx, dz) - b.yaw)) < a.arc + slack * 0.3; };
  function strike(h) { const a = b.attack; if (struck || !reaches(a, h)) return; struck = true; const dx = h.x - b.x, dz = h.z - b.z, d = hypot(dx, dz) || 1, dir = { x: dx / d, z: dz / d }; if (a.dmg) { b.patience--; tell('touched', { left: b.patience }); say('touched', 0.6); } out.attack?.({ amount: a.dmg, dir, push: a.push, kind: b.name, mob: b, name: D.name }); if (b.patience <= 0) putout(h); }
  function putout(h) { const a = atan2(h.x - R.x, h.z - R.z), to = exit || { x: R.x + sin(a) * (R.r + 2.0), z: R.z + cos(a) * (R.r + 2.0) }, f = world?.nearestFree ? world.nearestFree(to.x, to.z) : to; b.tries++; go('putout', { from: { x: h.x, z: h.z }, to: f, carry: null }); say('putout'); tell('putout', { to: f }); }
  function choose(d) { const l = []; for (const n in D.attacks) { const a = D.attacks[n]; if ((cool[n] || 0) > 0 || d < a.range[0] || d > a.range[1] || share() < (a.from || 0)) continue; l.push([n, a.weight * (n === b.name ? 0.35 : 1)]); } let q = rnd() * l.reduce((w, x) => w + x[1], 0); for (const [n, w] of l) if ((q -= w) <= 0) return n; return l[0]?.[0] || null; }
  function begin(n) { const a = D.attacks[n]; b.side = rnd() < 0.5 ? 1 : -1; struck = avoided = false; closest = 9; moved = 0; cool[n] = a.cool + a.wind + a.strike + a.recover; go('wind', { attack: a, name: n }); tell('wind', { name: n, time: a.wind * hurry() }); say(n, 0.4); }
  function crash(q) { earn(D.respect.bonk); b.speed = 0; go('bonk', { attack: null }); tell('bonk', { x: b.x + sin(b.yaw) * 1.4, z: b.z + cos(b.yaw) * 1.4, tree: q }); say('bonk'); }
  const settle = h => { if (b.respect >= D.respect.need && !b.done) { b.done = true; go('sit'); tell('respect'); say('respect'); return true; } void h; return false; };
  const api = {
    b, get state() { return b.state; }, get share() { return share(); }, setThings(f) { isThing = f; },
    talk(on) { if (on === 'away') b.back = true; else b.back = false; if (on && ['asleep', 'doze'].includes(b.state)) go('wake', { chat: true }); else if (!on && (b.chat || b.state === 'listen')) go('doze', { chat: false }); },
    begin() { if (b.state === 'asleep' || b.state === 'doze') { go('wake'); tell('wake'); say('wake'); } },
    // the hero has had enough, or the game says so
    giveUp(h) { if (!['asleep', 'putout', 'sit', 'pass', 'doze', 'sulk', 'listen'].includes(b.state) && !b.chat) putout(h); },
    reset() { Object.assign(b, { x: bed.x, z: bed.z, yaw: bed.yaw, vx: 0, vz: 0, spin: 0, speed: 0, respect: 0, guard: D.guard.max, patience: D.patience, done: false, passed: false, chat: false, carry: null, attack: null, name: null, combo: 0 }); go('asleep'); idle = 99; breath = 0; away = 0; for (const k in cool) delete cool[k]; },
    // a blow. Bark flies, nothing else: it wears down his stand, not him. Returns { guard, broken }
    hit(amount, dir = null) {
      if (b.state === 'asleep') { api.begin(); return { guard: b.guard, broken: false }; } const awake = ['face', 'wind', 'strike', 'recover', 'guardless', 'bonk'].includes(b.state); const front = dir ? -(dir.x * sin(b.yaw) + dir.z * cos(b.yaw)) : 0, k = front > 0.35 ? D.guard.front : 1;
      chipped = 0.25; tell('chip', { amount, dir, front: front > 0.35 }); if (!awake || b.done) return { guard: b.guard, broken: false }; earn(amount * D.respect.chip * k); say('chip', 0.12);
      if (b.state === 'guardless' || b.state === 'bonk') return { guard: 0, broken: false }; b.guard -= amount * k * (b.state === 'recover' ? 1.35 : 1); idle = 0;
      if (b.guard <= 0) { b.guard = 0; earn(D.respect.guard); go('guardless', { attack: null }); tell('guard'); say('guard'); return { guard: 0, broken: true }; } return { guard: b.guard, broken: false };
    },
    update(dt, h) {
      // feet that do not move earn nothing, whatever misses them
      { const m = was ? hypot(h.x - was.x, h.z - was.z) : 0; was = { x: h.x, z: h.z }; moved += m; rest = m > 0.5 * dt ? 0 : rest + dt; }
      dt = min(dt, 0.1); b.t += dt; idle += dt; spoke -= dt; chipped -= dt; for (const k in cool) cool[k] -= dt; const dx = h.x - b.x, dz = h.z - b.z, d = hypot(dx, dz), to = atan2(dx, dz), inside = hypot(h.x - R.x, h.z - R.z) < R.r + 0.9; b.vx = b.vz = 0; b.lookAt = d < 14 ? h : null; b.dist = d; touching.forEach(t => { if (b.state === 'face' && b.t > 1) touching.delete(t); });
      const awake = ['face', 'wind', 'strike', 'recover', 'guardless', 'bonk'].includes(b.state); if (awake) { if (inside) { away = 0; if (rest < 3) earn(D.respect.second * dt); } else { away += dt; if (!b.done) b.respect = max(0, b.respect - D.respect.fade * dt); if (away > D.gone && ['face', 'recover'].includes(b.state)) { tell('left'); say('left'); go('doze', { attack: null }); return; } } if (idle > D.guard.wait && b.state !== 'guardless') b.guard = min(D.guard.max, b.guard + D.guard.back * dt); }
      const calm = () => { b.spin *= Math.exp(-dt * 8); b.speed *= Math.exp(-dt * 6); };
      switch (b.state) {
        case 'asleep': calm(); if (d < D.ring.wake && inside) api.begin(); break;
        case 'wake': b.u = min(1, b.t / D.times.wake); if (b.u > 0.4) turnTo(to, D.turn * 0.6, dt); if (b.u >= 1) { if (b.chat) { go('listen'); break; } go('face'); breath = 0.8; tell('begin'); say('begin'); } break;
        case 'face': {
          if (settle(h)) break; breath -= dt; const off = turnTo(to, D.turn, dt); if (b.t > 2.5 && rnd() < dt * 0.4) circle = -circle; const want = d > D.keep + 0.7 ? 1 : d < D.keep - 0.9 ? -0.55 : 0, side = off < 0.8 ? circle * 0.45 : 0, sp = D.walk * (inside ? 1 : 0.4), f = [sin(b.yaw), cos(b.yaw)]; step(dt, (f[0] * want + f[1] * side) * sp, (f[1] * want - f[0] * side) * sp, R.r - 0.8);
          if (breath <= 0 && inside && off < 0.55) { const n = choose(d); if (n) begin(n); else breath = 0.3; } break; }
        case 'wind': { const a = b.attack, time = a.wind * hurry() * (b.combo ? 0.55 : 1); b.u = min(1, b.t / time); turnTo(to, D.turn * (b.u < 0.72 ? 0.95 : 0.12), dt); if (b.u >= 1) { b.aim = b.yaw; go('strike'); tell('strike', { name: b.name, side: b.side }); } break; }
        case 'strike': { const a = b.attack; b.u = min(1, b.t / a.strike); closest = min(closest, d - a.reach);
          if (b.name === 'charge') { turnTo(to, D.turnRun * (b.t < 0.6 ? 1 : 0.35), dt); const v = D.run * min(1, 0.25 + b.t * 2.2); b.speed = v; const q = step(dt, sin(b.yaw) * v, cos(b.yaw) * v, D.ring.leash - 0.6); strike(h); if (b.state !== 'strike') break; if (struck) { b.speed = 0; go('recover'); tell('recover', { name: b.name }); break; } if (q && v > 2.5) { crash(q); break; } if (hypot(b.x - R.x, b.z - R.z) > D.ring.leash - 0.7) b.t = max(b.t, a.strike); }
          else if (b.name === 'stamp') { if (b.u >= 0.55 && !b.boom) { b.boom = true; tell('stamp', { reach: a.reach }); strike(h); } }
          else if (b.name === 'roar') { if (!b.boom) { b.boom = true; tell('roar', { reach: a.reach, arc: a.arc }); } if (reaches(a, h)) { struck = true; const q = d || 1; out.attack?.({ amount: 0, dir: { x: dx / q, z: dz / q }, push: a.push * dt, kind: 'roar', mob: b, name: D.name, blow: true }); } }
          else if (b.u > 0.25 && b.u < 0.85) strike(h);
          if (b.state !== 'strike') break; if (b.t >= a.strike) { b.boom = false; if (!struck && b.name !== 'roar' && closest < 2.4) { avoided = true; const close = closest < 0.7; if (moved > 0.5) earn(D.respect.dodge + (close ? D.respect.near : 0)); tell('dodge', { close }); say('dodge', 0.3); } if (b.name === 'roar' && !struck && moved > 0.5) earn(D.respect.dodge * 0.6); if (a.twice && !b.combo && share() > a.twice && d < 3.8 && !struck) { b.combo = 1; b.side = -b.side; struck = false; closest = 9; go('wind'); tell('wind', { name: b.name, time: a.wind * hurry() * 0.55, again: true }); break; } b.combo = 0; go('recover'); tell('recover', { name: b.name }); } break; }
        case 'recover': { const a = b.attack; b.boom = false; b.u = min(1, b.t / a.recover); if (b.name === 'charge') { b.speed *= Math.exp(-dt * 3); const q = step(dt, sin(b.yaw) * b.speed, cos(b.yaw) * b.speed, D.ring.leash - 0.6); if (q && b.speed > 2) { crash(q); break; } } b.spin *= Math.exp(-dt * 5); if (b.u >= 1) { breath = mix(D.breath[0], D.breath[1], share()) * (0.8 + 0.4 * rnd()); go('face'); } break; }
        case 'guardless': calm(); b.u = min(1, b.t / D.guard.stagger); if (b.u >= 1) { b.guard = D.guard.max * D.guard.after; breath = 0.6; if (!settle(h)) go('face'); } break;
        case 'bonk': calm(); b.u = min(1, b.t / D.times.bonk); if (b.u >= 1) { b.guard = max(b.guard, 40); breath = 0.7; if (!settle(h)) go('face'); } break;
        // one paw, no hurry: the hero is moved, not beaten. carry is where he is meanwhile
        case 'putout': { b.u = min(1, b.t / D.times.putout); turnTo(atan2(b.to.x - b.x, b.to.z - b.z), 2.4, dt); const k = max(0, min(1, (b.u - 0.30) / 0.55)), e = k * k * (3 - 2 * k); b.carry = b.u < 0.94 ? { x: mix(b.from.x, b.to.x, e), z: mix(b.from.z, b.to.z, e), lift: 0.35 * sin(PI * k) } : null; if (b.u >= 1) { b.carry = null; tell('out'); go('sulk'); say('sulk', 0.7); } break; }
        case 'sulk': calm(); b.u = min(1, b.t / D.times.sulk); if (b.u >= 1) { const t = b.tries; api.reset2(); b.tries = t; tell('sleep'); } break;
        case 'sit': calm(); turnTo(to, 0.8, dt); b.u = min(1, b.t / D.times.sit); if (b.u >= 1) { go('pass'); tell('gift'); say('gift'); } break;
        case 'listen': if (b.back) turnTo(to + PI, 1.5, dt); else { calm(); turnTo(to, 0.5, dt); } b.u = min(1, b.t / 1.6); break;      // sits and talks; no blow is his or meant for him
        case 'pass': turnTo(to, 0.5, dt); b.u = min(1, b.t / D.times.pass); if (b.u >= 1 && !b.passed) { b.passed = true; tell('pass'); say('pass'); } break;      // stays like this, friendly
        case 'doze': calm(); b.u = min(1, b.t / D.times.doze); if (b.u >= 1) { api.reset2(); tell('sleep'); } break;
      }
    },
    // back to sleep where he is; he walks to his place first
    reset2() { Object.assign(b, { respect: 0, guard: D.guard.max, patience: D.patience, done: false, passed: false, carry: null, attack: null, name: null, combo: 0, speed: 0 }); idle = 99; away = 0; go('asleep'); },
  };
  return api;
}
