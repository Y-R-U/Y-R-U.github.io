// How a person stands, listens and speaks. attach(person) once, right after createPerson; it runs at the end of person.update() by itself.
// On the feet (step.js) it turns and walks with real steps, sitting and lying (rest.js) it breathes, shifts and lets the hands lie.
//   person.move.x, .z, .yaw: where the body really is (the object is a little ahead of it)    .busy: still stepping    .snap(): be there at once    .ground(f): height of the floor
//   sitting down and getting up (seat.js) take about two seconds: .rising is true until somebody who was told to stand may be sent off
//   person.move.pull: 0..1, how fast the object may go on: whoever moves it multiplies its step by this, so that it waits at a sharp corner for the body to come round
//   person.move.say({ id, text, env, rate, time })  time: () => seconds into the voice file    person.move.hush()    person.move.rest('folded' | 'sides')
//   person.move.hear({ text, env, time, at }): the hero speaks; anybody's will do, everybody hears it
// Every movement has a reason: a phrase, a stressed word, a breath, somebody to look at. Nothing here is a sine wave but the breath. Nothing is allocated between two lines.
import * as THREE from 'three';
import { HANDS, RESTS, GESTURES } from './poses.js';
import { PLAN } from './lines.js';
import { readLine } from './speech.js';
import { moreFingers, FINGERS } from './fingers.js';
import { createHands } from './hands.js';
import { createMouth } from './mouth.js';
import { know, track } from './words.js';
import { createSteps } from './step.js';
import { createRest } from './rest.js';
import { createSeat } from './seat.js';
import { createTouch } from './touch.js';
const V = THREE.Vector3, Q = THREE.Quaternion, { min, max, abs, exp, atan2, hypot, sqrt } = Math, clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const ease = u => { u = clamp(u, 0, 1); return u * u * u * (10 + u * (6 * u - 15)); };                      // least jerk
const E = new THREE.Euler(), eq = (q, x, y, z) => q.setFromEuler(E.set(x, y, z, 'YXZ'));
const ARM = ['clavicle', 'upperarm', 'lowerarm', 'hand'], LAG = [-0.05, 0, 0.045, 0.10], FLAG = [0.17, 0.155, 0.14, 0.125, 0.11];           // shoulder, elbow, wrist, fingers: one after the other
// who is being listened to: one voice at a time. Whoever looks at somebody near by and is quiet listens
const VOICE = { line: null, by: null }, NOT = /^(no|not|never|nothing|nobody|none|don['’]t|can['’]t|won['’]t|didn['’]t|isn['’]t|wasn['’]t)$/i, SETS = /^(unit_[a-z]+|gardener|sergeant|constable)_/;
const rng = s => { let a = s >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }, hash = s => { let h = 7; for (const c of s) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return h; };

export function attach(person, { ground = null, seats, beds, age, slow } = {}) {
  const rig = person.rig, B = rig?.B; if (!B || person.move) return person.move; moreFingers(person);
  const at = {}; { const up = (b, v) => { while (b && b.isBone) { v.add(b.position); b = b.parent; } return v; }; for (const s of ['_l', '_r']) for (const n of ARM) at[n + s] = up(B[n + s], new V()); }
  const scale = (at.upperarm_l.distanceTo(at.lowerarm_l) + at.lowerarm_l.distanceTo(at.hand_l)) / 0.4506, sides = [['l', 1], ['r', -1]];
  const names = []; for (const s of ['l', 'r']) { const l = ARM.map(n => B[`${n}_${s}`]); for (const f of FINGERS) for (const k of [1, 2, 3]) l.push(B[`${f}_0${k}_${s}`]); names.push(l); }

  // ---- arm shapes are worked out once, seen from the chest ----
  const { basis, axes, fingers } = createHands(B);
  function solve(p, side) {
    const [s, g] = sides[side], q = Array.from({ length: 19 }, () => new Q()), m = v => new V(v[0] * g, v[1], v[2]), c = eq(q[0], 0, -g * p.clav[1], g * p.clav[0]);
    const r1 = B['lowerarm_' + s].position, r2 = B['hand_' + s].position, l1 = r1.length(), l2 = r2.length(), d = m(p.at).multiplyScalar(scale), L = clamp(d.length(), abs(l1 - l2) + 0.03, (l1 + l2) * 0.985); d.normalize();
    const n = new V().crossVectors(d, m(p.pole)).normalize(), side2 = new V().crossVectors(n, d).normalize(), k = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), mid = d.clone().multiplyScalar(k * l1).addScaledVector(side2, sqrt(max(0, 1 - k * k)) * l1), low = d.clone().multiplyScalar(L).sub(mid), aim = (a, b) => new Q().setFromUnitVectors(a.clone().normalize(), b.clone().normalize());
    const u = aim(r1, mid), hinge = new V(-1, 0, 0).addScaledVector(r1.clone().normalize(), r1.x / l1).normalize().applyQuaternion(u), a = mid.clone().normalize(), bend = new V().crossVectors(a, low).normalize();
    // the elbow is a hinge: turn the upper arm toward the plane it bends in; the shoulder takes a part, or the sleeve would wring
    { const x = hinge.dot(bend), y = new V().crossVectors(hinge, bend).dot(a); u.premultiply(new Q().setFromAxisAngle(a, clamp(atan2(y, x), -1.2, 1.2) * 0.45)); }
    const lo = aim(r2.clone().applyQuaternion(u), low).multiply(u), dir = m(p.dir).normalize(), face = m(p.face); face.addScaledVector(dir, -face.dot(dir)).normalize(); const h = basis(dir, face).multiply(axes[side]);
    const ax = r2.clone().normalize(), rel = lo.clone().invert().multiply(h), an = 2 * atan2(ax.x * rel.x + ax.y * rel.y + ax.z * rel.z, rel.w); lo.multiply(new Q().setFromAxisAngle(ax, atan2(Math.sin(an), Math.cos(an)) * 0.6));
    q[1].copy(c).invert().multiply(u); q[2].copy(u).invert().multiply(lo); q[3].copy(lo).invert().multiply(h); fingers(q, p.hand, g); return q;
  }
  const lib = {};
  for (const k in RESTS) lib[k] = sides.map(([s], i) => RESTS[k] ? solve(RESTS[k][s], i) : null);
  for (const k in GESTURES) { const G = GESTURES[k]; lib[k] = sides.map((_, i) => ['prep', 'stroke', 'hold'].map(p => solve(G[p], i))); }

  const shapes = {}; for (const h in HANDS) shapes[h] = sides.map(([, g]) => { const q = Array.from({ length: 19 }, () => new Q()); fingers(q, h, g); return q; });
  const steps = createSteps(person, { ground, side: (person.info?.seed || 1) % 2 ? 1 : -1 }), touch = createTouch(person, axes), quiet = createRest(person, { R: rng((person.info?.seed || 1) * 131), axes, shapes, touch, seats, beds, woman: person.info?.sex === 'woman' }), wt = { loco: 1, sit: 0, lie: 0 }, soft = x => x * x * (3 - 2 * x);

  // ---- layers: each eases in over the one below and out again; the joints follow one another ----
  const layer = () => ({ q: null, from: 1e9, take: 1, till: 1e9, leave: 1, more: 0 }), arms = [0, 1].map(() => Array.from({ length: 9 }, layer)), body = Array.from({ length: 4 }, () => ({ v: null, g: 1, from: 1e9, take: 1, till: 1e9, leave: 1 }));
  const seed = (person.info?.seed || 1) * 7919, spring = () => ({ x: 0, v: 0 }), push = (s, dt, w, z = 0.9) => { const n = Math.ceil(dt * 40), h = dt / n; for (let i = 0; i < n; i++) { s.v += (-w * w * s.x - 2 * z * w * s.v) * h; s.x += s.v * h; } };      // small steps: at ten pictures a second one big step throws the head about
  const nod = spring(), chest = spring(), beat = [spring(), spring()], tilt = [0, 1, 2].map(() => ({ a: 0, b: 0, t: 9, d: 1, x: 0 })), shake = spring(), ear = { line: null, i: 0, at: 1e9, n: 0, next: 0, two: 1e9 }, glance = { x: 0, y: 0, till: 0, lag: 1 }, muse = { x: 0, y: 0.1, t: 2 }, look = { hx: 0, hy: 0, vx: 0, vy: 0, ex: 0, ey: 0, mx: 0, my: 0, next: 0.6 };
  // hanging hands: open or in a loose fist, each side for itself, how often depends on the person
  const hang = [0, 1].map(() => ({ a: 0, b: 0, t: 9, d: 1, next: 0, arm: 0 })), Rh = rng(seed + 11), fisty = 0.12 + Rh() * 0.5, stiff = Rh() * 0.16; let went = false; for (const h of hang) { h.a = h.b = Rh() < fisty ? 0.8 + Rh() * 0.2 : stiff; h.next = 5 + Rh() * 14; }
  function hands(h, late = 0) { h.a = h.b; h.b = Rh() < fisty ? 0.75 + Rh() * 0.25 : stiff + Rh() * 0.10; h.t = -late; h.d = 0.9 + Rh() * 0.7; h.next = 9 + Rh() * 16; }
  const p0 = person.setPose, seat = createSeat(person, { steps, quiet, R: rng(seed + 3), setPose: p0, slow: slow ?? (age === 'old' ? 1.15 : 1) });
  let R = rng(seed), clock = 0, on = 1, still = 1, line = null, iBeat = 0, iPhrase = 0, iEnd = 0, blink = 0, target = null, rest = 'sides', idle = 2.5, slot = 0, last = '', pose = 'stand', lidAngle = 0.5, wait = 0, mouth = null, step = 0, lift = 0, liftTill = 0, uneven = 0, wide = 0, wideTo = 0, wideNext = 1, seen = false, knit = 0, knitTo = 0, blinked = 0, wants = 0;
  import('../blend/pack.js').then(m => m.pack('body')).then(P => { lidAngle = P.lidAngle; if (person.mouth) mouth = createMouth(person, P.jawAngle); }).catch(e => console.error('ward: mouth', e)); know('opening');
  const w1 = (o, t) => t <= o.from ? 0 : ease((t - o.from) / o.take) * (t <= o.till ? 1 : 1 - ease((t - o.till) / o.leave));
  const set = (o, q, from, take, till, leave) => { o.q = q; o.from = from; o.take = take; o.till = till; o.leave = leave; };
  // eyes go off for a moment, the head hardly with them; a blink covers the way there or back
  function away(x, y, d) { glance.x = x; glance.y = y; glance.from = clock; glance.till = clock + d; glance.lag = 0.35; shut(0.55); }
  function shut(p, gap = 0.9) { if (!blink && clock - blinked > gap && R() < p) { blink = 1e-3; blinked = clock; } }
  function turnTo(i, x, d) { const o = tilt[i]; o.a = o.x; o.b = x; o.t = 0; o.d = d; }
  function posture(k = 1) { turnTo(0, (R() - 0.45) * 0.07 * k, 0.7 + R() * 0.4); turnTo(1, (R() - 0.5) * 0.10 * k, 0.8 + R() * 0.4); turnTo(2, (R() - 0.5) * 0.11 * k, 0.8 + R() * 0.5); }

  // the two lowest layers of an arm are where it rests: a new rest comes in over the old one
  function setRest(name, take = 0.95) { if (!(name in RESTS) || name === rest) return; const old = rest; rest = name; for (const i of [0, 1]) { const a = arms[i], q = lib[name][i], gone = lib[old][i], d = i * 0.09; if (gone) set(a[0], gone, -1e9, 1, clock + d, take); else a[0].q = null; if (q) { set(a[1], q, clock + d, take, 1e9, 1); } else a[1].q = null; } }
  function gesture(name, when, hand, until = 1e9) {
    const G = GESTURES[name]; if (!G) return; const late = clamp((when - clock) / (G.time[0] + G.time[1] * 0.85), 0.62, 1), p = G.time[0] * late, s = G.time[1] * (0.4 + 0.6 * late), start = max(clock, when - p - s * 0.85), mid = max(start + p * 0.8, when - s * 0.85), end = mid + s, till = min(max(end + G.keep, end + 0.2), max(until, end + 0.25)), back = 0.75 + R() * 0.2, base = 2 + slot * 3; slot = (slot + 1) % 2; last = name;
    for (const i of [0, 1]) { if (G.hands === 1 && i !== hand) continue; const o = arms[i], q = lib[name][i], d = G.hands === 2 && i !== hand ? 0.06 : 0; set(o[base], q[0], start + d, p + 0.10, end + 0.35, 0.1); set(o[base + 1], q[1], mid + d, s, till + d, back + d); set(o[base + 2], q[2], end + 0.02 + d, 0.55, till + d, back + d); }
    const b = body[slot]; b.v = G.body; b.g = hand === 0 ? 1 : -1; b.from = mid - 0.16; b.take = s + 0.26; b.till = till; b.leave = back + 0.2; if (G.glance) { glance.x = b.g * 0.75; glance.y = 0.02; glance.lag = 1; glance.from = mid - 0.25; glance.till = end + 0.30; }
  }

  function say({ id = '', text = '', env = null, rate = 50, time, plan = PLAN[id] } = {}) {
    hush(true); const from = clock, set = SETS.exec(id)?.[1], known = track(id), L = env ? readLine(env, rate, text, known) : { phrases: [[0, text.length / 15]], beats: [], words: [], at: () => null, seconds: text.length / 15 }; R = rng(seed + hash(id || text));
    line = { L, time: time || (() => clock - from), t: 0, now: 0 }; VOICE.line = line; VOICE.by = person; wants = 0; if (set && !known) { const l = line; know(set).then(() => { l.track = track(id); }); } iBeat = iPhrase = iEnd = 0; line.track = known; line.ask = /\?\s*$/.test(text); for (const w of L.words) if (NOT.test(w.w)) (line.no ||= []).push(w.t); line.iNo = 0; if (plan?.rest) setRest(plan.rest);
    const zero = clock - line.time(); line.zero = zero; let marks = plan?.do;
    if (!marks) { marks = []; const long = L.phrases.filter(p => p[1] - p[0] > 1.1); if (long.length && R() < 0.6) { const pick = ['palm', 'calm', 'palm', 'chest'].filter(n => n !== last), p = long[Math.floor(R() * long.length)], b = L.beats.filter(q => q[0] >= p[0] && q[0] <= p[1]).sort((a, c) => c[1] - a[1])[0]; if (b) marks.push([pick[Math.floor(R() * pick.length)], b[0]]); } }
    marks.forEach(([name, word, hand], i) => { const t = typeof word === 'number' ? word : L.at(word); if (t === null) return; const n = marks[i + 1], nt = n ? (typeof n[1] === 'number' ? n[1] : L.at(n[1])) : null; line.do ||= []; line.do.push({ name, t, hand: hand === 'l' ? 0 : hand === 'r' ? 1 : R() < 0.6 ? 1 : 0, until: nt === null ? 1e9 : nt - 0.95 }); });
    return L;
  }
  // somebody speaks who has no body here, the hero: whoever looks at him takes it in like any other line. at: { x, z } where he is. Returns what ends it
  function hear({ text = '', env = null, rate = 50, time, at }) { const l = { L: env ? readLine(env, rate, text) : { phrases: [[0, text.length / 15]] }, ask: /\?\s*$/.test(text), get now() { return time(); } }; VOICE.line = l; VOICE.by = { object: { position: at } }; return () => { if (VOICE.line === l) VOICE.line = null; }; }
  function hush(soft) { if (line) { if (VOICE.line === line) VOICE.line = null; wants = line.ask ? 2 : 1; ear.next = clock + (line.ask ? 0.5 : 1.4) + R(); ear.n = 0; knitTo = 0; } line = null; idle = 1.2 + R(); if (!soft) for (const a of arms) for (let i = 2; i < a.length; i++) { const o = a[i]; if (o.from < 1e8 && o.till > clock) { if (o.from > clock) o.from = 1e9; else o.till = max(clock, o.from + o.take * 0.7); } } }

  // ---- once a frame ----
  const X = new V(), Yv = new V(), qa = new Q(), qb = new Q(), F = new V();
  const add = (b, x, y, z, k = 1) => b.quaternion.multiply(eq(qa, x * k, y * k, z * k));
  function apply(dt, speed, sit, lie) {
    clock += dt; const awake = 1 - lie; on = 1 - sit - lie; still += ((speed > 0.05 ? 0 : 1) - still) * (1 - exp(-dt * 6)); const t = clock;
    if (line) {
      const L = line.L, now = line.time(), z = t - now; line.now = now;
      while (iPhrase < L.phrases.length && now > L.phrases[iPhrase][0] - 0.18) {
        const p = L.phrases[iPhrase], long = p[1] - p[0], gap = iPhrase ? p[0] - L.phrases[iPhrase - 1][1] : 0, end = iPhrase === L.phrases.length - 1; posture(long > 0.7 ? 1 : 0.6); shut(iPhrase ? 0.35 : 0.6);
        // looking for the words: off to one side and back before the phrase is over; the last thing said is said to somebody
        if (t > glance.till + 1 && (long > 1.1 && !end || long > 2.6) && R() < (gap > 0.3 ? 0.7 : 0.4)) away((R() < 0.5 ? -1 : 1) * (0.13 + R() * 0.13), R() < 0.35 ? -0.06 - R() * 0.06 : 0.07 + R() * 0.09, 0.45 + R() * 0.45);
        knitTo = long > 1.2 && R() < 0.35 ? 0.5 + R() * 0.5 : 0; iPhrase++;
      }
      while (iEnd < L.phrases.length && now > L.phrases[iEnd][1] - 0.05) { shut(0.75, 0.6); knitTo = 0; iEnd++; }
      // brows: up on the strongest word of a phrase, and through a question
      if (iBeat < L.beats.length && now > L.beats[iBeat][0] - 0.16 && t > liftTill + 0.5 && L.beats[iBeat][1] > 0.66) { lift = 0.40 + R() * 0.45; uneven = (R() - 0.5) * 0.6; liftTill = t + 0.28 + R() * 0.25; }
      if (line.ask && iPhrase === L.phrases.length && now < L.phrases[iPhrase - 1][1] + 0.35 && now > L.phrases[iPhrase - 1][0]) { const p = L.phrases[iPhrase - 1]; lift = max(lift, 0.3 + 0.45 * clamp((now - p[0]) / (p[1] - p[0]), 0, 1)); liftTill = t + 0.2; }
      if (line.no && line.iNo < line.no.length && now > line.no[line.iNo] - 0.10) { line.iNo++; if (R() < 0.6) shake.v += (R() < 0.5 ? -1 : 1) * (0.5 + R() * 0.3); }
      // a nod is lowest on the syllable, so it begins a little before
      while (iBeat < L.beats.length && now > L.beats[iBeat][0] - 0.13) { const k = L.beats[iBeat][1], one = 0.55 + R() * 0.6, neg = R() < 0.18 ? -0.6 : 1; nod.v += 0.92 * k * one * neg; chest.v += 0.24 * k * one; beat[0].v += 1.5 * k * one; beat[1].v += 1.5 * k * one; iBeat++; }
      if (line.do) for (const g of line.do) if (!g.done && now > g.t - GESTURES[g.name].time[0] - GESTURES[g.name].time[1]) { g.done = true; gesture(g.name, g.t + z, g.hand, g.until + z); }
    } else {
      if ((idle -= dt) < 0) { idle = 3.5 + R() * 4; posture(0.7); } knitTo = 0; const v = VOICE.line;
      if (v && seen && VOICE.by !== person) {
        if (ear.line !== v) { ear.line = v; ear.i = 0; wants = 0; ear.at = 1e9; const a = VOICE.by.object.position, b = person.object.position; ear.near = hypot(a.x - b.x, a.z - b.z) < 5; }
        // taking in what was said: a little after the end of a phrase
        const P = v.L.phrases; while (ear.near && ear.i < P.length && v.now > P[ear.i][1]) { if (P[ear.i][1] - P[ear.i][0] > 0.7 && R() < (ear.i === P.length - 1 ? 0.75 : 0.45)) ear.at = t + 0.12 + R() * 0.3; ear.i++; if (v.ask && ear.i === P.length) { lift = 0.5; liftTill = t + 0.5; } }
      } else if (wants && seen && t > ear.next) {      // it is the other one's turn: a raised brow after a question, now and then a nod
        ear.next = t + 2.2 + R() * 2.6; if (++ear.n > 5) wants = 0; if (wants === 2) { wants = 1; lift = 0.55; uneven = (R() - 0.5) * 0.7; liftTill = t + 0.7; } else if (R() < 0.6) ear.at = t; else { lift = 0.35; liftTill = t + 0.35; }
      }
      if (t > ear.at) { ear.at = 1e9; nod.v += 1.5 + R() * 0.7; if (R() < 0.35) ear.two = t + 0.42; shut(0.4); } if (t > ear.two) { ear.two = 1e9; nod.v += 1.0; }
    }
    knit += (knitTo - knit) * (1 - exp(-dt * 5)); push(shake, dt, 8);
    if (t > liftTill) lift = 0; step = dt; push(nod, dt, 9.5); push(chest, dt, 7.5); push(beat[0], dt, 10); push(beat[1], dt, 10); for (const o of tilt) { o.t += dt; o.x = o.a + (o.b - o.a) * ease(o.t / o.d); }

    // body: breath, posture, and what the gestures ask of it
    let cp = 0, cy = 0, cr = 0, hp = 0, hy = 0, hr = 0; for (let i = 0; i < 2; i++) { const b = body[i]; if (!b.v) continue; const w = w1(b, t); cp += b.v[0] * w; cy += b.v[1] * w * b.g; cr -= b.v[2] * w * b.g; hp += b.v[3] * w; hy += b.v[4] * w * b.g; hr -= b.v[5] * w * b.g; }
    const talk = wait += ((line ? 1 : 0) - wait) * (1 - exp(-dt * 2.5)), k = (on + sit * 0.7) * still, bt = (t * 0.235 + seed * 0.13) % 1, br = bt < 0.4 ? ease(bt / 0.4) : 1 - ease((bt - 0.4) / 0.6);
    if (steps.slope && on) B.spine_01.quaternion.premultiply(eq(qa, clamp(steps.slope * 0.35, -0.10, 0.14) * steps.amp * on, 0, 0));      // uphill one leans into it
    add(B.spine_01, 0.018 * talk + cp * 0.3, cy * 0.3, cr * 0.3, k); add(B.spine_02, 0.014 * talk + cp * 0.3 + chest.x * 0.5 - 0.006 * br, cy * 0.3 + tilt[1].x * 0.18, cr * 0.3 + tilt[2].x * 0.10, k); add(B.spine_03, cp * 0.4 + chest.x * 0.5 - 0.012 * br, cy * 0.4 + tilt[1].x * 0.18, cr * 0.4, k);

    // the chest goes ahead of the hips in a turn
    if (on > 0) { const w = steps.twist * on; B.spine_01.quaternion.premultiply(eq(qa, 0, w * 0.26, 0)); B.spine_02.quaternion.premultiply(eq(qa, 0, w * 0.34, 0)); B.spine_03.quaternion.premultiply(eq(qa, 0, w * 0.40, 0)); }
    { const low = sit > 0 && rig.opts.sit.seat * scaleOf < 0.3; touch.frame(low); if (on < 1) { quiet.pose(dt, sit, lie); touch.frame(low); } }

    // arms
    { const go = steps.amp > 0.3; if (go !== went) { went = go; for (const h of hang) if (Rh() < 0.5) hands(h, Rh() * 0.5); } for (const h of hang) { h.t += dt; if ((h.next -= dt) < 0) hands(h); } }
    const alive = on * still, acts = (on + sit) * still; for (let i = 0; i < 2; i++) {
      const l = names[i], a = arms[i], h = hang[i], open = shapes.loose[i], shut = shapes.fist[i]; let busy = 0; for (const o of a) if (o.q && t > o.till + o.leave + 0.3) o.q = null;      // over: no longer asked nineteen times
      // the hand comes a little after the arm
      if (on > 0) { const now = 2 * (l[1].quaternion.x + l[2].quaternion.x); h.arm += (now - h.arm) * (1 - exp(-dt * 8)); l[3].quaternion.premultiply(eq(qa, clamp((h.arm - now) * 0.6, -0.22, 0.22) * on, 0, 0)); l[1].quaternion.premultiply(eq(qa, 0, 0, (i ? -1 : 1) * 0.085 * steps.amp * on)); }
      for (let j = 0; j < 19; j++) {
        const lag = j < 4 ? LAG[j] : FLAG[(j - 4) / 3 | 0] + ((j - 4) % 3) * 0.012, q = l[j].quaternion; if (j > 3 && on > 0) { const u = h.a + (h.b - h.a) * ease((h.t - (4 - ((j - 4) / 3 | 0)) * 0.05) / h.d); qa.copy(open[j]).slerp(shut[j], u); if (on < 1) q.slerp(qa, on); else q.copy(qa); }
        for (let n = 0; n < a.length; n++) { const o = a[n]; if (!o.q) continue; const w = w1(o, t - lag) * (n > 1 ? acts : alive); if (w > 0.0005) { q.slerp(o.q[j], w); if (n > 1 && j === 2) busy = max(busy, w); } }
      }
      const g = i ? -1 : 1, b = beat[i].x * busy * k; if (b) { l[2].quaternion.premultiply(eq(qa, b * 0.55, 0, 0)); l[3].quaternion.multiply(eq(qa, b * 0.35, 0, 0)); } l[0].quaternion.premultiply(eq(qa, 0, 0, g * 0.016 * br * on * still));
    }

    if (lie < 1 && person.object.visible) touch.clear(dt, on);

    // eyes first, then the head; the eyes stay on what they look at while the head nods
    let gx = 0, gy = 0, see = 0; if (target) { const p = target.isObject3D ? target.getWorldPosition(X) : X.copy(target); B.spine_03.updateWorldMatrix(true, true); B.head.getWorldPosition(Yv); Yv.y += 0.06; p.sub(Yv); B.spine_03.getWorldQuaternion(qb).invert(); p.applyQuaternion(qb); gx = atan2(p.x, p.z); gy = atan2(-p.y, hypot(p.x, p.z)); if (abs(gx) < 1.9) see = 1; else gx = gy = 0; }
    // nobody to look at: into the turn while turning; sitting and lying, now at the hands, now into the room
    if (!see) { gx = clamp(steps.lead - steps.twist, -1.1, 1.1) * on; if (on < 1) { if ((muse.t -= dt) < 0) { muse.t = 3.5 + R() * 6; muse.x = (R() - 0.5) * 0.9; muse.y = sit > 0.5 ? R() * 0.45 : (R() - 0.3) * 0.2; } gx += muse.x * (1 - on); gy += muse.y * (1 - on); } }
    seen = !!see; const off = t > (glance.from ?? 1e9) && t < glance.till, hx = off ? gx + glance.x * glance.lag : gx, hy1 = off ? gy + glance.y * glance.lag : gy; if (off) { gx = clamp(gx + glance.x, -1.2, 1.2); gy += glance.y; }
    if ((look.next -= dt) < 0) { look.next = 0.7 + R() * 1.6; const r = see ? 0.028 : 0.09; look.mx = (R() - 0.5) * 2 * r; look.my = (R() - 0.5) * r; } const ke = 1 - exp(-dt * 32); look.ex += (gx + look.mx - look.ex) * ke; look.ey += (gy + look.my - look.ey) * ke;
    const wx = clamp(hx * 0.78, -1 + 0.3 * lie, 1 - 0.3 * lie), wy = clamp(hy1 * 0.72 - (see ? 0 : seat.lean * 0.75), -0.6, 0.55) * awake, wh = 5.2; look.vx += ((wx - look.hx) * wh * wh - 2 * wh * look.vx) * dt; look.hx += look.vx * dt; look.vy += ((wy - look.hy) * wh * wh - 2 * wh * look.vy) * dt; look.hy += look.vy * dt;
    // on a pillow the head only rolls: no nodding, no tilting
    const tp = look.hy + ((tilt[0].x + hp) * still + nod.x) * awake + 0.016 * lie, ty = look.hx + shake.x * awake + (tilt[1].x * 0.8 + hy * 0.4) * still * awake, tr = (tilt[2].x + hr) * still * awake; B.neck_01.quaternion.premultiply(eq(qa, tp * 0.42, ty * 0.42, tr * 0.4)); B.head.quaternion.premultiply(eq(qa, tp * 0.58, ty * 0.58, tr * 0.6));
    F.set(0, 0, 1).applyQuaternion(B.head.quaternion).applyQuaternion(B.neck_01.quaternion); const ax = clamp(look.ex - atan2(F.x, F.z), -0.55, 0.55), ay = clamp(look.ey - atan2(-F.y, hypot(F.x, F.z)), -0.34, 0.36);
    eq(B.eye_l.quaternion, ay + 0.02, ax - 0.015, 0); eq(B.eye_r.quaternion, ay + 0.02, ax + 0.015, 0);
    if ((wideNext -= dt) < 0) { wideNext = 0.8 + R() * 2; wideTo = (R() - 0.4) * 0.12; } wide += (wideTo - lift * 0.10 - wide) * (1 - exp(-dt * 6)); let lid = 0; if (blink) { blink += dt / 0.26; lid = blink < 0.35 ? ease(blink / 0.35) : 1 - ease((blink - 0.42) / 0.58); if (blink >= 1) blink = 0; }
    { const was = 2 * Math.asin(clamp(B.lid_l.quaternion.x, -1, 1)), full = lidAngle * 1.04; if (was > lidAngle * 0.8) blinked = t; const open = min(full, was + lidAngle * clamp(ay, -0.25, 0.4) * 0.45), a = open + (full - open) * lid + lidAngle * wide * (1 - lid); eq(qa, a, 0, 0); B.lid_l.quaternion.copy(qa); B.lid_r.quaternion.copy(qa); }
  }

  const u0 = person.update, l0 = person.look, scaleOf = person.meshes[0].parent.scale.x; let cost = 0, whole = 0;
  person.look = t => { target = t ? (t.isObject3D ? t : (F0.copy(t), F0)) : null; l0(null); }; const F0 = new V();
  person.setPose = (n, o, snap) => { pose = n; const m = n === 'talk' ? 'stand' : n; if (n === 'sit' && o) rig.opts.sit.arms = o.arms; if (!snap) { if (n === 'sit' && (seat.on || wt.loco > 0.99)) { if (seat.phase !== 'down') seat.down(o); return; } if (m === 'stand' && (seat.on || wt.sit > 0.99)) { seat.up(); return; } } if (seat.on) seat.stop(); steps.back = snap || m !== 'stand' ? 0 : steps.back; p0(m, o, snap); if (snap) { for (const k in wt) wt[k] = (n in wt ? n === k : k === 'loco') ? 1 : 0; steps.snap(); } };
  const poseOn = () => steps.pose(1);
  person.update = (dt, speed = 0) => {
    const a = performance.now(), d = min(dt, 0.1); if (seat.on) seat.before(d);
    if (seat.on && seat.phase !== 'come' && seat.phase !== 'wait') { steps.dt = d; const c = performance.now(); u0(dt, 0); const e = performance.now(); seat.after(d); apply(d, 0, seat.k, 0); if (seat.finish()) { for (const k in wt) wt[k] = (k === 'sit') === (seat.k > 0.5) && k !== 'lie' ? 1 : 0; if (seat.take() === 'up') seat.up(); } const f = performance.now(); cost += (f - e + c - a - cost) * 0.05; whole += (f - a - whole) * 0.05; return; }
    const main = rig.pose === 'sit' || rig.pose === 'lie' ? rig.pose : 'loco'; for (const k in wt) wt[k] = clamp(wt[k] + (k === main ? d : -d) / 0.75, 0, 1);
    const l = soft(wt.loco), s = soft(wt.sit), b = soft(wt.lie), sum = l + s + b || 1, k = l / sum; let v = 0;
    if (k > 0) { steps.plan(d); v = steps.speed; const q = v > 0.05 * scaleOf ? 1 - exp(-d * 11) : 0; rig.st.amp = q ? (steps.amp - q) / (1 - q) : steps.amp / exp(-d * 11); rig.st.phase = steps.phase; if (steps.busy && rig.st.w) rig.st.w *= exp(-d * 5); } else steps.snap();
    const c = performance.now(); u0(dt, v); const e = performance.now(); if (k >= 1) seat.settle(poseOn); else if (k > 0) steps.pose(k); apply(d, v, s / sum, b / sum); const f = performance.now(); cost += (f - e + c - a - cost) * 0.05; whole += (f - a - whole) * 0.05;
  };
  // the story sets the mouth after update(): it hands over the loudness, the shapes come from here
  const m0 = person.mouth; if (m0) person.mouth = k => { m0(k); mouth?.apply(step, line?.track || null, line ? line.time() : 0, k, lift, uneven, dice, knit); }; const dice = rng(seed + 5);
  return person.move = { hang, touch, say, hear, hush, rest: setRest, gesture: (n, hand = 1, keep = 0) => gesture(n, clock + GESTURES[n].time[0] + GESTURES[n].time[1], hand, keep ? clock + keep : 1e9), quiet, steps, get x() { return steps.x; }, get z() { return steps.z; }, get yaw() { return steps.yaw; }, seat, get busy() { return steps.busy || seat.on; }, get pull() { return seat.on && pose !== 'sit' ? 0 : steps.pull; }, get rising() { return seat.on && pose !== 'sit'; }, snap() { if (seat.on) person.setPose(pose, undefined, true); steps.snap(); }, ground: steps.ground, get ms() { return cost; }, get all() { return whole; }, get line() { return line; }, get asked() { return pose; }, off() { person.update = u0; person.look = l0; person.setPose = p0; person.mouth = m0; person.move = null; } };
}
