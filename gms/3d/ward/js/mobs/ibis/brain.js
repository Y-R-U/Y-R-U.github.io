// Decides what the Emperor and his court do. No three.js, no drawing: positions in, events out.
//   const e = createEmperorBrain({ world, ring: { x, z, r }, home, out: { attack(info), entity(id, amount, dir), event(e) } });
//   e.update(dt, { x, z, r })   e.hit(amount, dir)   e.hitCourtier(i)   e.begin()   e.giveUp()   e.reset()
// states: court, rise, face, wind, strike, recover, stuck, lose, gloat, bare, flee, fled
// events: { type } = wake, begin, wind, strike, gust, throw, burst, leap, land, recover, stuck, chip, lose (part), phase2, call, chips, spilled, touched, dodge, thing, bare, flee, fled, gloat, sleep, line
import { EMPEROR, LINES } from './data.js';
const { sin, cos, hypot, min, max, abs, atan2, PI } = Math, wrap = a => atan2(sin(a), cos(a)), mix = (a, b, t) => a + (b - a) * t;
export const FIGHTS = new Set(['face', 'wind', 'strike', 'recover', 'stuck', 'lose']);
export function createEmperorBrain({ world = null, ring = { x: 0, z: 0 }, home = null, out = {}, data = EMPEROR, seed = data.seed } = {}) {
  const D = data, R = { x: ring.x, z: ring.z, r: ring.r || D.ring.r }, bed = home || { x: R.x, z: R.z - 6, yaw: 0 }; let s = seed * 7919 + 17; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const b = { x: bed.x, z: bed.z, y: 0, yaw: bed.yaw, vx: 0, vz: 0, spin: 0, state: 'court', t: 0, u: 0, attack: null, name: null, side: 1, dignity: D.dignity, max: D.dignity, has: { crown: true, cape: true, sceptre: true }, lost: null, def: D, ring: R, radius: D.radius, size: 1, dist: 9, home: bed, again: 0,
    get hp() { return b.dignity / b.max; }, get health() { return b.dignity; }, get up() { return b.state !== 'court' && b.state !== 'bare' && b.state !== 'flee' && b.state !== 'fled'; }, get stage() { return b.has.cape ? 1 : 2; }, get phase() { return ['wind', 'strike', 'recover'].includes(b.state) ? b.state : null; }, get act() { return b.name; }, get aware() { return b.up; }, get kind() { return 'ibis'; } };
  const court = Array.from({ length: D.court.n }, (_, i) => ({ i, x: 0, z: 0, yaw: 0, state: 'bow', t: 0, chips: false, vx: 0, vz: 0, radius: D.court.r, kind: 'courtier', get up() { return b.up && this.state !== 'gone'; } })), bins = []; b.court = court; b.bins = bins;
  const post = i => { const a = bed.yaw + PI + [2.15, -2.15, 2.75][i % 3], q = 2.1 + 0.3 * (i === 2); return [bed.x - sin(a) * q, bed.z - cos(a) * q]; };
  let breath = 0, struck = false, closest = 9, moved = 0, spoke = 0, away = 0, was = null, last = {}, chipped = 0; const cool = {}, touching = new Set(); let isThing = t => /\d/.test(t);
  const tell = (type, o = {}) => out.event?.({ type, boss: b, ...o }), say = (when, chance = 1) => { if (spoke > 0 || rnd() > chance) return; const l = LINES[when]; let i = rnd() * l.length | 0; if (l.length > 1 && i === last[when]) i = (i + 1) % l.length; last[when] = i; spoke = 3.4; tell('line', { when, index: i, text: l[i] }); };
  const go = (state, more) => { b.state = state; b.t = b.u = 0; Object.assign(b, more); }, two = () => !b.has.cape, hurry = () => two() ? D.phase2.hurry : 1;
  function solid(x, z, r) { if (!world) return null; let q0 = null; for (const q of world.rects) { const dx = x - q.x, dz = z - q.z; if (abs(dx) > r + q.hw + q.hd || abs(dz) > r + q.hw + q.hd) continue; const lx = abs(dx * q.c - dz * q.s) - q.hw, lz = abs(dx * q.s + dz * q.c) - q.hd, d = lx <= 0 && lz <= 0 ? max(lx, lz) : hypot(max(lx, 0), max(lz, 0)); if (d >= r) continue; if (q.tag && q.tag !== 'room' && isThing(q.tag)) { if (!touching.has(q.tag)) { touching.add(q.tag); out.entity?.(q.tag, D.furniture, { x: sin(b.yaw), z: cos(b.yaw) }); tell('thing', { id: q.tag, x: q.x, z: q.z }); } continue; } q0 = q; } return q0; }
  const inside = (x, z, m = 0.9) => { const d = hypot(x - R.x, z - R.z), l = R.r - m; return d > l ? [R.x + (x - R.x) / d * l, R.z + (z - R.z) / d * l] : [x, z]; };
  function step(dt, vx, vz) { const [nx, nz] = inside(b.x + vx * dt, b.z + vz * dt); if (solid(nx, nz, 0.7) && !solid(b.x, b.z, 0.7)) return; b.vx = dt > 0 ? (nx - b.x) / dt : 0; b.vz = dt > 0 ? (nz - b.z) / dt : 0; b.x = nx; b.z = nz; }
  function turnTo(yaw, rate, dt) { const w = wrap(yaw - b.yaw), m = max(-rate, min(rate, w * 5)); b.spin += (m - b.spin) * min(1, dt * 9); b.yaw = wrap(b.yaw + b.spin * dt); return abs(w); }
  const reaches = (a, h) => { const dx = h.x - b.x, dz = h.z - b.z, d = hypot(dx, dz); return d - (h.r || 0.24) < a.reach && abs(wrap(atan2(dx, dz) - b.yaw)) < a.arc; };
  function blow(a, h, from = b, k = 1) { if (h.safe) { struck = false; tell('dodge', { close: true }); return; } const dx = h.x - from.x, dz = h.z - from.z, d = hypot(dx, dz) || 1; tell('touched', { name: b.name }); say('touched', 0.25); out.attack?.({ amount: a.dmg * k, dir: { x: dx / d, z: dz / d }, push: a.push, kind: b.name || 'bin', mob: b, name: D.name }); }
  const strike = h => { if (!struck && reaches(b.attack, h)) { struck = true; blow(b.attack, h); } };
  function choose(d) { const l = []; for (const n in D.attacks) { const a = D.attacks[n]; if ((cool[n] || 0) > 0 || d < a.range[0] || d > a.range[1] || a.needs && !b.has[a.needs] || a.below && (b.hp > a.below || !court.some(c => c.state === 'bow'))) continue; l.push([n, a.weight * (n === b.name ? 0.35 : 1)]); } let q = rnd() * l.reduce((w, x) => w + x[1], 0); for (const [n, w] of l) if ((q -= w) <= 0) return n; return l[0]?.[0] || null; }
  function wind(n, more = false) { const a = D.attacks[n]; b.side = more ? -b.side : rnd() < 0.5 ? 1 : -1; struck = false; closest = 9; moved = 0; b.boom = false; if (!more) { b.again = a.again ? a.again[two() ? 1 : 0] : 0; cool[n] = a.cool + a.wind + a.strike + a.recover; } b.more = more; go('wind', { attack: a, name: n, y: 0 }); b.time = a.wind * hurry() * (more ? 0.62 : 1); tell('wind', { name: n, time: b.time, again: more }); say(n, 0.4); }
  function toss(h, off = 0) { const a = D.attacks.bin, q = rnd() * PI * 2, x = h.x + (off ? sin(q) * off : 0), z = h.z + (off ? cos(q) * off : 0), [tx, tz] = inside(x, z, 0.2); bins.push({ x0: b.x + sin(b.yaw) * 0.9, z0: b.z + cos(b.yaw) * 0.9, x: tx, z: tz, t: 0, T: a.fly, r: a.reach, spin: rnd() * 6 }); tell('throw', { x: tx, z: tz, time: a.fly }); }
  // the next piece goes when the bar passes its mark, one at a time, whatever hit him
  function mark() { const next = D.regalia.find(r => b.has[r.part]); if (!next || b.hp > next.at) return false; b.dignity = next.at * b.max; b.has[next.part] = false; b.again = 0; bins.length = 0; go('lose', { attack: null, name: null, lost: next.part, y: 0 }); tell('lose', { part: next.part }); spoke = 0; say(next.part); if (next.phase2) { tell('phase2'); for (const k in cool) cool[k] = 0; } return true; }
  function clear() { Object.assign(b, { y: 0, vx: 0, vz: 0, spin: 0, dignity: b.max, attack: null, name: null, lost: null, again: 0 }); b.has.crown = b.has.cape = b.has.sceptre = true; bins.length = 0; breath = away = 0; for (const k in cool) delete cool[k]; court.forEach((c, i) => { const [x, z] = post(i); if (c.state === 'gone' || !c.x && !c.z) { c.x = x; c.z = z; } Object.assign(c, { state: 'bow', t: 0, chips: false }); }); }
  function courtiers(dt, h) {
    for (const c of court) {
      c.t += dt; c.vx = c.vz = 0; const at = (x, z, v) => { const dx = x - c.x, dz = z - c.z, d = hypot(dx, dz); if (d < 0.08) return d; const k = min(1, v * dt / d); c.vx = dx / d * v; c.vz = dz / d * v; c.x += dx * k; c.z += dz * k; const w = wrap(atan2(dx, dz) - c.yaw); c.yaw += w * min(1, dt * 10); return d; }, [px, pz] = post(c.i);
      if (b.state === 'flee' || b.state === 'fled') { if (c.state !== 'gone') { c.state = 'flee'; const a = c.i * 2.1 + 0.7; at(c.x + sin(a) * 4, c.z + cos(a) * 4, 3.4); if (c.t > 4 && b.state === 'fled') c.state = 'gone'; } continue; }
      if (c.state === 'bow') { if (at(px, pz, 1.4) < 0.1) { const w = wrap(atan2(b.x - c.x, b.z - c.z) - c.yaw); c.yaw += w * min(1, dt * 4); } }
      else if (c.state === 'fetch') { if (at(px - sin(bed.yaw) * 0.9, pz - cos(bed.yaw) * 0.9, D.court.speed) < 0.12 && c.t > 0.8) { c.chips = true; c.state = 'bring'; c.t = 0; } }
      else if (c.state === 'bring') { const d = at(b.x, b.z, D.court.speed); if (d < D.court.reach && FIGHTS.has(b.state) && b.y < 0.1) { c.chips = false; c.state = 'bow'; c.t = 0; const top = (D.regalia.find(r => !b.has[r.part] && !D.regalia.some(q => q.at < r.at && !b.has[q.part]))?.at ?? 1) * b.max; b.dignity = max(b.dignity, min(top, b.dignity + D.court.chips)); tell('chips', { x: c.x, z: c.z }); say('chips', 0.7); } }
      else if (c.state === 'sulk' && c.t > D.court.sulk) { c.state = 'bow'; c.t = 0; }
    } void h;
  }
  const api = {
    b, court, bins, get state() { return b.state; }, setThings(f) { isThing = f; },
    // only ever because the player asked for it
    begin() { if (b.state === 'court') { go('rise'); tell('wake'); spoke = 0; say('rise'); return true; } return false; },
    // the hero is down, has left, or the game says so
    giveUp() { if (FIGHTS.has(b.state)) { go('gloat', { attack: null, name: null, y: 0 }); bins.length = 0; tell('gloat'); spoke = 0; say('gloat'); } },
    reset() { b.x = bed.x; b.z = bed.z; b.yaw = bed.yaw; court.forEach(c => { c.state = 'gone'; }); clear(); go('court'); },
    // knocks dignity off him. Returns { left, lost: 'crown' | 'cape' | 'sceptre' | null, beaten }
    hit(amount, dir = null) {
      if (!FIGHTS.has(b.state) || b.y > 1.2) return { left: b.dignity, lost: null, beaten: false }; const k = b.state === 'lose' ? D.armour : b.state === 'stuck' || b.state === 'recover' && b.name === 'leap' ? D.soft : 1; b.dignity = max(0, b.dignity - amount * k); chipped = 0.2; tell('chip', { amount: amount * k, dir, soft: k > 1 });
      if (b.state !== 'lose' && mark()) return { left: b.dignity, lost: b.lost, beaten: false }; if (b.dignity <= 0 && !D.regalia.some(r => b.has[r.part])) { bins.length = 0; go('bare', { attack: null, name: null, y: 0 }); tell('bare'); spoke = 0; say('bare'); return { left: 0, lost: null, beaten: true }; } b.dignity = max(1, b.dignity); say('chip', 0.07); return { left: b.dignity, lost: null, beaten: false };
    },
    // a courtier who is hit drops what he carries and needs a while to get over it
    hitCourtier(i) { const c = court[i]; if (!c?.up || c.state === 'sulk') return false; const had = c.chips; c.chips = false; c.state = 'sulk'; c.t = 0; tell('spilled', { x: c.x, z: c.z, chips: had, i }); if (had) say('spilled', 0.8); return true; },
    update(dt, h) {
      dt = min(dt, 0.1); { const m = was ? hypot(h.x - was.x, h.z - was.z) : 0; was = { x: h.x, z: h.z }; moved += m; } b.t += dt; spoke -= dt; chipped -= dt; for (const k in cool) cool[k] -= dt; const dx = h.x - b.x, dz = h.z - b.z, d = hypot(dx, dz), to = atan2(dx, dz), near = hypot(h.x - R.x, h.z - R.z) < R.r + 3.2; b.vx = b.vz = 0; b.dist = d; if (b.state === 'face' && b.t > 1) touching.clear();
      const calm = () => { b.spin *= Math.exp(-dt * 8); };
      if (FIGHTS.has(b.state)) { away = near ? 0 : away + dt; if (away > D.gone && b.state !== 'strike') { api.giveUp(); return; } }
      for (let i = bins.length - 1; i >= 0; i--) { const q = bins[i]; q.t += dt; if (q.t < q.T) continue; bins.splice(i, 1); tell('burst', { x: q.x, z: q.z, r: q.r }); const e = hypot(h.x - q.x, h.z - q.z) - (h.r || 0.24); if (e < q.r) { const a = D.attacks.bin, was = b.name; b.name = 'bin'; blow(a, h, q, e < q.r * 0.55 ? 1 : 0.7); b.name = was; } else if (e < q.r + 1.2) tell('dodge', { close: e < q.r + 0.4 }); }
      courtiers(dt, h);
      switch (b.state) {
        case 'court': calm(); b.u = (b.t % 9) / 9; if (d < 7 && b.t > 4) { say('court', dt * 0.12); } break;
        case 'rise': b.u = min(1, b.t / D.times.rise); if (b.u > 0.35) turnTo(to, D.turn * 0.5, dt); if (b.u > 0.45) { const q = hypot(R.x - b.x, R.z - b.z) || 1; step(dt, (R.x - b.x) / q * 1.9, (R.z - b.z) / q * 1.9); }; if (b.u >= 1) { go('face'); breath = D.first; tell('begin'); say('begin'); } break;
        case 'face': { breath -= dt; const off = turnTo(to, D.turn, dt), v = two() ? D.phase2.walk : D.walk, want = d > D.keep + 0.5 ? 1 : d < D.keep - 1.0 ? -0.6 : 0, side = off < 0.8 ? b.side * 0.35 : 0, f = [sin(b.yaw), cos(b.yaw)]; const hx = R.x - b.x, hz = R.z - b.z, hd = hypot(hx, hz) || 1, pull = 0.9 * max(0, min(1, (hd - 2.5) / 2.5)); step(dt, (f[0] * want + f[1] * side + hx / hd * pull) * v, (f[1] * want - f[0] * side + hz / hd * pull) * v); if (breath <= 0 && off < 0.5) { const n = choose(d); if (n) wind(n); else breath = 0.25; } break; }
        case 'wind': { const a = b.attack; b.u = min(1, b.t / b.time); turnTo(to, D.turn * (b.u < 0.70 ? 1.1 : 0.10), dt); if (b.u >= 1) { go('strike'); tell('strike', { name: b.name, side: b.side }); if (b.name === 'leap') { const k = d > 1.9 ? (d - 0.9) / d : 0.4, [x, z] = inside(b.x + dx * k, b.z + dz * k, 1.1); b.from = [b.x, b.z]; b.to = [x, z]; tell('leap', { x, z, r: a.reach, time: a.strike }); } if (b.name === 'gust') tell('gust', { reach: a.reach, arc: a.arc }); if (b.name === 'call') { const c = court.filter(q => q.state === 'bow').slice(0, two() ? 2 : 1); c.forEach(q => { q.state = 'fetch'; q.t = 0; }); tell('call', { n: c.length }); } } break; }
        case 'strike': { const a = b.attack, n = b.name; b.u = min(1, b.t / a.strike); closest = min(closest, d - (a.reach || 0));
          if (n === 'stab') { if (b.u < 0.6) strike(h); } else if (n === 'sweep') { if (b.u > 0.2 && b.u < 0.8) strike(h); }
          else if (n === 'gust') { turnTo(to, 0.55, dt); if (reaches(a, h) && !h.safe) out.attack?.({ amount: 0, dir: { x: dx / (d || 1), z: dz / (d || 1) }, push: a.push * dt, kind: 'gust', mob: b, name: D.name, blow: true }); }
          else if (n === 'bin') { if (b.u > 0.45 && !b.boom) { b.boom = true; toss(h, b.more ? D.phase2.scatter : 0); } }
          else if (n === 'leap') { const e = b.u * b.u * (3 - 2 * b.u); b.x = mix(b.from[0], b.to[0], e); b.z = mix(b.from[1], b.to[1], e); b.y = 2.3 * sin(PI * b.u) ** 0.8; if (b.u >= 1) { b.y = 0; tell('land', { reach: a.reach }); solid(b.x, b.z, 0.9); const q = hypot(h.x - b.x, h.z - b.z) - (h.r || 0.24); if (q < a.reach) { struck = true; blow(a, h, b, q < a.reach * 0.6 ? 1 : 0.7); } } }
          if (b.state !== 'strike' || b.t < a.strike) break; if (!struck && a.dmg && n !== 'bin' && closest < 1.8) tell('dodge', { close: closest < 0.5 }); if (b.again > 0) { b.again--; wind(n, true); break; }
          if (n === 'stab' && !struck && closest < 0.9 && moved > 0.4 && rnd() < 0.6) { go('stuck'); tell('stuck'); say('stuck', 0.8); break; } go('recover'); tell('recover', { name: n }); break; }
        case 'recover': calm(); b.u = min(1, b.t / (b.attack.recover * (two() ? 0.9 : 1))); if (b.u >= 1) { breath = mix(D.breath[0], D.breath[1], 1 - b.hp) * (two() ? D.phase2.breath : 1) * (0.8 + 0.4 * rnd()); go('face'); } break;
        case 'stuck': calm(); b.u = min(1, b.t / D.stuck); if (b.u >= 1) { breath = 0.5; go('face'); } break;
        case 'lose': calm(); b.u = min(1, b.t / D.lose); if (b.u >= 1) { breath = 0.35; go('face', { lost: null }); } break;
        case 'gloat': b.u = min(1, b.t / D.times.gloat); if (b.u > 0.5) { const [hx, hz] = [bed.x - b.x, bed.z - b.z], q = hypot(hx, hz); if (q > 0.15) { turnTo(atan2(hx, hz), 3, dt); b.x += hx / q * min(q, 2.6 * dt); b.z += hz / q * min(q, 2.6 * dt); b.vx = hx / q * 2.6; b.vz = hz / q * 2.6; b.t = min(b.t, D.times.gloat * 0.95); break; } turnTo(bed.yaw, 3, dt); } if (b.u >= 1 && abs(wrap(b.yaw - bed.yaw)) < 0.1) { clear(); b.yaw = bed.yaw; go('court'); tell('sleep'); } break;
        case 'bare': calm(); b.u = min(1, b.t / D.times.bare); if (b.u >= 1) { go('flee', { from: [b.x, b.z], away: atan2(b.x - h.x, b.z - h.z) }); tell('flee'); spoke = 0; say('flee'); court.forEach(c => { c.t = 0; }); } break;
        case 'flee': { b.u = min(1, b.t / D.times.flee); const v = b.u < 0.25 ? 3.2 : 7; b.yaw += wrap(b.away - b.yaw) * min(1, dt * 7); b.x += sin(b.yaw) * v * dt; b.z += cos(b.yaw) * v * dt; b.vx = sin(b.yaw) * v; b.vz = cos(b.yaw) * v; b.y = 11 * max(0, b.u - 0.25) ** 1.4; if (b.u >= 1) { go('fled'); court.forEach(c => { c.t = 5; }); tell('fled'); } break; }
        case 'fled': break;
      }
    },
  };
  api.reset(); return api;
}
