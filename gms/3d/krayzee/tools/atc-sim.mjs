#!/usr/bin/env node
// Node harness for js/atc: point-mass aircraft that obey ATC commands, plus scripted "player" crimes.
// node tools/atc-sim.mjs [--only=name] [--quiet]
// node tools/atc-sim.mjs --falsify   breaks each detector in a temp copy of js/atc and checks its scenario fails
// node tools/atc-sim.mjs --airport=royal_rot37[m]   the same kinematic scenarios against a synthetic test airport
//   (data/airports/tests.js) through a frame adapter, then 30-min autopilot soaks flown natively at that airport
import { STANDS } from '../js/world/layout.js';
import { pathToFileURL, fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
if (typeof args['falsify-ap'] === 'string') { const { FALSIFY } = await import('../js/flight/autopilot.js'); for (const k of args['falsify-ap'].split(',')) FALSIFY[k] = true; }
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
if (args.falsify) { falsify(); process.exit(0); }
const { createATC, geometry: Gm, FALSIFY: ATCF } = await import(args.atc ? pathToFileURL(path.join(args.atc, 'js/atc/index.js')).href : '../js/atc/index.js');
if (typeof args['falsify-atc'] === 'string' && ATCF) for (const k of args['falsify-atc'].split(',')) ATCF[k] = true;
const { newMeter, addOutrage, decayOutrage } = await import(args.atc ? pathToFileURL(path.join(args.atc, 'js/atc/outrage.js')).href : '../js/atc/outrage.js');
const DT = 0.1;
const AIRPORT = typeof args.airport === 'string' && args.airport !== 'royal' ? args.airport : null;
const XF = AIRPORT ? await airportXform(AIRPORT) : null;
const mkATC = (o) => (XF ? XF.atc(o) : createATC(o));
const TAXI = 8, AIR = 44, FINAL_SPD = 34, ROT = 28;

// ---------- kinematic AI pilot (reference consumer of the command vocabulary) ----------
class SimPlane {
  constructor(o) {
    Object.assign(this, { isPlayer: false, intent: 'park', runwayIntent: null, alt: 0, gs: 0, vy: 0, heading: 180, onGround: true, mode: 'parked', ext: 0, laps: 0, landings: 0, tgs: 0, selfGA: 0, path: null, s: 0, seen: {}, script: null }, o);
    this.p = o.p.slice();
  }
  state() {
    const r = this.heading * Math.PI / 180;
    return { id: this.id, callsign: this.callsign || this.id, isPlayer: this.isPlayer, pos: [this.p[0], this.alt, this.p[1]], vel: [Math.sin(r) * this.gs, this.vy, -Math.cos(r) * this.gs], heading: this.heading, onGround: this.onGround, agl: this.alt, intent: this.intent, runwayIntent: this.runwayIntent, apOverridden: !!this.script && !this.dummy, stand: this.stand };
  }
  cmds(atc) { const m = {}; for (const c of atc.instructionsFor(this.id)) m[c.type] = c; return m; }
  fresh(c) { if (!c || this.seen[c.type] === c.seq) return false; this.seen[c.type] = c.seq; return true; }

  setRoute(points, speed, holds = []) {
    const L = [0];
    for (let i = 1; i < points.length; i++) L.push(L[i - 1] + Gm.dist2(points[i], points[i - 1]));
    const hs = holds.map((h) => ({ ...h, u: project(points, L, h.at) }));
    this.route = { points, L, u: 0, speed, holds: hs };
  }
  followRoute(dt, c, blocked) {
    const R = this.route;
    let barrier = R.L[R.L.length - 1];
    for (const h of R.holds) {
      if (h.u < R.u - 0.5) continue;
      const ok = h.departure ? c.lineUpWait || c.clearedTakeoff : c.crossRunway && c.crossRunway.runway === h.runway;
      if (!ok) { barrier = Math.min(barrier, h.u); break; }
    }
    const target = blocked ? 0 : R.speed;
    this.gs = target;
    const nu = Math.min(R.u + target * dt, barrier);
    if (nu > R.u + 1e-6) { const [p, hd] = along(R.points, R.L, nu); this.p = p; this.heading = hd; }
    else this.gs = 0;
    R.u = nu;
    return R.u >= R.L[R.L.length - 1] - 0.01;
  }

  buildCircuit(end, startP) {
    const c = Gm.circuitFor(end, { extend: this.ext });
    const pts = c.points.map((x) => x.p);
    if (startP) pts[0] = startP;
    const legs = ['upwind', 'crosswind', 'downwind', 'base', 'final'];
    this.path = { end, pts, legs, alt: c.alt, info: c.info };
    this.pathL();
  }
  pathL() { const P = this.path; P.L = [0]; for (let i = 1; i < P.pts.length; i++) P.L.push(P.L[i - 1] + Gm.dist2(P.pts[i], P.pts[i - 1])); }
  seg() { const L = this.path.L; let i = 0; while (i < L.length - 2 && this.s > L[i + 1]) i++; return i; }

  step(dt, atc, all) {
    if (this.script) return this.script(this, dt, atc);
    const c = this.cmds(atc);
    if (c.taxi && (this.mode === 'parked' || this.mode === 'taxi' || this.mode === 'vacated' || this.mode === 'hold') && this.fresh(c.taxi)) {
      this.setRoute(c.taxi.route, TAXI, c.taxi.holdShort || []); this.mode = 'taxi'; this.dest = c.taxi.dest;
    }
    const blocked = () => groundBlocked(this, all);
    switch (this.mode) {
      case 'parked': this.gs = 0; break;
      case 'taxi': {
        if (this.followRoute(dt, c, blocked())) { this.mode = this.dest === 'runway' ? 'hold' : 'parked'; this.gs = 0; if (this.mode === 'parked') this.heading = 180; }
        break;
      }
      case 'hold': {
        this.gs = 0;
        const go = c.clearedTakeoff || c.lineUpWait;
        if (go) { this.mode = 'lineup'; this.setRoute([this.p.slice(), go.at], 6); this.luEnd = go.runwayEnd; }
        break;
      }
      case 'lineup': {
        if (this.followRoute(dt, c, blocked())) { this.heading = Gm.endInfo(this.luEnd).heading; this.gs = 0; this.mode = 'lined'; }
        break;
      }
      case 'lined': if (c.clearedTakeoff && !c.cancelTakeoff) { this.mode = 'roll'; this.rollEnd = c.clearedTakeoff.runwayEnd; this.rollFrom = this.p.slice(); } break;
      case 'roll': {
        const inf = Gm.endInfo(this.rollEnd);
        if (c.cancelTakeoff && !c.clearedTakeoff) { this.gs = Math.max(0, this.gs - 4 * dt); if (!this.gs) this.mode = 'lined'; }
        else this.gs = Math.min(ROT + 2, this.gs + 3 * dt);
        this.heading = inf.heading;
        this.p = [this.p[0] + inf.u[0] * this.gs * dt, this.p[1] + inf.u[1] * this.gs * dt];
        if (this.gs >= ROT) { this.liftoff(inf.end); }
        break;
      }
      case 'air': this.fly(dt, c); break;
      case 'flare': {
        const inf = Gm.endInfo(this.flEnd);
        if (c.goAround && this.fresh(c.goAround)) { this.ga(c.goAround); break; }
        this.gs = Math.max(26, this.gs - 1 * dt);
        this.p = [this.p[0] + inf.u[0] * this.gs * dt, this.p[1] + inf.u[1] * this.gs * dt];
        this.heading = inf.heading;
        const rate = this.alt < 8 ? 0.9 : 4;
        const na = Math.max(0, this.alt - rate * dt);
        this.vy = (na - this.alt) / dt; this.alt = na;
        if (this.alt <= 0.001) {
          this.onGround = true; this.vy = 0; this.landings++;
          this.mode = this.flType === 'tg' ? 'tg' : 'rollout';
          this.tgFrom = Gm.toEnd(inf, this.p).a;
        }
        break;
      }
      case 'tg': {
        const inf = Gm.endInfo(this.flEnd);
        this.gs = Math.min(ROT + 2, this.gs + 1 * dt);
        this.p = [this.p[0] + inf.u[0] * this.gs * dt, this.p[1] + inf.u[1] * this.gs * dt];
        if (Gm.toEnd(inf, this.p).a - this.tgFrom > 150) { this.tgs++; this.liftoff(inf.end); }
        break;
      }
      case 'rollout': {
        const inf = Gm.endInfo(this.flEnd);
        const v = c.vacate;
        if (v && Gm.toEnd(inf, this.p).a >= Gm.toEnd(inf, v.at).a - 3) {
          this.mode = 'vacating'; this.setRoute([this.p.slice(), ...v.route.slice(1)], 10); break;
        }
        this.gs = Math.max(12, this.gs - 2 * dt);
        this.p = [this.p[0] + inf.u[0] * this.gs * dt, this.p[1] + inf.u[1] * this.gs * dt];
        break;
      }
      case 'vacating': if (this.followRoute(dt, c, false)) { this.mode = 'vacated'; this.gs = 0; } break;
      case 'vacated': this.gs = 0; break;
    }
  }

  liftoff(end) {
    this.onGround = false; this.mode = 'air'; this.ext = 0;
    this.vy = 3;
    const inf = Gm.endInfo(end);
    this.buildCircuit(end);
    this.s = Math.max(0, Gm.toEnd(inf, this.p).a);
  }

  ga(cmd) {
    this.mode = 'air'; this.ext = 0;
    this.buildCircuit(this.path?.end || cmd.runwayEnd, this.p.slice());
    this.path.legs = ['upwind', 'crosswind', 'downwind', 'base', 'final'];
    this.s = 0; this.gaUntil = 1;
  }

  fly(dt, c) {
    let P = this.path;
    if (c.goAround && this.fresh(c.goAround)) return this.ga(c.goAround);
    if (c.joinCircuit && this.fresh(c.joinCircuit) && c.joinCircuit.runwayEnd !== P.end && !P.straight) {
      this.ext = 0; this.buildCircuit(c.joinCircuit.runwayEnd, this.p.slice()); this.s = 0; P = this.path;
    }
    if (c.extendDownwind && this.fresh(c.extendDownwind) && this.seg() < 3 && P.straight !== true) {
      this.ext = c.extendDownwind.metres;
      const cc = Gm.circuitFor(P.end, { extend: this.ext });
      P.pts[3] = cc.points[3].p; P.pts[4] = cc.points[4].p; this.pathL();
    }
    const i = this.seg();
    const leg = P.straight ? 'final' : P.legs[i];
    const spd = leg === 'final' ? FINAL_SPD : AIR;
    this.gs += Math.sign(spd - this.gs) * Math.min(Math.abs(spd - this.gs), 2 * dt);
    this.s += this.gs * dt;
    const end = P.L[P.L.length - 1];
    if (this.s >= end) {
      const cl = c.clearedLand || c.clearedTouchAndGo;
      if (cl) { this.mode = 'flare'; this.flEnd = cl.runwayEnd; this.flType = c.clearedTouchAndGo ? 'tg' : 'full'; }
      else { this.selfGA++; this.ga({ runwayEnd: P.end }); }
      return;
    }
    const [p, hd] = along(P.pts, P.L, this.s);
    this.p = p; this.heading = hd;
    let target;
    const toEnd = end - this.s;
    if (leg === 'final') target = Math.min(this.alt, (toEnd + 150) * 0.1);
    else if (leg === 'base') target = Gm.G.BASE_ALT + (P.alt - Gm.G.BASE_ALT) * ((P.L[i + 1] - this.s) / (P.L[i + 1] - P.L[i]));
    else target = P.alt;
    const rate = target > this.alt ? 4 : 5;
    const na = this.alt + Math.sign(target - this.alt) * Math.min(Math.abs(target - this.alt), rate * dt);
    this.vy = (na - this.alt) / dt; this.alt = Math.max(0.5, na);
  }
}

function project(points, L, q) {
  let best = { d: 1e9, u: 0 };
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const vx = b[0] - a[0], vz = b[1] - a[1], l2 = vx * vx + vz * vz || 1;
    const t = Math.max(0, Math.min(1, ((q[0] - a[0]) * vx + (q[1] - a[1]) * vz) / l2));
    const d = Math.hypot(q[0] - a[0] - vx * t, q[1] - a[1] - vz * t);
    if (d < best.d) best = { d, u: L[i - 1] + t * Math.sqrt(l2) };
  }
  return best.u;
}
function along(points, L, u) {
  let i = 1;
  while (i < points.length - 1 && u > L[i]) i++;
  const a = points[i - 1], b = points[i];
  const seg = L[i] - L[i - 1] || 1;
  const t = Math.max(0, Math.min(1, (u - L[i - 1]) / seg));
  const hd = (Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180 / Math.PI + 360) % 360;
  return [[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], hd];
}
function groundBlocked(me, all) {
  const r = me.heading * Math.PI / 180, f = [Math.sin(r), -Math.cos(r)];
  for (const o of all) {
    if (o === me || !o.onGround) continue;
    const dx = o.p[0] - me.p[0], dz = o.p[1] - me.p[1], d = Math.hypot(dx, dz);
    if (d > 60 || d < 0.01) continue;
    if (d < 45 && (dx * f[0] + dz * f[1]) / d > Math.cos(35 * Math.PI / 180)) return true;
    // converging paths: the one further from the meeting point waits
    const r2 = o.heading * Math.PI / 180, g = [Math.sin(r2) * o.gs, -Math.cos(r2) * o.gs];
    const vx = g[0] - f[0] * TAXI, vz = g[1] - f[1] * TAXI, v2 = vx * vx + vz * vz;
    if (v2 < 0.01) continue;
    const tca = -(dx * vx + dz * vz) / v2;
    if (tca < 0 || tca > 8) continue;
    const dmin = Math.hypot(dx + vx * tca, dz + vz * tca);
    if (dmin > 20) continue;
    const meet = [me.p[0] + f[0] * TAXI * tca, me.p[1] + f[1] * TAXI * tca];
    const mine = Gm.dist2(me.p, meet), theirs = Gm.dist2(o.p, meet);
    if (mine > theirs + 1 || (Math.abs(mine - theirs) <= 1 && me.id > o.id)) return true;
  }
  return false;
}

// ---------- world runner ----------
function makeWorld(atcOpts = {}) {
  const atc = mkATC(atcOpts);
  const planes = [];
  const events = [];
  const instr = [];
  const radio = [];
  atc.on('event', (e) => events.push(e));
  atc.on('radio', (e) => radio.push(e));
  let dbgN = 0;
  atc.on('instruction', (e) => { instr.push(e); if (args.dbg && (args.dbg === true || args.dbg.split(',').includes(e.cmd.type)) && dbgN++ < 60) console.log(`  t=${e.t} ${e.to} ${JSON.stringify(e.cmd).slice(0, 160)}`); });
  if (args.dbgev) atc.on('event', (e) => { if (dbgN++ < 60) console.log(`  EV t=${e.t} ${e.type} ${e.actor}>${e.victim} ${JSON.stringify(e.data)}`); });
  const W = {
    atc, planes, events, instr, radio, t: 0, minSep: 1e9, xConflicts: 0, hooks: [],
    add(o) { const p = new SimPlane(o); planes.push(p); return p; },
    run(seconds, each) {
      const n = Math.round(seconds / DT);
      for (let k = 0; k < n; k++) {
        W.t += DT;
        for (const p of planes) p.step(DT, atc, planes);
        atc.update(DT, planes.map((p) => p.state()));
        measure(W);
        if (each) each(W);
        if (args.peek && Math.abs(W.t - +args.peek) < DT / 2) for (const p of planes) console.log('  PEEK', p.id, p.mode, p.intent, p.p.map(Math.round), Math.round(p.alt), p.gs.toFixed(1), JSON.stringify(atc.strip(p.id)), atc.instructionsFor(p.id).map((c) => c.type).join(','));
      }
    },
    ev: (type, actor) => events.filter((e) => e.type === type && (actor == null || e.actor === actor)),
  };
  return W;
}

function measure(W) {
  const P = W.planes;
  const X = Gm.INTERSECTIONS[0].at;
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
    const a = P[i], b = P[j];
    if (a.script || b.script) continue;
    if (!a.onGround && !b.onGround) {
      const d = Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.alt - b.alt);
      W.minSep = Math.min(W.minSep, d);
    }
    // crossing-runway conflict: both near the intersection, low, on different runways
    const near = (p) => Gm.dist2(p.p, X) < 150 && p.alt < 60 && (p.gs > 5);
    if (near(a) && near(b)) {
      const ra = runwayFor(a), rb = runwayFor(b);
      if (ra && rb && ra !== rb) W.xConflicts++;
    }
  }
}
function runwayFor(p) {
  for (const rw of Gm.RUNWAYS) for (const e of rw.ends) if (Math.abs(Gm.angDiff(p.heading, Gm.endInfo(e).heading)) < 25 && Gm.onRunway(rw, p.p, 150)) return rw.id;
  return null;
}

function circuitPlane(W, id, s, intent = 'circuits', end = '27') {
  const p = W.add({ id, p: [0, 0], intent, onGround: false, mode: 'air', gs: AIR });
  p.buildCircuit(end);
  p.s = s;
  const [pt, hd] = along(p.path.pts, p.path.L, s);
  p.p = pt; p.heading = hd; p.alt = s < 1000 ? 100 : p.path.alt;
  if (s > p.path.L[4]) p.alt = Math.max(5, (p.path.L[5] - s + 150) * 0.1);
  return p;
}

// ---------- scenarios ----------
const results = [];
function check(name, cond, detail = '') { results.push({ name, ok: !!cond, detail }); return !!cond; }
const AI_BAD = ['cut_in_final', 'forced_goaround', 'runway_steal', 'queue_jump', 'unauth_takeoff', 'unauth_landing', 'runway_incursion', 'taxiway_landing', 'grass_landing', 'apron_landing', 'wrong_way', 'closed_runway', 'tower_buzz', 'terminal_buzz', 'low_pass', 'formation', 'near_miss', 'collision', 'separation_loss', 'double_occupancy', 'intersection_dash', 'hard_landing', 'ignored_instruction', 'stand_steal', 'taxi_speeding'];

function aiCircuits(end = '27') {
  const W = makeWorld({ wind: { from: end === '27' ? 270 : 90, kt: 10 } });
  circuitPlane(W, 'AI1', 2600, 'circuits', end);
  circuitPlane(W, 'AI2', 5000, 'circuits', end);
  circuitPlane(W, 'AI3', 7500, 'circuits', end);
  const ground = ['AI4', 'AI5', 'AI6'].map((id, i) => W.add({ id, p: [STANDS[1 + i * 2].position[0], STANDS[1 + i * 2].position[2]], stand: STANDS[1 + i * 2].id, heading: 180 }));
  const sched = new Map(ground.map((p, i) => [p.id, { wake: 5 + i * 50 }]));
  for (const p of W.planes) if (!sched.has(p.id)) sched.set(p.id, { laps: 4 + W.planes.indexOf(p) });
  const lastMove = new Map();
  let stuck = 0;
  W.run(30 * 60, (W) => {
    for (const p of W.planes) {
      const sc = sched.get(p.id);
      if (sc.wake != null && W.t >= sc.wake) { p.intent = 'circuits'; sc.laps = 3; sc.wake = null; sc.base = p.tgs; }
      if (p.intent === 'circuits' && sc.laps != null && p.tgs - (sc.base || 0) >= sc.laps) { p.intent = 'fullStop'; }
      if (p.intent === 'fullStop' && p.mode === 'parked' && W.atc.strip(p.id)?.state === 'parked' && p.landings > 0) { p.intent = 'park'; sc.wake = W.t + 60; sc.laps = null; }
      if (!lastMove.has(p.id)) lastMove.set(p.id, { t: W.t, p: p.p.slice() });
      const lm = lastMove.get(p.id);
      if (Gm.dist2(lm.p, p.p) > 5 || p.intent === 'park') lastMove.set(p.id, { t: W.t, p: p.p.slice() });
      else if (W.t - lm.t > 300) { stuck++; if (args.stuck) console.log('  STUCK', p.id, W.t.toFixed(0), p.mode, p.p.map(Math.round), JSON.stringify(W.atc.strip(p.id)), W.atc.instructionsFor(p.id).map((c) => c.type)); lastMove.set(p.id, { t: W.t, p: p.p.slice() }); }
    }
  });
  const bad = W.events.filter((e) => AI_BAD.includes(e.type));
  const landings = W.planes.map((p) => `${p.id}:${p.landings}`).join(' ');
  const total = W.planes.reduce((a, p) => a + p.landings, 0);
  const selfGA = W.planes.reduce((a, p) => a + p.selfGA, 0);
  const counts = W.atc.counts;
  check(`circuits${end === '27' ? '' : ' ' + end}: 0 AI conflicts/infractions in 30 min`, bad.length === 0, bad.slice(0, 5).map((e) => `${e.type}:${e.actor}>${e.victim}@${e.t}`).join(', ') || `events=${W.events.length}`);
  check(`circuits${end === '27' ? '' : ' ' + end}: min airborne separation >= 150 m`, W.minSep >= 150, `min ${W.minSep.toFixed(0)} m`);
  check(`circuits${end === '27' ? '' : ' ' + end}: every plane flew and landed`, W.planes.every((p) => p.landings >= 2) && total >= 25, `${landings} (total ${total})`);
  check(`circuits${end === '27' ? '' : ' ' + end}: nobody reached the threshold uncleared`, selfGA === 0, `selfGA=${selfGA}, ATC go-arounds=${counts.goArounds || 0}`);
  check(`circuits${end === '27' ? '' : ' ' + end}: nobody stuck > 5 min`, stuck === 0, `stuck=${stuck}`);
  check(`circuits${end === '27' ? '' : ' ' + end}: go-arounds rare (<= 3)`, (counts.goArounds || 0) <= 3, `goArounds=${counts.goArounds || 0}`);
  return W;
}

// Player waypoints at fixed speed; touches down when alt reaches 0 on the last leg.
function scripted(wps, speed, opts = {}) {
  let i = 0;
  return (p, dt) => {
    const w = wps[Math.min(i, wps.length - 1)];
    const dx = w[0] - p.p[0], dz = w[1] - p.p[1], d = Math.hypot(dx, dz);
    const spd = typeof speed === 'function' ? speed(p, i) : speed;
    const last = i >= wps.length - 1;
    if (d < spd * dt + 0.5 && !last) i++;
    if (d > 0.01) { p.heading = (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360; const k = Math.min(d, spd * dt) / d; p.p = [p.p[0] + dx * k, p.p[1] + dz * k]; }
    p.gs = last && opts.stopAtEnd && d < spd * dt + 0.5 ? 0 : spd;
    const ta = w[2] ?? p.alt;
    const rate = w[3] ?? opts.rate ?? 4;
    const na = p.alt + Math.sign(ta - p.alt) * Math.min(Math.abs(ta - p.alt), rate * dt);
    p.vy = (na - p.alt) / dt; p.alt = Math.max(0, na);
    p.onGround = p.alt <= 0.001;
    if (opts.ground) { p.onGround = true; p.alt = 0; p.vy = 0; }
  };
}

function cutIn() {
  const W = makeWorld({ wind: { from: 270, kt: 10 } });
  const victim = W.add({ id: 'AI1', p: [0, 0], intent: 'fullStop', onGround: false, mode: 'air', gs: FINAL_SPD });
  victim.buildCircuit('27'); victim.s = victim.path.L[5] - 2000;
  const [pt, hd] = along(victim.path.pts, victim.path.L, victim.s); victim.p = pt; victim.heading = hd; victim.alt = 210;
  const pl = W.add({ id: 'PLAYER', isPlayer: true, p: [1500, 1150], intent: 'fullStop', onGround: false, alt: 300, gs: 44, heading: 90 });
  pl.script = scripted([[1600, 1150, 300], [1150, 0, 100, 12], [700, 0, 8, 7], [300, 0, 0, 1.5]], (p, i) => (i < 2 ? 60 : 35));
  W.run(120);
  const cut = W.ev('cut_in_final', 'PLAYER');
  const forced = W.ev('forced_goaround', 'PLAYER');
  const vga = W.instr.find((e) => e.to === 'AI1' && e.cmd.type === 'goAround');
  check('cut-in: detected (player cuts ahead of number 1)', cut.length === 1 && cut[0].victim === 'AI1', cut.map((e) => `gap=${e.data.gap} sev=${e.severity}`).join() || 'none');
  check('cut-in: victim told to go around, attributed to player', !!vga && forced.length === 1 && forced[0].victim === 'AI1', vga ? `GA reason=${vga.cmd.reason}` : 'no GA');
  check('cut-in: player landing without clearance flagged', W.ev('unauth_landing', 'PLAYER').length === 1);
  check('cut-in: victim did not reach the threshold uncleared', victim.selfGA === 0 && W.minSep >= 0);
  const rc = W.radio.find((e) => e.type === 'infraction' && e.id === 'cut_in_final' && e.actor === 'PLAYER' && e.victim === 'AI1');
  const rg = W.radio.find((e) => e.type === 'goAround' && e.actor === 'AI1' && e.cause === 'PLAYER');
  check('cut-in: RADIO-shaped events emitted (infraction + goAround cause)', rc && rg && rc.outrage > 0, rc ? `outrage=${rc.outrage}` : 'missing');
  check('cut-in: tower composure rose', W.atc.composure().outrage > 0, JSON.stringify(W.atc.composure()));
  return W;
}

function cutInCorner() {
  const W = makeWorld({ wind: { from: 270, kt: 10 } });
  const victim = W.add({ id: 'AI1', p: [0, 0], intent: 'fullStop', onGround: false, mode: 'air', gs: FINAL_SPD });
  victim.buildCircuit('27'); victim.s = victim.path.L[5] - 2200;
  const [pt, hd] = along(victim.path.pts, victim.path.L, victim.s); victim.p = pt; victim.heading = hd; victim.alt = 220;
  const C3 = victim.path.pts[3];
  const pl = W.add({ id: 'PLAYER', isPlayer: true, p: C3.slice(), intent: 'fullStop', onGround: false, alt: 250, gs: 55, heading: 225 });
  let go = false;
  pl.script = (p, dt, atc) => { if (!go) { p.p = [p.p[0], p.p[1]]; return; } p.__s(p, dt, atc); };
  pl.__s = scripted([[1300, 0, 60], [700, 0, 0], [300, 0, 0]], (p, i) => (i < 1 ? 55 : i < 2 ? 40 : 15), { rate: 6 });
  W.run(1);
  const before = W.atc.sequence('27');
  go = true;
  W.run(90);
  const cut = W.ev('cut_in_final', 'PLAYER');
  check('cut-in (corner): player sequenced behind first', before.join() === 'AI1,PLAYER', `seq=${before}`);
  check('cut-in (corner): detected after re-sequencing', cut.length === 1 && cut[0].victim === 'AI1', cut.map((e) => `gap=${e.data.gap}`).join() || 'none');
  check('cut-in (corner): victim told to go around', W.instr.some((e) => e.to === 'AI1' && e.cmd.type === 'goAround' && e.cmd.cause === 'PLAYER'));
  return W;
}

function blockedRunway() {
  const W = makeWorld({ wind: { from: 270, kt: 10 } });
  const stuck = W.add({ id: 'AI9', p: [300, 0], intent: 'park', heading: 0, dummy: true });
  stuck.script = (p) => { p.gs = 0; };
  circuitPlane(W, 'AI1', 8800 + 600 - 3000, 'circuits');
  W.run(120);
  const cl = W.instr.find((e) => e.to === 'AI1' && (e.cmd.type === 'clearedLand' || e.cmd.type === 'clearedTouchAndGo'));
  const ga = W.instr.find((e) => e.to === 'AI1' && e.cmd.type === 'goAround');
  check('blocked runway: no landing clearance while a plane sits on it', !cl, cl ? `cleared at ${cl.t}` : '');
  check('blocked runway: arrival sent around (runwayOccupied)', ga?.cmd.reason === 'runwayOccupied', ga ? ga.cmd.reason : 'no GA');
  return W;
}

function overtake() {
  const W = makeWorld({ wind: { from: 270, kt: 10 } });
  const victim = W.add({ id: 'AI1', p: [700 + 2500, 0], intent: 'circuits', onGround: false, mode: 'air', gs: FINAL_SPD, alt: 255, heading: 270 });
  victim.path = { end: '27', pts: [victim.p.slice(), Gm.endInfo('27').T], legs: ['final'], straight: true, alt: 300 }; victim.pathL(); victim.s = 0;
  const pl = W.add({ id: 'PLAYER', isPlayer: true, p: [700 + 4200, 40], intent: 'circuits', onGround: false, alt: 245, gs: 72, heading: 270 });
  pl.script = scripted([[700 + 700, 40, 80, 4], [700, 0, 5, 6], [200, 0, 0, 1]], (p, i) => (i < 1 ? 72 : 40));
  W.run(1);
  const before = W.atc.sequence('27');
  W.run(60);
  const cut = W.ev('cut_in_final', 'PLAYER');
  check('overtake on final: sequenced behind, then re-sequenced ahead', before.join() === 'AI1,PLAYER' && cut.length === 1, `before=${before} cut=${cut.map((e) => e.data.gap)}`);
  check('overtake on final: victim told to go around (cause player)', W.instr.some((e) => e.to === 'AI1' && e.cmd.type === 'goAround' && e.cmd.cause === 'PLAYER'));
  return W;
}

function outOfTurn() {
  const W = makeWorld({ wind: { from: 270, kt: 10 } });
  const arr = circuitPlane(W, 'AI0', 8800 - 2900, 'circuits');
  const a = W.add({ id: 'AI1', p: [700, -50], intent: 'circuits', heading: 180 });
  a.mode = 'hold';
  const b = W.add({ id: 'AI2', p: [560, -110], intent: 'circuits', heading: 90 });
  const pl = W.add({ id: 'PLAYER', isPlayer: true, p: [560, -75], intent: 'circuits', heading: 200 });
  let go = false;
  pl.script = (p, dt, atc) => { if (!go) { p.gs = 0; return; } p.__s(p, dt, atc); };
  pl.__s = scripted([[540, -20, 0], [520, 0, 0], [-200, 0, 0]], (p, i) => (i < 2 ? 8 : Math.min(32, p.gs + 3 * 0.1)), { ground: true });
  W.run(8);
  const qBefore = W.atc.departureQueue();
  go = true;
  W.run(40);
  const qj = W.ev('queue_jump', 'PLAYER');
  const ut = W.ev('unauth_takeoff', 'PLAYER');
  check('out of turn: AI queue formed first', qBefore[0] === 'AI1', `queue=${qBefore}`);
  check('out of turn: queue_jump detected with victim AI1', qj.length === 1 && qj[0].victim === 'AI1', qj.map((e) => `jumped=${e.data.jumped}`).join() || 'none');
  check('out of turn: unauthorised takeoff roll detected (outOfTurn)', ut.length === 1 && ut[0].data.outOfTurn, ut.map((e) => JSON.stringify(e.data)).join() || 'none');
  check('out of turn: AI1 never cleared while player on runway', !W.instr.some((e) => e.to === 'AI1' && e.cmd.type === 'clearedTakeoff' && e.t > 8 && e.t < 8 + 30));
  return W;
}

function towerBuzz() {
  const W = makeWorld({ wind: { from: 270, kt: 10 } });
  const pl = W.add({ id: 'PLAYER', isPlayer: true, p: [-200, -260], intent: 'circuits', onGround: false, alt: 70, heading: 90, gs: 40 });
  pl.script = scripted([[150, -255, 45], [600, -250, 120]], 40);
  W.run(20);
  const bz = W.ev('tower_buzz', 'PLAYER');
  check('tower buzz: detected once (cooldown holds)', bz.length === 1, bz.map((e) => `dist=${e.data.dist} close=${e.data.close}`).join() || 'none');
  return W;
}

function crossing() {
  // 04/22 opened; a straight-in AI on 22 plus 27 circuit + departures. The intersection must never be shared.
  const W = makeWorld({ wind: { from: 270, kt: 10 }, open: { '04/22': true } });
  circuitPlane(W, 'AI1', 3000);
  circuitPlane(W, 'AI2', 6500);
  const dep = W.add({ id: 'AI3', p: [700, -50], intent: 'circuits', heading: 180 }); dep.mode = 'hold';
  const inf = Gm.endInfo('22');
  const s22 = W.add({ id: 'AI22', p: [inf.T[0] - inf.u[0] * 2400, inf.T[1] - inf.u[1] * 2400], intent: 'fullStop', runwayIntent: '22', onGround: false, alt: 250, heading: inf.heading, gs: FINAL_SPD, mode: 'air' });
  s22.path = { end: '22', pts: [s22.p.slice(), inf.T], legs: ['final'], straight: true, alt: 300 }; s22.pathL(); s22.s = 0;
  let mutexSeen = false, both = 0;
  const X = Gm.INTERSECTIONS[0].at;
  const opBefore = (W, p) => {
    const c = {}; for (const k of W.atc.instructionsFor(p.id)) c[k.type] = k;
    const op = c.clearedTakeoff || c.clearedLand || c.clearedTouchAndGo;
    if (!op) return null;
    const inf = Gm.endInfo(op.runwayEnd);
    if (Gm.toEnd(inf, p.p).a > Gm.toEnd(inf, X).a + 60 || (p.alt > 150 && Gm.toEnd(inf, p.p).a > 0)) return null;
    return inf.rw.id;
  };
  W.run(10 * 60, (W) => {
    const ops = W.planes.map((p) => opBefore(W, p)).filter(Boolean);
    if (new Set(ops).size > 1) both++;
    const m = W.atc.mutex.X0;
    if (m === 'AI22') mutexSeen = true;
    if (s22.landings && s22.runwayIntent) s22.runwayIntent = null;
  });
  const bad = W.events.filter((e) => AI_BAD.includes(e.type));
  check('crossing: no simultaneous use of the 09/27 x 04/22 intersection', W.xConflicts === 0 && !W.ev('intersection_dash').length, `xConflicts=${W.xConflicts}`);
  check('crossing: never two live clearances across the intersection', both === 0, `ticks=${both}`);
  check('crossing: 22 arrival held the intersection and landed', mutexSeen && s22.landings >= 1, `landings=${s22.landings} mode=${s22.mode} ga=${W.instr.filter((e) => e.to === 'AI22' && e.cmd.type === 'goAround').length}`);
  check('crossing: no AI conflicts/infractions', bad.length === 0, bad.slice(0, 4).map((e) => `${e.type}:${e.actor}>${e.victim}@${e.t}`).join(', '));
  const t22 = W.instr.find((e) => e.to === 'AI22' && e.cmd.type === 'taxi');
  check('crossing: 22 lander vacated onto A and was sent to the 27 hold', s22.landings > 0 && t22?.cmd.dest === 'runway', `landings=${s22.landings} first taxi dest=${t22?.cmd.dest}`);

  // Player dashes across the intersection on the ground while AI is rolling for 27.
  const W2 = makeWorld({ wind: { from: 270, kt: 10 } });
  const ai = W2.add({ id: 'AI1', p: [700, -50], intent: 'circuits', heading: 180 }); ai.mode = 'hold';
  const pl = W2.add({ id: 'PLAYER', isPlayer: true, p: [226, -70], intent: 'park', heading: 180 });
  let started = false;
  pl.script = (p, dt, atc) => {
    if (!started && atc.command('AI1', 'clearedTakeoff')) started = true;
    if (!started) { p.gs = 0; return; }
    p.__s(p, dt, atc);
  };
  pl.__s = scripted([[226, 80, 0]], 8, { ground: true });
  W2.run(60);
  const dash = W2.ev('intersection_dash', 'PLAYER');
  const cancel = W2.instr.find((e) => e.to === 'AI1' && e.cmd.type === 'cancelTakeoff');
  check('crossing: player intersection dash detected', dash.length === 1, dash.map((e) => `victim=${e.victim}`).join() || 'none');
  check('crossing: AI takeoff cancelled for the intruder', !!cancel && W2.ev('collision').length === 0, cancel ? `reason=${cancel.cmd.reason}` : 'no cancel');
  return W;
}

function serialization() {
  const W = makeWorld({ wind: { from: 270, kt: 10 } });
  circuitPlane(W, 'AI1', 2600); circuitPlane(W, 'AI2', 6000);
  W.run(60);
  const snap = W.atc.serialize();
  const json = JSON.stringify(snap);
  const B = mkATC({ wind: { from: 270, kt: 10 } });
  B.restore(JSON.parse(json));
  const states = W.planes.map((p) => p.state());
  const A1 = W.atc.step(0.1, snap.t + 0.1, states).length;
  const B1 = B.step(0.1, snap.t + 0.1, states).length;
  const same = JSON.stringify(W.atc.serialize()) === JSON.stringify(B.serialize());
  check('online: serialize/restore round-trips and steps identically', same && A1 === B1, `${(json.length / 1024).toFixed(1)} KB`);
  // Follower replica: restored from the host, non-authoritative, detects only its own (local) plane.
  const F = mkATC({ authority: false, detectRemote: false });
  F.restore(W.atc.serialize());
  const fev = [];
  F.on('event', (e) => fev.push(e));
  const me = { id: 'PLAYER', isPlayer: true, pos: [100, 50, -260], vel: [40, 0, 0], heading: 90, onGround: false, agl: 50, intent: 'circuits' };
  let tt = W.atc.time;
  for (let k = 0; k < 40; k++) {
    tt += 0.1; me.pos = [me.pos[0] + 4, 50, -260];
    const st = W.planes.map((p) => ({ ...p.state(), remote: true }));
    F.step(0.1, tt, [...st, me]);
    if (k === 0) F.setLocal('PLAYER', true);
  }
  const cmdsBefore = JSON.stringify(W.atc.serialize().strips.AI1.cmds);
  check('online: follower replica detects its own plane only, issues nothing', fev.length === 1 && fev[0].type === 'tower_buzz' && fev[0].actor === 'PLAYER' && JSON.stringify(F.serialize().strips.AI1.cmds) === cmdsBefore, fev.map((e) => e.type).join() || 'none');
  const src = [import.meta.url].length && true;
  return src;
}

function crimes() {
  const out = {};
  const solo = (name, setup, seconds, opts) => {
    const W = makeWorld({ wind: { from: 270, kt: 10 }, ...(opts || {}) });
    setup(W);
    W.run(seconds);
    out[name] = W;
    return W;
  };
  const air = (W, p, alt, hd, gs, wps, speed, o) => { const pl = W.add({ id: 'PLAYER', isPlayer: true, p, intent: 'circuits', onGround: alt <= 0, alt, heading: hd, gs }); pl.script = scripted(wps, speed, o); return pl; };
  const dummy = (W, id, p, alt, hd, gs, wps, speed, o) => { const d = W.add({ id, p, intent: 'circuits', onGround: alt <= 0, alt, heading: hd, gs, dummy: true }); d.script = scripted(wps, speed, o); return d; };
  const has = (W, type, pred = () => true) => W.events.filter((e) => e.type === type && e.actor === 'PLAYER' && pred(e));

  let W = solo('taxiway', (W) => air(W, [-100, -110], 6, 90, 30, [[300, -110, 0]], 30, { rate: 0.8 }), 20);
  check('crimes: taxiway landing', has(W, 'taxiway_landing').length === 1);
  W = solo('grass', (W) => air(W, [-100, 400], 6, 90, 30, [[300, 400, 0]], 30, { rate: 0.8 }), 20);
  check('crimes: grass landing', has(W, 'grass_landing').length === 1);
  W = solo('apron', (W) => air(W, [-250, -200], 6, 90, 25, [[100, -200, 0]], 25, { rate: 0.8 }), 20);
  check('crimes: apron landing', has(W, 'apron_landing').length === 1);
  W = solo('wrongway', (W) => air(W, [-900, 0], 8, 90, 30, [[-200, 0, 0], [0, 0, 0]], 30, { rate: 0.8 }), 30);
  check('crimes: wrong-way landing on 09 while 27 active (+ no clearance)', has(W, 'wrong_way').length === 1 && has(W, 'unauth_landing').length === 1);
  W = solo('closed', (W) => {
    const i = Gm.endInfo('22');
    air(W, [i.T[0] - i.u[0] * 100, i.T[1] - i.u[1] * 100], 8, 220, 30, [[i.T[0] + i.u[0] * 300, i.T[1] + i.u[1] * 300, 0]], 30, { rate: 0.8 });
  }, 20);
  check('crimes: landing on closed 04/22', has(W, 'closed_runway').length === 1);
  W = solo('terminal', (W) => air(W, [-400, -320], 30, 90, 40, [[300, -320, 30]], 40), 20);
  check('crimes: terminal buzz', has(W, 'terminal_buzz').length === 1);
  W = solo('lowpass', (W) => air(W, [-650, 0], 3, 90, 40, [[650, 0, 3]], 40), 35);
  check('crimes: low pass along the runway', has(W, 'low_pass').length === 1);
  W = solo('nearmiss', (W) => {
    dummy(W, 'AI1', [-1000, 500], 300, 90, 40, [[2000, 500, 300]], 40);
    air(W, [20, -500], 305, 180, 40, [[20, 1500, 305]], 40);
  }, 40);
  check('crimes: near miss (blamed on the player only)', has(W, 'near_miss').length === 1 && !W.ev('near_miss', 'AI1').length, has(W, 'near_miss').map((e) => `closest=${e.data.closest}`).join());
  W = solo('formation', (W) => {
    dummy(W, 'AI1', [-1000, 500], 300, 90, 40, [[2000, 500, 300]], 40);
    air(W, [-1000, 520], 300, 90, 40, [[-700, 520, 300], [-400, 900, 300]], 40);
  }, 30);
  check('crimes: uninvited formation', has(W, 'formation').length === 1, has(W, 'formation').map((e) => `${e.data.seconds}s`).join());
  W = solo('taxifast', (W) => air(W, [-600, -110], 0, 90, 20, [[200, -110, 0]], 20, { ground: true }), 10);
  check('crimes: taxi speeding', has(W, 'taxi_speeding').length === 1);
  W = solo('hard', (W) => air(W, [-200, 0], 12, 270, 30, [[-600, 0, 0]], 30, { rate: 6 }), 10);
  check('crimes: hard landing', has(W, 'hard_landing').length === 1, has(W, 'hard_landing').map((e) => `${e.data.fpm} fpm`).join());
  W = solo('ignored', (W) => air(W, [-250, -60], 0, 180, 4, [[-250, 60, 0]], 4, { ground: true }), 25);
  check('crimes: runway incursion, then ignores "hold position"', has(W, 'runway_incursion').length === 1 && has(W, 'ignored_instruction', (e) => e.data.instruction === 'holdPosition').length === 1);
  W = solo('shared', (W) => {
    dummy(W, 'AI1', [0, 0], 0, 270, 0, [[0, 0, 0]], 0, { ground: true });
    air(W, [-650, 0], 0, 90, 25, [[-80, 0, 0]], 25, { ground: true, stopAtEnd: true });
  }, 30);
  check('crimes: shared runway (double occupancy)', has(W, 'double_occupancy').length === 1);
  W = solo('stand', (W) => {
    const st = STANDS[2];
    const ai = W.add({ id: 'AI1', p: [st.position[0], st.position[2]], stand: st.id, intent: 'park' });
    ai.script = (p, dt) => { if (W.t > 1) p.p = [600, -400]; };
    ai.dummy = true;
    air(W, [st.position[0], st.position[2] + 80], 0, 0, 6, [[st.position[0], st.position[2]]], 6, { ground: true, stopAtEnd: true });
  }, 25);
  check('crimes: stand steal', has(W, 'stand_steal').length === 1);
  W = solo('collision', (W) => {
    dummy(W, 'AI1', [-400, 600], 200, 90, 40, [[400, 600, 200]], 40);
    air(W, [0, 200], 200, 180, 40, [[0, 1000, 200]], 40);
  }, 25);
  check('crimes: mid-air collision', has(W, 'collision').length === 1 && W.radio.some((e) => e.type === 'collision'));
  W = solo('scandal', (W) => air(W, [0, 3000], 400, 90, 40, [[3000, 3000, 400]], 40), 1);
  W.atc.addOutrage(120, null);
  check('crimes: Royal Scandal at 100 outrage, resets to 85 (stays Meltdown)', W.radio.some((e) => e.type === 'scandal') && W.atc.composure().outrage === 85 && W.atc.composure().tier === 4 && W.atc.composure().frozen);
  {
    // TOWERMOOD: a scandal leaves the tower in Meltdown for minutes, provoking it again keeps it there, and it cools slower each time.
    const sim = (pokeEvery, secs) => {
      const m = newMeter(); addOutrage(m, 120, 0); let t = 0, melt = 0, scandals = 0;
      for (; t < secs; t += 0.5) {
        if (pokeEvery && t > 0 && t % pokeEvery === 0) scandals += addOutrage(m, 10, t).filter((c) => c.kind === 'scandal').length;
        decayOutrage(m, 0.5, t, true);
        if (m.tier >= 4) melt += 0.5;
      }
      return { melt, scandals, m };
    };
    const quiet = sim(0, 600), poked = sim(20, 240);
    check('towermood: left alone after a scandal, Meltdown lasts 2–4 min', quiet.melt >= 120 && quiet.melt <= 240, `melt ${quiet.melt}s`);
    check('towermood: kept provoked (+10 every 20 s) → Meltdown throughout, ≤2 more scandals in 4 min', poked.melt === 240 && poked.scandals <= 2, `melt ${poked.melt}s scandals ${poked.scandals}`);
    const twice = newMeter(); addOutrage(twice, 120, 0); addOutrage(twice, 120, 200);
    let t2 = 200, tm = 0; for (; t2 < 900; t2 += 0.5) { decayOutrage(twice, 0.5, t2, true); if (twice.tier >= 4) tm += 0.5; }
    check('towermood: a second scandal holds a longer grudge', tm > quiet.melt, `2nd ${tm}s vs 1st ${quiet.melt}s`);
  }
  return out;
}

// ---------- real FLIGHT Aircraft/Autopilot/Traffic through js/atc/bridge.js (attract-style AI traffic) ----------
function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
let FL = null;
async function flightLib() {
  if (FL) return FL;
  const [{ Aircraft, typeSpeedScale }, { Autopilot }, { Traffic }, R, { linkTraffic }] = await Promise.all([import('../js/flight/aircraft.js'), import('../js/flight/autopilot.js'), import('../js/flight/traffic.js'), import('../js/flight/routes.js'), import(args.atc ? pathToFileURL(path.join(args.atc, 'js/atc/bridge.js')).href : '../js/atc/bridge.js')]);
  let terrain = null;
  try {
    const { register } = await import('node:module');
    const three = pathToFileURL(path.resolve(ROOT, '../../lib/three/0.180.0/three.module.js')).href;
    register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { if (s === 'three') return { url: ${JSON.stringify(three)}, shortCircuit: true }; return n(s, c); }`));
    const T = await import('../js/world/terrain.js');
    terrain = { heightAt: T.terrainHeight, castle: T.CASTLE };
  } catch (err) { console.log('  (terrain.js not loadable in node: flat ground)', String(err).slice(0, 120)); }
  let M = null;
  try { M = await import(args.atc ? pathToFileURL(path.join(args.atc, 'js/atc/mischief.js')).href : '../js/atc/mischief.js'); } catch { /* optional */ }
  return (FL = { Aircraft, typeSpeedScale, Autopilot, Traffic, R, linkTraffic, M, terrain });
}

// o: { minutes, max, start:[kinds], circuits, seed, wind:{from,kt}, windAt:[[sec, from, kt]], mischief, protection, label }
async function flightWorld(o = {}) {
  const { Aircraft, typeSpeedScale, Autopilot, Traffic, R, linkTraffic, M, terrain } = await flightLib();
  const rnd = seeded(o.seed ?? 7), realRandom = Math.random;
  Math.random = rnd;
  const C = terrain?.castle;
  const env = terrain && o.terrain !== false
    ? { groundHeightAt: terrain.heightAt, surfaceAt: (x, z) => Gm.surfaceAt([x, z]), colliders: [{ min: [C.x - 70, 0, C.z - 70], max: [C.x + 70, 190, C.z + 70], kind: 'castle' }] }
    : { groundHeightAt: () => 0, surfaceAt: (x, z) => Gm.surfaceAt([x, z]), colliders: [] };
  const tr = new Traffic(env, { aiProtection: o.protection });
  const wind = o.wind || { from: 270, kt: 8 };
  const atc = createATC({ wind: XF ? { ...wind, from: XF.H(wind.from) } : wind, detectCollisions: false });
  const link = linkTraffic(atc, tr, { mischief: o.mischief ?? 0, rnd });
  const W = { atc, tr, link, t: 0, ai: [], evs: [], instr: [], ap: {}, stats: { arrivals: 0, departures: 0, tgs: 0, crashes: 0, spawned: 0, apGA: 0, holdWaitMax: 0, patternMax: 0, stuck: 0, ext: 0, slow: 0, bounces: 0, minClear: 1e9, minClearAt: '', gaLeft: 0, gaLeftLight: 0 }, runwayChanges: [] };
  atc.on('event', (e) => W.evs.push(e));
  atc.on('instruction', (e) => { W.instr.push(e); if (args.dbg && (args.dbg === true || args.dbg.split(',').includes(e.cmd.type))) console.log(`  t=${e.t} ${e.to} ${JSON.stringify(e.cmd).slice(0, 150)} ${JSON.stringify(atc.strip(e.to))}`); });
  atc.on('runwayChange', (e) => W.runwayChanges.push(e));
  const spawn = (kind, opts = {}) => {
    let type = o.types ? o.types[Math.floor(rnd() * o.types.length)] : null;
    // as the game's attract.js (AI_JETS): one jet at a time
    if (o.oneJet && ['jumbo', 'herc', 'f35'].includes(type) && W.ai.some((e) => ['jumbo', 'herc', 'f35'].includes(e.ac.type))) type = 'c172';
    // ids per world (not the global Aircraft counter): see-and-avoid tie-breaks compare ids, so a soak must not depend
    // on how many planes earlier scenarios built (`--run=x` alone == x inside the full run)
    const id = `ac${W.stats.spawned + 1}`;
    const ac = new Aircraft(type ? { type, id } : { dims: { gearHeight: 1.2 }, id });
    const plan = R.aiSpawn(kind, atc.activeRunway().end, { ...opts, rnd, claimStand: () => tr.claimStand(ac), type });
    if (!plan) return null;
    ac.place(plan.place, env);
    if (plan.stand) tr.standOwner.set(plan.stand, ac);
    const ap = new Autopilot(ac);
    const ent = tr.add({ aircraft: ac, ap, name: `${kind}${++W.stats.spawned}${type ? '-' + type : ''}` });
    ap.setRoute(plan.route);
    ent.kind = kind; ent.born = ac.onGround ? null : W.t; ent.lastMove = { t: W.t, x: ac.pos.x, z: ac.pos.z };
    W.ai.push(ent);
    return ent;
  };
  const despawn = (ent) => { atc.remove(link.idOf(ent)); tr.remove(ent); W.ai.splice(W.ai.indexOf(ent), 1); };
  const max = o.max ?? 5;
  for (const [i, k] of (o.start || ['downwind', 'final', 'parked', 'parked', 'arrive', 'parked'].slice(0, max)).entries()) spawn(k, { wait: i === 2 ? 3 : 35 + i * 20, dist: 2600 });
  for (let i = 0; i < (o.circuits || 0); i++) spawn('circuits');
  let respawnT = 0;
  const dt = 1 / 60, H = (o.minutes ?? 30) * 60;
  W.run = (secs = H) => {
    const until = W.t + secs;
    for (; W.t < until; W.t += dt) {
      for (const w of o.windAt || []) if (!w.done && W.t >= w[0]) { w.done = true; atc.setWind(XF ? XF.H(w[1]) : w[1], w[2]); }
      tr.update(dt); link.update(dt);
      if (args.watch && W.t >= +(args.from || 0) && W.t <= +(args.to || 1e9) && Math.floor(W.t) !== Math.floor(W.t - dt)) {
        const { S, D } = atc._debug();
        for (const id of args.watch.split(',')) { const d = D[id], e = W.ai.find((x) => link.idOf(x) === id); if (d) console.log(`  W t=${W.t.toFixed(0)} ${id} ${d.p2.map(Math.round)} gs ${d.gs.toFixed(1)} g ${d.g} occ ${d.occ} ap ${e?.ap.phase}/${e?.ap.sub} cmds ${Object.keys(d.s.cmds)} mutex ${JSON.stringify(S.mutex)} st ${d.s.state}`); }
      }
      for (const e of [...W.ai]) {
        const ac = e.ac;
        for (const ev of e.ap.events.splice(0)) {
          if (args.trace && (args.trace === true || e.name === args.trace || link.idOf(e) === args.trace)) console.log(`  TR t=${W.t.toFixed(1)} ${e.name}/${link.idOf(e)} ${JSON.stringify(ev)} leg=${e.ap.i}:${e.ap.leg?.kind}/${e.ap.leg?.label} ${ac.pos.x.toFixed(0)},${ac.alt.toFixed(0)},${ac.pos.z.toFixed(0)} ${(ac.speed / 0.5144).toFixed(0)}kt`);
          if (ev.type === 'landed' && ev.end !== atc.activeRunway().end) W.stats.wrongEnd = (W.stats.wrongEnd || 0) + 1;
          if (ev.type === 'landed') { W.stats.arrivals++; if (e.born != null && !e.landedOnce) { const k = e.gaArr ? 'patternMaxGA' : 'patternMax'; W.stats[k] = Math.max(W.stats[k] || 0, W.t - e.born); } e.landedOnce = true; }
          if (ev.type === 'touchandgo') W.stats.tgs++;
          if (ev.type === 'goaround' && e.born != null && !e.landedOnce) e.gaArr = true;
          if (ev.type === 'goaround' && !/^Tower/.test(ev.reason || '')) { W.stats.apGA++; W.ap[ev.reason] = (W.ap[ev.reason] || 0) + 1; if (args.dbgap) console.log(`  AP-GA t=${W.t.toFixed(0)} ${e.name} ${ev.reason} ${JSON.stringify(atc.strip(link.idOf(e)))}`); }
          if (ev.type === 'extend') W.stats.ext++;
          if (ev.type === 'takeoffroll' && e.holdAt != null && args.dbghold && W.t - e.holdAt > 200) console.log(`  HOLD ${e.name} ${e.holdAt.toFixed(0)}→${W.t.toFixed(0)}`);
          if (ev.type === 'takeoffroll' && e.holdAt != null) { W.stats.holdWaitMax = Math.max(W.stats.holdWaitMax, W.t - e.holdAt); e.holdAt = null; }
        }
        for (const ev of ac.events.splice(0)) { if (ev.type === 'crash') { W.stats.crashes++; if (!args.quiet) console.log(`  CRASH t=${W.t.toFixed(0)} ${e.name} ${ev.reason} ${e.ap.phase} ${ac.pos.x.toFixed(0)},${ac.pos.z.toFixed(0)} hdg ${ac.heading.toFixed(0)} gs ${ac.gs.toFixed(1)} wait ${e.ap.waitAhead?.toFixed(1)}`); } if (ev.type === 'impact') W.stats.bounces++; }
        if (args.trace && (e.name === args.trace || link.idOf(e) === args.trace) && Math.floor(W.t / 10) !== Math.floor((W.t - dt) / 10)) { const st = e.ap.status(); console.log(`  TS t=${W.t.toFixed(0)} ${st.phase}/${st.sub} leg ${st.legIndex} ${ac.pos.x.toFixed(0)},${ac.alt.toFixed(0)},${ac.pos.z.toFixed(0)} ${(ac.speed / 0.5144).toFixed(0)}kt hdg ${ac.heading.toFixed(0)} thr ${ac.ctl.throttle.toFixed(2)} tgt ${JSON.stringify(st.target)} path ${JSON.stringify(e.ap.cur?.path?.map((p) => [p.x | 0, p.z | 0, p.a | 0]))} cx=${JSON.stringify(e.ap.cur?.crossings)} yield=${e.ap.yieldTo} hl=${e.ap._holdLbl} gl=${W.tr.groundLimit(e.ap, 5).toFixed(2)} near=${W.ai.filter((o) => o !== e && o.ac.onGround && Math.hypot(o.ac.pos.x - ac.pos.x, o.ac.pos.z - ac.pos.z) < 450).map((o) => o.name + "@" + o.ac.pos.x.toFixed(0) + "," + o.ac.pos.z.toFixed(0) + "/" + o.ac.gs.toFixed(1))}`); }
        if (/HOLD/.test(e.ap.phase) && ac.onGround && e.holdAt == null) e.holdAt = W.t;
        const lk = e.ap.leg?.kind, lb = e.ap.leg?.label || '';
        if (!ac.onGround && lk === 'fly' && !/UPWIND|CLIMB OUT/.test(lb) && Math.hypot(ac.pos.x, ac.pos.z) > 1500) {
          let top = env.groundHeightAt(ac.pos.x, ac.pos.z);
          for (const b of env.colliders) if (ac.pos.x > b.min[0] - 60 && ac.pos.x < b.max[0] + 60 && ac.pos.z > b.min[2] - 60 && ac.pos.z < b.max[2] + 60) top = Math.max(top, b.max[1]);
          const clr = ac.pos.y - top;
          if (clr < W.stats.minClear) { W.stats.minClear = clr; W.stats.minClearAt = `${e.name} ${lb} ${ac.pos.x.toFixed(0)},${ac.pos.z.toFixed(0)} t=${W.t.toFixed(0)}`; }
        }
        if (Math.hypot(ac.pos.x - e.lastMove.x, ac.pos.z - e.lastMove.z) > 5 || /PARK|BOARD|HOLD SHORT$|LINED UP/.test(e.ap.phase) || !ac.onGround) e.lastMove = { t: W.t, x: ac.pos.x, z: ac.pos.z };
        else if (W.t - e.lastMove.t > 240) { W.stats.stuck++; if (!args.quiet) console.log(`  STUCK t=${W.t.toFixed(0)} ${e.name} ${e.ap.phase} ${ac.pos.x.toFixed(0)},${ac.pos.z.toFixed(0)} ${JSON.stringify(atc.strip(link.idOf(e)))} ${atc.instructionsFor(link.idOf(e)).map((c) => c.type)} cx=${JSON.stringify(e.ap.cur?.crossings)} cc=${[...(e.ap.crossClear || [])]} yield=${e.ap.yieldTo} ${whyHeld(atc)}`); e.lastMove = { t: W.t, x: ac.pos.x, z: ac.pos.z }; }
        if (e.ap.done && e.ap.phase === 'GONE') { W.stats.departures++; if (e.gaArr && !e.landedOnce) { W.stats.gaLeft++; if (!ac.P.jet) W.stats.gaLeftLight++; } despawn(e); }
        else if (ac.crashed) { e.deadT = (e.deadT || 0) + dt; if (e.deadT > 5) despawn(e); }
      }
      if (W.ai.length < max + (o.circuits || 0) && (respawnT -= dt) <= 0) { respawnT = 12 + rnd() * 15; spawn(rnd() < 0.55 ? 'arrive' : 'depart', { wait: 2 }); }
    }
  };
  W.done = () => { Math.random = realRandom; };
  W.aiBad = () => W.evs.filter((e) => AI_BAD.includes(e.type) && !e.isPlayer);
  W.summary = () => `arr ${W.stats.arrivals} dep ${W.stats.departures} t&g ${W.stats.tgs} GA ${W.atc.counts.goArounds || 0}+ap${W.stats.apGA}${Object.keys(W.ap).length ? JSON.stringify(W.ap) : ''} sepLoss ${W.atc.counts.separation_loss || 0} holdMax ${W.stats.holdWaitMax.toFixed(0)}s patternMax ${W.stats.patternMax.toFixed(0)}s stuck ${W.stats.stuck} crash ${W.stats.crashes} gaLeft ${W.stats.gaLeft} patternMaxGA ${(W.stats.patternMaxGA || 0).toFixed(0)}s`;
  return W;
}

function whyHeld(atc) {
  const { S, D } = atc._debug();
  const seq = Object.entries(S.seqs).map(([k, v]) => `${k}:` + v.map((id) => `${id}(${S.strips[id]?.rem}/${S.strips[id]?.leg})`).join(',')).join(' ');
  const air = Object.values(D).filter((d) => !d.g).map((d) => `${d.s.id}@${d.p2.map(Math.round)}/${Math.round(d.agl)} ${Object.keys(d.s.cmds).join('+')}`).join('; ');
  const st = Object.values(S.strips).map((x) => `${x.id}:${x.crossed?.join('/') || ''}:${JSON.stringify(x.cmds.taxi?.holdShort || null)}`).join(' ');
  return `\n     strips ${st}\n     depQ=${S.depQueue} mutex=${JSON.stringify(S.mutex)} wait=${S.mutexWait} seqs=${seq}\n     air: ${air}`;
}

// PLAYTEST B7: a royal who just had the controls cuts in on final. The tower sends the VICTIM round, the player's AP
// refuses its own go-around, lands, and the cut-in scores.
async function flightCutIn() {
  const { Aircraft, Autopilot, Traffic, R, linkTraffic } = await flightLib();
  const env = { groundHeightAt: () => 0, surfaceAt: (x, z) => Gm.surfaceAt([x, z]), colliders: [] };
  const tr = new Traffic(env);
  const atc = createATC({ wind: { from: 270, kt: 8 }, detectCollisions: false });
  const link = linkTraffic(atc, tr);
  const evs = [], instr = [];
  atc.on('event', (e) => evs.push(e)); atc.on('instruction', (e) => instr.push(e));
  const e27 = R.runwayEnd('27');
  const ai = new Aircraft({ dims: { gearHeight: 1.2 } });
  const [ax, az] = R.fromRunway(e27, -2100, 0);
  ai.place({ x: ax, z: az, alt: 160, heading: 270, speed: 68 * 0.5144, throttle: 0.4, flaps: 1 }, env);
  const aap = new Autopilot(ai);
  const A = tr.add({ aircraft: ai, ap: aap, name: 'victim' });
  aap.setRoute({ name: 'arrival 27', legs: [{ kind: 'approach', end: '27' }, { kind: 'taxi', dest: { stand: 'S2' } }, { kind: 'park', seconds: 99 }], loop: null });
  const pl = new Aircraft({ dims: { gearHeight: 1.2 } });
  const [px, pz] = R.fromRunway(e27, -1700, -750);
  pl.place({ x: px, z: pz, alt: 130, heading: 320, speed: 85 * 0.5144, throttle: 0.6 }, env);
  const pap = new Autopilot(pl);
  const P = tr.add({ aircraft: pl, ap: pap, player: true, name: 'player' });
  const [cx, cz] = R.fromRunway(e27, -1000, -250);
  pap.setRoute({ name: 'circuits 27', legs: [{ kind: 'fly', to: [cx, 75, cz], speed: 80, flaps: 1 / 3 }, { kind: 'approach', end: '27' }, ...R.circuitRoute('27').legs.slice(-2)], loop: null });
  let pGA = 0, pTD = null;
  for (let t = 0; t < 150; t += 1 / 60) {
    pap.lastOverride = pl.time;   // the player has just been hand-flying
    tr.update(1 / 60); link.update(1 / 60);
    for (const ev of pap.events.splice(0)) { if (ev.type === 'goaround') pGA++; if (args.dbg && ev.type !== 'waypoint') console.log(`  P t=${t.toFixed(1)} ${JSON.stringify(ev)} ${pl.pos.x.toFixed(0)},${pl.agl.toFixed(0)},${pl.pos.z.toFixed(0)} | AI ${ai.pos.x.toFixed(0)},${ai.agl.toFixed(0)} ${JSON.stringify(atc.sequence('27'))}`); }
    for (const ev of pl.events.splice(0)) if (ev.type === 'touchdown' && !pTD) pTD = ev;
  }
  const cut = evs.filter((e) => e.type === 'cut_in_final' && e.actor === 'player');
  const vga = instr.find((e) => e.to === link.idOf(A) && e.cmd.type === 'goAround');
  check('flight cut-in: cut_in_final scored for the player (victim = the AI)', cut.length === 1 && cut[0].victim === link.idOf(A), cut.map((e) => `gap ${e.data.gap}@${e.t.toFixed(0)}`).join() || evs.map((e) => e.type).join());
  check('flight cut-in: the victim is sent round (cause = player), the player is not', vga?.cmd.cause === 'player' && pGA === 0, `victim GA ${vga?.cmd.reason}/${vga?.cmd.cause}; player AP go-arounds ${pGA}; player GA cmds ${instr.filter((e) => e.to === 'player' && e.cmd.type === 'goAround').length}`);
  check('flight cut-in: the player lands on the runway', pTD?.surface === 'runway' && !pl.crashed, JSON.stringify(pTD));
}

// Player-facing flows through the real flight core: spawn rivals + skip to runway, DEMAND TAKEOFF, Rubber smash.
async function gameplay() {
  const { Aircraft, Autopilot, Traffic, R, linkTraffic } = await flightLib();
  const env = { groundHeightAt: () => 0, surfaceAt: (x, z) => Gm.surfaceAt([x, z]), colliders: [] };
  const world = (aiProtection) => {
    const tr = new Traffic(env, { aiProtection });
    const atc = createATC({ wind: { from: 270, kt: 8 }, detectCollisions: false });
    const link = linkTraffic(atc, tr);
    const W = { tr, atc, link, evs: [], instr: [], t: 0 };
    atc.on('event', (e) => W.evs.push(e)); atc.on('instruction', (e) => W.instr.push(e));
    tr.onContact = (ev) => atc.report('collision', link.idOf(ev.a.player ? ev.a : ev.b), { victim: link.idOf(ev.a.player ? ev.b : ev.a) });
    W.add = (kind, o = {}, player = false) => {
      const ac = new Aircraft({ dims: { gearHeight: 1.2 } });
      const plan = R.aiSpawn(kind, '27', { ...o, claimStand: () => tr.claimStand(ac) });
      ac.place(plan.place, env);
      const ap = new Autopilot(ac);
      const e = tr.add({ aircraft: ac, ap, player, name: player ? 'player' : kind });
      ap.setRoute(player ? R.circuitRoute('27') : plan.route);
      return e;
    };
    W.run = (secs, each) => { for (let k = 0; k < secs * 60; k++) { W.t += 1 / 60; tr.update(1 / 60); link.update(1 / 60); if (each && each(W) === false) break; } };
    W.pEvents = () => W.evs.filter((e) => e.actor === 'player' && !INFRACTIONS[e.type]?.good);
    return W;
  };
  const { INFRACTIONS } = await import('../js/atc/index.js');

  // 1. play start: rivals seeded (final 3.6 km + one at the hold), player skipped to the runway — no wait, no crimes
  let W = world('rubber');
  const fin = W.add('final', { dist: 3600 }), hold = W.add('holding');
  const P = W.add('circuits', {}, true);
  W.link.skipToRunway(P);
  let rollAt = null, finalCone = null;
  let holdQ = false;
  W.run(90, (w) => {
    if (w.t > 5 && w.t < 60 && w.atc.departureQueue().includes(w.link.idOf(hold))) holdQ = true;
    if (rollAt == null && P.ap.sub === 'roll' && P.ac.speed > 3) rollAt = w.t;
    if (finalCone == null && fin.ap.leg?.kind === 'approach' && Math.abs(R.toRunway(R.runwayEnd('27'), fin.ac.pos.x, fin.ac.pos.z).l) < 60) finalCone = w.t;
  });
  check('spawn: player lined up rolls within 10 s (no dead air)', rollAt != null && rollAt < 10, `roll at ${rollAt?.toFixed(1)} s`);
  check('spawn: a rival is on final and one at the hold inside 60 s', finalCone != null && finalCone < 60 && holdQ, `final at ${finalCone?.toFixed(0)} s, hold rival queued ${holdQ}`);
  check('spawn: no crimes for the player from the spawn itself', W.pEvents().length === 0, W.pEvents().map((e) => e.type).join());

  // 2. DEMAND TAKEOFF from a stand with a rival at the hold and one on final: player goes, ATC calls the crimes, AI stays safe
  W = world('rubber');
  const f2 = W.add('final', { dist: 2400 }), h2 = W.add('holding');
  const P2 = W.add('depart', { stand: 'S4', wait: 999 }, true);
  P2.ap.setRoute(R.circuitRoute('27')); P2.ap.setRoute({ ...P2.ap.route, legs: [{ kind: 'park', seconds: 999 }, ...P2.ap.route.legs] });
  W.link.placed(P2, 1);
  W.run(4);
  const end = W.link.demandTakeoff(P2);
  let airAt = null, minSep = 1e9;
  W.run(150, (w) => {
    if (airAt == null && !P2.ac.onGround && P2.ac.agl > 20) airAt = w.t;
    if (args.dbg && Math.round(w.t * 60) % 300 === 0) console.log(`  D t=${w.t.toFixed(0)} ${P2.ap.phase}/${P2.ap.sub} ${P2.ac.pos.x.toFixed(0)},${P2.ac.pos.z.toFixed(0)} ${(P2.ac.speed).toFixed(1)} yield=${P2.ap.yieldTo} thr=${P2.ac.ctl.throttle.toFixed(2)} brk=${P2.ac.ctl.brake.toFixed(2)}`);
    for (const o of [f2, h2]) minSep = Math.min(minSep, Math.hypot(o.ac.pos.x - P2.ac.pos.x, o.ac.pos.y - P2.ac.pos.y, o.ac.pos.z - P2.ac.pos.z));
  });
  const crimes = W.pEvents().map((e) => e.type);
  const crashes = [f2, h2, P2].filter((e) => e.ac.crashed).length;
  check('demand takeoff: taxis straight to a runway and gets airborne', !!end && airAt != null && airAt < 150, `end ${end}, airborne at ${airAt?.toFixed(0)} s`);
  check('demand takeoff: ATC calls it (queue jump / unauthorised takeoff / incursion), no exemption', crimes.some((t) => /queue_jump|unauth_takeoff|runway_incursion|runway_steal/.test(t)), crimes.join() || 'none');
  check('demand takeoff: the AI react safely (no crash, nobody within 30 m)', !crashes && minSep > 30, `crashes ${crashes}, min sep ${minSep.toFixed(0)} m; AI cmds ${W.instr.filter((e) => e.to !== 'player' && /cancelTakeoff|goAround/.test(e.cmd.type)).map((e) => e.cmd.type).join() || '-'}`);

  // 3. Rubber smash: nose-dive into the grass bounces (no crash, no "gear collapsed"), pays no landing bonus
  W = world('rubber');
  const P3 = W.add('circuits', {}, true);
  P3.ac.place({ x: 300, z: 200, alt: 60, heading: 270, speed: 100 * 0.5144, throttle: 0.6 }, env);
  P3.ap.replan();
  P3.ac.impactHandler = (await import('../js/flight/traffic.js')).aiImpactHandler('rubber');
  let crash = null, bounces = 0;
  W.run(25, (w) => { P3.manual.elevator = w.t < 6 ? -1 : null; for (const ev of P3.ac.events.splice(0)) { if (ev.type === 'crash') crash = ev; if (ev.type === 'impact') bounces++; } });
  const landEv = W.pEvents().filter((e) => /grass_landing|taxiway_landing|apron_landing|unauth_landing|hard_landing/.test(e.type));
  check('rubber smash: bounces, never destroyed (no gear-collapse crash)', !crash && bounces > 0, `bounces ${bounces}, crash ${crash?.reason || '-'}`);
  check('rubber smash: no landing bonus/crime for a smash', landEv.length === 0, landEv.map((e) => e.type).join());

  // 4. AI protection: two AI collide mid-air — Rubber bounces both and they fly on; Realistic destroys them
  for (const mode of ['rubber', 'partial', null]) {
    W = world(mode);
    const a = W.add('circuits'), b = W.add('circuits');
    a.ac.place({ x: -300, z: 1500, alt: 300, heading: 90, speed: 85 * 0.5144, throttle: 0.6 }, env);
    b.ac.place({ x: 300, z: 1500, alt: 300, heading: 270, speed: 85 * 0.5144, throttle: 0.6 }, env);
    for (const e of [a, b]) { e.ap.noAvoid = true; e.ap.setRoute({ name: 'test', legs: [{ kind: 'fly', to: [e === a ? 3000 : -3000, 300, 1500], speed: 85 }, { kind: 'fly', to: [0, 300, 4000], speed: 85 }], loop: 0 }); }
    let hits = 0;
    W.run(40, () => { for (const e of [a, b]) for (const ev of e.ac.events.splice(0)) if (ev.type === 'impact') hits++; });
    if (mode) check(`AI protection ${mode}: mid-air contact bounces, both fly on`, hits > 0 && !a.ac.crashed && !b.ac.crashed && a.ac.agl > 100 && b.ac.agl > 100, `impacts ${hits}, agl ${a.ac.agl.toFixed(0)}/${b.ac.agl.toFixed(0)}`);
    else check('AI protection realistic (none): the same contact destroys them', a.ac.crashed && b.ac.crashed, `crashed ${a.ac.crashed}/${b.ac.crashed}`);
  }
}

// See-and-avoid between AI on fly legs: head-on, and a fast plane catching a slow one on the same track.
async function seeAvoid() {
  const { Aircraft, Autopilot, Traffic, linkTraffic } = await flightLib();
  const env = { groundHeightAt: () => 0, surfaceAt: (x, z) => Gm.surfaceAt([x, z]), colliders: [] };
  for (const [name, A, B] of [
    ['head-on', { x: -2500, z: 3000, heading: 90, kt: 85, to: [4000, 300, 3000] }, { x: 2500, z: 3000, heading: 270, kt: 85, to: [-4000, 300, 3000] }],
    ['catching up', { x: -1500, z: 3000, heading: 90, kt: 70, to: [6000, 300, 3000] }, { x: -2600, z: 3000, heading: 90, kt: 100, to: [6000, 300, 3000] }],
  ]) {
    const tr = new Traffic(env);
    const atc = createATC({ wind: { from: 270, kt: 8 }, detectCollisions: false });
    const link = linkTraffic(atc, tr);
    const evs = []; atc.on('event', (e) => evs.push(e));
    const mk = (o) => {
      const ac = new Aircraft({ dims: { gearHeight: 1.2 } });
      ac.place({ x: o.x, z: o.z, alt: 300, heading: o.heading, speed: o.kt * 0.5144, throttle: 0.6 }, env);
      const ap = new Autopilot(ac); const e = tr.add({ aircraft: ac, ap, name: name + o.kt });
      ap.setRoute({ name: 'transit', legs: [{ kind: 'fly', to: o.to, speed: o.kt }, { kind: 'fly', to: [o.to[0] * 2, 300, o.to[2] + 3000], speed: o.kt }], loop: 0 });
      return e;
    };
    const a = mk(A), b = mk(B);
    let minH = 1e9, atMin = 0, hits = 0;
    for (let t = 0; t < 120; t += 1 / 60) {
      tr.update(1 / 60); link.update(1 / 60);
      const h = Math.hypot(a.ac.pos.x - b.ac.pos.x, a.ac.pos.z - b.ac.pos.z), v = Math.abs(a.ac.pos.y - b.ac.pos.y);
      if (h < 150 && v < 60) hits++;
      if (h < minH) { minH = h; atMin = v; }
    }
    const sl = evs.filter((e) => e.type === 'separation_loss' || e.type === 'near_miss' || e.type === 'formation');
    check(`see-and-avoid ${name}: no separation loss between AI on fly legs`, !sl.length && !hits && !a.ac.crashed && !b.ac.crashed, `closest ${minH.toFixed(0)} m horizontally with ${atMin.toFixed(0)} m vertical; ${sl.map((e) => e.type).join() || 'no events'}`);
  }
}

async function flightSoak() {
  const mins = +(args.minutes || 30);
  if (XF) await XF.useNatively();
  const E = (e) => (XF ? XF.N(e) : e);
  const runs = XF ? [
    { label: `${AIRPORT} attract 4 + 2 circuits, ${E('27')} active`, max: 4, circuits: 2, seed: 23, tgMin: 6 },
    { label: `${AIRPORT} attract 4 + 2 circuits, ${E('09')} active`, max: 4, circuits: 2, seed: 23, wind: { from: 90, kt: 8 }, tgMin: 6 },
    { label: `${AIRPORT} attract 6`, max: 6, seed: 5 },
    { label: `${AIRPORT} runway change`, max: 5, seed: 31, windAt: [[500, 90, 12], [1150, 270, 12]] },
    { label: `${AIRPORT} mixed types`, max: 5, circuits: 1, seed: +(args.seed || 53), types: ['c172', 'tiger', 'bathtub'], gaPer15: 2.5 },
  ] : [
    { label: 'attract 5', max: 5, seed: 11 },
    { label: 'attract 4 + 2 circuits', max: 4, circuits: 2, seed: 23 },
    { label: 'attract 6', max: 6, seed: 5 },
    { label: 'runway change', max: 5, seed: 31, windAt: [[500, 90, 12], [1150, 270, 12]] },
    { label: 'mischief high', max: 5, seed: 41, mischief: 'high' },
    // slow types cost runway capacity: the C172-only control of this seed makes 2 go-arounds, mixed makes 2-5 (seeds 53/61/77/89)
    { label: 'mixed types', max: 5, circuits: 1, seed: +(args.seed || 53), types: ['c172', 'tiger', 'bathtub'], gaPer15: 2.5 },
    ...(args.control ? [{ label: 'control c172', max: 5, circuits: 1, seed: +(args.seed || 53), types: ['c172', 'c172', 'c172'] }] : []),
    // JETCORE: jumbo / herc / f35 among the light traffic (3 in 11 spawns: far more than the game's ~7 %)
    // heavies cost runway capacity (a jumbo needs 95 s + 40 s wake behind it, fast jets catch light planes on final): up to 4 GA/15 min
    { label: 'jets among light traffic', max: 5, circuits: 1, seed: +(args.seed || 53), types: ['c172', 'c172', 'c172', 'c172', 'c172', 'c172', 'tiger', 'bathtub', 'herc', 'f35', 'jumbo'], oneJet: true, gaPer15: 4 },
    { label: 'herc + f35 among light traffic', max: 5, circuits: 1, seed: +(args.seed || 61), types: ['c172', 'c172', 'c172', 'tiger', 'herc', 'f35'], oneJet: true, gaPer15: 4 },
  ];
  const MILD = ['taxi_speeding', 'low_pass'];
  for (const r of runs) {
    if (args.run && !r.label.includes(args.run)) continue;
    const W = await flightWorld({ ...r, minutes: mins, seed: r.seed + 1000 * +(args.seedOffset || 0) });
    W.run(); W.done();
    const all = W.aiBad(), mild = r.mischief ? all.filter((e) => MILD.includes(e.type)) : [];
    const bad = all.filter((e) => !mild.includes(e));
    const ga = (W.atc.counts.goArounds || 0) + W.stats.apGA - (W.ap['low pass'] || 0);
    const per15 = ga / (mins / 15);
    console.log(`  [${r.label}] ${mins} min: ${W.summary()}`);
    for (const e of bad.slice(0, 6)) console.log(`   ${e.t.toFixed(0)}s ${e.type} ${e.actor}>${e.victim ?? ''} at ${e.at} ${JSON.stringify(e.data)}`);
    const tag = `flight soak [${r.label}]`;
    if (r.mischief) check(`${tag}: rival royals misbehave, mildly (taxi speeding / low pass only)`, mild.length > 0, Object.entries(mild.reduce((m, e) => ((m[e.type] = (m[e.type] || 0) + 1), m), {})).map(([k, v]) => `${k} ${v}`).join(', ') || 'none');
    check(`${tag}: zero ${r.mischief ? 'other ' : ''}AI infractions/separation losses in ${mins} min`, bad.length === 0, bad.slice(0, 4).map((e) => `${e.type}:${e.actor}@${e.t.toFixed(0)}`).join(', ') || W.summary());
    check(`${tag}: <= ${r.gaPer15 ?? 1} go-around per 15 min`, per15 <= (r.gaPer15 ?? 1), `${ga} go-arounds (${per15.toFixed(2)}/15 min)`);
    // starvation = anyone held at the runway > 5 min, an arrival > 10 min from spawn to touchdown, or a plane parked
    // on a taxiway; throughput floor = one movement every 2 min with both arrivals and departures served (every 2.5 min
    // with mischief: a low pass costs that arrival a whole circuit)
    const moves = W.stats.arrivals + W.stats.departures + W.stats.tgs;
    check(`${tag}: steady flow (arrivals and departures, nobody stuck or starved)`, moves >= mins * (r.mischief ? 0.4 : 0.5) && W.stats.arrivals >= mins * 0.15 && W.stats.departures >= mins * 0.2 && !W.stats.stuck && W.stats.holdWaitMax < 300 && W.stats.patternMax < 600, `moves ${moves} (arr ${W.stats.arrivals} dep ${W.stats.departures} t&g ${W.stats.tgs}) stuck ${W.stats.stuck} holdMax ${W.stats.holdWaitMax.toFixed(0)}s patternMax ${W.stats.patternMax.toFixed(0)}s`);
    check(`${tag}: no crashes`, W.stats.crashes === 0, `crashes=${W.stats.crashes}`);
    if (r.tgMin) check(`${tag}: full circuits flown on ${W.atc.activeRunway().end} (>= ${r.tgMin} touch-and-goes)`, W.stats.tgs >= r.tgMin, `t&g ${W.stats.tgs}`);
    if (r.windAt) check(`${tag}: active runway switched ${r.windAt.length}x mid-session, every landing on the active end`, W.runwayChanges.length === r.windAt.length && !W.stats.wrongEnd, `${W.runwayChanges.map((c) => `${c.from}->${c.to}@${c.t.toFixed(0)}`).join(' ')} wrong-end landings ${W.stats.wrongEnd || 0}`);
    check(`${tag}: terrain/castle clearance >= 100 m away from the field (except approach/climb-out)`, W.stats.minClear >= 100, `min ${W.stats.minClear.toFixed(0)} m (${W.stats.minClearAt})${FL.terrain ? '' : ' FLAT GROUND'}`);
  }
}

// ?start=free as the game does it (main.js placePlayer + attract.seedRivals): 4 mixed-type attract AI, the player lined up
// on 27 flying circuits, a rival on a 3.6 km final and one at the hold. The player must land on the first circuit without
// being sent round. Found by test-flight 'override': a departure lined up behind a slow lander deadlocked with the
// arrival on the intersection queue, and slow types roll past the first exit.
async function playStart() {
  const { Aircraft, Autopilot, Traffic, R, linkTraffic } = await flightLib();
  const N = +(args.starts || 16), TYPES = ['c172', 'c172', 'tiger', 'bathtub'];
  const res = [];
  const realRandom = Math.random;
  for (let seed = +(args.pseed || 1); seed <= (args.pseed ? +args.pseed : N); seed++) {
    const rnd = seeded(seed); Math.random = rnd;
    const env = { groundHeightAt: () => 0, surfaceAt: (x, z) => Gm.surfaceAt([x, z]), colliders: [] };
    const tr = new Traffic(env, {});
    const atc = createATC({ wind: { from: 270, kt: 8 }, detectCollisions: false });
    const link = linkTraffic(atc, tr, { rnd });
    if (args.dbg) atc.on('instruction', (e) => { if (args.dbg === true || args.dbg.split(',').includes(e.cmd.type)) console.log(`  t=${(e.t - 5).toFixed(1)} ${e.to} ${JSON.stringify(e.cmd).slice(0, 140)} ${JSON.stringify(atc.strip(e.to)).slice(0, 160)}`); });
    const ai = [];
    const spawn = (kind, o = {}) => {
      const type = TYPES[Math.floor(rnd() * TYPES.length)], ac = new Aircraft({ type });
      const plan = R.aiSpawn(kind, atc.activeRunway().end, { ...o, rnd, type, claimStand: () => tr.claimStand(ac) });
      if (!plan) return null;
      ac.place(plan.place, env);
      if (plan.stand) tr.standOwner.set(plan.stand, ac);
      const e = tr.add({ aircraft: ac, ap: new Autopilot(ac), name: `${kind}-${type}` });
      e.ap.setRoute(plan.route); ai.push(e); return e;
    };
    const despawn = (e) => { atc.remove(link.idOf(e)); tr.remove(e); ai.splice(ai.indexOf(e), 1); };
    ['downwind', 'final', 'parked', 'parked'].forEach((k, i) => spawn(k, { wait: i === 2 ? 3 : 35 }));
    let t = 0, respawnT = 0;
    const step = () => {
      tr.update(1 / 60); link.update(1 / 60); t += 1 / 60;
      for (const e of [...ai]) if (e.ap.done && e.ap.phase === 'GONE') despawn(e);
      if (ai.length < 4 && (respawnT -= 1 / 60) <= 0) { respawnT = 12 + rnd() * 15; spawn(rnd() < 0.55 ? 'arrive' : 'depart', { wait: 2 }); }
    };
    while (t < 5) step();
    const e27 = R.runwayEnd('27'), [px, pz] = R.fromRunway(e27, 12, 0);
    for (const a of [...ai]) if (a.ac.onGround && Math.hypot(a.ac.pos.x - px, a.ac.pos.z - pz) < 160) despawn(a);
    for (const a of [...ai]) if (a.ap.leg?.kind === 'takeoff' && a.ap.sub !== 'climb' && a.ap.sub !== 'taxi') despawn(a);
    const pac = new Aircraft({ type: 'c172' });
    pac.place({ x: px, z: pz, heading: e27.hdg }, env);
    const P = tr.add({ aircraft: pac, ap: new Autopilot(pac), player: true, name: 'player' });
    P.ap.setRoute(R.circuitRoute('27', { type: 'c172' }));
    link.placed(P, 8);
    if (!ai.some((e) => e.ap.leg?.kind === 'approach' && !e.ac.onGround)) spawn('final', { dist: 3600 });
    if (!ai.some((e) => e.ac.onGround && /HOLD|LINE/.test(e.ap.phase))) spawn('holding');
    const ga = [];
    atc.on('instruction', (ev) => { if (ev.to === link.idOf(P) && ev.cmd.type === 'goAround') ga.push(`${ev.cmd.reason}@${(t - 5).toFixed(0)}`); });
    const t0 = t;
    while (t - t0 < 470 && !pac.lastTouchdown) step();
    res.push({ seed, td: pac.lastTouchdown ? Math.round(t - t0) : null, ga });
  }
  Math.random = realRandom;
  const bad = res.filter((r) => r.td == null || r.ga.length);
  check(`play start: the player lands on the first circuit without a go-around (${N} starts)`, !bad.length, bad.length ? bad.map((r) => `seed ${r.seed}: ${r.ga.join(',') || 'no touchdown'}`).join('; ') : `touchdown ${Math.min(...res.map((r) => r.td))}-${Math.max(...res.map((r) => r.td))} s`);
}

// JETCORE (integration: jumbo-hard-portrait "field: LAND" bumped into an AI): the player's jet, lined up on the active
// end amid attract-style light traffic under real ATC, presses LAND in the climb-out (and LAND NOW when offered), as the
// loop suite's field branch does. Realistic (no impact handler): it must land and stop without touching anyone.
async function jetLand() {
  const { Aircraft, Autopilot, Traffic, R, linkTraffic } = await flightLib();
  const { planLandAhead, armLandNow } = await import('../js/assist/landahead.js');
  const layout = await import('../js/world/layout.js');
  const N = +(args.starts || 6), TYPES = ['c172', 'c172', 'tiger', 'bathtub'], res = [];
  const realRandom = Math.random;
  for (const jet of (typeof args.jets === 'string' ? args.jets.split(',') : ['jumbo', 'herc', 'f35'])) for (let seed = +(args.seed0 || 1); seed < +(args.seed0 || 1) + N; seed++) {
    const rnd = seeded(seed * 7 + jet.length); Math.random = rnd;
    const env = { groundHeightAt: () => 0, surfaceAt: (x, z) => Gm.surfaceAt([x, z]), colliders: [] };
    const tr = new Traffic(env, {}), atc = createATC({ wind: { from: 270, kt: 8 }, detectCollisions: false }), link = linkTraffic(atc, tr, { rnd });
    if (args.dbgcancel) { atc._debug().S.dbg = true; atc.on('instruction', (ev) => { if (/cancelTakeoff|clearedTakeoff|lineUpWait/.test(ev.cmd.type)) { const { D } = atc._debug(); console.log(`  I ${jet}#${seed} t=${t.toFixed(0)} ${ev.to} ${ev.cmd.type} ${ev.cmd.reason || ''} why=${JSON.stringify(atc._debug().S.why)} ` + Object.values(D).filter((d) => d.g && d.occ.length).map((d) => `${d.s.id}@${d.p2.map(Math.round)} gs${d.gs.toFixed(1)} hdg${Math.round(d.heading)} paved ${d.paved?.id}`).join('; ')); } }); }
    const ai = [];
    const spawn = (kind, o = {}) => {
      const type = TYPES[Math.floor(rnd() * TYPES.length)], ac = new Aircraft({ type });
      const plan = R.aiSpawn(kind, atc.activeRunway().end, { ...o, rnd, type, claimStand: () => tr.claimStand(ac) });
      if (!plan) return null;
      ac.place(plan.place, env); if (plan.stand) tr.standOwner.set(plan.stand, ac);
      const e = tr.add({ aircraft: ac, ap: new Autopilot(ac), name: `${kind}-${type}` }); e.ap.setRoute(plan.route); ai.push(e); return e;
    };
    ['downwind', 'final', 'parked', 'parked'].forEach((k, i) => spawn(k, { wait: i === 2 ? 3 : 35 }));
    let t = 0, respawnT = 0;
    const step = () => {
      tr.update(1 / 60); link.update(1 / 60); t += 1 / 60;
      for (const e of [...ai]) if (e.ap.done && e.ap.phase === 'GONE') { atc.remove(link.idOf(e)); tr.remove(e); ai.splice(ai.indexOf(e), 1); }
      if (ai.length < 4 && (respawnT -= 1 / 60) <= 0) { respawnT = 12 + rnd() * 15; spawn(rnd() < 0.55 ? 'arrive' : 'depart', { wait: 2 }); }
    };
    while (t < 5) step();
    const end = atc.activeRunway().end, e0 = R.runwayEnd(end), [px, pz] = R.fromRunway(e0, 12, 0);
    for (const a of [...ai]) if (a.ac.onGround && Math.hypot(a.ac.pos.x - px, a.ac.pos.z - pz) < 160) { atc.remove(link.idOf(a)); tr.remove(a); ai.splice(ai.indexOf(a), 1); }
    const pac = new Aircraft({ type: jet }), P = tr.add({ aircraft: pac, ap: new Autopilot(pac), player: true, name: 'player' });
    pac.place({ x: px, z: pz, heading: e0.hdg }, env); P.ap.setRoute(R.circuitRoute(end, { type: jet })); link.placed(P, 8);
    const hits = [], t0 = t;
    const watch = () => { for (const ev of pac.events.splice(0)) if (ev.type === 'collision' || ev.type === 'crash' || ev.type === 'impact') hits.push(`${ev.type}${ev.reason ? ' ' + ev.reason : ''} @${(t - t0).toFixed(0)}s ${P.ap.phase}/${P.ap.sub} ${pac.pos.x.toFixed(0)},${pac.pos.z.toFixed(0)}`); };
    while (t - t0 < 240 && !(!pac.onGround && pac.agl > 80)) { step(); watch(); }
    let plan = null;
    const tryPlan = (now) => { if (now) armLandNow(); return planLandAhead({ pos: pac.pos, vel: pac.vel, heading: pac.heading, altitude: pac.alt, onGround: pac.onGround, world: env, layout, type: jet }); };
    for (let k = 0; k < 240 && !pac.crashed; k++) { plan = tryPlan(); if (!plan.fail) break; for (let j = 0; j < 60; j++) { step(); watch(); } }
    if (plan && !plan.fail) { P.ap.landAt(plan); if (plan.pattern !== 'straight') { const q = tryPlan(true); if (!q.fail) { P.ap.landAt(q); plan = q; } } }
    const t1 = t;
    while (t - t1 < 700 && !pac.crashed && !(P.ap.done && pac.onGround && pac.speed < 0.5)) { step(); watch(); }
    // then DEMAND TAKEOFF from where it stopped with a rival at the hold (who ATC lines up): never touch it, get airborne
    let up = null, demEnd = null, phT = null;
    if (!hits.length && !pac.crashed && P.ap.done) {
      P.ap.taxiIn({ stand: 'S4' });   // Hard: to the terminal first (the loop case)
      const tq = t; while (t - tq < 400 && !pac.crashed && !(P.ap.leg?.kind === 'park' && pac.speed < 0.3)) { step(); watch(); }
      spawn('holding');
      demEnd = link.demandTakeoff(P);
      const t2 = t;
      const ph = {};
      while (t - t2 < 420 && !pac.crashed && !(up = !pac.onGround && pac.agl > 30 ? t - t2 : null)) {
        step(); watch();
        // POLISH4: the DEMAND roll and lift-off pass nobody on (or within 30 m of) the runway within half our span + 5 m below 10 m up (it used to clear a
        // Tiger lined up at the far end by 10 m at 4 m up; a rival at the far hold is ~47 m off)
        if (pac.gs > 20 && pac.agl < 10 && !hits.length) for (const o of tr.list) if (o.ac !== pac && o.ac.onGround && Math.abs(o.ac.pos.z - pac.pos.z) < 30) { const dd = Math.hypot(o.ac.pos.x - pac.pos.x, o.ac.pos.z - pac.pos.z); if (dd < pac.dims.span / 2 + 5) { hits.push(`passed ${o.name} ${dd.toFixed(0)} m off at ${pac.agl.toFixed(0)} m up`); break; } }
        const pk = P.ap.phase === 'TAXI' ? (pac.speed < 1 ? 'TAXI stopped' : pac.speed < 5 ? 'TAXI slow' : 'TAXI') : P.ap.phase; ph[pk] = (ph[pk] || 0) + 1 / 60; if (P.ap.phase === 'TAXI') ph.dist = (ph.dist || 0) + pac.speed / 60; phT = ph; if (args.dbgstop && P.ap.phase === 'TAXI' && pac.speed < 1 && Math.round((t - t2) * 60) % 120 === 0) console.log(`  STOP t=${(t - t2).toFixed(0)} ${pac.pos.x.toFixed(0)},${pac.pos.z.toFixed(0)} hdg ${pac.heading.toFixed(0)} sub ${P.ap.sub} cmds ${JSON.stringify(atc.instructionsFor(link.idOf(P)))} lbl ${P.ap._holdLbl} wa ${P.ap.waitAhead?.toFixed(1)} hp ${P.ap._holdingPos?.()}`);
        if (args.dbgjet && Math.round((t - t2) * 60) % 1800 === 0) console.log(`  JL ${jet}#${seed} t=${(t - t2).toFixed(0)} P ${P.ap.phase} end ${P.ap.cur?.e?.id} cmds ${atc.instructionsFor(link.idOf(P)).map((c) => c.type)} ${whyHeld(atc).replace(/\n/g, " ")} ${pac.pos.x.toFixed(0)},${pac.pos.z.toFixed(0)} | ` + tr.list.filter((o) => o !== P && o.ac.onGround && R.onRunway(o.ac.pos.x, o.ac.pos.z, 0)).map((o) => `${o.name} ${o.ap?.phase} ${o.ac.pos.x.toFixed(0)},${o.ac.pos.z.toFixed(0)} ${JSON.stringify(atc.strip(link.idOf(o)))?.slice(0, 120)}`).join(' ; '));
      }
    }
    res.push({ jet, seed, ok: !hits.length && !pac.crashed && up != null, d: `${up != null ? 'demand→air ' + up.toFixed(0) + ' s ' : 'DEMAND TAKEOFF not airborne (' + P.ap.phase + ') '}` + `${jet}#${seed} ${plan?.label || plan?.fail}/${plan?.pattern} ${args.dbgjet && phT ? `[${demEnd}: ` + Object.entries(phT).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', ') + '] ' : ''}${hits.join('; ') || (P.ap.done && pac.onGround ? 'stopped ' + (t - t1).toFixed(0) + ' s' : 'not stopped ' + P.ap.phase)}` });
  }
  Math.random = realRandom;
  if (args.dbgjet) for (const r of res) console.log('  JL', r.ok ? 'ok  ' : 'FAIL', r.d);
  const bad = res.filter((r) => !r.ok);
  check(`jet LAND in the climb-out amid light traffic (${res.length} starts, Realistic): lands and stops without touching anyone, then DEMAND TAKEOFF past a rival at the hold`, !bad.length, bad.length ? bad.map((r) => r.d).join(' | ') : res.map((r) => r.d.split(' ').slice(0, 2).join(' ')).join(', '));
}

// FLIGHTFIX7: LAND straight out of the farm's magic clouds (~440 m AGL, 3.3 km out) after a sortie at another airport.
// The map swap re-places the plane (ac.time restarts at 0): the AP's terrain floor, stamped at the old airport's later
// time, was never re-read, so the farm LAND held the old hills + 35 m (149 m) and went round "too high" every lap.
// The old world here is a 115 m plateau; the swap mutates the same env object, as main.js adoptWorld does.
async function farmLand() {
  const { Aircraft, Autopilot, Traffic, R } = await flightLib();
  const { planLandAhead, armLandNow, setLandAircraft } = await import('../js/assist/landahead.js');
  if (typeof args['falsify-ap'] === 'string') { const { FALSIFY } = await import('../js/flight/autopilot.js'); for (const k of args['falsify-ap'].split(',')) FALSIFY[k] = true; }
  const L = await import('../js/world/layout.js'), { KINGDOM } = await import('../data/airports/kingdom.js');
  for (const d of Object.values(KINGDOM)) L.registerAirport(d);
  const out = [];
  try {
    const { AIRCRAFT } = await import('../data/aircraft.js');
    for (const type of ['c172', 'tiger', 'bathtub', 'cub', 'pitts', 'throne', 'spitfire'].filter((k) => k === 'c172' || AIRCRAFT[k]?.flight)) {
      L.setAirport('royal'); setLandAircraft(type);
      const env = { groundHeightAt: (x, z) => (Math.hypot(x, z) > 1500 ? 115 : 0), surfaceAt: (x, z) => (R.onRunway(x, z, 0) ? 'runway' : 'grass'), colliders: [] };
      const tr = new Traffic(env, {}), ac = new Aircraft({ type }), ap = new Autopilot(ac);
      tr.add({ aircraft: ac, ap, player: true, name: 'P' });
      ac.place({ x: 3000, z: 0, alt: 300, heading: 0, speed: 45, throttle: 0.6 }, env);
      ap.setRoute({ name: 'sortie', legs: [[3000, -3000], [-3000, -3000], [-3000, 3000], [3000, 3000]].map(([x, z]) => ({ kind: 'fly', to: [x, 420, z], speed: 85, flaps: 0, label: 'SORTIE' })), loop: 0 });
      for (let t = 0; t < 900; t += 1 / 60) tr.update(1 / 60);   // a long sortie: the old floor's stamp outlives the farm approach
      L.setAirport('farm'); ap.airportChanged?.();
      env.groundHeightAt = () => 0;
      const e = R.runwayEnd('25'), x = e.thr[0] - e.u[0] * 5300, z = e.thr[1] - e.u[1] * 5300;
      ac.place({ x, z, alt: 400, heading: e.hdg, speed: 41, throttle: 0.6 }, env);
      ap.landing = null; ap.setRoute(R.arrivalRoute('25', { type, stand: 'auto', parkSeconds: 30, from: [x, z] }));
      let t = 0, tapped = null, td = null, ga = 0, bad = null, plan = null, top = 0; const gaWhy = [];
      for (; t < 900 && td == null && !bad; t += 1 / 60) {
        tr.update(1 / 60);
        for (const ev of ap.events.splice(0)) if (ev.type === 'goaround') { ga++; gaWhy.push(`${ev.reason} ${(t - tapped).toFixed(0)}s ${ac.agl.toFixed(0)}m ${Math.round(R.toRunway(e, ac.pos.x, ac.pos.z).s)}`); }
        for (const ev of ac.events.splice(0)) { if (ev.type === 'touchdown' && tapped != null) td = t - tapped; if (ev.type === 'crash') bad = ev.reason; }
        if (tapped == null && Math.hypot(ac.pos.x - e.thr[0], ac.pos.z - e.thr[1]) < 3400) {
          armLandNow(); plan = planLandAhead({ pos: ac.pos, vel: ac.vel, heading: ac.heading, altitude: ac.alt, onGround: false, world: env, layout: L });
          if (plan.fail) { bad = 'LAND ' + plan.fail; break; }
          ap.landAt(plan); tapped = t; top = ac.agl;
        }
      }
      out.push({ ok: !bad && td != null && td < 300 && !ga && ac.surface === 'runway', d: `${type} LAND ${plan?.label}/${plan?.pattern} from ${top.toFixed(0)} m: ${bad || (td != null ? `down ${td.toFixed(0)} s on ${ac.surface}` : 'no touchdown')}, ${ga} go-around(s)${gaWhy.length ? ' (' + gaWhy.join(', ') + ')' : ''}` });
    }
  } finally { L.setAirport('royal'); setLandAircraft(null); }
  check('FLIGHTFIX7 farm LAND straight out of the clouds after a sortie elsewhere (stale terrain floor): every light type down on the strip < 300 s, no go-around', out.every((o) => o.ok), out.map((o) => o.d).join('; '));
}

// FLIGHTFIX7 (loop jumbo-hard "mid-air collision with K-TUPP"): the player's LAND onto the reciprocal of the active
// runway (09 while ATC lands and departs 27: the wrong_way crime) with AI landing / lined up / departing 27 head-on.
// Nobody may touch: the AI yield to the committed LAND, the player's AP avoids what is coming the other way.
async function headOn() {
  const { planLandAhead, setLandAircraft } = await import('../js/assist/landahead.js');
  const layout = await import('../js/world/layout.js');
  const { Aircraft, Autopilot } = await flightLib();
  if (typeof args['falsify-ap'] === 'string') { const { FALSIFY } = await import('../js/flight/autopilot.js'); for (const k of args['falsify-ap'].split(',')) FALSIFY[k] = true; }
  const rows = [];
  const jets = typeof args.jets === 'string' ? args.jets.split(',') : ['jumbo', 'herc', 'f35'];
  for (const jet of jets) for (const [what, pd, ad] of [['final', 4500, 2600], ['final', 6000, 3200], ['final', 3500, 1800], ['final', 8000, 4000], ['depart', 5000, 0], ['depart', 3500, 0], ['holding', 4200, 0], ['holding', 6500, 0]]) {
    setLandAircraft(jet);
    const W = await seqWorld(7);
    const ai = W.spawn(what, what === 'final' ? { dist: ad, type: 'c172' } : { type: 'c172', wait: 1 });
    const e9 = R0().runwayEnd('09'), [px, pz] = R0().fromRunway(e9, -pd, 0);
    const ac = new Aircraft({ type: jet });
    ac.place({ x: px, z: pz, alt: Math.min(pd * 0.07 + 20, 450), heading: 90, speed: (ac.P.jet ? ac.P.vapp * 1.25 : 80 * 0.5144), throttle: 0.5 }, W.env);
    const P = W.tr.add({ aircraft: ac, ap: new Autopilot(ac), player: true, name: 'player' });
    P.ap.setRoute(R0().circuitRoute('27', { type: jet })); W.link.placed(P, 1);
    W.step(1);
    const plan = planLandAhead({ pos: ac.pos, vel: ac.vel, heading: ac.heading, altitude: ac.alt, onGround: false, world: W.env, layout, type: jet, prefer: '09' });
    if (plan.fail || plan.runway !== '09') { rows.push({ ok: false, d: `${jet} ${what} ${pd}: LAND picked ${plan.runway || plan.fail}` }); continue; }
    P.ap.landAt(plan);
    let minD = 1e9, hit = null, gaP = 0, gaA = 0;
    W.step(420, () => {
      for (const ev of ac.events.splice(0)) if (ev.type === 'collision' || ev.type === 'crash') hit ??= `${ev.type} ${ev.reason || ev.other || ''} @${W.t.toFixed(0)}`;
      for (const ev of P.ap.events.splice(0)) if (ev.type === 'goaround') gaP++;
      for (const ev of ai.ap.events.splice(0)) if (ev.type === 'goaround') gaA++;
      if (!ai.ac.crashed && !(ai.ac.onGround && ac.onGround)) minD = Math.min(minD, Math.hypot(ai.ac.pos.x - ac.pos.x, ai.ac.pos.y - ac.pos.y, ai.ac.pos.z - ac.pos.z));
      return !!hit || (P.ap.done && ac.onGround && ac.speed < 0.5);
    });
    const ok = !hit && minD > 90 + ac.dims.span / 2;
    rows.push({ ok, d: `${jet} vs ${what} (${pd}/${ad}): ${hit || `closest ${minD.toFixed(0)} m`}, player ${ac.onGround ? 'down' : P.ap.phase} GA ${gaP}, AI ${ai.ap.phase} GA ${gaA}` });
  }
  setLandAircraft(null);
  if (args.dbgjet) for (const r of rows) console.log('  HO', r.ok ? 'ok  ' : 'FAIL', r.d);
  const bad = rows.filter((r) => !r.ok);
  check(`LAND onto the reciprocal (09) with AI landing / waiting / departing 27 head-on (${rows.length}): no contact, nobody airborne within 90 m + half span`, !bad.length, (bad.length ? bad : rows).map((r) => r.d).join(' | '));
}

// FLIGHTFIX8 (loop jumbo-hard field LAND: "mid-air collision with K-PLUM"): the player DEMANDs a takeoff on 09 while an AI
// lands 27. ATC sends the AI round ('runway occupied' / 'traffic'), and its go-around climbed straight up the runway into the
// departing jet. Head-on traffic ahead on a go-around = break off to the circuit side, whatever the tower's reason.
async function headOnDep() {
  const { Aircraft, Autopilot } = await flightLib();
  if (typeof args['falsify-ap'] === 'string') { const { FALSIFY } = await import('../js/flight/autopilot.js'); for (const k of args['falsify-ap'].split(',')) FALSIFY[k] = true; }
  const rows = [];
  const types = typeof args.jets === 'string' ? args.jets.split(',') : ['jumbo', 'herc', 'f35', 'c172'];
  for (const type of types) for (const ad of [1200, 1800, 2500, 3200, 4000]) for (const ai_t of ['c172', 'tiger']) {
    const W = await seqWorld(7);
    const ai = W.spawn('final', { dist: ad, type: ai_t });
    const e9 = R0().runwayEnd('09'), [px, pz] = R0().fromRunway(e9, 12, 0);
    const ac = new Aircraft({ type });
    ac.place({ x: px, z: pz, heading: e9.hdg }, W.env);
    const P = W.tr.add({ aircraft: ac, ap: new Autopilot(ac), player: true, name: 'player' });
    P.ap.setRoute(R0().circuitRoute('27', { type })); W.link.placed(P, 1);
    W.step(0.5);
    const end = W.link.demandTakeoff(P);
    let minD = 1e9, hit = null, gaA = 0, why = '', climbed = false, minAfter = 1e9, afterAt = '';
    W.step(+(args.hdsecs || 240), () => {
      for (const ev of ac.events.splice(0)) if (ev.type === 'collision' || ev.type === 'crash') hit ??= `${ev.type} ${ev.reason || ev.other || ''} @${W.t.toFixed(0)}`;
      for (const ev of ai.ap.events.splice(0)) { if (ev.type === 'goaround') { gaA++; why ||= ev.reason || ''; } if (args.dbgev && gaA < 8) console.log(`   ev t${W.t.toFixed(1)} ${JSON.stringify(ev).slice(0, 120)} sub ${ai.ap.sub} leg ${ai.ap.leg?.kind} agl ${ai.ac.agl.toFixed(0)}`); }
      // the climb-out (to 200 m AGL) is the head-on; the circuits after it only have to stay contact-free
      const dd = Math.hypot(ai.ac.pos.x - ac.pos.x, ai.ac.pos.y - ac.pos.y, ai.ac.pos.z - ac.pos.z);
      if (!ai.ac.crashed && !(ai.ac.onGround && ac.onGround) && !(climbed ||= ac.agl > 200)) minD = Math.min(minD, dd);
      else if (climbed && !ai.ac.onGround && !ac.onGround && dd < minAfter) { minAfter = dd; afterAt = `t${W.t.toFixed(0)} ${P.ap.phase}/${ai.ap.phase} dy ${(ai.ac.pos.y - ac.pos.y).toFixed(0)}`; }
      if (args.dbghd && Math.round(W.t * 60) % 60 === 0) console.log(`   t${W.t.toFixed(0)} P ${ac.pos.x.toFixed(0)},${ac.pos.z.toFixed(0)},${ac.pos.y.toFixed(0)} ${ac.gs.toFixed(0)} | AI ${ai.ac.pos.x.toFixed(0)},${ai.ac.pos.z.toFixed(0)},${ai.ac.pos.y.toFixed(0)} ${ai.ap.phase} ${ai.ap._gaHead ? 'HEAD' : ''}`);
      return !!hit;
    });
    // POLISH1: then its circuit (the wrong-way end's, flown on the far side) never meets the AI's: >= 250 m once both are up
    const ok = !hit && minD > (ac.P.jet ? 90 : 50) + ac.dims.span / 2 && gaA <= 3 && minAfter >= 250;   // and no go-around loop back onto the same final
    rows.push({ ok, d: `${type} on ${end} vs ${ai_t} final ${ad}: ${hit || `closest ${minD.toFixed(0)} m`}, after ${minAfter.toFixed(0)} m ${afterAt}, AI ${ai.ap.phase} GA ${gaA}${why ? ` (${why})` : ''}` });
  }
  if (args.dbgjet) for (const r of rows) console.log('  HD', r.ok ? 'ok  ' : 'FAIL', r.d);
  const bad = rows.filter((r) => !r.ok);
  check(`DEMAND TAKEOFF on the reciprocal (09) with AI on final for 27 (${rows.length}): no contact in 240 s, nobody within 90 m (jets) / 50 m + half span on the climb-out, >= 250 m in the circuits after, AI ≤ 3 go-arounds`, !bad.length, (bad.length ? bad : rows.slice(0, 4)).map((r) => r.d).join(' | '));
}

// POLISH4 (loop jumbo-medium-landscape field LAND, 2026-11-29): an AI jumbo lining up on 27 and the player's jumbo on a
// wrong-way DEMAND (09) from the runway, where it had stopped. (1) ATC lined the AI up "behind a lander" that was the player
// taxiing down the runway, and the DEMAND rolled into it head-on: ATC only lines up behind a lander still in its rollout,
// and a DEMAND never starts its roll at a plane on or fouling the runway ahead (--falsify-atc=anyLander: the DEMAND waits
// for good; plus --falsify-ap=rollBlock: contact). (2) A take-off cancelled mid line-up holds where it is and finishes the
// line-up once cleared (--falsify-ap=luRetaxi: the old U-turn crawl). (3) A jumbo stopped 27 m off the centreline, its wing
// over the runway: a LAND jumbo takes the tower's go-around (--falsify-ap=wingFoul: refused, contact).
async function wrongWay() {
  const { Aircraft, Autopilot } = await flightLib();
  const { planLandAhead } = await import('../js/assist/landahead.js');
  const layout = await import('../js/world/layout.js');
  const hitOf = (...acs) => { for (const a of acs) for (const ev of a.events.splice(0)) if (ev.type === 'collision' || ev.type === 'crash') return `${ev.type} ${ev.reason || ev.other || ''}`; return null; };
  const rows = [];
  for (const [px, t0] of [[-400, 115], [-400, 140], [-600, 140], [-600, 160]]) {
    const W = await seqWorld(5);
    const ai = W.spawn('depart', { type: 'jumbo', wait: 1 });
    const ac = new Aircraft({ type: 'jumbo' });
    ac.place({ x: px, z: 0, heading: 270 }, W.env);
    const P = W.tr.add({ aircraft: ac, ap: new Autopilot(ac), player: true, name: 'player' });
    P.ap.setRoute({ name: 'park', legs: [{ kind: 'park', seconds: 1e9, label: 'PARKED' }], loop: null });
    W.step(t0);
    W.link.demandTakeoff(P);
    let hit = null, pUp = null, aUp = null, luBad = 0;
    // no line-up / take-off clearance for the AI while the King is on the runway pavement (taxiing down it, not a lander)
    W.atc.on('instruction', (ev) => { if (ev.to === W.link.idOf(ai) && /lineUpWait|clearedTakeoff/.test(ev.cmd.type) && W.atc._debug().D[W.link.idOf(P)]?.paved && ac.onGround) luBad++; });
    W.step(600, () => { hit ??= hitOf(ac, ai.ac); if (pUp == null && ac.agl > 30) pUp = W.t; if (aUp == null && ai.ac.agl > 30) aUp = W.t; return !!hit || (pUp != null && aUp != null); });
    rows.push({ ok: !hit && pUp != null && aUp != null && !luBad, d: `player from x=${px} at ${t0}s: ${luBad ? `AI cleared ${luBad}× with the King on the runway; ` : ''}${hit || `player up ${pUp?.toFixed(0) ?? 'never'} s, AI up ${aUp?.toFixed(0) ?? 'never'} s (AI ${ai.ap.phase}, player ${P.ap.phase})`}` });
  }
  const bad = rows.filter((r) => !r.ok);
  check(`wrong-way DEMAND (09) from the runway vs an AI jumbo departing 27 (${rows.length}): never cleared past the King on the runway, no contact, both airborne in 600 s`, !bad.length, (bad.length ? bad : rows).map((r) => r.d).join('; '));

  // (2) cancelled mid line-up: early in the turn and deep in it (the record: 27 m off, heading 272)
  for (const lMax of [40, 30]) {
    const W = await seqWorld(5);
    const ai = W.spawn('depart', { type: 'jumbo', wait: 1 });
    const e27 = R0().runwayEnd('27');
    let blk = null, tBlk = null, held = null, maxMove = 0, onRwyCrawl = 0, up = null, hit = null;
    W.step(400, () => {
      hit ??= hitOf(ai.ac);
      const p = R0().toRunway(e27, ai.ac.pos.x, ai.ac.pos.z);
      if (!blk && ai.ap.sub === 'lineup' && Math.abs(p.l) > 12 && Math.abs(p.l) < lMax && W.atc.command(W.link.idOf(ai), 'clearedTakeoff')) {
        const b = new Aircraft({ type: 'c172' }); b.place({ x: 100, z: 0, heading: 270 }, W.env);
        blk = W.tr.add({ aircraft: b, ap: null, name: 'blocker' }); tBlk = W.t; held = { x: ai.ac.pos.x, z: ai.ac.pos.z };
      }
      if (args.dbgwr) for (const ev of ai.ap.events.splice(0)) if (/reject|phase/.test(ev.type)) console.log(`   t${W.t.toFixed(1)} ${ev.type} ${ev.reason || ev.phase || ''} ${ev.hold ? 'hold' : ''} ${ai.ac.pos.x.toFixed(0)},${ai.ac.pos.z.toFixed(0)}`);
      if (blk && W.t - tBlk < 40) {
        maxMove = Math.max(maxMove, Math.hypot(ai.ac.pos.x - held.x, ai.ac.pos.z - held.z));
        if (W.t - tBlk > 8 && Math.abs(p.l) < 8 && ai.ac.gs > 0.3 && ai.ap.sub !== 'roll') onRwyCrawl += 1 / 60;
      }
      if (blk && W.t - tBlk >= 40 && W.tr.list.includes(blk)) { W.atc.remove?.(W.link.idOf(blk)); W.tr.remove(blk); }
      if (blk && up == null && ai.ac.agl > 30) up = W.t - tBlk - 40;
      return !!hit || up != null;
    });
    check(`a take-off cancelled mid line-up (jumbo, 27, < ${lMax} m off): holds where it stopped (< 15 m), no crawl onto the centreline, airborne < 90 s after the runway clears`,
      !!blk && !hit && maxMove < 15 && onRwyCrawl < 1 && up != null && up < 90, blk ? `${hit || ''} moved ${maxMove.toFixed(0)} m while held, ${onRwyCrawl.toFixed(0)} s crawling on the centreline, airborne ${up?.toFixed(0) ?? 'never'} s after it cleared (${ai.ap.phase})` : 'never cancelled mid line-up');
  }

  // (2b) the King lines up on 09 (DEMAND) while an AI jumbo is mid line-up on 27: ATC cancels it, the DEMAND will not roll at
  // its wing, ATC will not clear it past the King: the AI gives way down the runway to an exit (--falsify-ap=demandYield)
  for (const lMax of [40, 25]) {
    const W = await seqWorld(5);
    const ai = W.spawn('depart', { type: 'jumbo', wait: 1 });
    const e27 = R0().runwayEnd('27'), e9 = R0().runwayEnd('09');
    let P = null, tP = null, hit = null, pUp = null, aUp = null, gap = 1e9;
    W.step(600, () => {
      const p = R0().toRunway(e27, ai.ac.pos.x, ai.ac.pos.z);
      if (!P && ai.ap.sub === 'lineup' && Math.abs(p.l) > 12 && Math.abs(p.l) < lMax) {
        const ac = new Aircraft({ type: 'jumbo' }), [px, pz] = R0().fromRunway(e9, 12, 0);
        ac.place({ x: px, z: pz, heading: e9.hdg }, W.env);
        P = W.tr.add({ aircraft: ac, ap: new Autopilot(ac), player: true, name: 'player' });
        P.ap.setRoute(R0().circuitRoute('09', { type: 'jumbo' })); W.link.placed(P, 1); W.link.demandTakeoff(P); tP = W.t;
      }
      if (!P) return false;
      hit ??= hitOf(P.ac, ai.ac);
      if (P.ac.onGround && P.ac.gs > 20 && ai.ac.onGround) gap = Math.min(gap, Math.hypot(ai.ac.pos.x - P.ac.pos.x, ai.ac.pos.z - P.ac.pos.z));
      if (pUp == null && P.ac.agl > 30) pUp = W.t; if (aUp == null && ai.ac.agl > 30) aUp = W.t;
      return !!hit || (pUp != null && aUp != null);
    });
    check(`an AI jumbo mid line-up on 27 (< ${lMax} m off) when the King lines up on 09: it gives way, the King rolls (≥ 70 m clear of it) within 180 s, both airborne`,
      !!P && !hit && pUp != null && aUp != null && pUp - tP < 180 && gap > 70, P ? `${hit || ''} player up ${pUp == null ? 'never' : (pUp - tP).toFixed(0) + ' s after its DEMAND'}, AI up ${aUp?.toFixed(0) ?? 'never'} (${ai.ap.phase} / ${P.ap.phase}), closest on the roll ${gap > 1e8 ? '-' : gap.toFixed(0) + ' m'}` : 'never mid line-up');
  }

  // (2c) M10: an AI lined up and waiting on 27 and the King's DEMAND lined up behind it. ATC took the King for a runway
  // occupant ahead of the AI and the King waited on the AI: both for good. The AI goes, then the King
  // (--falsify-atc=linedBehind: neither goes until the King's wait cap rolls it into the AI)
  {
    const W = await seqWorld(5);
    const e27 = R0().runwayEnd('27');
    const ai = W.spawn('holding', { type: 'bathtub' }), [ax, az] = R0().fromRunway(e27, 160, 0);
    ai.ac.place({ x: ax, z: az, heading: e27.hdg }, W.env); ai.ap.setRoute(ai.ap.route); W.link.placed(ai, 1);
    const ac = new Aircraft({ type: 'c172' }), [px, pz] = R0().fromRunway(e27, 12, 0);
    ac.place({ x: px, z: pz, heading: e27.hdg }, W.env);
    const P = W.tr.add({ aircraft: ac, ap: new Autopilot(ac), player: true, name: 'player' });
    P.ap.setRoute(R0().circuitRoute('27')); W.link.placed(P, 1);
    W.step(0.5); W.link.demandTakeoff(P);
    const tP = W.t;
    let hit = null, pUp = null, aUp = null;
    W.atc._debug().S.dbg = !!args.dbgm10;
    W.step(300, () => {
      if (args.dbgm10 && Math.round(W.t * 60) % 600 === 0) { const { S, D } = W.atc._debug(); console.log(`  M10 t${W.t.toFixed(0)} why ${JSON.stringify(S.why)} q ${S.depQueue} ai ${Object.keys(S.strips[W.link.idOf(ai)]?.cmds || {})} P ${Object.keys(S.strips[W.link.idOf(P)]?.cmds || {})} linedUp ${D[W.link.idOf(ai)]?.linedUp}/${D[W.link.idOf(P)]?.linedUp}`); }
      hit ??= hitOf(P.ac, ai.ac);
      if (pUp == null && P.ac.agl > 30) pUp = W.t; if (aUp == null && ai.ac.agl > 30) aUp = W.t;
      return !!hit || (pUp != null && aUp != null);
    });
    check('M10: the King DEMANDs behind an AI lined up and waiting on 27: the AI goes first, no contact, the King airborne < 150 s',
      !hit && aUp != null && pUp != null && aUp <= pUp && pUp - tP < 150, `${hit || ''} AI up ${aUp == null ? 'never' : (aUp - tP).toFixed(0)}, King up ${pUp == null ? 'never' : (pUp - tP).toFixed(0)} s after its DEMAND (${ai.ap.phase} / ${P.ap.phase})`);
  }

  // (3) LAND vs a jumbo wing over the runway
  {
    const W = await seqWorld(5);
    const sx = new Aircraft({ type: 'jumbo' }); sx.place({ x: 674, z: -27, heading: 272 }, W.env);
    const S = W.tr.add({ aircraft: sx, ap: new Autopilot(sx), name: 'K-BUNT' });
    S.ap.setRoute({ name: 'park', legs: [{ kind: 'park', seconds: 1e9, label: 'PARKED' }], loop: null });
    const e27 = R0().runwayEnd('27'), [fx, fz] = R0().fromRunway(e27, -3500, 0);
    const ac = new Aircraft({ type: 'jumbo' });
    ac.place({ x: fx, z: fz, alt: 190, heading: e27.hdg, speed: 80, throttle: 0.5 }, W.env);
    const P = W.tr.add({ aircraft: ac, ap: new Autopilot(ac), player: true, name: 'player' });
    P.ap.setRoute(R0().circuitRoute('27', { type: 'jumbo' })); W.link.placed(P, 1);
    W.step(1);
    const plan = planLandAhead({ pos: ac.pos, vel: ac.vel, heading: ac.heading, altitude: ac.alt, onGround: false, world: W.env, layout, type: 'jumbo' });
    if (!plan.fail) P.ap.landAt(plan);
    let hit = null, ga = 0, refused = 0, td = null;
    W.step(150, () => {
      for (const ev of P.ap.events.splice(0)) { if (ev.type === 'goaround') ga++; if (ev.type === 'goaroundrefused') refused++; }
      hit ??= hitOf(ac, sx); if (td == null && ac.onGround) td = `${ac.pos.x.toFixed(0)},${ac.pos.z.toFixed(0)}`;
      return !!hit || ga > 0;
    });
    check('LAND (jumbo) onto 27 with a jumbo stopped 27 m off the centreline at the threshold: goes round, no contact', !plan.fail && !hit && ga > 0 && td == null,
      plan.fail ? `plan ${plan.fail}` : `${hit || 'no contact'}, GA ${ga}, refused ${refused}, touchdown ${td ?? 'none'} (${P.ap.phase})`);
  }
}

// POLISH2: a light AI arrival sent round (tower) flies one more circuit and lands; it used to rejoin its departure legs and
// leave. Short final (600 m), long final (3 km, out onto the downwind line), and a busy pattern (two more arrivals on final
// / downwind: it leaves as before). Each case must land (or, busy, leave) without a separation loss.
async function lightGA() {
  const rows = [];
  for (const [type, d, busy] of [['c172', 600, 0], ['tiger', 600, 0], ['bathtub', 600, 0], ['cub', 600, 0], ['c172', 3000, 0], ['tiger', 3000, 0], ['c172', 600, 1]]) {
    const W = await seqWorld(5);
    const a = d > 1500 ? W.spawn('final', { dist: d + 900, type }) : W.spawn('downwind', { type });   // a downwind spawn keeps its departure legs to leave by
    if (busy) { W.spawn('arrive', { type: 'c172' }); W.spawn('arrive', { type: 'c172' }); }
    const e27 = R0().runwayEnd('27');
    let sent = false, recirc = false, landed = null, gone = false, far = 0;
    W.step(900, () => {
      const q = R0().toRunway(e27, a.ac.pos.x, a.ac.pos.z);
      if (!sent && a.ap.leg?.kind === 'approach' && -q.s + 130 < d) { sent = true; a.ap._goAround('Tower: too close behind traffic'); if (args.dbgga) console.log(`  GA t=${W.t.toFixed(0)} load ${a.ap._patternLoad()} ${W.ai.map((o) => `${o.name} ${o.ap.phase} ${Math.hypot(o.ac.pos.x, o.ac.pos.z).toFixed(0)}`).join('; ')}`); }
      for (const ev of a.ap.events.splice(0)) { if (ev.type === 'replan' && ev.circuit) recirc = true; if (ev.type === 'landed' && landed == null) landed = W.t; }
      far = Math.max(far, Math.hypot(a.ac.pos.x, a.ac.pos.z));
      if (a.ap.phase === 'GONE' || (a.ap.leg?.label || '').startsWith('DEPARTING')) gone = true;
      return landed != null || gone;
    });
    const sep = W.evs.filter((e) => ['separation_loss', 'near_miss', 'collision'].includes(e.type));
    const ok = busy ? gone && !recirc && !sep.length : sent && recirc && landed != null && !gone && !sep.length && far < 9000;
    rows.push({ ok, d: `${type} GA ${d} m${busy ? ' busy' : ''}: ${recirc ? 'circuit' : 'no circuit'}, ${landed != null ? `landed ${landed.toFixed(0)} s` : gone ? 'left' : 'airborne'}, max ${(far / 1000).toFixed(1)} km${sep.length ? ', ' + sep.map((e) => e.type).join() : ''}` });
  }
  check('light AI sent round (tower) flies one more circuit and lands, short or long final; a busy pattern sends it on its way', rows.every((r) => r.ok), rows.map((r) => r.d).join(' | '));
}

// FLIGHTFIX7 (loop f35: "AP took back after 5.1 s" / "throttle latched: not within 3 s"): an F-35 7.1 km out, fast and
// heading out, is inside the boundary's rearm ring but predicted past the turn line: the escort's turnback and clear
// alternated every frame. One turnback, held until it points home.
async function edgeFlap() {
  const { Aircraft, Autopilot, Traffic, R } = await flightLib();
  const out = [];
  for (const [type, kt] of [['f35', 420], ['f35', 300], ['jumbo', 280], ['c172', 120]]) {
    const env = { groundHeightAt: () => 0, surfaceAt: () => 'grass', colliders: [] };
    const tr = new Traffic(env, {}), ac = new Aircraft({ type }), ap = new Autopilot(ac);
    tr.add({ aircraft: ac, ap, player: true, name: 'P' });
    ac.place({ x: 7100, z: 0, alt: 600, heading: 90, speed: kt * 0.514444, throttle: 1 }, env);
    ap.setRoute(R.circuitRoute('27', { type }));
    let turn = 0, clear = 0;
    for (let t = 0; t < 4; t += 1 / 60) { tr.update(1 / 60); for (const ev of ap.events.splice(0)) if (ev.type === 'boundary') { if (ev.stage === 'turnback') turn++; if (ev.stage === 'clear') clear++; } }
    out.push({ ok: turn <= 1 && clear <= 1, d: `${type} ${kt} kt: ${turn} turnback / ${clear} clear in 4 s` });
  }
  check('boundary escort at 7.1 km heading out fast: one turnback, no turnback/clear flapping', out.every((o) => o.ok), out.map((o) => o.d).join('; '));
}

const R0 = () => FL.R;
// ATCSEQ (2026-10-22): the player on LAND, a lined-up placement, a closed-runway crossing, a U-turn off the runway.
async function seqWorld(seed = 3) {
  const { Aircraft, Autopilot, Traffic, R, linkTraffic } = await flightLib();
  const env = { groundHeightAt: () => 0, surfaceAt: (x, z) => Gm.surfaceAt([x, z]), colliders: [] };
  const tr = new Traffic(env, {});
  const atc = createATC({ wind: { from: 270, kt: 8 }, detectCollisions: false });
  const link = linkTraffic(atc, tr, { rnd: seeded(seed) });
  const W = { env, tr, atc, link, t: 0, evs: [], instr: [], refused: [], ai: [] };
  atc.on('event', (e) => W.evs.push(e));
  atc.on('instruction', (e) => { W.instr.push({ ...e, at: W.t }); if (args.dbg && (args.dbg === true || args.dbg.split(',').includes(e.cmd.type))) console.log(`  t=${W.t.toFixed(1)} ${e.to} ${JSON.stringify(e.cmd).slice(0, 140)}`); });
  atc.on('refused', (e) => W.refused.push(e));
  W.spawn = (kind, o = {}) => {
    const type = o.type || 'c172', ac = new Aircraft({ type });
    const plan = R.aiSpawn(kind, '27', { rnd: seeded(seed + W.ai.length), type, claimStand: () => tr.claimStand(ac), ...o });
    ac.place(plan.place, env);
    if (plan.stand) tr.standOwner.set(plan.stand, ac);
    const e = tr.add({ aircraft: ac, ap: new Autopilot(ac), name: `${kind}-${type}` });
    e.ap.setRoute(plan.route); W.ai.push(e); return e;
  };
  W.player = (place, route) => {
    const ac = new Aircraft({ type: 'c172' });
    ac.place(place, env);
    const P = tr.add({ aircraft: ac, ap: new Autopilot(ac), player: true, name: 'player' });
    if (route) P.ap.setRoute(route);
    return P;
  };
  W.step = (secs, until) => { for (const t1 = W.t + secs; W.t < t1; W.t += 1 / 60) { tr.update(1 / 60); link.update(1 / 60); if (until?.()) return true; } return false; };
  return W;
}

// The player presses LAND from a crosswise position (not on any circuit leg). ATC must treat it as a committed arrival:
// sequenced, cleared to land, and no departure lined up or rolled in front of it.
async function landSeq() {
  const { planLandAhead } = await import('../js/assist/landahead.js');
  const layout = await import('../js/world/layout.js');
  const rows = [];
  const STARTS = args.lpos ? JSON.parse(args.lpos) : [['SE crosswise', 2600, 1300, 260, 315], ['SE wide base', 3200, 1700, 260, 330], ['N crosswise', 2300, -1200, 250, 220], ['N close', 1500, -900, 200, 250], ['N close 2', 1200, -700, 180, 200], ['N abeam', 900, -1200, 220, 180], ['S close', 1500, 700, 180, 300], ['E straight-in', 2000, -300, 150, 240], ['S over the field', 300, 1300, 220, 0]];
  for (const [label, x, z, alt, hdg] of STARTS) {
    const W = await seqWorld();
    const P = W.player({ x, z, alt, heading: hdg, speed: 85 * 0.5144, throttle: 0.6 }, R0().circuitRoute('27'));
    W.link.placed(P, 1);
    W.step(1);
    const ac = P.ac;
    const plan = planLandAhead({ pos: ac.pos, vel: ac.vel, heading: ac.heading, altitude: ac.alt, onGround: false, world: W.env, layout });
    if (plan.fail || plan.runway !== '27') { rows.push({ label, skip: plan.fail || plan.runway }); continue; }
    P.ap.landAt(plan);
    const dep = W.spawn('holding', { type: 'bathtub' });   // ready at the hold the moment LAND is pressed
    let inSeq = false, cleared = false, depOnRwyAtTd = null, td = false;
    const depId = W.link.idOf(dep), t0 = W.t, thr = Gm.endInfo('27').T;
    const near = () => W.link.states().find((x) => x.id === 'player')?.landing?.remaining ?? Math.round(Gm.dist2([ac.pos.x, ac.pos.z], thr));
    W.atc.on('instruction', (e) => { if (e.to === depId && ['lineUpWait', 'clearedTakeoff'].includes(e.cmd.type)) W.instr[W.instr.length - 1].near = near(); });
    W.step(420, () => {
      if (W.atc.sequence('27').includes('player')) inSeq = true;
      if (W.atc.command('player', 'clearedLand')) cleared = true;
      if (ac.onGround && !td) { td = true; const { D } = W.atc._debug(); depOnRwyAtTd = !!D[depId]?.occ.includes('09/27'); }
      return td;
    });
    const depCmds = W.instr.filter((e) => e.to === depId && ['lineUpWait', 'clearedTakeoff'].includes(e.cmd.type));
    const pGA = W.instr.filter((e) => e.to === 'player' && e.cmd.type === 'goAround');
    rows.push({ label, td, inSeq, cleared, depOnRwyAtTd, depIn: depCmds.map((e) => `${e.cmd.type}@${(e.at - t0).toFixed(0)}s/${e.near}m`).join(','), inFront: depCmds.some((e) => e.near < (e.cmd.type === 'clearedTakeoff' ? 2200 : 3000)), pGA: pGA.length, secs: Math.round(W.t - t0) });
  }
  const done = rows.filter((r) => !r.skip);
  check(`LAND: the player on LAND is sequenced and cleared to land; nothing lines up in front (${STARTS.length} crosswise starts)`, done.length === STARTS.length && done.every((r) => r.td && r.inSeq && r.cleared && !r.depOnRwyAtTd && !r.inFront && !r.pGA),
    rows.map((r) => r.skip ? `${r.label}: plan ${r.skip}` : `${r.label}: td ${r.td}@${r.secs}s seq ${r.inSeq} clr ${r.cleared} depOnRwy ${r.depOnRwyAtTd} dep[${r.depIn}] GA ${r.pGA}`).join('; '));
}

// A just-placed lined-up player is first in line (lineUpWait) and never the cause of the go-around its placement forces.
async function placedLineUp() {
  const W = await seqWorld(5);
  const fin = W.spawn('final', { dist: 1700 });
  W.spawn('holding');
  W.step(3);
  const e27 = R0().runwayEnd('27'), [px, pz] = R0().fromRunway(e27, 12, 0);
  const P = W.player({ x: px, z: pz, heading: e27.hdg }, R0().circuitRoute('27'));
  const lu = W.link.placed(P, 8);
  W.step(0.5);
  const first = W.atc.departureQueue()[0], luw = W.instr.some((e) => e.to === 'player' && e.cmd.type === 'lineUpWait');
  W.step(120);
  const forced = W.evs.filter((e) => e.type === 'forced_goaround' && e.actor === 'player');
  const ga = W.instr.filter((e) => e.to === W.link.idOf(fin) && e.cmd.type === 'goAround');
  check('placed: a lined-up player is queued first with line-up-and-wait; the go-around it forces is not scored against it', lu === '27' && first === 'player' && luw && ga.length && !forced.length,
    `placed ${lu} first ${first} lineUpWait ${luw} final GA ${ga.map((e) => e.cmd.reason + '/' + e.cmd.cause).join(',') || 'none'} forced_goaround(player) ${forced.length}`);
}

// Taxiway A crosses 04/22, closed by default: the crossing clearance comes with the taxi, nobody stops at it.
async function closedCrossing() {
  const W = await seqWorld(7);
  const a = W.spawn('parked', { stand: 'S1', wait: 2 });
  const id = W.link.idOf(a), hold = Gm.TAXI_CROSSINGS[0].sides;
  let stopped = 0, crossAt = null, taxiAt = null;
  W.step(300, () => {
    const p = [a.ac.pos.x, a.ac.pos.z];
    if (!taxiAt && W.atc.command(id, 'taxi')) taxiAt = W.t;
    if (!crossAt && W.atc.command(id, 'crossRunway')) crossAt = { t: W.t, d: Math.min(...hold.map((h) => Gm.dist2(p, h))) };
    if (a.ac.gs < 0.5 && hold.some((h) => Gm.dist2(p, h) < 30)) stopped += 1 / 60;
    return a.ac.pos.x > 450;
  });
  check('closed 04/22: crossing cleared with the taxi, no stop at the hold', crossAt && taxiAt != null && crossAt.t - taxiAt < 1 && stopped < 1,
    `taxi@${taxiAt?.toFixed(1)} cross@${crossAt?.t.toFixed(1)} (${crossAt?.d.toFixed(0)} m from the hold) stopped ${stopped.toFixed(1)} s`);
}

// A plane stopped on 27 just past A3 turns round to A3 (U-turn) instead of taxiing on to A2 and back.
async function uturn() {
  await flightLib();
  const R = R0();
  const len = (p) => p.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);
  const res = ['S1', 'S4', 'S8'].map((st) => ({ st, m: Math.round(len(R.taxiPath(140, 0, 270, { stand: st }))) }));
  const atc = createATC({ wind: { from: 270, kt: 8 }, detectCollisions: false });
  for (let i = 0; i < 60; i++) atc.update(0.1, [{ id: 'player', isPlayer: true, pos: [140, 0, 0], vel: [0, 0, 0], heading: 270, onGround: true, intent: 'fullStop' }]);
  const ex = atc.command('player', 'vacate');
  check('U-turn: stopped 10 m past A3 → back to A3, not on to A2 (taxi to stands)', res.every((r) => r.m < 800) && ex?.via === 'A3', res.map((r) => `${r.st} ${r.m} m`).join(', ') + ` · ATC exit ${ex?.via}`);
}

// LAND refuses a tower go-around: ATC hears about it ('refused', ordered) and does not ALSO call it ignored_instruction
// (SCORE scores the refusal from the autopilot's 'goaroundrefused').
async function refusedGA() {
  const { planLandAhead } = await import('../js/assist/landahead.js');
  const layout = await import('../js/world/layout.js');
  const W = await seqWorld(9);
  const e27 = R0().runwayEnd('27'), [x, z] = R0().fromRunway(e27, -2600, 0);
  const P = W.player({ x, z, alt: 190, heading: 270, speed: 80 * 0.5144, throttle: 0.5 }, R0().circuitRoute('27'));
  W.link.placed(P, 0);
  W.step(1);
  P.ap.landAt(planLandAhead({ pos: P.ac.pos, vel: P.ac.vel, heading: P.ac.heading, altitude: P.ac.alt, onGround: false, world: W.env, layout }));
  W.step(8);
  // the tower orders a go-around for traffic (nothing on the runway, so LAND keeps landing)
  const { S } = W.atc._debug();
  const s = S.strips.player;
  delete s.cmds.clearedLand;
  s.cmds.goAround = { type: 'goAround', reason: 'traffic', cause: null, runwayEnd: '27', climbTo: 300, seq: ++S.cmdSeq, t: S.t };
  s.gaT = S.t;
  W.step(120, () => P.ac.onGround);
  const ig = W.evs.filter((e) => e.type === 'ignored_instruction' && e.actor === 'player');
  check('LAND refuses a tower go-around: refused event (ordered), no second ignored_instruction', W.refused.length >= 1 && W.refused[0].ordered && !ig.length && P.ac.onGround,
    `refused ${JSON.stringify(W.refused.map((e) => ({ seq: e.seq, reason: e.reason, ap: e.apReason })))} ignored ${JSON.stringify(ig.map((e) => e.data))} td ${P.ac.onGround}`);
}

// AIRLINERS (V1 A5): (1) an A320 queued behind a Bathtub departure waits until the Bathtub is past the far end + 900 m
// or 600 m off the centreline (it caught slow departures on the climb-out), then nobody loses separation;
// (2) an A320 on a long straight-in final 8 km behind a Cub is not sent round until inside 2.5 km (sent round 9 km out it
// went straight back onto the final: "ignored" the go-around), and lands or goes round without an infraction.
async function airliners() {
  const { Aircraft, Autopilot, Traffic, R, linkTraffic } = await flightLib();
  const { T: TT } = await import('../js/atc/rules.js');
  const world = () => {
    const env = { groundHeightAt: () => 0, surfaceAt: (x, z) => Gm.surfaceAt([x, z]), colliders: [] };
    const tr = new Traffic(env, {}), atc = createATC({ wind: { from: 270, kt: 8 }, detectCollisions: false }), link = linkTraffic(atc, tr, { rnd: seeded(5) });
    const evs = [], ins = []; atc.on('event', (e) => evs.push(e)); atc.on('instruction', (e) => ins.push(e));
    const add = (type, kind, o = {}) => { const ac = new Aircraft({ type }); const plan = R.aiSpawn(kind, '27', { ...o, rnd: seeded(9), type, claimStand: () => tr.claimStand(ac) }); ac.place(plan.place, env); const e = tr.add({ aircraft: ac, ap: new Autopilot(ac), name: `${kind}-${type}` }); e.ap.setRoute(plan.route); return e; };
    let t = 0; const step = (secs, stop) => { for (const t1 = t + secs; t < t1; t += 1 / 60) { tr.update(1 / 60); link.update(1 / 60); if (stop && stop(t)) return true; } return false; };
    return { tr, atc, link, evs, ins, add, step, get t() { return t; } };
  };
  const bad = (W) => W.evs.filter((e) => !e.isPlayer && ['separation_loss', 'near_miss', 'collision', 'ignored_instruction', 'forced_goaround', 'cut_in_final'].includes(e.type));
  {
    const W = world(), e27 = R.runwayEnd('27');
    const slow = W.add('bathtub', 'holding');
    W.step(120, () => slow.ap.phase === 'TAKEOFF ROLL');
    const jet = W.add('a320', 'holding'), id = W.link.idOf(jet);
    let at = null;
    W.step(600, () => { if (at == null && W.ins.some((i) => i.to === W.link.idOf(jet) && i.cmd.type === 'clearedTakeoff')) { const q = R.toRunway(e27, slow.ac.pos.x, slow.ac.pos.z); at = { a: q.s, c: Math.abs(q.l), air: !slow.ac.onGround }; } return at && W.t > 420; });
    const ok = at && at.air && (at.a > e27.len + TT.depSpacingFast - 60 || at.c > TT.depSideFast - 60);
    check('airliners: an A320 is cleared behind a Bathtub departure only once it is past the far end + 900 m or 600 m off the centreline', !!ok && !bad(W).length,
      at ? `bathtub ${at.a.toFixed(0)} m down the runway axis, ${at.c.toFixed(0)} m off it, airborne ${at.air} (runway ${e27.len} m); ${bad(W).map((e) => e.type).join(', ') || 'no infractions'}` : 'A320 never rolled');
  }
  // FLIGHTFIX8: every jet, not only the airliners (a Jumbo/Herc sent round ~9 km out rejoined the same final at once)
  {
    const rows = [];
    for (const type of typeof args.jets === 'string' ? args.jets.split(',') : ['a320', 'dash8', 'jumbo', 'herc', 'f35', 'bizjet']) {
      const W = world();
      const cub = W.add('cub', 'final', { dist: 3000 }), jet = W.add(type, 'final', { dist: 8000 });
      void cub;
      const ga = () => W.ins.filter((i) => i.cmd.type === 'goAround' && i.to === W.link.idOf(jet)).map((i) => Math.round(R.toRunway(R.runwayEnd('27'), jet.ac.pos.x, jet.ac.pos.z).s));
      let gaAt = null;
      W.step(500, () => { if (gaAt == null && ga().length) gaAt = ga()[0]; return jet.ac.onGround && jet.ac.speed < 20; });
      const lim = TT.spacingGaDist[type] ?? Infinity;
      rows.push({ ok: (gaAt == null || gaAt > -Math.min(lim, 2500) - 100) && !bad(W).length, d: `${type}: go-around ${gaAt == null ? 'none' : 'at ' + gaAt + ' m'}; landed ${jet.ac.onGround}; ${bad(W).map((e) => `${e.type}:${e.actor}`).join(', ') || 'no infractions'}` });
    }
    check('airliners: no spacing go-around for a jet (A320/Jumbo/Herc/F-35/Learjet) on a long final until inside 2.5 km; lands or goes round, no infractions', rows.every((r) => r.ok), rows.map((r) => r.d).join(' | '));
  }
}

const SCEN = { circuits: () => aiCircuits(), cutin: cutIn, corner: cutInCorner, blocked: blockedRunway, overtake, outofturn: outOfTurn, buzz: towerBuzz, crossing, crimes, online: serialization };
if (XF) SCEN.circuits09 = () => aiCircuits('09');
// royal-frame scripts flown by the real autopilot: not translated for test airports (their soaks fly natively)
if (!XF) { SCEN.flightcut = flightCutIn; SCEN.gameplay = gameplay; SCEN.avoid = seeAvoid; SCEN.playstart = playStart; }
SCEN.flight = flightSoak;
// after the soaks: aircraft ids are global, and the soaks' see-and-avoid tie-breaks (higher id gives way) depend on them
if (!XF) Object.assign(SCEN, { landseq: landSeq, placed: placedLineUp, closedx: closedCrossing, uturn, refusedga: refusedGA, jetland: jetLand });   // jetland last: it adds planes (global ids)
if (!XF) Object.assign(SCEN, { farmland: farmLand, headon: headOn, headondep: headOnDep, edgeflap: edgeFlap, airliners, lightga: lightGA, wrongway: wrongWay });
for (const [name, fn] of Object.entries(SCEN)) {
  if (args.only && args.only !== name) continue;
  const t0 = Date.now();
  try { await fn(); } catch (err) { check(`${name}: crashed`, false, String(err?.stack || err).split('\n').slice(0, 2).join(' ')); }
  if (!args.quiet) console.log(`# ${name} (${Date.now() - t0} ms)`);
}
let fail = 0;
if (XF) console.log(`airport ${AIRPORT}: ends ${JSON.stringify(XF.names)}`);
for (const r of results) { if (!r.ok) fail++; console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.detail ? '  — ' + r.detail : ''}`); }
console.log(`\n${results.length - fail}/${results.length} passed`);
process.exit(fail ? 1 : 0);

function falsify() {
  // [label, file, original, broken, scenario, check-name substring that must FAIL]
  const B = [
    ['cut-in detector', 'js/atc/index.js', "if (detecting(S.strips[actor])) emitEvent('cut_in_final'", "if (false) emitEvent('cut_in_final'", 'cutin', 'cut-in: detected'],
    ['re-sequence on cut-in', 'js/atc/index.js', 'if (b.rem + T.cutMargin < a.rem) {', 'if (false) {', 'overtake', 'overtake on final'],
    ['queue_jump', 'js/atc/index.js', "if (ahead.length && rwOfEnd(S.activeEnd).id === rwId) {", 'if (false) {', 'outofturn', 'queue_jump detected'],
    ['unauth_takeoff', 'js/atc/index.js', 'const ok = (s.cmds.clearedTakeoff && cmdRw(s.cmds.clearedTakeoff) === rw.id) || tg;', 'const ok = true;', 'outofturn', 'unauthorised takeoff roll'],
    ['tower_buzz', 'js/atc/rules.js', 'buzzDist: 80,', 'buzzDist: 0,', 'buzz', 'tower buzz'],
    ['intersection mutex', 'js/atc/index.js', "if (keys.some((k) => S.mutex[k] && S.mutex[k] !== id)) return false;", '', 'crossing', 'never two live clearances'],
    ['intersection_dash', 'js/atc/index.js', "if (other) emitEvent('intersection_dash'", "if (false) emitEvent('intersection_dash'", 'crossing', 'player intersection dash'],
    ['cancel takeoff for intruder', 'js/atc/index.js', 'if (blk.length || intr) {', 'if (false) {', 'crossing', 'AI takeoff cancelled'],
    ['downwind spacing', 'js/atc/index.js', 'if (secs <= 2 || s.ext >= T.maxExtend) return;', 'return;', 'circuits', 'circuits: '],
    ['landing needs a clear runway', 'js/atc/index.js', 'const clear = want && !(s.landing && s.cmds.goAround) && s.penaltyUntil <= S.t && !s.cutPending && !blockers.length', 'const clear = want && !(s.landing && s.cmds.goAround) && s.penaltyUntil <= S.t && !s.cutPending', 'blocked', 'no landing clearance'],
    ['off-runway touchdown', 'js/atc/index.js', "const type = { taxiway: 'taxiway_landing', grass: 'grass_landing', apron: 'apron_landing' }[surf];", 'const type = null;', 'crimes', 'taxiway landing'],
    ['wrong_way', 'js/atc/rules.js', 'wrongWayDeg: 120,', 'wrongWayDeg: 400,', 'crimes', 'wrong-way landing'],
    ['closed_runway', 'js/atc/index.js', "if (!S.open[rw.id]) emitEvent('closed_runway'", "if (false) emitEvent('closed_runway'", 'crimes', 'closed 04/22'],
    ['terminal_buzz', 'js/atc/rules.js', 'terminalAgl: 40,', 'terminalAgl: 0,', 'crimes', 'terminal buzz'],
    ['low_pass', 'js/atc/rules.js', 'lowPassDist: 400,', 'lowPassDist: 4000,', 'crimes', 'low pass'],
    ['near_miss', 'js/atc/rules.js', 'nearMiss: 25,', 'nearMiss: 1,', 'crimes', 'near miss'],
    ['formation', 'js/atc/rules.js', 'formationDist: 40,', 'formationDist: 1,', 'crimes', 'formation'],
    ['taxi_speeding', 'js/atc/rules.js', 'unauthTakeoffKt: 35, doubleOccKt: 40, taxiSpeedKt: 30,', 'unauthTakeoffKt: 35, doubleOccKt: 40, taxiSpeedKt: 300,', 'crimes', 'taxi speeding'],
    ['hard_landing', 'js/atc/rules.js', 'hardLandingFpm: 600,', 'hardLandingFpm: 6000,', 'crimes', 'hard landing'],
    ['ignored_instruction', 'js/atc/rules.js', 'ignoredSecs: 8,', 'ignoredSecs: 800,', 'crimes', 'ignores "hold position"'],
    ['double_occupancy', 'js/atc/index.js', 'if (Math.max(a.gs, b.gs) < T.doubleOccKt * KT) continue;', 'continue;', 'crimes', 'shared runway'],
    ['stand_steal', 'js/atc/rules.js', 'standStopSecs: 3,', 'standStopSecs: 300,', 'crimes', 'stand steal'],
    ['collision', 'js/atc/rules.js', 'nearMiss: 25, contact: 6,', 'nearMiss: 25, contact: 0,', 'crimes', 'mid-air collision'],
    ['unauth_landing', 'js/atc/index.js', "if (!clr || cmdRw(clr) !== rw.id) emitEvent('unauth_landing'", "if (false) emitEvent('unauth_landing'", 'cutin', 'player landing without clearance'],
    ['outrage meter', 'js/atc/outrage.js', 'm.v = Math.max(0, Math.min(C.max, m.v + amount * (amount > 0 ? gain : 1)));', '', 'cutin', 'composure rose'],
    ['serialize', 'js/atc/index.js', 'serialize() { return clone(S); },', 'serialize() { const c = clone(S); delete c.seqs; return c; },', 'online', 'round-trips'],
    // ATCSEQ
    // either half alone keeps the default mixed seed under 300 s at the hold; both reverted = the 354 s failure
    ['mixed flow (busy projection + line-up mutex)', 'js/atc/index.js', ['Math.min(Math.max(d.gs, 4), T.vacateSpeed * (d.s.spd || 1)) + T.vacateTurn', '&& !traffic && !s.cmds.lineUpWait'], ['Math.max(d.gs, 6) + 5', '&& !traffic && mutexFree(first, keys) && !s.cmds.lineUpWait'], 'flight', 'mixed types]: steady flow', '--run=mixed'],
    ['LAND sequenced', 'js/atc/index.js', 'const land = s.landing && s.landing.end === end;', 'const land = false;', 'landseq', 'LAND: the player'],
    ['placed line-up', 'js/atc/bridge.js', 'atc.resetStrip(idOf(e), { grace: secs, lineUp });', 'atc.resetStrip(idOf(e), { grace: secs });', 'placed', 'placed:'],
    ['closed crossing at once', 'js/atc/index.js', '        if (!S.open[h.runway]) {', '        if (false) {', 'closedx', 'closed 04/22'],
    ['U-turn exit', 'js/atc/index.js', 'a - 60), towardHold()); // an exit just behind: U-turn', 'a + 60), towardHold());', 'uturn', 'U-turn'],
    ['refused go-around noted', 'js/atc/bridge.js', "if (last?.type === 'goaroundrefused') atc.noteGoAroundRefused?.(id, last.reason);", '', 'refusedga', 'LAND refuses'],
    // FLIGHTFIX7: a wrong-way LAND (09) against AI on 27
    ['no departure into a reciprocal lander (release + cancel)', 'js/atc/index.js', ['&& !traffic && oppositeRem(end, first) > T.oppositeBlock;', "|| (oppositeRem(end, id) < T.oppositeBlock * 0.6 ? 'opposite' : null);"], ['&& !traffic;', ';'], 'headon', 'LAND onto the reciprocal'],
    ['AIRLINERS: a fast departure waits for a slow one', 'js/atc/index.js', "else if (D[id].s?.intent === 'depart' && fastBehind(s, D[id].s) && ", 'else if (false && ', 'airliners', 'airliners: an A320 is cleared'],
    ['AIRLINERS/FLIGHTFIX8: no spacing go-around far out on a long final', 'js/atc/rules.js', 'spacingGaDist: { dash8: 2500, a320: 2500, jumbo: 2500, herc: 2500, f35: 2500, bizjet: 2500 },', 'spacingGaDist: { dash8: 2500, a320: 2500 },', 'airliners', 'airliners: no spacing go-around'],
    ['AI landers yield to a reciprocal lander', 'js/atc/index.js', "|| (opp < Math.min(T.oppositeBlock, (s.rem ?? 1e9) + 3000) ? 'opposite' : null);", ';', 'headon', 'LAND onto the reciprocal'],
  ];
  const files = ['js/atc/index.js', 'js/atc/geometry.js', 'js/atc/rules.js', 'js/atc/outrage.js', 'js/atc/bridge.js', 'js/world/layout.js', 'js/flight/routes.js', 'data/aircraft.js', 'data/rules.js', ...fs.readdirSync(path.join(ROOT, 'data/airports')).map((f) => `data/airports/${f}`)];
  let ok = 0;
  for (const [label, file, orig, broken, scen, expect, extra] of B) {
    if (typeof args.scen === 'string' && !args.scen.split(',').includes(scen)) continue;   // --falsify --scen=headon,farmland
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'atc-falsify-'));
    for (const f of files) { fs.mkdirSync(path.join(tmp, path.dirname(f)), { recursive: true }); fs.copyFileSync(path.join(ROOT, f), path.join(tmp, f)); }
    let src = fs.readFileSync(path.join(tmp, file), 'utf8');
    const origs = [orig].flat(), brokens = [broken].flat();
    const counts = origs.map((o) => src.split(o).length - 1);
    if (counts.some((c) => c !== 1)) { console.log(`SKIP  ${label}: pattern found ${counts}x`); continue; }
    origs.forEach((o, i) => { src = src.replace(o, brokens[i]); });
    fs.writeFileSync(path.join(tmp, file), src);
    const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), `--only=${scen}`, `--atc=${tmp}`, '--quiet', ...(extra ? [extra] : [])], { encoding: 'utf8' });
    fs.rmSync(tmp, { recursive: true, force: true });
    const caught = (r.stdout || '').split('\n').some((l) => l.startsWith('FAIL') && (l.includes(expect) || l.includes(`${scen}: crashed`)));
    if (caught) ok++;
    console.log(`${caught ? 'CAUGHT' : 'MISSED'}  ${label} -> ${scen}${caught ? '' : '\n' + (r.stdout || r.stderr).slice(-600)}`);
  }
  console.log(`\n${ok}/${B.length} broken builds caught`);
}

// Scenarios are scripted in C-Tower 1's frame. For a test airport (data/airports/tests.js, derived by transform.js) the
// ATC runs on that airport's geometry and this adapter maps positions, headings and names in and out, so every check
// keeps its meaning. useNatively() then switches the whole flight stack (layout, routes, terrain) to it.
async function airportXform(id) {
  const { TEST_AIRPORTS } = await import('../data/airports/tests.js');
  const def = TEST_AIRPORTS[id];
  if (!def) throw new Error(`no test airport ${id} (${Object.keys(TEST_AIRPORTS)})`);
  const { rotate, mirror, offset, names } = def.derived;
  const r = rotate * Math.PI / 180, c = Math.cos(r), sn = Math.sin(r);
  const norm = (h) => ((h % 360) + 360) % 360;
  const P = ([x, z]) => { if (mirror) x = -x; return [x * c - z * sn + offset[0], x * sn + z * c + offset[1]]; };
  const Pi = ([x, z]) => { x -= offset[0]; z -= offset[1]; const a = x * c + z * sn; return [mirror ? -a : a, -x * sn + z * c]; };
  const V = ([x, z]) => { if (mirror) x = -x; return [x * c - z * sn, x * sn + z * c]; };
  const H = (h) => norm((mirror ? 360 - h : h) + rotate);
  const Hi = (h) => { const k = norm(h - rotate); return mirror ? norm(360 - k) : k; };
  const back = Object.fromEntries(Object.entries(names).map(([a, b]) => [b, a]));
  const N = (k) => names[k] ?? k, Ni = (k) => back[k] ?? k;
  const SIDE = { left: 'right', right: 'left' };
  const isNum = (v) => typeof v === 'number';
  const out = (o, key) => {
    if (typeof o === 'string') return key === 'side' && mirror ? SIDE[o] ?? o : Ni(o);
    if (isNum(o)) return key === 'heading' || key === 'track' || key === 'from' ? Hi(o) : o;
    if (Array.isArray(o)) {
      if (o.length === 2 && o.every(isNum)) return Pi(o);
      if (o.length === 3 && o.every(isNum)) { const [x, z] = Pi([o[0], o[2]]); return [x, o[1], z]; }
      return o.map((v) => out(v, key));
    }
    if (o && typeof o === 'object') return Object.fromEntries(Object.entries(o).map(([k, v]) => [Ni(k), out(v, k)]));
    return o;
  };
  const inState = (st) => {
    const [x, z] = P([st.pos[0], st.pos[2]]), [vx, vz] = V([st.vel[0], st.vel[2]]);
    return { ...st, pos: [x, st.pos[1], z], vel: [vx, st.vel[1], vz], heading: H(st.heading), runwayIntent: st.runwayIntent && N(st.runwayIntent), stand: st.stand && N(st.stand) };
  };
  const geo = Gm.makeGeometry(def);
  return {
    names, N, H, def,
    atc(o = {}) {
      const real = createATC({ ...o, geo, wind: o.wind && { ...o.wind, from: H(o.wind.from) }, open: o.open && Object.fromEntries(Object.entries(o.open).map(([k, v]) => [N(k), v])), activeEnd: o.activeEnd && N(o.activeEnd) });
      return {
        update: (dt, states) => out(real.update(dt, states.map(inState))),
        step: (dt, t, states) => { if (Array.isArray(t)) { states = t; t = undefined; } return out(real.step(dt, t, states.map(inState))); },
        on: (type, fn) => real.on(type, (ev) => fn(out(ev))),
        off: (type, fn) => real.off(type, fn),
        instructionsFor: (pid) => out(real.instructionsFor(pid)),
        command: (pid, t) => out(real.command(pid, t)),
        strip: (pid) => out(real.strip(pid)),
        sequence: (end) => real.sequence(end && N(end)),
        departureQueue: () => real.departureQueue(),
        activeRunway: () => out(real.activeRunway()),
        setWind: (from, kt) => real.setWind(H(from), kt),
        get pendingRunway() { const pr = real.pendingRunway; return pr && Ni(pr); },
        setRunwayOpen: (rw, op) => real.setRunwayOpen(N(rw), op),
        composure: (k) => real.composure(k),
        report: (...a) => out(real.report(...a)),
        addOutrage: (...a) => real.addOutrage(...a),
        setLocal: (...a) => real.setLocal(...a),
        configure: (x) => real.configure(x),
        remove: (pid) => real.remove(pid),
        grace: (...a) => real.grace(...a),
        resetStrip: (pid, x = {}) => real.resetStrip(pid, { ...x, lineUp: x.lineUp && N(x.lineUp) }),
        serialize: () => real.serialize(),
        restore: (j) => real.restore(j),
        get time() { return real.time; }, get log() { return out(real.log); }, get counts() { return real.counts; }, get mutex() { return real.mutex; },
        _debug: () => real._debug(), geo,
      };
    },
    async useNatively() {
      const Lm = await import('../js/world/layout.js');
      Lm.registerAirport(def); Lm.setAirport(id);
    },
  };
}

