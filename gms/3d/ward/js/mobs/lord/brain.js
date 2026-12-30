// Decides what the Landlord does. No three.js, no drawing: positions in, events out. The same shape as js/mobs/foreman/brain.js.
//   const f = createLordBrain({ world, home: { x, z, yaw }, floor: { pen, edge, out: [x, z], pivot: [x, z], bars: [{ dir: [x, z], x, z }], shun: [{ x, z, r }] }, out: { attack, entity, event } });
// states: court (asleep), rise, face, wind, strike, recover, draught (the wind is coming), blown, stuck (on the bars), lose, gloat, bare, fled (away)
// events: { type } = wake, begin, wind, strike, stamp, pole, door, swung, gust, blow, lull, blown, stuck, free, chip, lose, touched, dodge, thing, bare, fled, gloat, sleep, arrive, line
import { LORD, LINES } from './data.js';
const { sin, cos, hypot, min, max, abs, atan2, PI } = Math, wrap = a => atan2(sin(a), cos(a)), mix = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => max(a, min(b, x));
export const FIGHTS = new Set(['face', 'wind', 'strike', 'recover', 'draught', 'blown', 'stuck', 'lose']);
export function createLordBrain({ world = null, home = { x: 0, z: 0, yaw: 0 }, floor, out = {}, data = LORD, seed = data.seed } = {}) {
  const D = data, G = D.gust, pen = floor.pen, P = floor.pivot; let s = seed * 7919 + 17; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const poles = Array.from({ length: 6 }, (_, i) => ({ i, on: false, down: false, x: 0, z: 0, t: 0, at: 0, r: D.attacks.stamp.reach, yaw: i * 2.1 }));
  // the door on its chain: hung = 0 up out of the way .. 1 down; s = where it is on its lane, from -a to b
  const door = { hung: 0, s: 0, a: 0, b: 0, yaw: 0, on: false, v: 0 }, gust = { t: 0, on: false, u: 0, dir: [1, 0], yaw: 0, bars: null, now: 0, taken: 0, last: -1 };
  const b = { x: home.x, z: home.z, y: 0, yaw: home.yaw, vx: 0, vz: 0, spin: 0, state: 'court', t: 0, u: 0, time: 1, attack: null, name: null, side: 1, level: D.level.from, won: 0, max: D.strength, dignity: D.strength, half: false, def: D, radius: D.radius, size: 1, dist: 9, home, here: true, power: 1, poles, door, gust, lane: { yaw: 0, len: 0, went: 0 },
    get hp() { return b.dignity / b.max; }, get up() { return FIGHTS.has(b.state) || b.state === 'rise' || b.state === 'gloat'; }, get phase() { return b.state === 'wind' || b.state === 'strike' || b.state === 'recover' ? b.state : null; }, get act() { return b.name; }, get aware() { return b.up; }, get kind() { return 'lord'; } };
  let breath = 0, struck = false, closest = 9, spoke = 0, away = 0, now = 0, first = true, wait = 0; const cool = {}, touching = new Map(), last = {}; let isThing = t => /\d/.test(t);
  const tell = (type, o = {}) => out.event?.({ type, boss: b, ...o }), say = (when, { i = null, chance = 1, always = false } = {}) => { if (!always && (spoke > 0 || rnd() > chance)) return; const l = LINES[when]; i = min(l.length - 1, i ?? ((last[when] ?? -1) + 1) % l.length); last[when] = i; spoke = 4; tell('line', { when, index: i, text: l[i] }); };
  const go = (state, more) => { b.state = state; b.t = b.u = 0; if (more) Object.assign(b, more); }, hurry = () => b.half ? D.phase2.hurry : 1, none = { attack: null, name: null };
  // things in his way are knocked, walls hold him
  function solid(x, z, r) { if (!world) return null; let hit = null; for (const q of world.rects) { if (q.x > 900 || q.tag === 'hedge') continue; const dx = x - q.x, dz = z - q.z; if (abs(dx) > r + q.hw + q.hd || abs(dz) > r + q.hw + q.hd) continue; const lx = abs(dx * q.c - dz * q.s) - q.hw, lz = abs(dx * q.s + dz * q.c) - q.hd, d = lx <= 0 && lz <= 0 ? max(lx, lz) : hypot(max(lx, 0), max(lz, 0)); if (d >= r) continue; if (q.tag && isThing(q.tag)) { if (!(now - touching.get(q.tag) < 3)) { touching.set(q.tag, now); out.entity?.(q.tag, D.furniture, { x: sin(b.yaw), z: cos(b.yaw) }); tell('thing', { id: q.tag, x: q.x, z: q.z }); } continue; } hit = q; } return hit; }
  function step(dt, vx, vz) { let nx = clamp(b.x + vx * dt, min(pen[0], b.x), max(pen[2], b.x)), nz = clamp(b.z + vz * dt, min(pen[1], b.z), max(pen[3], b.z)); if (solid(nx, nz, 0.5) && !solid(b.x, b.z, 0.5)) { if (!solid(nx, b.z, 0.5)) nz = b.z; else if (!solid(b.x, nz, 0.5)) nx = b.x; else return false; } b.vx = dt > 0 ? (nx - b.x) / dt : 0; b.vz = dt > 0 ? (nz - b.z) / dt : 0; b.x = nx; b.z = nz; return true; }
  function turnTo(yaw, rate, dt) { const w = wrap(yaw - b.yaw), m = clamp(w * 5, -rate, rate); b.spin += (m - b.spin) * min(1, dt * 9); b.yaw = wrap(b.yaw + b.spin * dt); return abs(w); }
  function blow(h, name, x = b.x, z = b.z, k = 1) { const a = D.attacks[name]; if (h.safe) { tell('dodge', { close: true }); return; } const dx = h.x - x, dz = h.z - z, d = hypot(dx, dz) || 1; tell('touched', { name }); out.attack?.({ amount: a.dmg * b.power * k, dir: { x: dx / d, z: dz / d }, push: a.push, kind: name, mob: b, name: D.name }); }
  const onFloor = (x, z) => x > floor.edge[0] && x < floor.edge[2] && z > floor.edge[1] && z < floor.edge[3] && !(floor.shut || []).some(q => x > q[0] && x < q[2] && z > q[1] && z < q[3]);
  function choose(d) { if (first) { first = false; return 'stamp'; } let sum = 0; const l = []; for (const n in D.attacks) { const a = D.attacks[n]; if (!a.weight || (cool[n] || 0) > 0 || d < a.range[0] || d > a.range[1]) continue; const w = a.weight * (n === b.name ? 0.35 : 1); l.push(n, w); sum += w; } let q = rnd() * sum; for (let i = 0; i < l.length; i += 2) if ((q -= l[i + 1]) <= 0) return l[i]; return l[0] || null; }
  function wind(n) { const a = D.attacks[n]; b.side = rnd() < 0.5 ? 1 : -1; struck = false; closest = 9; b.sent = 0; cool[n] = a.cool + a.wind + a.strike + a.recover; go('wind', { attack: a, name: n }); b.time = a.wind * hurry(); tell('wind', { name: n, time: b.time }); }
  // the row goes from him through the hero and beyond; one pole always comes down exactly on the mark
  function row(h) { const a = D.attacks.stamp, dx = h.x - b.x, dz = h.z - b.z, d = max(1.5, hypot(dx, dz)), y = atan2(dx, dz); b.lane.yaw = y; let n = 0; for (let i = -2; i <= 4 && n < a.row; i++) { const q = d + i * a.apart, x = b.x + sin(y) * q, z = b.z + cos(y) * q; if (q < 1.25 || !onFloor(x, z)) continue; Object.assign(poles[n], { x, z, at: n * a.gap, on: true, down: false, t: -1 }); n++; } for (let i = n; i < poles.length; i++) poles[i].on = false; b.row = n; }
  // through the foot of the chain and the hero, as far as the floor goes both ways
  function lane(h) { let dx = h.x - P[0], dz = h.z - P[1]; if (hypot(dx, dz) < 0.7) { dx = h.x - b.x; dz = h.z - b.z; } door.yaw = atan2(dx, dz); const far = k => { let q = 0.4; while (q < 7.2 && onFloor(P[0] + sin(door.yaw) * k * (q + 0.5), P[1] + cos(door.yaw) * k * (q + 0.5))) q += 0.1; return q; }; door.b = far(1); door.a = far(-1); }
  const facing = () => sin(b.yaw) * gust.dir[0] + cos(b.yaw) * gust.dir[1], takes = () => facing() < -cos(G.take), rides = () => b.half && facing() > cos(G.ride);
  function draught(h) {
    const l = floor.bars.map((q, i) => ({ q, i, d: hypot(q.x - b.x, q.z - b.z) })).filter(({ q, i, d }) => d > 2.6 && i !== gust.last && (q.x - b.x) * q.dir[0] + (q.z - b.z) * q.dir[1] > 1.6 && !(q.not && q.not(b))); if (!l.length) { wait = 1.5; return false; }
    // not one that he faces already
    l.sort((p, q) => (sin(b.yaw) * q.q.dir[0] + cos(b.yaw) * q.q.dir[1]) - (sin(b.yaw) * p.q.dir[0] + cos(b.yaw) * p.q.dir[1])); const { q, i } = l[rnd() < 0.7 ? 0 : l.length - 1]; gust.last = i; gust.bars = q; gust.dir = q.dir; gust.yaw = atan2(q.dir[0], q.dir[1]); gust.on = true; gust.u = 0; gust.taken = 0; go('draught', none); b.time = G.warn; tell('gust', { dir: q.dir, x: h.x, z: h.z }); if (!b.warned) { b.warned = true; say('gust', { always: true }); } return true;
  }
  function clear() { for (const q of poles) q.on = false; door.on = false; gust.on = false; gust.now = gust.u = gust.taken = 0; b.y = 0; }
  function fresh() { const v = D.level, k = b.level - v.from; b.max = Math.round(D.strength * (1 + v.health * k)); b.power = 1 + v.dmg * k; Object.assign(b, { dignity: b.max, half: false, attack: null, name: null, vx: 0, vz: 0, spin: 0, warned: false, hung: 0 }); breath = away = 0; first = true; wait = G.first; for (const n in cool) delete cool[n]; touching.clear(); clear(); door.hung = 0; }
  const api = {
    b, get state() { return b.state; }, setThings(f) { isThing = f; }, takes, rides,
    // is he at home, and how good has he become. Not in the middle of a fight
    stay(here, level = b.level, won = b.won) { b.won = won; if (b.up || b.state === 'bare') return; const came = here && b.state === 'fled'; if (level !== b.level) { b.level = level; fresh(); } if (here === b.here && (here ? b.state === 'court' : b.state === 'fled')) return; b.here = here; if (came) { b.x = home.x; b.z = home.z; b.yaw = home.yaw; fresh(); tell('arrive'); } go(here ? 'court' : 'fled'); },
    // for tests: this blow, now; the wind towards those bars
    force(n) { for (const k in cool) cool[k] = 0; clear(); first = false; wind(n); }, gust(i, h = { x: b.x, z: b.z + 2 }) { clear(); gust.last = -1; const keep = floor.bars; try { floor.bars = [{ ...keep[i], not: null }]; draught(h); } finally { floor.bars = keep; } return gust.on; },
    begin() { if (b.state !== 'court') return false; fresh(); go('rise'); tell('wake'); say('wake', { i: b.won, always: true }); return true; },
    giveUp() { if (FIGHTS.has(b.state) || b.state === 'rise') { clear(); go('gloat', none); tell('gloat'); say('gloat'); } },
    reset() { b.x = home.x; b.z = home.z; b.yaw = home.yaw; fresh(); go(b.here ? 'court' : 'fled'); },
    // dir: the way the blow travels
    hit(amount, dir = null) {
      if (!FIGHTS.has(b.state)) return { left: b.dignity, lost: null, beaten: false }; const l = dir ? hypot(dir.x, dir.z) || 1 : 1, open = b.state === 'stuck' || b.state === 'blown', cloth = !open && !!dir && -(dir.x * sin(b.yaw) + dir.z * cos(b.yaw)) / l > cos(D.front.arc), k = b.state === 'lose' ? D.armour : b.state === 'stuck' ? D.hang.soft : cloth ? D.front.k : 1; b.dignity = max(0, b.dignity - amount * k); tell('chip', { amount: amount * k, dir, cloth, soft: k > 1 });
      if (!b.half && b.hp <= D.half) { b.dignity = max(b.dignity, D.half * b.max * 0.98); b.half = true; clear(); go('lose', none); tell('lose', { part: 'half' }); say('half', { always: true }); for (const q in cool) cool[q] = 0; wait = 5; return { left: b.dignity, lost: 'half', beaten: false }; }
      if (b.dignity <= 0) { clear(); b.here = false; go('bare', none); tell('bare'); say('beaten', { i: b.won, always: true }); return { left: 0, lost: null, beaten: true }; } return { left: b.dignity, lost: null, beaten: false, cloth };
    },
    update(dt, h) {
      dt = min(dt, 0.1); b.t += dt; now += dt; spoke -= dt; for (const k in cool) cool[k] -= dt; const dx = h.x - b.x, dz = h.z - b.z, d = hypot(dx, dz), to = atan2(dx, dz), calm = () => { b.spin *= Math.exp(-dt * 8); }, r = h.r || 0.24; b.vx = b.vz = 0; b.dist = d;
      if (FIGHTS.has(b.state)) { wait -= dt; away = h.x > floor.edge[0] - 2 && h.x < floor.edge[2] + 2 && h.z > floor.edge[1] - 2 && h.z < floor.edge[3] + 2 ? 0 : away + dt; if (away > D.gone && b.state !== 'strike') { api.giveUp(); return; } }
      // poles that have come down stand for a moment, then they are gone
      for (const q of poles) { if (!q.on || q.t < 0) continue; const was = q.t; q.t += dt; const a = D.attacks.stamp, land = q.at + a.fall; if (was < land && q.t >= land) { q.down = true; tell('pole', { x: q.x, z: q.z, i: q.i }); const e = hypot(h.x - q.x, h.z - q.z) - r; if (e < q.r) { if (!struck) { struck = true; blow(h, 'stamp', q.x, q.z); } } else closest = min(closest, e - q.r); } if (q.t > land + 1.7) q.on = false; }
      door.hung += ((b.name === 'door' && (b.state === 'wind' || b.state === 'strike') ? 1 : 0) - door.hung) * min(1, dt * (b.name === 'door' ? 4 : 1.6)); if (b.name !== 'door' || b.state === 'recover') { door.s += (0 - door.s) * min(1, dt * 2.2); door.on = false; }
      gust.now = max(0, gust.now - dt / G.blow);
      switch (b.state) {
        case 'court': calm(); b.u = (b.t % 7) / 7; break;
        case 'rise': { b.u = min(1, b.t / D.times.rise); const k = clamp((b.u - 0.42) / 0.5, 0, 1), x = mix(home.x, floor.out[0], k), z = mix(home.z, floor.out[1], k); if (dt > 0) { b.vx = (x - b.x) / dt; b.vz = (z - b.z) / dt; } b.x = x; b.z = z; if (b.u > 0.7) turnTo(to, D.turn, dt); if (b.u >= 1) { go('face'); breath = D.first; tell('begin'); } break; }
        case 'face': {
          breath -= dt; const off = turnTo(to, D.turn, dt), v = b.half ? D.phase2.walk : D.walk, want = d > D.keep + 0.4 ? 1 : d < D.keep - 1.0 ? -0.5 : 0, side = off < 0.8 ? b.side * 0.25 : 0, a = sin(b.yaw), c = cos(b.yaw); let mx = a * want + c * side, mz = c * want - a * side;
          for (const q of floor.shun || []) { const ex = b.x - q.x, ez = b.z - q.z, e = hypot(ex, ez) || 1, k = max(0, 1 - (e - q.r - 0.4) / 0.6); if (k > 0) { const o = ex * mz - ez * mx < 0 ? -0.9 : 0.9; mx += (ex / e * 1.2 - ez / e * o) * min(1, k); mz += (ez / e * 1.2 + ex / e * o) * min(1, k); } }
          const l = max(1, hypot(mx, mz)); step(dt, mx / l * v, mz / l * v); if (wait <= 0 && draught(h)) break; if (breath <= 0 && off < 0.55) { const n = choose(d); if (n) wind(n); else breath = 0.25; } break; }
        case 'wind': {
          b.u = min(1, b.t / b.time); turnTo(to, D.turn * (b.u < 0.6 ? 1.15 : 0.06), dt); if (b.name === 'stamp' && b.u < 0.62) row(h); if (b.name === 'door') { if (b.u < 0.58) lane(h); door.on = true; door.s += (-door.a - door.s) * min(1, dt * 5); }
          if (b.u >= 1) { go('strike'); if (b.name === 'stamp') { for (const q of poles) if (q.on) q.t = 0; tell('stamp', { x: b.x, z: b.z }); } tell('strike', { name: b.name, side: b.side }); } break; }
        case 'strike': {
          const a = b.attack, n = b.name; b.u = min(1, b.t / a.strike);
          if (n === 'sweep') { closest = min(closest, d - a.reach); const f = mix(-a.arc, a.arc, clamp((b.u - 0.12) / 0.76, 0, 1)) * b.side, w = wrap(to - b.yaw); if (!struck && b.u > 0.12 && b.u < 0.88 && d - r < a.reach && (d < 0.8 || abs(wrap(w - f)) < 0.42)) { struck = true; blow(h, n); } }
          else if (n === 'door') { const was = door.s, e = 0.5 - 0.5 * cos(PI * b.u); door.s = mix(-door.a, door.b, e); door.v = (door.s - was) / max(dt, 1e-3); const ex = h.x - P[0], ez = h.z - P[1], f = ex * sin(door.yaw) + ez * cos(door.yaw), q = abs(ex * cos(door.yaw) - ez * sin(door.yaw)) - r; if (f > was - 0.35 && f < door.s + 0.35) { if (q < a.reach) { if (!struck) { struck = true; blow(h, n, h.x - sin(door.yaw), h.z - cos(door.yaw)); } } else closest = min(closest, q - a.reach); } if (b.u >= 1) tell('swung', { x: P[0] + sin(door.yaw) * door.s, z: P[1] + cos(door.yaw) * door.s }); }
          else if (n === 'sail') { const v = a.speed * min(1, b.t / 0.25), x0 = b.x, z0 = b.z, ok = step(dt, sin(b.yaw) * v, cos(b.yaw) * v), gone = hypot(b.x - x0, b.z - z0); b.lane.went += gone; b.y = 0.35 * sin(PI * min(1, b.lane.went / max(1, b.lane.len))); closest = min(closest, d - a.reach); if (!struck && d - r < a.reach && dx * sin(b.yaw) + dz * cos(b.yaw) > -0.5) { struck = true; blow(h, n); } if (!ok || gone < v * dt * 0.3 && b.t > 0.3 || b.lane.went >= b.lane.len) b.t = a.strike; }
          if (b.t < a.strike) break; b.y = 0; if (!struck && closest < 1.8) tell('dodge', { close: closest < 0.5 }); go('recover'); tell('recover', { name: n }); break; }
        case 'recover': calm(); b.u = min(1, b.t / (b.attack.recover * (b.half ? 0.92 : 1))); if (b.u >= 1) { breath = mix(D.breath[0], D.breath[1], 1 - b.hp) * (b.half ? D.phase2.breath : 1) * (0.8 + 0.4 * rnd()); go('face'); } break;
        // he hears it as well as anybody, and goes on looking at whoever owes him money
        case 'draught': {
          b.u = gust.u = min(1, b.t / b.time); turnTo(to, D.turn * (b.u < G.lock ? 1.0 : 0.05), dt); gust.taken = takes() ? 1 : rides() ? -1 : 0; if (gust.taken < 0) { b.lane.yaw = b.yaw; b.lane.len = clamp(d + 3.0, 4.5, 8.5); }
          if (b.u < 1) break; gust.on = false; gust.now = 1; wait = G.every[b.half ? 1 : 0] * (0.85 + 0.3 * rnd()); tell('blow', { dir: gust.dir });
          if (gust.taken > 0) { b.from = { x: b.x, z: b.z, yaw: b.yaw }; b.time = max(0.55, hypot(gust.bars.x - b.x, gust.bars.z - b.z) / G.speed); const T = b.time; go('blown', none); b.time = T; tell('blown'); }
          else if (gust.taken < 0) { struck = false; closest = 9; b.lane.went = 0; b.spin = 0; go('strike', { attack: D.attacks.sail, name: 'sail' }); tell('strike', { name: 'sail' }); }
          else { breath = 0.7; go('face'); tell('lull'); } break; }
        case 'blown': { const q = gust.bars, u = b.u = min(1, b.t / b.time), e = u * u * (1.6 - 0.6 * u), x = mix(b.from.x, q.x, e), z = mix(b.from.z, q.z, e); if (dt > 0) { b.vx = (x - b.x) / dt; b.vz = (z - b.z) / dt; } b.x = x; b.z = z; solid(x, z, 0.5); b.y = G.lift * sin(PI * 0.5 * u); b.yaw = wrap(b.from.yaw + wrap(gust.yaw + PI - b.from.yaw) * min(1, u * 1.6)); if (u >= 1) { b.vx = b.vz = 0; go('stuck'); tell('stuck', { x: q.x, z: q.z }); say('stuck', { chance: 0.75, always: !last.stuck && last.stuck !== 0 }); } break; }
        case 'stuck': { calm(); const u = b.u = min(1, b.t / D.hang.time); b.y = G.lift * (u > 0.94 ? (1 - u) / 0.06 : 1); if (u >= 1) { b.y = 0; breath = 1.0; wait = max(wait, 5); go('face'); tell('free', { x: b.x, z: b.z }); } break; }
        case 'lose': calm(); b.u = min(1, b.t / D.pause); if (b.u >= 1) { breath = 0.3; go('face'); } break;
        case 'gloat': { const hx = home.x - b.x, hz = home.z - b.z, q = hypot(hx, hz); b.y = 0; b.u = min(1, b.t / D.times.gloat); if (b.u < 0.45) break; if (q > 0.12) { turnTo(q > 1.0 ? atan2(hx, hz) : home.yaw, 3, dt); const v = min(q / dt, 2.1); b.vx = hx / q * v; b.vz = hz / q * v; b.x += b.vx * dt; b.z += b.vz * dt; b.t = min(b.t, D.times.gloat * 0.9); break; } if (turnTo(home.yaw, 3, dt) < 0.1 && b.u >= 1) { fresh(); b.yaw = home.yaw; go('court'); tell('sleep'); } break; }
        case 'bare': calm(); b.y = 0; b.u = min(1, b.t / D.times.bare); if (b.u >= 1) { go('fled'); tell('fled', { x: b.x, z: b.z }); } break;
      }
    },
  };
  api.reset(); return api;
}
