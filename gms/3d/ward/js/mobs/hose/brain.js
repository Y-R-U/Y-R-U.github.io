// Decides what the Hosemaster does. No three.js, no drawing: positions in, events out. The same shape as js/mobs/log/brain.js.
//   home: { x, z, yaw } where the wheel hangs on the wall   way: [[x, z], ...] the way it rolls, last the place where it fights and does not leave
// states: court (hangs there, its end on the patio), rise, face, wind, strike, recover, stuck (in a knot), lose, gloat, bare, lie (empty), fled (away)
// events: { type } = wake, roll, plant, begin, wind, strike, jet, stuck, free, chip, lose, touched, dodge, thing, bare, lie, fled, gloat, sleep, arrive, line
import { HOSE, LINES, levelOf } from './data.js';
const { sin, cos, hypot, min, max, abs, atan2, PI } = Math, TAU = PI * 2, wrap = a => atan2(sin(a), cos(a)), clamp = (x, a, b) => max(a, min(b, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const FIGHTS = new Set(['face', 'wind', 'strike', 'recover', 'stuck', 'lose']);
export const START = 1.95;      // how far to the side the whip lies before it goes round
export function createHoseBrain({ world = null, home, way, out = {}, data = HOSE, seed = data.seed } = {}) {
  const D = data; let s = (seed * 7919 + 17) % 2147483647; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const road = [[home.x, home.z], ...way], legs = road.slice(1).map((p, i) => hypot(p[0] - road[i][0], p[1] - road[i][1])), long = legs.reduce((a, l) => a + l, 0), spot = { x: road.at(-1)[0], z: road.at(-1)[1] };
  const at = d => { for (let i = 0; i < legs.length; i++) { if (d <= legs[i] || i === legs.length - 1) { const k = clamp(d / legs[i], 0, 1), a = road[i], b = road[i + 1]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, atan2(b[0] - a[0], b[1] - a[1])]; } d -= legs[i]; } };
  const b = { x: home.x, z: home.z, y: 0, yaw: home.yaw, vx: 0, vz: 0, spin: 0, state: 'court', t: 0, u: 0, time: 1, attack: null, name: null, side: 1, level: levelOf(0), max: 1, dignity: 1, half: false, missed: 0, hang: 1, went: 0, def: D, radius: D.radius, size: 1, dist: 9, here: true, home, spot, aim: { x: 0, z: 0, yaw: 0, len: 2 }, power: 1,
    get hp() { return b.dignity / b.max; }, get up() { return FIGHTS.has(b.state) || b.state === 'rise' || b.state === 'gloat'; }, get phase() { return b.state === 'wind' || b.state === 'strike' || b.state === 'recover' ? b.state : null; }, get act() { return b.name; }, get aware() { return b.up; }, get kind() { return 'hose'; } };
  let breath = 0, struck = false, close = 9, again = 0, sent = 0, spoke = 0, away = 0, now = 0, opened = false, knots = 0; const cool = {}, touching = new Map(); let isThing = t => /\d/.test(t);
  const tell = (type, o = {}) => out.event?.({ type, boss: b, ...o }), say = when => { if (spoke > 0 && when === 'knot') return; spoke = 4; tell('line', { when, index: 0, text: LINES[when][0] }); };
  const go = (state, more) => { b.state = state; b.t = b.u = 0; if (more) Object.assign(b, more); }, none = { attack: null, name: null }, hurry = () => b.half ? D.phase2.hurry : 1;
  function turnTo(yaw, rate, dt) { const w = wrap(yaw - b.yaw), m = clamp(w * 5, -rate, rate); b.spin += (m - b.spin) * min(1, dt * 8); b.yaw = wrap(b.yaw + b.spin * dt); return abs(w); }
  function blow(h, name, dmg, push, dx = h.x - b.x, dz = h.z - b.z) { if (h.safe) { tell('dodge', { close: true }); return false; } const d = hypot(dx, dz) || 1; tell('touched', { name }); out.attack?.({ amount: dmg * b.power, dir: { x: dx / d, z: dz / d }, push, kind: name, mob: b, name: D.name }); return true; }
  // things it meets: each at most once in three seconds
  function things(f, dir) { if (!world) return; for (const q of world.rects) { if (!q || q.x > 900 || !q.tag || !isThing(q.tag) || now - (touching.get(q.tag) ?? -9) < 3 || !f(q.x, q.z, min(q.hw, q.hd))) continue; touching.set(q.tag, now); const x = dir?.x ?? q.x - b.x, z = dir?.z ?? q.z - b.z, l = hypot(x, z) || 1; out.entity?.(q.tag, D.furniture, { x: x / l, z: z / l }); tell('thing', { id: q.tag, x: q.x, z: q.z }); } }
  // how far round, 0..1, the end has to come before it is where (x, z) is
  const round = (x, z) => { let a = (atan2(x - b.x, z - b.z) - b.yaw) * b.side + START; a %= TAU; if (a < 0) a += TAU; return a / TAU; };
  const lane = h => { const dx = h.x - b.x, dz = h.z - b.z, a = sin(b.aim.yaw), c = cos(b.aim.yaw); return [dx * a + dz * c, abs(dx * c - dz * a)]; };
  function choose(d) { if (!opened) { opened = true; return 'spray'; } let sum = 0; const l = []; for (const n in D.attacks) { const a = D.attacks[n]; if ((cool[n] || 0) > 0 || d < a.range[0] || d > a.range[1]) continue; const w = a.weight * (n === b.name ? 0.4 : 1); l.push(n, w); sum += w; } let q = rnd() * sum; for (let i = 0; i < l.length; i += 2) if ((q -= l[i + 1]) <= 0) return l[i]; return l[0] || null; }
  function wind(n, more = false) { const a = D.attacks[n]; b.side = more ? -b.side : rnd() < 0.5 ? 1 : -1; struck = false; close = 9; sent = 0; if (!more) { again = a.again ? a.again[b.half ? 1 : 0] : 0; cool[n] = a.cool + a.wind + a.strike + a.recover; } go('wind', { attack: a, name: n }); b.time = a.wind * hurry() * (more ? a.next : 1); tell('wind', { name: n, time: b.time, again: more }); }
  function fresh() { b.max = Math.round(D.strength * (1 + D.level.health * (b.level - D.level.from))); b.power = 1 + D.level.dmg * (b.level - D.level.from); Object.assign(b, none, { dignity: b.max, half: false, missed: 0, spin: 0, vx: 0, vz: 0 }); breath = away = again = knots = 0; opened = false; for (const k in cool) delete cool[k]; touching.clear(); }
  function place(d) { const q = at(d); b.x = q[0]; b.z = q[1]; b.went = d; return q[2]; }
  function hung() { b.x = home.x; b.z = home.z; b.yaw = home.yaw; b.hang = 1; b.went = 0; delete b.fromD; }
  const api = {
    b, get state() { return b.state; }, long, setThings(f) { isThing = f; }, get knots() { return knots; },
    // is it about, and how good has it become. Never in the middle of a fight; empty on the lawn it stays until the hero has gone
    stay(here, level = b.level) { if (b.up || b.state === 'bare' || b.state === 'lie') return; const came = here && b.state === 'fled'; if (level !== b.level) { b.level = level; fresh(); } if (here === b.here && (here ? b.state === 'court' : b.state === 'fled')) return; b.here = here; if (came) { hung(); fresh(); tell('arrive'); } go(here ? 'court' : 'fled'); },
    clear() { if (b.state === 'lie') go('fled'); },
    force(n) { opened = true; for (const k in cool) cool[k] = 0; wind(n); },
    begin() { if (b.state !== 'court') return false; fresh(); go('rise'); tell('wake'); say('wake'); return true; },
    giveUp() { if (FIGHTS.has(b.state) || b.state === 'rise') { go('gloat', none); tell('gloat'); } },
    reset() { hung(); fresh(); go(b.here ? 'court' : 'fled'); },
    hit(amount, dir = null) {
      if (!FIGHTS.has(b.state)) return { lost: null, beaten: false }; const k = b.state === 'lose' ? D.armour : b.state === 'stuck' ? D.knot.soft : 1; b.dignity = max(0, b.dignity - amount * k); tell('chip', { amount: amount * k, dir, soft: k > 1 });
      if (!b.half && b.hp <= D.half) { b.dignity = max(b.dignity, D.half * b.max * 0.98); b.half = true; b.missed = 0; go('lose', none); tell('lose', { part: 'half' }); say('half'); for (const q in cool) cool[q] = 0; return { lost: 'half', beaten: false }; }
      if (b.dignity <= 0) { b.here = false; go('bare', none); tell('bare', { x: b.x, z: b.z, i: 0 }); say('beaten'); return { lost: null, beaten: true }; } return { lost: null, beaten: false };
    },
    update(dt, h) {
      dt = min(dt, 0.1); b.t += dt; now += dt; spoke -= dt; for (const k in cool) cool[k] -= dt; const dx = h.x - b.x, dz = h.z - b.z, d = hypot(dx, dz), to = atan2(dx, dz), r = h.r || 0.24, calm = () => { b.spin *= Math.exp(-dt * 8); }; b.vx = b.vz = 0; b.dist = d;
      if (FIGHTS.has(b.state)) { away = d < D.leash ? 0 : away + dt; if (away > D.gone && b.state !== 'strike') { api.giveUp(); return; } }
      switch (b.state) {
        case 'court': calm(); b.u = (b.t % 7) / 7; break;
        case 'rise': {
          b.u = min(1, b.t / D.times.rise); b.hang = 1 - ss(0.24, 0.32, b.u); if (b.u > 0.32 && !sent) { sent = 1; tell('roll', { x: b.x, z: b.z }); }
          if (b.u > 0.30 && b.u < 0.86) { const y = place(long * ss(0.32, 0.86, b.u)); turnTo(y, 4.5, dt); things((x, z, w) => hypot(x - b.x, z - b.z) < 0.46 + w); } else if (b.u >= 0.86) { place(long); turnTo(to, 3.4, dt); }
          if (b.u >= 1) { sent = 0; go('face'); breath = D.first; tell('plant'); tell('begin'); } break; }
        case 'face': { breath -= dt; const off = turnTo(to, D.turn, dt); if (breath <= 0 && off < 0.45) { const n = choose(d); if (n) wind(n); else breath = 0.25; } break; }
        case 'wind': {
          const a = b.attack; b.u = min(1, b.t / b.time); const lock = b.u >= 0.60; if (!lock || b.name === 'whip') turnTo(to, D.turn * (lock ? 0.05 : 1.3), dt); else calm();
          if (!lock) { b.aim.yaw = b.yaw; b.aim.len = clamp(d, 1.35, D.far); b.aim.x = b.x + sin(b.yaw) * b.aim.len; b.aim.z = b.z + cos(b.yaw) * b.aim.len; }
          if (b.u >= 1) { go('strike'); tell('strike', { name: b.name, side: b.side, x: b.aim.x, z: b.aim.z }); if (b.name === 'spray') tell('jet', { x: b.x, z: b.z }); if (b.name === 'bite') things((x, z, w) => hypot(x - b.aim.x, z - b.aim.z) < 0.45 + w); } break; }
        case 'strike': {
          const a = b.attack, n = b.name, u0 = b.u; b.u = min(1, b.t / a.strike); calm();
          if (n === 'bite') { const e = hypot(h.x - b.aim.x, h.z - b.aim.z) - r * 0.5 - a.reach; close = min(close, e); if (b.u > 0.35 && !struck && e < 0) { struck = true; blow(h, n, a.dmg, a.push); } }
          else if (n === 'whip') { const k = round(h.x, h.z), pass = k > u0 && k <= b.u + 1e-6 || u0 === 0 && k < 0.02; close = min(close, d - a.reach); if (!struck && pass && d - r < a.reach) { const y = b.yaw + (k * TAU - START) * b.side; struck = true; blow(h, n, a.dmg, a.push, sin(y) + cos(y) * b.side * 0.7, cos(y) - sin(y) * b.side * 0.7); } things((x, z, w) => { const q = round(x, z); return q > u0 && q <= b.u && hypot(x - b.x, z - b.z) - w < a.reach - 0.1; }); }
          else { if (b.half) { b.aim.yaw = wrap(b.aim.yaw + clamp(wrap(to - b.aim.yaw), -1, 1) * D.phase2.sweep * dt); b.yaw = b.aim.yaw; } const [f, o] = lane(h); close = min(close, f > 0 ? o - a.wide : 9); if (sent < a.beats.length && b.u >= a.beats[sent]) { sent++; if (f > 0 && f < a.reach && o - r * 0.6 < a.wide) { struck = true; blow(h, n, a.dmg, a.push, sin(b.aim.yaw), cos(b.aim.yaw)); } } }
          if (b.t < a.strike) break; const missed = !struck && (n === 'spray' ? close < 4 : close < 1.9); if (missed) { b.missed++; tell('dodge', { close: close < 0.6 }); }
          if (b.missed >= D.knot.after) { b.missed = 0; knots++; go('stuck', none); tell('stuck', { why: 'knot' }); say('knot'); break; }
          if (again > 0 && d < a.range[1] + 0.5) { again--; wind(n, true); break; } go('recover'); tell('recover', { name: n }); break; }
        case 'recover': calm(); b.u = min(1, b.t / b.attack.recover); if (b.u >= 1) { breath = (D.breath[0] + (D.breath[1] - D.breath[0]) * (1 - b.hp)) * (b.half ? D.phase2.breath : 1) * (0.8 + 0.4 * rnd()); go('face'); } break;
        case 'stuck': calm(); b.u = min(1, b.t / D.knot.time); if (b.u >= 1) { breath = 0.9; go('face'); tell('free'); } break;
        case 'lose': calm(); turnTo(to, 1.2, dt); b.u = min(1, b.t / D.pause); if (b.u >= 1) { breath = 0.4; go('face'); } break;
        // back along the way it came, and up on to its hook
        case 'gloat': { b.u = min(1, b.t / D.times.gloat); const from = b.fromD ??= b.went, k = ss(0.22, 0.82, b.u), y = place(from * (1 - k)); if (b.u < 0.22) turnTo(to, 1.5, dt); else if (b.u < 0.8) turnTo(y, 4, dt); else turnTo(home.yaw, 6, dt); b.hang = max(b.hang, ss(0.86, 1, b.u)); if (b.u >= 1) { hung(); fresh(); go('court'); tell('sleep'); } break; }
        case 'bare': calm(); b.u = min(1, b.t / D.times.bare); if (b.u >= 1) { go('lie'); tell('lie', { x: b.x, z: b.z }); } break;
        case 'lie': b.u = min(1, b.t / 2); break;
      }
    },
    dispose() {},
  };
  api.reset(); return api;
}
