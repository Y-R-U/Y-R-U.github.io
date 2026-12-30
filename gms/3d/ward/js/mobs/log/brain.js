// Decides what the Hollow Log does. No three.js, no drawing: positions in, events out. The same shape as js/mobs/foreman/brain.js.
//   homes: [{ x, z, yaw }] where the three lie; it is one of them (b.lies).   b.logs: the three as they are now   begin(i): somebody has knocked at the i-th   hitLog(i)   lieAt(i)
// states: court (lies there and breathes), rise, face, wind, strike, recover, stuck (b.how: tree, back), sink, hid, gloat, bare, seat (drags itself to `rest`), lie, fled (away)
// events: { type } = wake, begin, wind, strike, snap, spit, land, stuck, free, sink, hid, wrong, found, burst, knock, chip, lose, touched, dodge, thing, bare, fled, gloat, sleep, arrive, line
import { LOG, LINES, levelOf } from './data.js';
const { sin, cos, hypot, min, max, abs, atan2, PI } = Math, wrap = a => atan2(sin(a), cos(a)), mix = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => max(a, min(b, x));
export const FIGHTS = new Set(['face', 'wind', 'strike', 'recover', 'stuck']);
export function createLogBrain({ world = null, homes, rest = null, out = {}, data = LOG, seed = data.seed } = {}) {
  const D = data, pen = D.pen, H = D.hide; let s = (seed * 7919 + 17) % 2147483647; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; rest ||= homes[0];
  const logs = homes.map((h, i) => ({ i, kind: 'log', radius: 0.5, on: true, x: h.x, z: h.z, yaw: h.yaw, up: 1, to: 1 })), sparks = Array.from({ length: 3 }, () => ({ on: false, x0: 0, z0: 0, x: 0, z: 0, t: 0, T: 1, r: 1 }));
  const b = { x: homes[0].x, z: homes[0].z, y: 0, yaw: homes[0].yaw, vx: 0, vz: 0, spin: 0, state: 'court', t: 0, u: 0, time: 1, attack: null, name: null, side: 1, level: levelOf(0), max: 1, dignity: 1, hides: 0, how: '', def: D, radius: D.radius, size: 1, dist: 9, here: true, lies: 0, logs, sparks, homes, aim: { x: 0, z: 0, yaw: 0, len: 0, tree: false }, power: 1,
    get hp() { return b.dignity / b.max; }, get home() { return homes[b.lies]; }, get half() { return b.hides > 0; }, get hidden() { return b.state === 'sink' || b.state === 'hid'; }, get up() { return FIGHTS.has(b.state) || b.state === 'rise' || b.state === 'gloat'; }, get phase() { return b.state === 'wind' || b.state === 'strike' || b.state === 'recover' ? b.state : null; }, get act() { return b.name; }, get aware() { return b.up; }, get kind() { return 'log'; } };
  let breath = 0, struck = false, closest = 9, away = 0, now = 0; const cool = {}, touching = new Map(); let isThing = t => /\d/.test(t);
  const tell = (type, o = {}) => out.event?.({ type, boss: b, ...o }), say = (when, index = 0) => tell('line', { when, index, text: LINES[when][index] }); let nap = 0;
  const go = (state, more) => { b.state = state; b.t = b.u = 0; if (more) Object.assign(b, more); }, hurry = () => b.hides ? D.phase2.hurry : 1, none = { attack: null, name: null };
  // things in its way are knocked aside, trees and rock hold it
  const gap = (q, x, z) => { const dx = x - q.x, dz = z - q.z; if (abs(dx) > 1 + q.hw + q.hd || abs(dz) > 1 + q.hw + q.hd) return 9; const lx = abs(dx * q.c - dz * q.s) - q.hw, lz = abs(dx * q.s + dz * q.c) - q.hd; return lx <= 0 && lz <= 0 ? max(lx, lz) : hypot(max(lx, 0), max(lz, 0)); };
  function solid(x, z, r, knock = true) { if (!world) return null; let q0 = null; for (const q of world.rects) { if (q.x > 900 || q.tag === 'hedge' || q.tag === 'npc' || gap(q, x, z) >= r) continue; if (q.tag && isThing(q.tag)) { if (knock && !(now - touching.get(q.tag) < 3)) { touching.set(q.tag, now); out.entity?.(q.tag, D.furniture, { x: sin(b.yaw), z: cos(b.yaw) }); tell('thing', { id: q.tag, x: q.x, z: q.z }); } continue; } q0 = q; } return q0; }
  function step(dt, vx, vz) { let nx = clamp(b.x + vx * dt, pen[0], pen[2]), nz = clamp(b.z + vz * dt, pen[1], pen[3]); if (solid(nx, nz, 0.5) && !solid(b.x, b.z, 0.5, false)) { if (!solid(nx, b.z, 0.5, false)) nz = b.z; else if (!solid(b.x, nz, 0.5, false)) nx = b.x; else return false; } b.vx = dt > 0 ? (nx - b.x) / dt : 0; b.vz = dt > 0 ? (nz - b.z) / dt : 0; b.x = nx; b.z = nz; return true; }
  function turnTo(yaw, rate, dt) { const w = wrap(yaw - b.yaw), m = clamp(w * 5, -rate, rate); b.spin += (m - b.spin) * min(1, dt * 9); b.yaw = wrap(b.yaw + b.spin * dt); return abs(w); }
  function blow(h, name, dmg, push, x = b.x, z = b.z) { if (h.safe) { tell('dodge', { close: true }); return; } const dx = h.x - x, dz = h.z - z, d = hypot(dx, dz) || 1; tell('touched', { name }); out.attack?.({ amount: dmg * b.power, dir: { x: dx / d, z: dz / d }, push, kind: name, mob: b, name: D.name }); }
  // how far the hero is from its back, end to end
  const along = (h, e = D.half - 0.35) => { const dx = h.x - b.x, dz = h.z - b.z, a = sin(b.yaw), c = cos(b.yaw), f = clamp(dx * a + dz * c, -e, e); return hypot(dx - a * f, dz - c * f) - (h.r || 0.24); };
  // the way straight ahead: how long until something that does not give way, no more than most
  function lane(yaw, most) { const r = 0.34; for (let l = 0.6; l < most; l += 0.3) { const x = b.x + sin(yaw) * (D.half + l), z = b.z + cos(yaw) * (D.half + l), q = solid(x, z, r, false); if (q) return { len: l, tree: true }; if (x < pen[0] - 1.2 || x > pen[2] + 1.2 || z < pen[1] - 1.2 || z > pen[3] + 1.2) return { len: l, tree: false }; } return { len: most, tree: false }; }
  const RUN = D.attacks.charge.speed * D.attacks.charge.strike * 0.94;
  function choose(d, h) { let sum = 0; const l = []; for (const n in D.attacks) { const a = D.attacks[n]; if ((cool[n] || 0) > 0 || d < a.range[0] || d > a.range[1]) continue; const w = a.weight * (n === b.name ? 0.4 : 1) * (n === 'charge' && lane(atan2(h.x - b.x, h.z - b.z), RUN).tree ? a.rash : 1); l.push(n, w); sum += w; } let q = rnd() * sum; for (let i = 0; i < l.length; i += 2) if ((q -= l[i + 1]) <= 0) return l[i]; return l[0] || null; }
  function wind(n, { more = false, k = 1 } = {}) { const a = D.attacks[n]; b.side = more ? -b.side : rnd() < 0.5 ? 1 : -1; struck = false; closest = 9; b.sent = 0; if (!more) { b.again = a.again ? a.again[b.hides ? 1 : 0] : 0; cool[n] = a.cool + a.wind + a.strike + a.recover; } go('wind', { attack: a, name: n }); b.time = a.wind * hurry() * (more ? 0.75 : 1) * k; tell('wind', { name: n, time: b.time, again: more }); }
  function toss(h, i, n) { const a = D.attacks.spit, q = sparks[i], y = atan2(b.aim.x - b.x, b.aim.z - b.z) + PI / 2, off = [0, b.side, -b.side][i] * a.apart; q.x0 = b.x + sin(b.yaw) * 1.5; q.z0 = b.z + cos(b.yaw) * 1.5; q.x = clamp(b.aim.x + sin(y) * off, pen[0] - 1, pen[2] + 1); q.z = clamp(b.aim.z + cos(y) * off, pen[1] - 1, pen[3] + 1); q.t = 0; q.T = a.fly + 0.10 * i; q.r = a.reach; q.on = true; void h; void n; }
  function land(q, h) { q.on = false; tell('land', { x: q.x, z: q.z, r: q.r }); const a = D.attacks.spit, e = hypot(h.x - q.x, h.z - q.z) - (h.r || 0.24); if (e < q.r) blow(h, 'spit', a.dmg, a.push, q.x, q.z); else if (e < q.r + 0.9) tell('dodge', { close: e < q.r + 0.4 }); }
  // ---- among logs
  const SPOTS = []; function survey() { if (SPOTS.length || !world) return; for (let x = pen[0] + 1.2; x < pen[2] - 0.8; x += 1.05) for (let z = pen[1] + 0.9; z < pen[3] - 0.6; z += 1.05) for (const y of [0.4, 1.3, 2.2, 3.0]) { const ok = k => !solid(x + sin(y) * k, z + cos(y) * k, 0.55, false); if ([-1.3, 0, 1.3].every(ok) && world.rects.every(q => q.x > 900 || !q.tag || !isThing(q.tag) || [-1.2, 0, 1.2].every(k => gap(q, x + sin(y) * k, z + cos(y) * k) > 0.35))) { SPOTS.push({ x, z, yaw: y }); break; } } }
  function scatter(h) { survey(); const l = [], fits = q => l.every(o => hypot(o.x - q.x, o.z - q.z) > H.apart), d = q => hypot(q.x - h.x, q.z - h.z); for (const far of [H.at, [2.4, 9], [0, 99]]) { const c = SPOTS.filter(q => d(q) > far[0] && d(q) < far[1]); while (l.length < 3 && c.length) { const q = c.splice(rnd() * c.length | 0, 1)[0]; if (fits(q)) l.push(q); } } while (l.length < 3) l.push(homes[l.length]); return l; }
  function hide(h) { b.hides++; const l = scatter(h); b.lies = rnd() * 3 | 0; logs.forEach((q, i) => Object.assign(q, { on: true, up: 0, to: 1, x: l[i].x, z: l[i].z, yaw: l[i].yaw + (rnd() < 0.5 ? PI : 0) })); const q = logs[b.lies]; b.x = q.x; b.z = q.z; b.yaw = q.yaw; go('hid', none); tell('hid'); }
  // out of the leaves: the one it was goes, the two others sink back
  const leave = () => logs.forEach(q => { q.to = 0; if (q.i === b.lies) { q.up = 0; q.on = false; } }), drop = () => { for (const q of sparks) q.on = false; };
  function burstOut(k) { leave(); breath = 0; cool.charge = 0; wind('charge', { k }); }
  function lay() { logs.forEach((q, i) => Object.assign(q, { on: true, up: 1, to: 1, x: homes[i].x, z: homes[i].z, yaw: homes[i].yaw })); }
  function fresh() { const v = D.level, k = b.level - v.from; b.max = Math.round(D.strength * (1 + v.health * k)); b.power = 1 + v.dmg * k; Object.assign(b, { dignity: b.max, hides: 0, how: '', attack: null, name: null, again: 0, vx: 0, vz: 0, spin: 0, said: false }); breath = away = 0; for (const q in cool) delete cool[q]; touching.clear(); drop(); }
  const home = () => { b.x = b.home.x; b.z = b.home.z; b.yaw = b.home.yaw; };
  const api = {
    b, get state() { return b.state; }, setThings(f) { isThing = f; }, spots: () => { survey(); return SPOTS; },
    // is it there, how good has it become, and which of the three is it. Not in the middle of a fight
    stay(here, level = b.level) { if (b.up || b.hidden || b.state === 'bare' || b.state === 'seat' || b.state === 'lie') return; const came = here && b.state === 'fled'; if (level !== b.level) { b.level = level; fresh(); } if (here === b.here && (here ? b.state === 'court' : b.state === 'fled')) return; b.here = here; if (came) { api.toss(); fresh(); lay(); tell('arrive'); } go(here ? 'court' : 'fled'); },
    lieAt(i) { b.first = i; if (b.state === 'court' && b.lies !== i || b.state === 'fled') { b.lies = i; home(); } },
    // for tests: this blow, now
    force(n) { for (const k in cool) cool[k] = 0; if (b.state === 'wind' || b.state === 'strike') go('face'); wind(n); }, vanish(h) { go('sink', none); void h; },
    // somebody it does not get up for: it turns over and says why
    doze(i = b.lies) { if (b.state !== 'court') return false; const q = logs[i >= 0 ? i : b.lies]; tell('knock', { x: q.x, z: q.z, i, own: i === b.lies }); tell('doze', { x: b.x, z: b.z }); say('doze', nap++ % LINES.doze.length); return true; },
    begin(i = b.lies) { if (b.state !== 'court') return false; fresh(); b.wrong = i !== b.lies; b.sure = !b.wrong; go('rise'); logs[b.lies].on = false; tell('wake'); if (b.wrong) tell('wrong', { i }); say('wake'); return true; },
    giveUp() { if (FIGHTS.has(b.state) || b.hidden || b.state === 'rise') { drop(); if (b.hidden) leave(); go('gloat', none); tell('gloat'); } },
    toss() { b.first = b.lies = rnd() * 3 | 0; home(); }, reset() { api.toss(); fresh(); lay(); go(b.here ? 'court' : 'fled'); },
    hit(amount, dir = null) {
      if (!FIGHTS.has(b.state)) return { left: b.dignity, lost: null, beaten: false }; const k = b.state === 'stuck' ? D[b.how === 'back' ? 'over' : 'stuck'].soft : 1; b.dignity = max(0, b.dignity - amount * k); tell('chip', { amount: amount * k, dir, soft: k > 1 });
      const at = D.hides[b.hides]; if (at !== undefined && b.hp <= at) { b.dignity = max(b.dignity, at * b.max * 0.98); drop(); go('sink', none); tell('lose', { part: 'hide' }); for (const q in cool) cool[q] = 0; return { left: b.dignity, lost: 'hide', beaten: false }; }
      if (b.dignity <= 0) { drop(); leave(); b.here = false; go('bare', none); tell('bare', { i: b.first ?? b.lies }); say('beaten'); return { left: 0, lost: null, beaten: true }; } return { left: b.dignity, lost: null, beaten: false };
    },
    // somebody has hit one of the three
    hitLog(i) {
      const q = logs[i]; if (!q?.on) return false; if (b.state !== 'hid' || b.t < H.sure) { tell('knock', { x: q.x, z: q.z, i, own: b.state === 'court' && i === b.lies }); return true; }
      if (i === b.lies) { leave(); go('stuck', { ...none, how: 'back' }); tell('found', { x: q.x, z: q.z }); } else { q.on = false; q.up = 0; tell('burst', { x: q.x, z: q.z, yaw: q.yaw }); tell('wrong', { i }); burstOut(D.first_blow); } return true;
    },
    update(dt, h) {
      dt = min(dt, 0.1); b.t += dt; now += dt; for (const k in cool) cool[k] -= dt; const dx = h.x - b.x, dz = h.z - b.z, d = hypot(dx, dz), to = atan2(dx, dz), calm = () => { b.spin *= Math.exp(-dt * 8); }; b.vx = b.vz = 0; b.dist = d;
      for (const q of logs) if (q.on && q.up !== q.to) { q.up = q.to > q.up ? min(q.to, q.up + dt / H.up) : max(q.to, q.up - dt / 0.9); if (!q.up && !q.to) q.on = false; }
      if (FIGHTS.has(b.state) || b.hidden) { away = h.x > pen[0] - 4 && h.x < pen[2] + 4.5 && h.z > pen[1] - 5 && h.z < pen[3] + 4.5 ? 0 : away + dt; if (away > D.gone && b.state !== 'strike') { api.giveUp(); return; } }
      for (const q of sparks) if (q.on && (q.t += dt) >= q.T) land(q, h);
      switch (b.state) {
        case 'court': case 'fled': calm(); break;
        case 'rise': { const T = b.wrong ? D.times.wrong : D.times.rise; b.u = min(1, b.t / T); if (b.u > 0.35) turnTo(to, D.turn * (b.wrong ? 1.4 : 0.6), dt); if (b.u >= 1) { tell('begin'); if (b.wrong) { cool.charge = 0; wind(d > 2.2 ? 'charge' : 'snap', { k: D.first_blow }); } else { go('face'); breath = D.first; } leave(); } break; }
        case 'face': {
          breath -= dt; const off = turnTo(to, D.turn, dt), v = b.hides ? D.phase2.walk : D.walk, want = d > D.keep + 0.4 ? 1 : d < D.keep - 0.8 ? -0.6 : 0, side = off < 0.8 ? b.side * 0.45 : 0, a = sin(b.yaw), c = cos(b.yaw); step(dt, (a * want + c * side) * v, (c * want - a * side) * v);
          if (breath <= 0 && off < 0.45) { const n = choose(d, h); if (n) wind(n); else breath = 0.25; } break; }
        case 'wind': {
          const a = b.attack; b.u = min(1, b.t / b.time); turnTo(to, D.turn * (b.name === 'whirl' ? 0.2 : b.u < (b.name === 'snap' ? 0.55 : 0.70) ? 1.5 : 0.04), dt); if (b.name === 'spit' && b.u < 0.72) { b.aim.x = h.x; b.aim.z = h.z; }
          if (b.name === 'charge' && b.u < 0.70) { const l = lane(b.yaw, RUN); b.aim.yaw = b.yaw; b.aim.len = l.len; b.aim.tree = l.tree; if (d < 4 && b.u > 0.1 && b.u < 0.6) step(dt, -sin(b.yaw) * a.back / (0.5 * b.time), -cos(b.yaw) * a.back / (0.5 * b.time)); }
          if (b.u >= 1) { go('strike'); if (b.name === 'charge') { b.yaw = b.aim.yaw; b.spin = 0; const l = lane(b.yaw, RUN); b.aim.len = l.len; b.aim.tree = l.tree; b.went = 0; } tell('strike', { name: b.name, side: b.side }); } break; }
        case 'strike': {
          const a = b.attack, n = b.name; b.u = min(1, b.t / a.strike);
          if (n === 'snap') { const q = hypot(h.x - b.x - sin(b.yaw) * a.ahead, h.z - b.z - cos(b.yaw) * a.ahead) - (h.r || 0.24); closest = min(closest, q - a.reach); if (b.u >= 0.4 && !b.sent) { b.sent = 1; tell('snap', { x: b.x + sin(b.yaw) * a.ahead, z: b.z + cos(b.yaw) * a.ahead }); if (q < a.reach) { struck = true; blow(h, n, a.dmg, a.push); } } }
          else if (n === 'whirl') { closest = min(closest, d - a.reach); if (b.u > 0.15 && b.u < 0.9 && !struck && d - (h.r || 0.24) < a.reach) { struck = true; blow(h, n, a.dmg, a.push); } }
          else if (n === 'spit') { const k = a.sparks[b.hides ? 1 : 0]; if (b.u > 0.3 && !b.sent) { b.sent = 1; for (let i = 0; i < k; i++) toss(h, i, k); tell('spit'); } }
          else {
            const v = a.speed * min(1, b.t / 0.18), x0 = b.x, z0 = b.z, ok = step(dt, sin(b.yaw) * v, cos(b.yaw) * v), gone = hypot(b.x - x0, b.z - z0); b.went += gone; const q = along(h); closest = min(closest, q - a.reach + 0.24); solid(b.x + sin(b.yaw) * 1.5, b.z + cos(b.yaw) * 1.5, 0.4);
            if (!struck && q < a.reach - 0.24 && dx * sin(b.yaw) + dz * cos(b.yaw) > -0.6) { struck = true; blow(h, n, a.dmg, a.push); }
            const end = b.went >= b.aim.len || !ok || gone < v * dt * 0.35 && b.t > 0.2; if (end && b.aim.tree && b.went > b.aim.len - 0.8) { if (!struck) tell('dodge', { close: closest < 0.5 }); go('stuck', { ...none, how: 'tree' }); tell('stuck', { x: b.x + sin(b.yaw) * D.half, z: b.z + cos(b.yaw) * D.half }); if (!b.said) { b.said = true; say('stuck'); } break; } if (end) b.t = a.strike;
          }
          if (b.state !== 'strike' || b.t < a.strike) break; if (!struck && !a.shots && closest < 1.6) tell('dodge', { close: closest < 0.5 }); if (b.again > 0 && d < a.range[1] + 0.5) { b.again--; wind(n, { more: true }); break; } go('recover'); tell('recover', { name: n }); break; }
        case 'recover': calm(); b.u = min(1, b.t / (b.attack.recover * (b.hides ? 0.9 : 1))); if (b.u >= 1) { breath = mix(D.breath[0], D.breath[1], 1 - b.hp) * (b.hides ? D.phase2.breath : 1) * (0.8 + 0.4 * rnd()); go('face'); } break;
        case 'stuck': { calm(); const S = D[b.how === 'back' ? 'over' : 'stuck']; b.u = min(1, b.t / S.time); if (b.how === 'tree' && b.u > 0.9) step(dt, -sin(b.yaw) * 1.6, -cos(b.yaw) * 1.6); if (b.u >= 1) { tell('free', { x: b.x, z: b.z }); breath = 0.7; go('face'); } break; }
        case 'sink': calm(); b.u = min(1, b.t / H.sink); if (b.u >= 1) hide(h); break;
        case 'hid': b.u = min(1, b.t / H.wait); if (b.u >= 1) burstOut(1); break;
        case 'gloat': { const hx = b.home.x - b.x, hz = b.home.z - b.z, q = hypot(hx, hz); b.u = min(1, b.t / D.times.gloat); if (b.u < 0.3) break; if (q > 0.12) { turnTo(q > 0.6 ? atan2(hx, hz) : b.home.yaw, 3, dt); const v = min(q / dt, 2.4); b.vx = hx / q * v; b.vz = hz / q * v; b.x += b.vx * dt; b.z += b.vz * dt; b.t = min(b.t, D.times.gloat * 0.7); break; } if (turnTo(b.home.yaw, 3, dt) < 0.1 && b.u >= 1) { fresh(); if (b.first !== undefined && b.lies !== b.first) b.lies = b.first; home(); lay(); go('court'); tell('sleep'); } break; }
        case 'bare': calm(); b.u = min(1, b.t / D.times.bare); if (b.u >= 1) { lay(); logs[b.first ?? b.lies].on = false; go('seat'); } break;
        // over the path, where it can do some good
        case 'seat': { const hx = rest.x - b.x, hz = rest.z - b.z, q = hypot(hx, hz); b.u = min(1, b.t / 12); if (q > 0.10 && b.t < 12) { turnTo(q > 0.8 ? atan2(hx, hz) : near(rest.yaw), 3, dt); const v = min(q / dt, 1.9); b.vx = hx / q * v; b.vz = hz / q * v; b.x += b.vx * dt; b.z += b.vz * dt; break; } b.x = rest.x; b.z = rest.z; if (turnTo(near(rest.yaw), 3, dt) < 0.06 || b.t > 14) { b.yaw = near(rest.yaw); go('lie'); } break; }
        case 'lie': calm(); b.u = min(1, b.t / D.times.lie); if (b.u >= 1) { go('fled'); tell('fled', { x: b.x, z: b.z }); } break;
      }
    },
    dispose() {},
  };
  // a log has no front: whichever way round is nearer
  function near(yaw) { return abs(wrap(yaw - b.yaw)) > PI / 2 ? wrap(yaw + PI) : yaw; }
  api.reset(); return api;
}
