// Decides what the Foreman does. No three.js, no drawing: positions in, events out. The same shape as js/mobs/ibis/brain.js.
//   const f = createForemanBrain({ world, home: { x, z, yaw }, out: { attack(info), entity(id, amount, dir), event(e) } });
//   f.update(dt, { x, z, r, safe })   f.begin()   f.hit(amount, dir)   f.hitSlab(i)   f.giveUp()   f.stay(here, level)   f.reset()   f.b.drag: what is left of the hero's speed
// states: court (asleep), rise, face, wind, strike, recover, stuck, lose (his break), gloat, bare (he sets), fled (away)
// events: { type } = wake, begin, wind, strike, throw, splat, wall, smash, stuck, free, chip, lose, touched, dodge, thing, bare, fled, gloat, sleep, arrive, line
import { FOREMAN, LINES } from './data.js';
const { sin, cos, hypot, min, max, abs, atan2, PI } = Math, wrap = a => atan2(sin(a), cos(a)), mix = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => max(a, min(b, x));
export const FIGHTS = new Set(['face', 'wind', 'strike', 'recover', 'stuck', 'lose']);
export function createForemanBrain({ world = null, home = { x: 0, z: 0, yaw: 0 }, out = {}, data = FOREMAN, seed = data.seed } = {}) {
  const D = data, pen = D.pen, W = D.wet, L = D.slab; let s = seed * 7919 + 17; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  // puddles and walls are made once and used again: { on, x, z, r, t, u: how far they have come }
  const spats = Array.from({ length: W.most }, (_, i) => ({ i, on: false, x: 0, z: 0, r: 0, t: 0, wet: false, held: false, yaw: i * 1.7 })), slabs = Array.from({ length: L.most }, (_, i) => ({ i, on: false, x: 0, z: 0, yaw: 0, t: 0, left: 0, radius: 0.5, kind: 'slab', rect: world?.add ? world.add({ x: 999, z: 999, hw: L.hw, hd: L.hd, s: 0, c: 1, tag: 'npc' }) : null })), lumps = Array.from({ length: 3 }, () => ({ on: false, x0: 0, z0: 0, x: 0, z: 0, t: 0, T: 1, r: 1 }));
  const b = { x: home.x, z: home.z, y: 0, yaw: home.yaw, vx: 0, vz: 0, spin: 0, state: 'court', t: 0, u: 0, time: 1, attack: null, name: null, side: 1, level: D.level.from, max: D.strength, dignity: D.strength, half: false, def: D, radius: D.radius, size: 1, dist: 9, home, again: 0, drag: 1, here: true, aim: { x: 0, z: 0, yaw: 0, len: 0 }, spats, slabs, lumps, power: 1,
    get hp() { return b.dignity / b.max; }, get up() { return FIGHTS.has(b.state) || b.state === 'rise' || b.state === 'gloat'; }, get phase() { return b.state === 'wind' || b.state === 'strike' || b.state === 'recover' ? b.state : null; }, get act() { return b.name; }, get aware() { return b.up; }, get kind() { return 'foreman'; } };
  let breath = 0, struck = false, closest = 9, spoke = 0, away = 0, now = 0; const cool = {}, touching = new Map(), last = {}; let isThing = t => /\d/.test(t);
  const tell = (type, o = {}) => out.event?.({ type, boss: b, ...o }), say = (when, chance = 1, always = false) => { if (!always && (spoke > 0 || rnd() > chance)) return; const l = LINES[when], i = l.length > 1 ? ((last[when] ?? -1) + 1 + (rnd() * (l.length - 1) | 0)) % l.length : 0; last[when] = i; spoke = 4; tell('line', { when, index: i, text: l[i] }); };
  const go = (state, more) => { b.state = state; b.t = b.u = 0; if (more) Object.assign(b, more); }, hurry = () => b.half ? D.phase2.hurry : 1, hit0 = { attack: null, name: null };
  // things in his way are knocked, walls and ground hold him. What is hidden behind him (his own thing) does not count
  function solid(x, z, r) { if (!world) return null; let q0 = null; for (const q of world.rects) { if (q.x > 900 || q.tag === 'hedge') continue; const dx = x - q.x, dz = z - q.z; if (abs(dx) > r + q.hw + q.hd || abs(dz) > r + q.hw + q.hd) continue; const lx = abs(dx * q.c - dz * q.s) - q.hw, lz = abs(dx * q.s + dz * q.c) - q.hd, d = lx <= 0 && lz <= 0 ? max(lx, lz) : hypot(max(lx, 0), max(lz, 0)); if (d >= r) continue; const w = slabs.find(k => k.rect === q); if (w) { smash(w); continue; } if (q.tag && isThing(q.tag)) { if (!(now - touching.get(q.tag) < 3)) { touching.set(q.tag, now); out.entity?.(q.tag, D.furniture, { x: sin(b.yaw), z: cos(b.yaw) }); tell('thing', { id: q.tag, x: q.x, z: q.z }); } continue; } q0 = q; } return q0; }
  const wetAt = (x, z, k = 0.8) => { for (const q of spats) if (q.on && q.wet && !q.held && hypot(q.x - x, q.z - z) < q.r * k) return q; return null; };
  // a wet puddle between two points
  const between = (x0, z0, x1, z1) => { const dx = x1 - x0, dz = z1 - z0, l = hypot(dx, dz) || 1; for (const q of spats) { if (!q.on || !q.wet || q.held) continue; const t = ((q.x - x0) * dx + (q.z - z0) * dz) / l; if (t > 0.6 && t < l + 1 && abs((q.x - x0) * dz - (q.z - z0) * dx) / l < q.r * 0.7) return q; } return null; };
  function step(dt, vx, vz) { let nx = clamp(b.x + vx * dt, pen[0], pen[2]), nz = clamp(b.z + vz * dt, pen[1], pen[3]); if (solid(nx, nz, 0.62) && !solid(b.x, b.z, 0.62)) { if (!solid(nx, b.z, 0.62)) nz = b.z; else if (!solid(b.x, nz, 0.62)) nx = b.x; else return false; } b.vx = dt > 0 ? (nx - b.x) / dt : 0; b.vz = dt > 0 ? (nz - b.z) / dt : 0; b.x = nx; b.z = nz; return true; }
  function turnTo(yaw, rate, dt) { const w = wrap(yaw - b.yaw), m = clamp(w * 5, -rate, rate); b.spin += (m - b.spin) * min(1, dt * 9); b.yaw = wrap(b.yaw + b.spin * dt); return abs(w); }
  function blow(h, name, dmg, push, x = b.x, z = b.z) { if (h.safe) { tell('dodge', { close: true }); return; } const dx = h.x - x, dz = h.z - z, d = hypot(dx, dz) || 1; tell('touched', { name }); out.attack?.({ amount: dmg * b.power, dir: { x: dx / d, z: dz / d }, push, kind: name, mob: b, name: D.name }); }
  const reaches = (a, h) => { const dx = h.x - b.x, dz = h.z - b.z, d = hypot(dx, dz), r = h.r || 0.24; if (b.name === 'slam') return hypot(h.x - b.x - sin(b.yaw) * a.ahead, h.z - b.z - cos(b.yaw) * a.ahead) - r < a.reach; return d - r < a.reach && (d < 0.9 || abs(wrap(atan2(dx, dz) - b.yaw)) < a.arc); };
  function choose(d, h) { let sum = 0; const l = []; for (const n in D.attacks) { const a = D.attacks[n]; if ((cool[n] || 0) > 0 || d < a.range[0] || d > a.range[1]) continue; if (n === 'wall' && slabs.every(q => q.on)) continue; const w = a.weight * (n === b.name ? 0.4 : 1) * (n === 'charge' && between(b.x, b.z, h.x, h.z) ? a.rash : 1); l.push(n, w); sum += w; } let q = rnd() * sum; for (let i = 0; i < l.length; i += 2) if ((q -= l[i + 1]) <= 0) return l[i]; return l[0] || null; }
  function wind(n, more = false) { const a = D.attacks[n]; b.side = more ? -b.side : rnd() < 0.5 ? 1 : -1; struck = false; closest = 9; b.sent = 0; if (!more) { b.again = a.again ? a.again[b.half ? 1 : 0] : 0; cool[n] = a.cool + a.wind + a.strike + a.recover; } go('wind', { attack: a, name: n }); b.time = a.wind * hurry() * (more ? 0.72 : 1); b.aimed = false; tell('wind', { name: n, time: b.time, again: more }); if (n === 'throw') say('throw', 0.45, !b.said); if (n === 'throw') b.said = true; }
  // where the wall is going to stand: at the back of the hero, across his way, or beside him if there is no room
  function aimWall(h) { const dx = h.x - b.x, dz = h.z - b.z, e = D.attacks.wall.behind, k = b.side; for (const t of [0, 0.75 * k, -0.75 * k, 1.5 * k, -1.5 * k]) { const y = atan2(dx, dz) + t, x = h.x + sin(y) * e, z = h.z + cos(y) * e; if (x > pen[0] - 0.2 && x < pen[2] + 0.2 && z > pen[1] - 0.6 && z < pen[3]) { b.aim.x = x; b.aim.z = z; b.aim.yaw = y; return; } } b.aim.x = h.x; b.aim.z = h.z; b.aim.yaw = atan2(dx, dz) + PI / 2; }
  function toss(h, i, n) { const a = D.attacks.throw, q = lumps[i], y = atan2(h.x - b.x, h.z - b.z) + PI / 2, off = n > 1 ? (i - 1) * a.apart : 0; q.x0 = b.x + sin(b.yaw) * 0.9; q.z0 = b.z + cos(b.yaw) * 0.9; q.x = clamp(b.aim.x + sin(y) * off, pen[0] - 0.8, pen[2] + 0.8); q.z = clamp(b.aim.z + cos(y) * off, pen[1] - 1.2, pen[3] + 0.4); q.t = 0; q.T = a.fly + 0.12 * abs(i - 1) * (n > 1 ? 1 : 0); q.r = a.reach; q.on = true; tell('throw', { x: q.x, z: q.z, time: q.T }); }
  function splat(q, h) { q.on = false; let p = spats.find(k => !k.on) || spats.filter(k => !k.held).reduce((a, k) => k.t > a.t ? k : a); Object.assign(p, { on: true, wet: true, held: false, x: q.x, z: q.z, r: W.r, t: 0, yaw: rnd() * 6 }); tell('splat', { x: q.x, z: q.z, r: W.r }); const e = hypot(h.x - q.x, h.z - q.z) - (h.r || 0.24); if (e < q.r) blow(h, 'throw', D.attacks.throw.dmg * (e < q.r * 0.6 ? 1 : 0.7), D.attacks.throw.push, q.x, q.z); else if (e < q.r + 0.9) tell('dodge', { close: e < q.r + 0.4 }); }
  function raise(h) { const w = slabs.find(q => !q.on); if (!w) return; Object.assign(w, { on: true, x: b.aim.x, z: b.aim.z, yaw: b.aim.yaw, t: 0, left: L.blows }); if (w.rect) Object.assign(w.rect, { s: sin(w.yaw), c: cos(w.yaw) }); tell('wall', { x: w.x, z: w.z }); const dx = h.x - w.x, dz = h.z - w.z, a = dx * cos(w.yaw) - dz * sin(w.yaw), q = dx * sin(w.yaw) + dz * cos(w.yaw); if (abs(a) < L.hw + 0.2 && abs(q) < L.hd + 0.2) { const o = q < 0 ? -1 : 1; blow(h, 'wall', D.attacks.wall.dmg, D.attacks.wall.push, h.x - sin(w.yaw) * o, h.z - cos(w.yaw) * o); } }
  // it blocks only while nobody stands in it
  function settle(w, h) { if (!w.rect || w.rect.x < 900 || !w.on) return; const dx = h.x - w.x, dz = h.z - w.z, r = (h.r || 0.24) + 0.03; if (abs(dx * cos(w.yaw) - dz * sin(w.yaw)) > L.hw + r || abs(dx * sin(w.yaw) + dz * cos(w.yaw)) > L.hd + r) { w.rect.x = w.x; w.rect.z = w.z; } }
  function smash(w, quiet = false) { if (!w.on) return; w.on = false; if (w.rect) w.rect.x = w.rect.z = 999; if (!quiet) tell('smash', { x: w.x, z: w.z, yaw: w.yaw, i: w.i }); }
  function clear() { for (const q of spats) q.on = q.wet = q.held = false; for (const q of lumps) q.on = false; for (const w of slabs) smash(w, true); }
  function fresh() { const v = D.level, k = b.level - v.from; b.max = Math.round(D.strength * (1 + v.health * k)); b.power = 1 + v.dmg * k; Object.assign(b, { dignity: b.max, half: false, said: false, attack: null, name: null, again: 0, vx: 0, vz: 0, spin: 0, drag: 1 }); breath = away = 0; for (const k2 in cool) delete cool[k2]; touching.clear(); clear(); }
  function rushed() { const q = wetAt(b.x, b.z); if (q) { q.held = true; b.held = q; go('stuck', hit0); b.x += (q.x - b.x) * 0.5; b.z += (q.z - b.z) * 0.5; tell('stuck', { x: q.x, z: q.z }); say('stuck', 0.6, !b.once); b.once = true; return true; } return false; }
  const api = {
    b, get state() { return b.state; }, setThings(f) { isThing = f; },
    // is he at home, and how good has he become. Not in the middle of a fight
    stay(here, level = b.level) { if (b.up || b.state === 'bare') return; const came = here && b.state === 'fled'; if (level !== b.level) { b.level = level; fresh(); } if (here === b.here && (here ? b.state === 'court' : b.state === 'fled')) return; b.here = here; if (came) { b.x = home.x; b.z = home.z; b.yaw = home.yaw; fresh(); tell('arrive'); } go(here ? 'court' : 'fled'); },
    // for tests: this blow, now
    force(n) { for (const k in cool) cool[k] = 0; wind(n); },
    begin() { if (b.state !== 'court') return false; fresh(); b.once = false; go('rise'); tell('wake'); say('wake', 1, true); return true; },
    giveUp() { if (FIGHTS.has(b.state) || b.state === 'rise') { clear(); go('gloat', hit0); tell('gloat'); } },
    reset() { b.x = home.x; b.z = home.z; b.yaw = home.yaw; fresh(); go(b.here ? 'court' : 'fled'); },
    hit(amount, dir = null) {
      if (!FIGHTS.has(b.state)) return { left: b.dignity, lost: null, beaten: false }; const k = b.state === 'lose' ? D.armour : b.state === 'stuck' ? D.stuck.soft : 1; b.dignity = max(0, b.dignity - amount * k); tell('chip', { amount: amount * k, dir, soft: k > 1 });
      if (!b.half && b.hp <= D.half) { b.dignity = max(b.dignity, D.half * b.max * 0.98); b.half = true; if (b.held) { b.held.on = false; b.held = null; } for (const q of lumps) q.on = false; go('lose', hit0); tell('lose', { part: 'half' }); say('half', 1, true); for (const q in cool) cool[q] = 0; return { left: b.dignity, lost: 'half', beaten: false }; }
      if (b.dignity <= 0) { clear(); b.here = false; go('bare', hit0); tell('bare'); say('beaten', 1, true); return { left: 0, lost: null, beaten: true }; } return { left: b.dignity, lost: null, beaten: false };
    },
    hitSlab(i) { const w = slabs[i]; if (!w?.on) return false; if (--w.left <= 0) smash(w); else tell('knock', { x: w.x, z: w.z }); return true; },
    update(dt, h) {
      dt = min(dt, 0.1); b.t += dt; now += dt; spoke -= dt; for (const k in cool) cool[k] -= dt; const dx = h.x - b.x, dz = h.z - b.z, d = hypot(dx, dz), to = atan2(dx, dz), calm = () => { b.spin *= Math.exp(-dt * 8); }; b.vx = b.vz = 0; b.dist = d;
      b.drag = 1; for (const q of spats) { if (!q.on) continue; q.t += dt; if (q.held) continue; q.wet = q.t < W.time; if (q.wet && hypot(h.x - q.x, h.z - q.z) < q.r * 0.92) b.drag = W.slow; if (q.t > W.time + W.set) q.on = false; } for (const w of slabs) if (w.on) { w.t += dt; settle(w, h); if (w.t > L.time) smash(w); }
      if (FIGHTS.has(b.state)) { away = h.x > pen[0] - 4.5 && h.x < pen[2] + 4 && h.z > pen[1] - 4.5 && h.z < pen[3] + 4 ? 0 : away + dt; if (away > D.gone && b.state !== 'strike') { api.giveUp(); return; } }
      for (const q of lumps) if (q.on && (q.t += dt) >= q.T) splat(q, h);
      switch (b.state) {
        case 'court': calm(); b.u = (b.t % 6) / 6; break;
        case 'rise': b.u = min(1, b.t / D.times.rise); if (b.u > 0.45) turnTo(to, D.turn * 0.7, dt); if (b.u > 0.6) step(dt, sin(b.yaw) * 1.0, cos(b.yaw) * 1.0); if (b.u >= 1) { go('face'); breath = D.first; tell('begin'); } break;
        case 'face': {
          breath -= dt; const off = turnTo(to, D.turn, dt), v = b.half ? D.phase2.walk : D.walk, want = d > D.keep + 0.4 ? 1 : d < D.keep - 1.1 ? -0.5 : 0, side = off < 0.8 ? b.side * 0.3 : 0, a = sin(b.yaw), c = cos(b.yaw); let mx = a * want + c * side, mz = c * want - a * side;
          // at a walk he looks where he puts his feet
          for (const q of spats) { if (!q.on || !q.wet) continue; const ex = b.x - q.x, ez = b.z - q.z, e = hypot(ex, ez) || 1, k = max(0, 1 - (e - q.r - 0.5) / 0.7); if (k > 0) { const o = ex * mz - ez * mx < 0 ? -0.9 : 0.9; mx += (ex / e * 1.2 - ez / e * o) * min(1, k); mz += (ez / e * 1.2 + ex / e * o) * min(1, k); } }
          const l = max(1, hypot(mx, mz)); step(dt, mx / l * v, mz / l * v); if (breath <= 0 && off < 0.5) { const n = choose(d, h); if (n) wind(n); else breath = 0.25; } break; }
        case 'wind': {
          const a = b.attack; b.u = min(1, b.t / b.time); turnTo(to, D.turn * (b.u < (b.name === 'slam' ? 0.52 : 0.68) ? 1.15 : 0.06), dt); if (b.name === 'throw' && b.u < 0.72) { b.aim.x = h.x; b.aim.z = h.z; } if (b.name === 'wall' && !b.aimed) { aimWall(h); b.aimed = true; } if (b.name === 'charge' && b.u < 0.68) { b.aim.yaw = b.yaw; b.aim.len = min(a.speed * a.strike * 0.93, d + 3.4); if (d < 4.2 && b.u > 0.1 && b.u < 0.6) step(dt, -sin(b.yaw) * a.back / (0.5 * b.time), -cos(b.yaw) * a.back / (0.5 * b.time)); }
          if (b.u >= 1) { go('strike'); if (b.name === 'charge') { b.yaw = b.aim.yaw; b.spin = 0; b.went = 0; } tell('strike', { name: b.name, side: b.side }); } break; }
        case 'strike': {
          const a = b.attack, n = b.name; b.u = min(1, b.t / a.strike);
          if (n === 'slam') { if (b.u >= 0.55 && !b.sent) { b.sent = 1; tell('slam', { x: b.x + sin(b.yaw) * a.ahead, z: b.z + cos(b.yaw) * a.ahead, r: a.reach }); if (reaches(a, h)) { struck = true; blow(h, n, a.dmg, a.push); } else closest = d - a.ahead - a.reach; } }
          else if (n === 'swing') { closest = min(closest, d - a.reach); if (b.u > 0.2 && b.u < 0.8 && !struck && reaches(a, h)) { struck = true; blow(h, n, a.dmg, a.push); } }
          else if (n === 'throw') { const k = a.lumps[b.half ? 1 : 0]; if (b.u > 0.45 && !b.sent) { b.sent = 1; for (let i = 0; i < k; i++) toss(h, i, k); } }
          else if (n === 'wall') { if (b.u > 0.5 && !b.sent) { b.sent = 1; raise(h); } }
          else if (n === 'charge') {
            const v = a.speed * min(1, b.t / 0.18), x0 = b.x, z0 = b.z, ok = step(dt, sin(b.yaw) * v, cos(b.yaw) * v), gone = hypot(b.x - x0, b.z - z0); b.went += gone; closest = min(closest, d - a.reach);
            if (!struck && d - (h.r || 0.24) < a.reach && dx * sin(b.yaw) + dz * cos(b.yaw) > -0.4) { struck = true; blow(h, n, a.dmg, a.push); } if (rushed()) break; if (!ok || gone < v * dt * 0.35 && b.t > 0.2 || b.went >= b.aim.len) b.t = a.strike;
          }
          if (b.state !== 'strike' || b.t < a.strike) break; if (!struck && !a.shots && closest < 1.8) tell('dodge', { close: closest < 0.5 }); if (b.again > 0 && d < a.range[1] + 0.6) { b.again--; wind(n, true); break; } go('recover'); tell('recover', { name: n }); break; }
        case 'recover': calm(); b.u = min(1, b.t / (b.attack.recover * (b.half ? 0.9 : 1))); if (b.u >= 1) { breath = mix(D.breath[0], D.breath[1], 1 - b.hp) * (b.half ? D.phase2.breath : 1) * (0.8 + 0.4 * rnd()); go('face'); } break;
        case 'stuck': { calm(); const S = D.stuck; b.u = min(1, b.t / S.time); if (b.u >= 1) { if (b.held) { b.held.on = false; b.held = null; } tell('free', { x: b.x, z: b.z, r: S.burst }); if (d - (h.r || 0.24) < S.burst) blow(h, 'free', S.dmg, S.push); breath = 0.7; go('face'); } break; }
        case 'lose': calm(); b.u = min(1, b.t / D.pause); if (b.u >= 1) { breath = 0.3; go('face'); } break;
        case 'gloat': { const hx = home.x - b.x, hz = home.z - b.z, q = hypot(hx, hz); b.u = min(1, b.t / D.times.gloat); if (b.u < 0.4) break; if (q > 0.12) { turnTo(atan2(hx, hz), 3, dt); const v = min(q / dt, 1.9); b.vx = hx / q * v; b.vz = hz / q * v; b.x += b.vx * dt; b.z += b.vz * dt; b.t = min(b.t, D.times.gloat * 0.9); break; } if (turnTo(home.yaw, 3, dt) < 0.1 && b.u >= 1) { fresh(); b.yaw = home.yaw; go('court'); tell('sleep'); } break; }
        case 'bare': calm(); b.u = min(1, b.t / D.times.bare); if (b.u >= 1) { go('fled'); tell('fled', { x: b.x, z: b.z }); } break;
      }
    },
    dispose() { for (const w of slabs) { smash(w, true); if (w.rect) world.remove?.(w.rect); } },
  };
  api.reset(); return api;
}
