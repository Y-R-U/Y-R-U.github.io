// Decides what the Night Swan does. No three.js, no drawing: positions in, events out. The same shape as js/mobs/foreman/brain.js.
// states: court (stands and listens), rise, face, wind, strike, recover, stuck, lose (she calls), gloat, bare (enough), seat (on her way to the front row), sit, fled (away)
// events: { type } = wake, begin, wind, strike, beat, drop, splash, stuck, chip, lose, touched, dodge, thing, bare, seat, sit, fled, gloat, sleep, arrive, line
import { SWAN, LINES, levelOf, strengthOf } from './data.js';
const { sin, cos, hypot, min, max, abs, atan2, PI } = Math, wrap = a => atan2(sin(a), cos(a)), mix = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => max(a, min(b, x));
export const FIGHTS = new Set(['face', 'wind', 'strike', 'recover', 'stuck', 'lose']);
export function createSwanBrain({ world = null, home = { x: 0, z: 0, yaw: 0 }, out = {}, data = SWAN, seed = data.seed } = {}) {
  const D = data, pen = D.pen; let s = seed * 7919 + 17; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const drops = Array.from({ length: 6 }, () => ({ on: false, x: 0, z: 0, t: 0, T: 1, r: 1 }));
  const b = { x: home.x, z: home.z, y: 0, yaw: home.yaw, vx: 0, vz: 0, spin: 0, state: 'court', t: 0, u: 0, time: 1, attack: null, name: null, side: 1, level: levelOf(), max: 1, dignity: 1, half: false, def: D, radius: D.radius, size: 1, dist: 9, off: 0, home, again: 0, here: true, aim: { yaw: 0, len: 0 }, drops, power: 1, n: 0,
    get hp() { return b.dignity / b.max; }, get up() { return FIGHTS.has(b.state) || b.state === 'rise' || b.state === 'gloat'; }, get phase() { return b.state === 'wind' || b.state === 'strike' || b.state === 'recover' ? b.state : null; }, get act() { return b.name; }, get aware() { return b.up; }, get kind() { return 'swan'; } };
  let breath = 0, struck = false, closest = 9, spoke = 0, away = 0, now = 0, behind = 0, blocked = 0; const cool = {}, touching = new Map(), last = {}; let isThing = t => /\d/.test(t);
  const tell = (type, o = {}) => out.event?.({ type, boss: b, ...o }), say = (when, chance = 1, always = false) => { if (!always && (spoke > 0 || rnd() > chance)) return; const l = LINES[when], i = l.length > 1 ? when === 'wake' || when === 'beaten' ? min(b.n, l.length - 1) : ((last[when] ?? -1) + 1) % l.length : 0; last[when] = i; spoke = 4; tell('line', { when, index: i, text: l[i] }); };
  const go = (state, more) => { b.state = state; b.t = b.u = 0; if (more) Object.assign(b, more); }, hurry = () => b.half ? D.phase2.hurry : 1, hit0 = { attack: null, name: null };
  function solid(x, z, r) { if (!world) return null; let q0 = null; for (const q of world.rects) { if (q.x > 900 || q.tag === 'hedge') continue; const dx = x - q.x, dz = z - q.z; if (abs(dx) > r + q.hw + q.hd || abs(dz) > r + q.hw + q.hd) continue; const lx = abs(dx * q.c - dz * q.s) - q.hw, lz = abs(dx * q.s + dz * q.c) - q.hd, d = lx <= 0 && lz <= 0 ? max(lx, lz) : hypot(max(lx, 0), max(lz, 0)); if (d >= r) continue; if (q.tag && isThing(q.tag)) { if (!(now - touching.get(q.tag) < 3)) { touching.set(q.tag, now); out.entity?.(q.tag, D.furniture, { x: sin(b.yaw), z: cos(b.yaw) }); tell('thing', { id: q.tag, x: q.x, z: q.z }); } continue; } q0 = q; } return q0; }
  function step(dt, vx, vz, r = 0.55) { let nx = clamp(b.x + vx * dt, pen[0], pen[2]), nz = clamp(b.z + vz * dt, pen[1], pen[3]); if (solid(nx, nz, r) && !solid(b.x, b.z, r)) { if (!solid(nx, b.z, r)) nz = b.z; else if (!solid(b.x, nz, r)) nx = b.x; else return false; } b.vx = dt > 0 ? (nx - b.x) / dt : 0; b.vz = dt > 0 ? (nz - b.z) / dt : 0; b.x = nx; b.z = nz; return true; }
  function turnTo(yaw, rate, dt) { const w = wrap(yaw - b.yaw), m = clamp(w * 5, -rate, rate); b.spin += (m - b.spin) * min(1, dt * 8); b.yaw = wrap(b.yaw + b.spin * dt); return abs(w); }
  function blow(h, name, dmg, push, x = b.x, z = b.z) { if (h.safe) { tell('dodge', { close: true }); return false; } const dx = h.x - x, dz = h.z - z, d = hypot(dx, dz) || 1; tell('touched', { name }); out.attack?.({ amount: dmg * b.power, dir: { x: dx / d, z: dz / d }, push, kind: name, mob: b, name: D.name }); return true; }
  // how far ahead of her, and how far beside
  const lane = h => { const dx = h.x - b.x, dz = h.z - b.z; return [dx * sin(b.yaw) + dz * cos(b.yaw), abs(dx * cos(b.yaw) - dz * sin(b.yaw))]; };
  const reaches = (a, h) => { const dx = h.x - b.x, dz = h.z - b.z, d = hypot(dx, dz), r = h.r || 0.24; if (b.name === 'peck') { const [f, o] = lane(h); return f > -0.2 && f - r < a.reach && o - r < a.wide; } return d - r < a.reach && (d < 0.8 || abs(wrap(atan2(dx, dz) - b.yaw)) < a.arc); };
  function choose(d) { let sum = 0; const l = []; for (const n in D.attacks) { const a = D.attacks[n]; if ((cool[n] || 0) > 0 || d < a.range[0] || d > a.range[1]) continue; const w = a.weight * (n === b.name ? 0.35 : 1); l.push(n, w); sum += w; } let q = rnd() * sum; for (let i = 0; i < l.length; i += 2) if ((q -= l[i + 1]) <= 0) return l[i]; return l[0] || null; }
  function wind(n, more = false) { const a = D.attacks[n]; b.side = more ? -b.side : rnd() < 0.5 ? 1 : -1; struck = false; closest = 9; b.sent = 0; behind = 0; if (!more) { b.again = a.again ? a.again[b.half ? 1 : 0] : 0; cool[n] = a.cool + a.wind + a.strike + a.recover; } go('wind', { attack: a, name: n }); b.time = a.wind * hurry() * (more ? a.next || 0.7 : 1); tell('wind', { name: n, time: b.time, again: more }); if (n === 'hiss') { say('hiss', 0.6, !b.said); b.said = true; } }
  function rain(h) { const a = D.attacks.call, k = a.drops[b.half ? 1 : 0], turn = rnd() * 6.28; for (let i = 0; i < k; i++) { const q = drops[i], r = i ? a.apart * (0.8 + 0.4 * rnd()) : 0, y = turn + i * 2 * PI / max(1, k - 1); Object.assign(q, { on: true, x: h.x + sin(y) * r, z: h.z + cos(y) * r, t: -0.13 * i, T: a.fall, r: a.reach }); } tell('drop', { n: k }); }
  function land(q, h) { q.on = false; tell('splash', { x: q.x, z: q.z, r: q.r }); const e = hypot(h.x - q.x, h.z - q.z) - (h.r || 0.24) * 0.5; if (e < q.r) blow(h, 'call', D.attacks.call.dmg, D.attacks.call.push, q.x, q.z); else if (e < q.r + 0.6) tell('dodge', { close: true }); }
  function clear() { for (const q of drops) q.on = false; }
  function fresh() { b.max = strengthOf(b.level); b.power = 1 + D.level.dmg * (b.level - 16); Object.assign(b, { dignity: b.max, half: false, said: false, attack: null, name: null, again: 0, vx: 0, vz: 0, spin: 0 }); breath = away = 0; for (const k in cool) delete cool[k]; touching.clear(); clear(); }
  function trip(why) { go('stuck', hit0); tell('stuck', { why }); say('stuck', 0.5); }
  const front = dir => !!dir && b.name === 'hiss' && b.state === 'strike' && abs(wrap(atan2(-dir.x, -dir.z) - b.yaw)) < D.attacks.hiss.front;
  const api = {
    b, get state() { return b.state; }, setThings(f) { isThing = f; },
    // is she about, and how good has she become. Not in the middle of a fight, nor while she listens
    stay(here, level = b.level, n = b.n) { b.n = n; if (here && b.state === 'sit' && b.dist > 18) { b.state = 'fled'; b.here = false; } if (b.up || ['bare', 'seat', 'sit'].includes(b.state)) return; const came = here && b.state === 'fled'; if (level !== b.level) { b.level = level; fresh(); } if (here === b.here && (here ? b.state === 'court' : b.state === 'fled')) return; b.here = here; if (came) { b.x = home.x; b.z = home.z; b.yaw = home.yaw; fresh(); tell('arrive'); } go(here ? 'court' : 'fled'); },
    force(n) { for (const k in cool) cool[k] = 0; wind(n); },
    begin() { if (b.state !== 'court') return false; fresh(); go('rise'); tell('wake'); say('wake', 1, true); return true; },
    giveUp() { if (FIGHTS.has(b.state) || b.state === 'rise') { clear(); go('gloat', hit0); tell('gloat'); say('gloat', 1, true); } },
    reset() { b.x = home.x; b.z = home.z; b.yaw = home.yaw; fresh(); go(b.here ? 'court' : 'fled'); },
    hit(amount, dir = null) {
      if (!FIGHTS.has(b.state)) return { left: b.dignity, lost: null, beaten: false }; const shut = front(dir), k = shut ? D.attacks.hiss.soft : b.state === 'lose' ? D.armour : b.state === 'stuck' ? D.stuck.soft : 1; b.dignity = max(0, b.dignity - amount * k); tell('chip', { amount: amount * k, dir, soft: k > 1, shut }); if (shut) blocked++;
      if (!b.half && b.hp <= D.half) { b.dignity = max(b.dignity, D.half * b.max * 0.98); b.half = true; go('lose', hit0); tell('lose', { part: 'half' }); say('half', 1, true); for (const q in cool) cool[q] = 0; return { left: b.dignity, lost: 'half', beaten: false }; }
      if (b.dignity <= 0) { clear(); b.here = false; go('bare', hit0); tell('bare', { x: b.x, z: b.z }); say('beaten', 1, true); return { left: 0, lost: null, beaten: true }; } return { left: b.dignity, lost: null, beaten: false };
    },
    update(dt, h) {
      dt = min(dt, 0.1); b.t += dt; now += dt; spoke -= dt; for (const k in cool) cool[k] -= dt; const dx = h.x - b.x, dz = h.z - b.z, d = hypot(dx, dz), to = atan2(dx, dz), off0 = wrap(to - b.yaw), calm = () => { b.spin *= Math.exp(-dt * 8); }; b.vx = b.vz = 0; b.dist = d; b.off = off0;
      if (FIGHTS.has(b.state)) { away = h.x > pen[0] - 5 && h.x < pen[2] + 5 && h.z > pen[1] - 3 && h.z < pen[3] + 6 ? 0 : away + dt; if (away > D.gone && b.state !== 'strike') { api.giveUp(); return; } }
      for (const q of drops) if (q.on && (q.t += dt) >= q.T) land(q, h);
      switch (b.state) {
        case 'court': calm(); b.u = (b.t % 8) / 8; break;
        case 'rise': b.u = min(1, b.t / D.times.rise); if (b.u > 0.35) turnTo(to, D.turn * 0.6, dt); if (b.u > 0.6) step(dt, sin(b.yaw) * 0.8, cos(b.yaw) * 0.8); if (b.u >= 1) { go('face'); breath = D.first; tell('begin'); } break;
        case 'face': {
          breath -= dt; const off = turnTo(to, D.turn, dt), v = b.half ? D.phase2.walk : D.walk, want = d > D.keep + 0.4 ? 1 : d < D.keep - 0.9 ? -0.5 : 0, side = off < 0.8 ? b.side * 0.35 : 0, a = sin(b.yaw), c = cos(b.yaw), mx = a * want + c * side, mz = c * want - a * side, l = max(1, hypot(mx, mz));
          step(dt, mx / l * v, mz / l * v); if (breath <= 0 && off < 0.5) { const n = choose(d); if (n) wind(n); else breath = 0.25; } break; }
        case 'wind': {
          const a = b.attack; b.u = min(1, b.t / b.time); turnTo(to, D.turn * (b.u < (b.again < (a.again?.[0] || 0) && b.name === 'peck' ? 0.45 : 0.62) ? 1.25 : 0.05), dt); if (b.name === 'glide' && b.u < 0.66) { b.aim.yaw = b.yaw; b.aim.len = min(a.speed * a.strike * 0.9, d + 3.2); }
          // two steps back, so that there is room for both wings
          if (b.name === 'hiss' && d < D.open + 0.5 && b.u < 0.6) step(dt, -sin(b.yaw) * 2.8, -cos(b.yaw) * 2.8);
          if (b.u >= 1) { go('strike'); if (b.name === 'glide') { b.yaw = b.aim.yaw; b.spin = 0; b.went = 0; } tell('strike', { name: b.name, side: b.side }); } break; }
        case 'strike': {
          const a = b.attack, n = b.name; b.u = min(1, b.t / a.strike);
          if (n === 'peck') { const [f, o] = lane(h); closest = min(closest, max(f - a.reach, o - a.wide)); if (b.u > 0.25 && b.u < 0.9 && !struck && reaches(a, h)) { struck = true; blow(h, n, a.dmg, a.push); } if (b.u < 0.6) step(dt, sin(b.yaw) * 1.3, cos(b.yaw) * 1.3); }
          else if (n === 'sweep') { closest = min(closest, d - a.reach); if (b.u > 0.22 && b.u < 0.8 && !struck && reaches(a, h)) { struck = true; blow(h, n, a.dmg, a.push); } }
          else if (n === 'hiss') { turnTo(to, 0.55, dt); if (b.sent < a.beats.length && b.u >= a.beats[b.sent]) { b.sent++; tell('beat', { n: b.sent }); if (reaches(a, h)) blow(h, n, a.dmg, a.push); else if (d < a.reach) tell('dodge', { close: true }); } behind = abs(off0) > a.back && d < 4 ? behind + dt : 0; if (behind > 0.45) { trip('turned'); break; } }
          else if (n === 'call') { if (b.u > 0.3 && !b.sent) { b.sent = 1; rain(h); } }
          else if (n === 'glide') {
            const v = a.speed * min(1, b.t / 0.35) * (1 - 0.6 * max(0, (b.went / max(0.1, b.aim.len) - 0.75) * 4)), x0 = b.x, z0 = b.z, ok = step(dt, sin(b.yaw) * v, cos(b.yaw) * v), gone = hypot(b.x - x0, b.z - z0); b.went += gone; closest = min(closest, d - a.reach);
            if (!struck && d - (h.r || 0.24) < a.reach && dx * sin(b.yaw) + dz * cos(b.yaw) > -0.4) { struck = true; blow(h, n, a.dmg, a.push); } if (!ok || gone < v * dt * 0.35 && b.t > 0.4 || b.went >= b.aim.len) b.t = a.strike;
          }
          if (b.state !== 'strike' || b.t < a.strike) break; if (!struck && !a.shots && closest < 1.8) tell('dodge', { close: closest < 0.5 }); if (b.again > 0 && d < a.range[1] + 0.8) { b.again--; wind(n, true); break; }
          // the torn wing does not come back by itself
          if (n === 'sweep' && !struck && b.side < 0) { trip('wing'); break; } go('recover'); tell('recover', { name: n }); break; }
        case 'recover': calm(); b.u = min(1, b.t / (b.attack.recover * (b.half ? 0.9 : 1))); if (b.u >= 1) { breath = mix(D.breath[0], D.breath[1], 1 - b.hp) * (b.half ? D.phase2.breath : 1) * (0.8 + 0.4 * rnd()); go('face'); } break;
        case 'stuck': calm(); b.u = min(1, b.t / D.stuck.time); if (b.u >= 1) { breath = 0.8; go('face'); } break;
        case 'lose': calm(); turnTo(to, 1.2, dt); b.u = min(1, b.t / D.pause); if (b.u >= 1) { breath = 0.3; go('face'); } break;
        case 'gloat': { const hx = home.x - b.x, hz = home.z - b.z, q = hypot(hx, hz); b.u = min(1, b.t / D.times.gloat); if (b.u < 0.4) break; if (q > 0.12) { turnTo(atan2(hx, hz), 2.4, dt); const v = min(q / dt, 1.5); b.vx = hx / q * v; b.vz = hz / q * v; b.x += b.vx * dt; b.z += b.vz * dt; b.t = min(b.t, D.times.gloat * 0.9); break; } if (turnTo(home.yaw, 2.4, dt) < 0.1 && b.u >= 1) { fresh(); b.yaw = home.yaw; go('court'); tell('sleep'); } break; }
        case 'bare': calm(); b.u = min(1, b.t / D.times.bare); if (b.u >= 1) { go('seat'); tell('seat', { x: b.x, z: b.z }); } break;
        // round the chairs, not through them: she has been brought up properly
        case 'seat': { const hx = D.seat.x - b.x, hz = D.seat.z - b.z, q = hypot(hx, hz); if (q > 0.15) { turnTo(atan2(hx, hz), 2.4, dt); const v = min(q / dt, 1.25) * max(0.15, cos(wrap(atan2(hx, hz) - b.yaw))); b.vx = hx / q * v; b.vz = hz / q * v; b.x += b.vx * dt; b.z += b.vz * dt; break; } if (turnTo(PI, 2.2, dt) < 0.08) { go('sit'); b.yaw = PI; tell('sit'); } break; }
        case 'sit': calm(); b.u = (b.t % 8) / 8; break;
      }
    },
    get blocked() { return blocked; }, dispose() {},
  };
  api.reset(); return api;
}
