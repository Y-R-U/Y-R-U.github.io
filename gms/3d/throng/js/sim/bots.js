import { createRng } from './rng.js';
import { CONFIG } from '../config.js';

const NAV = 4;      // nav cell size (m)
const DEN = 16;     // pedestrian density cell size (m)
const UNREACHED = 65535;

function buildNav(sim) {
  const col = sim.collider, size = sim.map.size, half = size / 2;
  const n = Math.ceil(size / NAV);
  const blocked = new Uint8Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = -half + (i + 0.5) * NAV, z = -half + (j + 0.5) * NAV;
    blocked[j * n + i] = col.blocked(x, z, 1.3) ? 1 : 0;
  }
  const dist = new Uint16Array(n * n), parent = new Int32Array(n * n), queue = new Int32Array(n * n);
  const cellOf = (x, z) => {
    const i = Math.min(n - 1, Math.max(0, Math.floor((x + half) / NAV)));
    const j = Math.min(n - 1, Math.max(0, Math.floor((z + half) / NAV)));
    return j * n + i;
  };
  const cx = (c) => -half + ((c % n) + 0.5) * NAV;
  const cz = (c) => -half + (Math.floor(c / n) + 0.5) * NAV;
  function nearestFree(c) {
    if (!blocked[c]) return c;
    const ci = c % n, cj = Math.floor(c / n);
    for (let r = 1; r < 8; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
      const i = ci + di, j = cj + dj;
      if (i < 0 || j < 0 || i >= n || j >= n) continue;
      if (!blocked[j * n + i]) return j * n + i;
    }
    return c;
  }
  const DI = [1, -1, 0, 0, 1, 1, -1, -1], DJ = [0, 0, 1, -1, 1, -1, 1, -1];
  function bfs(start) {
    dist.fill(UNREACHED);
    start = nearestFree(start);
    let h = 0, t = 0;
    dist[start] = 0; parent[start] = -1; queue[t++] = start;
    while (h < t) {
      const c = queue[h++], i = c % n, j = (c - i) / n, d = dist[c] + 1;
      for (let k = 0; k < 8; k++) {
        const ii = i + DI[k], jj = j + DJ[k];
        if (ii < 0 || jj < 0 || ii >= n || jj >= n) continue;
        const nc2 = jj * n + ii;
        if (blocked[nc2] || dist[nc2] !== UNREACHED) continue;
        if (k >= 4 && (blocked[j * n + ii] || blocked[jj * n + i])) continue;
        dist[nc2] = d; parent[nc2] = c; queue[t++] = nc2;
      }
    }
    return start;
  }
  return { n, blocked, dist, parent, cellOf, cx, cz, nearestFree, bfs };
}

// focus (menu attract match only): { x, z, r, w } scores goals near that point up to (1 + w)×, so crowds meet there.
export function createBots({ sim, indices, specs, seed = 1, focus = null }) {
  const state = sim.state, col = sim.collider;
  const MODE = sim.mode || 'classic', M = MODE !== 'classic';
  const ally = (a, b) => M && sim.allied(a, b);
  // LCS: where the circle will be soon (the next radius while a shrink is due), so bots move in early.
  const safe = () => {
    const c = state.circle;
    return c.shrinkIn < 8 ? { x: c.nx, z: c.nz, r: c.nr } : { x: c.x, z: c.z, r: c.r };
  };
  const nav = buildNav(sim);
  const half = sim.map.size / 2;
  const dn = Math.ceil(sim.map.size / DEN);
  const den = new Float32Array(dn * dn), denX = new Float32Array(dn * dn), denZ = new Float32Array(dn * dn);
  let denTick = -1;

  function density() {
    if (denTick === state.tick) return;
    denTick = state.tick;
    den.fill(0); denX.fill(0); denZ.fill(0);
    const N = state.neutrals;
    for (let i = 0; i < N.cap; i++) {
      if (N.state[i] !== 1) continue;
      const x = N.x[i], z = N.z[i];
      const ci = Math.min(dn - 1, Math.max(0, Math.floor((x + half) / DEN)));
      const cj = Math.min(dn - 1, Math.max(0, Math.floor((z + half) / DEN)));
      const c = cj * dn + ci;
      den[c]++; denX[c] += x; denZ[c] += z;
    }
  }

  const bots = indices.map((ci, k) => {
    const spec = specs[k] || { persona: 'collector', skill: 0.6 };
    const base = CONFIG.PERSONAS[spec.persona] || CONFIG.PERSONAS.collector;
    const aggr = spec.aggr ?? 1;
    const P = aggr === 1 ? base : { ...base, hunt: base.hunt * aggr, chase: base.chase * aggr, courage: base.courage * aggr, fear: base.fear / aggr };
    const skill = Math.max(0, Math.min(1, spec.skill ?? 0.6));
    return {
      ci, persona: spec.persona, P, skill, human: !!spec.human, holdUntil: 0, nextHold: 0, throttle: spec.throttle ?? 1,
      rng: createRng('bot:' + seed + ':' + ci),
      react: Math.round(16 - 11 * skill),
      turn: 0.1 + 0.22 * skill,
      next: k % 5,
      mode: 'idle', goal: null, path: [], pathAt: 0,
      dirX: 0, dirZ: 0, wantX: 0, wantZ: 0,
      checkX: 0, checkZ: 0, checkTick: 0, stuck: 0, unstickUntil: 0,
      wanderX: 0, wanderZ: 0, wanderUntil: 0,
      lastScore: 0, emergAt: -99,
    };
  });

  function decide(b) {
    const me = state.crowds[b.ci];
    density();
    const start = nav.bfs(nav.cellOf(me.x, me.z));
    const P = b.P, skill = b.skill, rng = b.rng;
    const late = state.timeLeft < 30;
    const aware = 0.65 + 0.45 * skill;
    const noise = () => 1 + (rng.next() - 0.5) * 0.8 * (1 - skill);
    const ignoreThreats = rng.chance((1 - skill) * 0.18);
    // Wild: a little timer sense. Inked = nothing can eat you, so ignore threats; a dash about to fire means chase harder;
    // a lure about to fire means head for the thickest street. Inked prey can't be eaten, so it is not worth chasing.
    const W = MODE === 'wild' ? CONFIG.MODES.wild.abilities : null;
    const inked = !!W && me.ability === 'ink' && me.abOn > 0.3;
    const dashing = !!W && me.ability === 'dash' && (me.abOn > 0.4 || me.abT < 1.5);
    const luring = !!W && me.ability === 'lure' && (me.abOn > 0.5 || me.abT < 2.5);
    const slippery = (o) => !!W && o.ability === 'ink' && o.abOn > 0.3;
    // Ink about to fire: a slightly bigger crowd we can reach just as it fires is the target, not a threat.
    const inkSoon = !!W && me.ability === 'ink' && !(me.abOn > 0) && me.abT < 2.5;
    const inkMark = (o, gap) => inkSoon && o.count / me.count < 1.6 && gap < sim.speedOf(me) * (me.abT + 0.6);
    const tooEarly = (gap) => gap < sim.speedOf(me) * (me.abT - 0.8);

    const threats = [];
    let pressure = 0;
    for (const o of state.crowds) {
      if (o === me || !o.alive || ally(me, o)) continue;
      const ratio = o.count / me.count;
      if (ratio < 1.1 && !slippery(o)) continue;
      const d = Math.hypot(o.x - me.x, o.z - me.z);
      const gap = d - o.radius - me.radius;
      const range = (10 + o.radius * 0.9) * P.fear * aware * (M && o.horde ? 1.4 : 1) * (dashing ? 0.7 : 1);
      if (gap > range || (inkMark(o, gap) && !tooEarly(gap))) continue;
      let p = (1 - Math.max(0, gap) / range) * (slippery(o) ? 1 : Math.min(1, (ratio - 1) / 0.5));
      if (skill > 0.45) {
        const vx = o.vx, vz = o.vz, vl = Math.hypot(vx, vz);
        if (vl > 1 && d > 0.1) {
          const toward = (vx * (me.x - o.x) + vz * (me.z - o.z)) / (vl * d);
          if (toward > 0.6) p *= 1.4;
        }
      }
      if (o.protect > 0) p *= 0.5;
      threats.push({ o, gap, p });
      pressure += p;
    }

    const sc = MODE === 'lcs' ? safe() : null;
    const threatPenalty = (x, z) => {
      let f = 1;
      if (sc && (x - sc.x) ** 2 + (z - sc.z) ** 2 > (sc.r - 4) ** 2) f *= 0.05;
      if (inked) return f;
      for (const t of threats) {
        const d = Math.hypot(x - t.o.x, z - t.o.z) - t.o.radius;
        if (d < 14) f *= 0.08; else if (d < 28) f *= 0.5;
      }
      return f;
    };
    const pathDist = (x, z) => {
      const c = nav.nearestFree(nav.cellOf(x, z));
      const d = nav.dist[c];
      return d === UNREACHED ? -1 : d * NAV;
    };
    const speed = sim.speedOf(me) * (dashing && !(me.abOn > 0) ? W.dash.mult : 1);

    if (!ignoreThreats && !inked && pressure > 0.32 * P.courage) {
      let best = -1, bestS = -Infinity;
      for (let c = 0; c < nav.dist.length; c += 1) {
        const d = nav.dist[c];
        if (d === UNREACHED || d < 5 || d > 14) continue;
        if ((c + state.tick) % 2) continue;
        const x = nav.cx(c), z = nav.cz(c);
        let s = 0, minD = 1e9;
        for (const t of threats) {
          const dd = Math.hypot(x - t.o.x, z - t.o.z) - t.o.radius;
          s += Math.min(dd, 60) * t.p;
          minD = Math.min(minD, dd);
          const ax = x - me.x, az = z - me.z, al = Math.hypot(ax, az) || 1;
          const bx = t.o.x - me.x, bz = t.o.z - me.z, bl = Math.hypot(bx, bz) || 1;
          if ((ax * bx + az * bz) / (al * bl) > 0.3) s -= 40 * t.p;
        }
        if (Math.abs(x) > half - 14 || Math.abs(z) > half - 14) s -= 15;
        if (sc && Math.hypot(x - sc.x, z - sc.z) > sc.r - 4) s -= 80;
        const di = Math.floor((x + half) / DEN) + Math.floor((z + half) / DEN) * dn;
        s += Math.min(den[di], 20) * 0.3 + rng.next() * 2;
        if (s > bestS) { bestS = s; best = c; }
      }
      if (best >= 0) { setGoal(b, 'flee', nav.cx(best), nav.cz(best), null, best, start); return; }
    }

    let goal = null, gs = 0, alt = null, as = 0;
    const consider = (kind, x, z, s, target) => {
      if (focus) s *= 1 + focus.w * Math.max(0, 1 - Math.hypot(x - focus.x, z - focus.z) / focus.r);
      if (s > gs) { if (goal && (goal.kind !== kind || goal.target !== target)) { alt = goal; as = gs; } gs = s; goal = { kind, x, z, target }; }
      else if (s > as && b.human) { as = s; alt = { kind, x, z, target }; }
    };

    const horde = M && me.horde;
    const chase = P.chase * (late ? 1.3 : 1) * (horde ? 1.7 : 1) * (dashing ? 1.6 : 1);
    for (const o of state.crowds) {
      if (o === me || !o.alive || o.protect > 0 || ally(me, o) || slippery(o)) continue;
      const ratio = o.count / me.count;
      if (ratio > 0.86 && !inked) continue;
      const pd = pathDist(o.x, o.z);
      if (pd < 0) continue;
      const gap = Math.max(0, pd - o.radius - me.radius);
      if (inkSoon && ratio > 0.86 && inkMark(o, gap)) {
        if (tooEarly(gap)) continue;
        const at = gap / speed;
        consider('prey', o.x, o.z, P.hunt * 1.2 * (CONFIG.SIM.stealBase + CONFIG.SIM.stealPer * me.count) * W.ink.bite * W.ink.dur / (Math.abs(at - me.abT) + 1) * noise(), o.index);
        continue;
      }
      if (inked && ratio > 0.86) {
        // Inked: a bigger crowd in reach before the ink runs out is the best meal on the map.
        if (gap > speed * me.abOn * 0.8) continue;
        const bite = (CONFIG.SIM.stealBase + CONFIG.SIM.stealPer * me.count) * W.ink.bite * me.abOn;
        consider('prey', o.x, o.z, P.hunt * 1.5 * bite / (gap / speed + 1) * noise(), o.index);
        continue;
      }
      if (gap > chase) continue;
      const catchP = (1 - gap / chase) * Math.min(1, 1.3 * speed / Math.max(1, sim.speedOf(o)) - 0.2);
      if (catchP <= 0) continue;
      let s = P.hunt * o.count * catchP * Math.min(1, (1 - ratio) * 2.5) / (gap / speed + 2);
      if (o.index === state.leader) s *= 1.4;
      if (late) s *= 1.4;
      if (horde) s *= o.horde ? 0 : 2.4;
      if (b.goal && b.goal.target === o.index) s *= 1.35;
      consider('prey', o.x, o.z, s * threatPenalty(o.x, o.z) * noise(), o.index);
    }

    for (const p of state.pickups) {
      if (!p.active) continue;
      const pd = pathDist(p.x, p.z);
      if (pd < 0 || pd > 90) continue;
      let s = P.pickup * (8 + me.count * 0.08) / (pd / speed + 2);
      if (b.goal && b.goal.kind === 'pickup' && Math.hypot(b.goal.x - p.x, b.goal.z - p.z) < 1) s *= 1.3;
      consider('pickup', p.x, p.z, s * threatPenalty(p.x, p.z) * noise());
    }

    for (let c = 0; c < den.length; c++) {
      if (den[c] < 2) continue;
      const x = denX[c] / den[c], z = denZ[c] / den[c];
      const pd = pathDist(x, z);
      if (pd < 0) continue;
      let s = P.greed * (luring ? 1.5 : 1) * den[c] / (pd / speed + 2.5);
      if (b.goal && b.goal.kind === 'people' && Math.hypot(b.goal.x - x, b.goal.z - z) < 12) s *= 1.3;
      consider('people', x, z, s * threatPenalty(x, z) * noise());
    }

    if (MODE === 'koth' && state.zone) {
      const z = state.zoneNext && state.zoneT < 4 ? state.zoneNext : state.zone;
      let top = 0;
      for (const o of state.crowds) if (o !== me && o.alive && (o.x - z.x) ** 2 + (o.z - z.z) ** 2 < z.r * z.r) top = Math.max(top, o.count);
      const inside = (me.x - z.x) ** 2 + (me.z - z.z) ** 2 < (z.r * 0.8) ** 2;
      const pd = Math.max(0, pathDist(z.x, z.z));
      if (inside && me.count > top) {
        if (!b.zx || Math.hypot(b.zx - me.x, b.zz - me.z) < 4 || rng.chance(0.08)) {
          const a = rng.next() * Math.PI * 2, r = Math.sqrt(rng.next()) * z.r * 0.6;
          b.zx = z.x + Math.cos(a) * r; b.zz = z.z + Math.sin(a) * r;
        }
        consider('zone', b.zx, b.zz, 1e6, null);
      } else {
        const can = me.count >= top * 0.85 ? 1 : 0.25;
        consider('zone', z.x, z.z, can * (90 + me.count * 0.45) / (pd / speed + 2) * threatPenalty(z.x, z.z) * noise(), null);
      }
    }
    if (sc) {
      const d = Math.hypot(me.x - sc.x, me.z - sc.z);
      if (d > sc.r - 6) consider('safe', sc.x, sc.z, 1e6 * (d - sc.r + 7), null);
    }

    if (P.wander > 0) {
      if (state.time > b.wanderUntil || Math.hypot(b.wanderX - me.x, b.wanderZ - me.z) < 6) {
        for (let t = 0; t < 10; t++) {
          const x = rng.range(-half + 10, half - 10), z = rng.range(-half + 10, half - 10);
          if (pathDist(x, z) > 0) { b.wanderX = x; b.wanderZ = z; break; }
        }
        b.wanderUntil = state.time + rng.range(6, 14);
      }
      consider('wander', b.wanderX, b.wanderZ, (P.wander * gs * 0.9 + 0.5) * (b.goal && b.goal.kind === 'wander' ? 1.35 : 1), null);
    }

    // Human-feeling bots sometimes change their mind for a decent second choice.
    if (b.human && alt && as > gs * 0.6 && rng.chance(0.14)) { goal = alt; gs = as; }
    if (!goal) {
      const x = rng.range(-half + 10, half - 10), z = rng.range(-half + 10, half - 10);
      goal = { kind: 'roam', x, z, target: null };
    }
    setGoal(b, goal.kind, goal.x, goal.z, goal.target, nav.nearestFree(nav.cellOf(goal.x, goal.z)), start);
    b.lastScore = gs;
  }

  function setGoal(b, mode, x, z, target, cell, start) {
    b.mode = mode;
    b.goal = { kind: mode, x, z, target };
    const path = b.path;
    path.length = 0;
    if (nav.dist[cell] !== UNREACHED) {
      let c = cell, guard = 0;
      while (c !== start && c >= 0 && guard++ < 4000) { path.push(c); c = nav.parent[c]; }
      path.reverse();
    }
    b.pathAt = 0;
  }

  function steer(b) {
    const me = state.crowds[b.ci];
    let gx = b.goal.x, gz = b.goal.z;
    if (b.goal.target != null) {
      const o = state.crowds[b.goal.target];
      if (o && o.alive) {
        const lead = b.skill > 0.5 ? Math.min(1.2, Math.hypot(o.x - me.x, o.z - me.z) / 12) * b.skill : 0;
        gx = o.x + o.vx * lead; gz = o.z + o.vz * lead;
        b.goal.x = o.x; b.goal.z = o.z;
      }
    }
    let ax = gx, az = gz;
    if (!col.segmentClear(me.x, me.z, gx, gz, 1.0, 2)) {
      const path = b.path;
      while (b.pathAt < path.length - 1 && Math.hypot(nav.cx(path[b.pathAt]) - me.x, nav.cz(path[b.pathAt]) - me.z) < NAV * 1.2) b.pathAt++;
      let pick = Math.min(b.pathAt, path.length - 1);
      for (let k = Math.min(path.length - 1, b.pathAt + 8); k > b.pathAt; k--) {
        if (col.segmentClear(me.x, me.z, nav.cx(path[k]), nav.cz(path[k]), 1.0, 2)) { pick = k; break; }
      }
      if (pick >= 0 && path.length) { ax = nav.cx(path[pick]); az = nav.cz(path[pick]); }
    }
    let dx = ax - me.x, dz = az - me.z;
    const l = Math.hypot(dx, dz);
    if (l < 0.5) { dx = b.dirX; dz = b.dirZ; } else { dx /= l; dz /= l; }
    b.wantX = dx; b.wantZ = dz;
  }

  function turnToward(b) {
    if (b.dirX === 0 && b.dirZ === 0) { b.dirX = b.wantX; b.dirZ = b.wantZ; return; }
    const a0 = Math.atan2(b.dirX, b.dirZ), a1 = Math.atan2(b.wantX, b.wantZ);
    let d = a1 - a0;
    d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2;
    const t = b.mode === 'flee' ? b.turn * 1.6 : b.turn;
    const a = a0 + Math.max(-t, Math.min(t, d));
    b.dirX = Math.sin(a); b.dirZ = Math.cos(a);
  }

  function emergency(b, me) {
    if (b.mode === 'flee' || b.skill < 0.3 || state.tick - b.emergAt < 12 || (me.abOn > 0.3 && me.ability === 'ink')) return false;
    b.emergAt = state.tick;
    for (const o of state.crowds) {
      if (o === me || !o.alive || o.count < me.count * 1.15) continue;
      if (Math.hypot(o.x - me.x, o.z - me.z) - o.radius - me.radius < 3 + 4 * b.skill) return true;
    }
    return false;
  }

  function update() {
    const playing = state.phase === 'play';
    for (const b of bots) {
      const me = state.crowds[b.ci];
      if (b.off) { b.goal = null; continue; }
      if (!me.alive || !playing) { sim.setInput(b.ci, 0, 0); b.goal = null; b.dirX = b.dirZ = 0; continue; }
      if (state.tick - b.checkTick >= 30) {
        const moved = Math.hypot(me.x - b.checkX, me.z - b.checkZ);
        b.stuck = moved < 1.5 && b.goal ? b.stuck + 1 : 0;
        b.checkX = me.x; b.checkZ = me.z; b.checkTick = state.tick;
        if (b.stuck >= 2) {
          b.stuck = 0;
          const start = nav.bfs(nav.cellOf(me.x, me.z));
          for (let t = 0; t < 30; t++) {
            const c = b.rng.int(nav.dist.length);
            if (nav.dist[c] !== UNREACHED && nav.dist[c] > 3 && nav.dist[c] < 10) { setGoal(b, 'unstick', nav.cx(c), nav.cz(c), null, c, start); break; }
          }
          b.unstickUntil = state.tick + 45;
          b.next = state.tick + 45;
        }
      }
      if (!b.goal || (state.tick >= b.next && state.tick >= b.unstickUntil) || (state.tick >= b.unstickUntil && emergency(b, me))) {
        decide(b);
        b.next = state.tick + b.react + b.rng.int(4);
      }
      steer(b);
      turnToward(b);
      if (b.human && b.mode !== 'flee') {
        if (!b.nextHold) b.nextHold = state.tick + 150 + b.rng.int(450);
        else if (state.tick >= b.nextHold) { b.holdUntil = state.tick + 8 + b.rng.int(18); b.nextHold = state.tick + 240 + b.rng.int(600); }
        if (state.tick < b.holdUntil) { sim.setInput(b.ci, b.dirX * 0.15, b.dirZ * 0.15); continue; }
      }
      const th = b.mode === 'flee' ? Math.min(1, b.throttle + 0.08) : b.throttle;
      sim.setInput(b.ci, b.dirX * th, b.dirZ * th);
    }
  }

  // Online: a human-steered crowd's bot is switched off; it comes back as autopilot when they go quiet.
  function setEnabled(ci, on) {
    for (const b of bots) if (b.ci === ci) { b.off = !on; b.goal = null; b.dirX = b.dirZ = 0; }
  }
  const enabled = (ci) => bots.some((b) => b.ci === ci && !b.off);

  return { update, bots, nav, setEnabled, enabled };
}
