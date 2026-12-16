// Dimension 10: Qettarak, the master boss, and the Mimic that was wearing him. Script shape: js/sim/boss.js.
// He calls on every lieutenant's signature in reworked form and adds his own: folding the arena (fold), city walls that
// pop up like a book (walls) and mirroring you through the middle of the hall (mirror). At zero life he does not die:
// def.onDown starts the reveal (S.reveal), the husk peels and the Mimic climbs out and takes over S.boss.
import { T, clamp, inArena, H, lead, halt, base, onIsland } from './lieutenants.js';
import { touches } from '../sim/combat.js';
import { WEAPONS } from './weapons.js';
const PI2 = Math.PI / 2, CZ = 5.25;
const add = (W, b, kind, x, z, o = {}) => { const e = W.spawnFoe(kind, x, z, o); if (e) { e.hp = e.maxHp = e.maxHp * (b.def.addHp || 1); e.dmg *= b.def.dmgK || 1; } return e; };
const go = (b, yaw, v) => { b.wx = Math.sin(yaw) * v; b.wz = Math.cos(yaw) * v; };
const line = (W, b, text, who = 'Qettarak', dur = 3) => W.emit({ t: 'line', who, text, dur, x: b.x, z: b.z });
// The city's own fire and blasts scale with the dimension's anomalies, which would melt a boss in seconds: he takes a sliver.
const guard = (W, e, o) => (o.src === 'world' || o.fire ? 0.02 : 1), capBurn = (W, b) => { const c = W.st.dmg * 3; if (b.st.burn.p > c) b.st.burn.p = c; };
const words = (n) => { const U = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], T2 = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  if (n < 20) return U[n] || 'no'; if (n < 100) return T2[n / 10 | 0] + (n % 10 ? '-' + U[n % 10] : ''); if (n < 1000) return U[n / 100 | 0] + ' hundred' + (n % 100 ? ' and ' + words(n % 100) : ''); return 'thousands'; };

// Everything you did recently, for the Mimic: swings with their shapes, dashes, and where you walked.
export function record(W) {
  const S = W.S, P = W.P, E = S.echo ??= { sw: [], dash: [], trail: [], last: null, k: 0, dashing: false };
  if (P.swing?.fired && P.swing !== E.last) { E.last = P.swing; const d = P.swing.d; E.sw.push({ shape: d.shape, arc: d.arc, w: d.width, range: P.swing.range, fwd: d.fwd, heavy: !!d.heavy, combo: P.swing.i, count: d.count || 1, spread: d.spread || 0 }); if (E.sw.length > 8) E.sw.shift(); }
  const dashing = P.action === 'dash'; if (dashing && !E.dashing) { E.dash.push({ yaw: P.yaw, at: S.time }); if (E.dash.length > 4) E.dash.shift(); } E.dashing = dashing;
  if ((E.k -= W.dt) <= 0) { E.k = 0.25; E.trail.push({ x: P.x, z: P.z }); if (E.trail.length > 14) E.trail.shift(); }
}

// ---- Qettarak's court: the lieutenants' signatures, refolded ----
const scepter = { dur: 2.6, turn: 2.4, cues: [[0, -1], [0.95, 1]].map(([t0, s]) => [t0, (W, b) => { b.yaw = T(W, b); b.swing = s; H(W, b, { shape: 'cone', x: b.x, z: b.z, yaw: b.yaw + s * 0.25, r: 8, arc: 2.1, wind: t0 ? 0.75 : 0.95, dmg: 26, knock: 14, shake: 0.6, fx: 'scepter' }); }]),
  each(W, b, t) { const k = t % 0.95; if (t < 1.9 && k > 0.1 && k < 0.45) go(b, b.yaw, 3); else halt(b); } };
// Undertow's tide, but the safe islands are seams of gold that drift toward him.
const tide = (n) => ({ dur: 7, rest: 1.1, cues: [
  [0, (W, b) => { halt(b); const a = W.zd.arena, L = []; for (let k = 0; k < 50 && L.length < n; k++) { const x = W.R.range(a.x0 + 4, a.x1 - 4), z = W.R.range(a.z0 + 3, a.z1 - 3); if (L.every((s) => Math.hypot(s.x - x, s.z - z) > 10) && Math.hypot(x - b.x, z - b.z) > 9) L.push({ x, z, r: 2.6 }); }
    if (!L.length) L.push({ x: clamp(-b.x, a.x0 + 4, a.x1 - 4), z: CZ, r: 2.6 });
    W.S.safe = L; for (const s of L) W.hazard({ team: 'player', shape: 'circle', x: s.x, z: s.z, r: s.r, wind: 2.6, dmg: 0, safe: true, owner: b }); b.open = true; W.emit({ t: 'tide', on: true, x: b.x, z: b.z, wind: 2.6, islands: L, ink: true }); }],
  [2.6, (W, b) => { W.emit({ t: 'flood', x: b.x, z: b.z, ink: true }); if (!onIsland(W)) W.hurtPlayer(30 * b.dmg, { by: b, name: b.kind, x: b.x, z: b.z, knock: 6, status: ['chill', 2] }); }],
  [4, (W, b) => H(W, b, { shape: 'ring', x: b.x, z: b.z, r: 3, w: 1.3, grow: 10, live: 1.6, dmg: 16, knock: 8 })],
  [6.4, (W, b) => { W.S.safe = null; W.pull = null; W.emit({ t: 'tide', on: false, x: b.x, z: b.z }); }]],
  each(W, b, t) { halt(b); if (t < 2.6 || t > 6.4) return; for (const s of W.S.safe || []) { const dx = b.x - s.x, dz = b.z - s.z, d = Math.hypot(dx, dz); if (d > b.r + 3.5) { s.x += dx / d * 1.1 * W.dt; s.z += dz / d * 1.1 * W.dt; } }
    if (!onIsland(W) && (b.tk = (b.tk || 0) - W.dt) <= 0) { b.tk = 0.5; W.hurtPlayer(6 * b.dmg, { dot: true, name: b.kind }); } } });
// Flatline's blackout: the lights go and only the beat shows what is coming.
const BEAT = 0.42;
const blackout = (n) => ({ dur: BEAT * (n + 4), rest: 0.9, cues: [
  [0, (W, b) => { halt(b); W.S.strobe = 1; b.hidden = true; b.beatN = -1; W.emit({ t: 'strobe', on: true, x: b.x, z: b.z, beat: BEAT }); }],
  ...Array.from({ length: n }, (_, i) => [BEAT * (1 + i), (W, b) => { if (i % 2 === 0) H(W, b, { shape: 'circle', ...lead(W, 0.3), r: 2.3, wind: BEAT * 2, dmg: 20, knock: 7, strobe: true });
    if (i % 4 === 3) H(W, b, { shape: 'ring', x: b.x, z: b.z, r: 2, w: 1.2, grow: 11, live: 1.3, dmg: 16, knock: 8, strobe: true }); }]),
  [BEAT * (n / 2 | 0), (W, b) => { const a = W.zd.arena, p = inArena(W, W.P.x > 0 ? W.R.range(a.x0 + 3, -3) : W.R.range(3, a.x1 - 3), W.R.range(a.z0 + 2, a.z1 - 3), 4); W.emit({ t: 'hop', id: b.id, x0: b.x, z0: b.z, x: p.x, z: p.z, q: true }); b.x = b.px = p.x; b.z = b.pz = p.z; }],
  [BEAT * (n + 3), (W, b) => { W.S.strobe = 0; b.hidden = false; W.emit({ t: 'strobe', on: false, x: b.x, z: b.z }); }]],
  each(W, b, t) { halt(b); const k = Math.floor(t / BEAT); if (k !== b.beatN) { b.beatN = k; W.emit({ t: 'beat', id: b.kind, n: k, bar: k % 4 === 0, x: b.x, z: b.z }); } } });
// The Gardener's hedge, closed into a court of thorns round you, then a cross through the middle of it.
const roots = { dur: 3.6, rest: 1, cues: [[0, (W, b) => { halt(b); const c = inArena(W, W.P.x, W.P.z, 5), L = 10, h = L / 2;
  for (const [x, z, yaw] of [[c.x - h, c.z - h, 0], [c.x + h, c.z - h, 0], [c.x - h, c.z - h, PI2], [c.x - h, c.z + h, PI2]]) H(W, b, { shape: 'line', x, z, yaw, len: L, w: 1.3, wind: 1.2, dmg: 20, knock: 10, live: 5.5, dps: 10, fx: 'root', shake: 0.3 });
  b.court = c; }],
  [1.6, (W, b) => H(W, b, { shape: 'cross', x: b.court.x, z: b.court.z, yaw: W.R.chance(0.5) ? 0 : 0.785, len: 6, w: 1.4, wind: 1.1, dmg: 24, knock: 9, live: 2.5, dps: 8, fx: 'root' })]], each: halt };
// The 00:00's rail: his own line lights, he runs it, and ghost expresses cross the hall.
const railTo = (W, b, yaw) => { const a = W.zd.arena, sx = Math.sin(yaw), sz = Math.cos(yaw), tx = sx > 0.01 ? (a.x1 - b.x) / sx : sx < -0.01 ? (a.x0 - b.x) / sx : 99, tz = sz > 0.01 ? (a.z1 - b.z) / sz : sz < -0.01 ? (a.z0 - b.z) / sz : 99; return Math.max(6, Math.min(34, Math.min(tx, tz) + 3)); };
const express = (twice) => ({ dur: twice ? 4.8 : 3, rest: 1, cues: [
  ...[0, ...(twice ? [2.4] : [])].map((t0) => [t0, (W, b) => { halt(b); b.yaw = T(W, b); b.rl = railTo(W, b, b.yaw); const wind = t0 ? 1 : 1.3; H(W, b, { shape: 'line', x: b.x, z: b.z, yaw: b.yaw, len: b.rl, w: 3.4, wind, dmg: 32, knock: 16, status: ['chill', 2], fx: 'rail', shake: 0.7 }); W.emit({ t: 'rail', x: b.x, z: b.z, yaw: b.yaw, len: b.rl, wind });
    const a = W.zd.arena; for (const s of t0 ? [1] : [-1, 1]) { const z = clamp(W.P.z + s * (2.8 + W.R.range(0, 1.4)), a.z0 + 1.5, a.z1 - 1.5); H(W, b, { shape: 'line', x: a.x0 - 2, z, yaw: PI2, len: a.x1 - a.x0 + 4, w: 3, wind: wind + 0.35, dmg: 26, knock: 14, status: ['chill', 2], fx: 'express', shake: 0.4 }); } }])],
  each(W, b, t) { const run = (t0, w) => t > t0 + w && t < t0 + w + 0.95; if (run(0, 1.3) || twice && run(2.4, 1)) { go(b, b.yaw, 32); b.lift = 1; } else { halt(b); b.lift = 0; } } });
// Crucible's pour, from above: molten gold in a closing spiral round you, then one pour line.
const pour = { dur: 3.4, turn: 1.2, cues: [...Array.from({ length: 8 }, (_, i) => [0.2 + i * 0.16, (W, b) => { const a = i * 0.785 + (b.spin || 0), d = 5.5 - i * 0.45, p = inArena(W, W.P.x + Math.cos(a) * d, W.P.z + Math.sin(a) * d, 1);
  H(W, b, { shape: 'circle', ...p, r: 1.7, wind: 1.1, dmg: 18, knock: 4, lob: 'ember', from: { x: b.x, z: b.z, y: 14 }, status: ['burn', 3], pool: { live: 5, dps: 9, fx: 'slag' }, shake: 0.1 }); }]),
  [0, (W, b) => { b.spin = W.R.range(0, 6.283); }],
  [1.6, (W, b) => { b.yaw = T(W, b); H(W, b, { shape: 'line', x: b.x, z: b.z, yaw: b.yaw, len: 15, w: 2.4, wind: 1.1, dmg: 24, knock: 8, status: ['burn', 4], fx: 'pour' }); }],
  [2.7, (W, b) => { W.emit({ t: 'pour', x: b.x, z: b.z, yaw: b.yaw, n: 1 }); for (let d = 4; d <= 14; d += 2.5) { const p = inArena(W, b.x + Math.sin(b.yaw) * d, b.z + Math.cos(b.yaw) * d, 0.5); H(W, b, { shape: 'circle', ...p, r: 1.5, live: 6, dps: 10, fx: 'slag', quiet: true }); } }]].sort((p, q) => p[0] - q[0]), each: halt };
// Suture's stitch: pins round you, the nearest ties you to it, and he throws needles while you are held.
const stitch = { dur: 3.4, cues: [[0, (W, b) => { halt(b); b.pins = []; const a0 = W.R.range(0, 6.283); for (let i = 0; i < 4; i++) { const a = a0 + i * PI2, p = inArena(W, W.P.x + Math.cos(a) * 3.4, W.P.z + Math.sin(a) * 3.4, 1); b.pins.push(p); H(W, b, { shape: 'circle', ...p, r: 1.3, wind: 1, dmg: 16, knock: 4, status: ['bleed', 1], fx: 'pin' }); } }],
  [1, (W, b) => { let best = b.pins[0], bd = 1e9; for (const p of b.pins) { const d = Math.hypot(p.x - W.P.x, p.z - W.P.z); if (d < bd) { bd = d; best = p; } } W.S.tether = { x: best.x, z: best.z, len: 3, t: 4, by: b }; W.emit({ t: 'tether', on: true, x: best.x, z: best.z, len: 3 }); }],
  ...[1.6, 2.4].map((t0) => [t0, (W, b) => { b.yaw = T(W, b); for (let i = 0; i < 5; i++) H(W, b, { shape: 'line', x: b.x, z: b.z, yaw: b.yaw + (i / 4 - 0.5) * 0.8, len: 15, w: 0.5, wind: 0.7, dmg: 0 }); b.volley = W.S.time + 0.7; }]),
  ...[2.3, 3.1].map((t0) => [t0, (W, b) => { for (let i = 0; i < 5; i++) W.shoot({ team: 'foe', kind: 'needle', x: b.x, z: b.z, yaw: b.yaw + (i / 4 - 0.5) * 0.8, speed: 16, life: 1.1, r: 0.45, dmg: 18 * b.dmg, owner: b, name: b.kind, status: ['bleed', 1], knock: 3 }); }])], each: halt };
// His own: the edge of the domain folds in toward the middle of the hall, and the outside hurts.
const fold = (walls) => ({ dur: 7.6, rest: 1, cues: [
  [0, (W, b) => { halt(b); W.S.fold = { x: 0, z: CZ, r0: 25, r1: walls ? 9 : 7.5, r: 25, t: 0, wind: 2.4, hold: 3.6, out: 1.2 }; W.emit({ t: 'fold', on: true, x: 0, z: CZ, r0: 25, r1: W.S.fold.r1, wind: 2.4 }); b.open = true; }],
  ...(walls ? [[2.6, (W, b) => wallsAt(W, b, 2, 1.1)]] : []),
  [2.4, (W, b) => H(W, b, { shape: 'ring', x: 0, z: CZ, r: 1, w: 1.2, grow: 7, live: 1.1, dmg: 16, knock: 6 })]], each: halt });
// Chunks of the city fold up out of the floor like the pages of a pop-up book and stand there as walls.
const KINDS = ['ashfall', 'drowned', 'neon', 'overgrowth', 'frost', 'slag', 'vesper', 'carnival', 'heights'];
function wallsAt(W, b, n, wind) {
  const S = W.S, a = W.zd.arena; S.walls ??= [];
  const ang = W.R.int(0, 1) ? 0 : PI2, P = W.P;
  for (let i = 0; i < n; i++) {
    const s = i % 2 ? 1 : -1, off = 3 + W.R.range(0, 1.5), len = 8 + W.R.range(0, 3);
    let x, z, yaw; if (ang === 0) { yaw = PI2; x = clamp(P.x - len / 2 + W.R.range(-2, 2), a.x0, a.x1 - len); z = clamp(P.z + s * off, a.z0 + 1, a.z1 - 1); } else { yaw = 0; z = clamp(P.z - len / 2 + W.R.range(-1.5, 1.5), a.z0, a.z1 - len); x = clamp(P.x + s * off, a.x0 + 1, a.x1 - 1); }
    const h = H(W, b, { shape: 'line', x, z, yaw, len, w: 1.8, wind, dmg: 30, knock: 14, shake: 0.6, fx: 'wall' });
    const w = { id: h.id, x, z, yaw, len, w: 1.8, t: 0, wind, live: 6.5, kind: KINDS[W.R.int(0, KINDS.length - 1)] }; S.walls.push(w);
    W.emit({ t: 'foldWall', id: h.id, x, z, yaw, len, w: 1.8, wind, live: w.live, kind: w.kind });
  }
}
const walls = (n) => ({ dur: 2.8, rest: 0.9, cues: [[0, (W, b) => { halt(b); b.open = true; wallsAt(W, b, n, 1.3); }], [1.5, (W, b) => { b.yaw = T(W, b); H(W, b, { shape: 'line', x: b.x, z: b.z, yaw: b.yaw, len: 16, w: 2.2, wind: 0.9, dmg: 22, knock: 10, fx: 'scepter' }); }]], each: halt });
// He mirrors you through the middle of the hall, and strikes where you stand from the other side.
const mirror = { dur: 6, rest: 1, cues: [[0, (W, b) => { b.mirror = 1; W.emit({ t: 'mirror', on: true, x: b.x, z: b.z, cx: 0, cz: CZ }); }],
  ...[1.1, 2.2, 3.3, 4.4].map((t0, i) => [t0, (W, b) => { if (i === 3) { b.yaw = T(W, b); H(W, b, { shape: 'line', x: b.x, z: b.z, yaw: b.yaw, len: Math.hypot(W.P.x - b.x, W.P.z - b.z) + 3, w: 2.6, wind: 0.9, dmg: 30, knock: 14, fx: 'mirror', shake: 0.6 }); }
    else H(W, b, { shape: 'cross', x: W.P.x, z: W.P.z, yaw: i * 0.785, len: 6, w: 1.5, wind: 0.85, dmg: 22, knock: 8, fx: 'mirror' }); }]),
  [5.6, (W, b) => { b.mirror = 0; W.emit({ t: 'mirror', on: false, x: b.x, z: b.z }); }]],
  each(W, b, t) { if (t > 5.6) { halt(b); return; } const a = W.zd.arena, mx = clamp(-W.P.x, a.x0 + 2, a.x1 - 2), mz = clamp(2 * CZ - W.P.z, a.z0 + 1.5, a.z1 - 1.5), k = Math.min(1, W.dt * 7); b.wx = (mx - b.x) * k / W.dt; b.wz = (mz - b.z) * k / W.dt; b.yaw = T(W, b); } };
const court = { dur: 2.4, rest: 1, need: (W) => W.S.foes.length < 18, cues: [[0.8, (W, b) => { const k = b.phase > 1 ? ['brute10', 'folded', 'gilt', 'gilt'] : ['gilt', 'folded', 'gilt']; k.forEach((kind, i) => { const a = b.yaw + (i - (k.length - 1) / 2) * 0.8, p = inArena(W, b.x + Math.sin(a) * 5, b.z + Math.cos(a) * 5, 1); add(W, b, kind, p.x, p.z, { pop: true, from: { x: b.x, z: b.z, y: 7 } }); }); W.emit({ t: 'court', x: b.x, z: b.z }); }]], each: halt };

// The reveal, in seconds from the moment his life hits zero. Lines: [t, who, text].
export const REVEAL = { dur: 20, glitch: [0.8, 4.4], peel: 4.6, rise: 7, turn: 9.6, end: 19.2,
  lines: [[1.4, 'Qettarak', 'No. No, I am the one who folds —'], [3.2, 'Qettarak', 'I am the one who f— who f— who'], [5.2, '', 'The crown is empty. It always was.'],
    [9.8, 'The Mimic', 'Hold still. I nearly have your shape.'], [12.6, 'The Mimic', 'He sent me to wear him. You came all this way for a coat.'], [15.6, 'The Mimic', 'The real one is still out there, folding. Let me show you what you look like.']] };

export const CHOROCH = {
  lt10: { ...base, name: 'Qettarak', plate: 'Qettarak (Ket-uh-rak)', title: 'The Foldish', obj: 'Unfold Qettarak', hp: 14000, hpK: 0.016, dmgK: 0.12, addHp: 0.5, r: 4, h: 15, speed: 2.1, at: { x: 0, z: -5.9 }, seatY: 0.75,
    intro: 7.6, stagger: 2.6, enrage: 240, husk: true, final: true, guard, camZ: -3.5,
    line: 'So you are the little light. I felt every time you pushed my dark back.',
    phaseLines: ['', 'The crown splits. His court answers', 'He stops pretending to have a shape', 'The fold tightens. There is no outside'],
    phases: [
      { at: 0.75, rest: 1.25, speed: 1, moves: [['scepter', 3], ['tide', 2], ['roots', 2], ['express', 2], ['walls', 2], ['court', 1]] },
      { at: 0.5, rest: 1.05, speed: 1.15, moves: [['scepter', 2], ['blackout', 3], ['pour', 3], ['stitch', 2], ['fold', 2], ['express', 1]] },
      { at: 0.25, rest: 0.95, speed: 1.25, moves: [['scepter', 2], ['mirror', 2], ['walls2', 2], ['tide', 1.5], ['roots', 1.5], ['pour', 1.5], ['stitch', 1.5]] },
      { at: 0, rest: 0.8, speed: 1.4, moves: [['scepter', 1], ['fold2', 3], ['mirror', 1.5], ['blackout2', 2], ['express2', 2], ['stitch', 1], ['pour', 1], ['court', 1]] }],
    moves: { scepter, tide: tide(2), blackout: blackout(10), blackout2: blackout(14), roots, express: express(false), express2: express(true), pour, stitch, fold: fold(false), fold2: fold(true), walls: walls(2), walls2: walls(3), mirror, court },
    // He sits until the last two seconds, then rises and steps down off the dais.
    introStep(W, b) { const t = b.t; if (!b.said2 && t > 3.3) { b.said2 = 1; const n = W.S.kills; line(W, b, `${n ? words(n)[0].toUpperCase() + words(n).slice(1) + ' of my subjects, purified' : 'Not one of my subjects touched'}. Your domain is a candle in my pocket.`, 'Qettarak', 3.6); }
      const k = clamp((t - 5.6) / 1.8, 0, 1); b.z = b.pz = -5.9 + 4.4 * k * k * (3 - 2 * k); b.y = 0.75 * (1 - k); b.yaw = 0; b.seated = k <= 0; },
    onPhase(W, b) { const k = [[], ['gilt', 'folded', 'gilt'], ['folded', 'brute10', 'folded'], ['gilt', 'gilt', 'folded', 'gilt']][b.phase] || []; k.forEach((kind, i) => { const a = (i / k.length) * 6.283, p = inArena(W, b.x + Math.cos(a) * 6, b.z + Math.sin(a) * 6, 1); add(W, b, kind, p.x, p.z, { pop: true, from: { x: b.x, z: b.z, y: 8 } }); }); },
    tick(W, b, dt) {
      const S = W.S, P = W.P; record(W); capBurn(W, b);
      if (b.act !== 'move') { if (S.safe) { S.safe = null; W.emit({ t: 'tide', on: false, x: b.x, z: b.z }); } if (S.strobe) { S.strobe = 0; b.hidden = false; W.emit({ t: 'strobe', on: false, x: b.x, z: b.z }); } if (b.mirror) { b.mirror = 0; W.emit({ t: 'mirror', on: false, x: b.x, z: b.z }); } }
      const tt = S.tether; if (tt) { tt.t -= dt; const dx = tt.x - P.x, dz = tt.z - P.z, d = Math.hypot(dx, dz) || 1;
        if (tt.t <= 0 || b.act === 'stagger') { S.tether = null; W.pull = null; W.emit({ t: 'tether', on: false, x: tt.x, z: tt.z }); }
        else if (d > tt.len) { const k = Math.min(11, (d - tt.len) * 7); W.pull = { x: dx / d * k, z: dz / d * k }; } else W.pull = null; }
      stepFold(W, b, dt); stepWalls(W, dt);
    },
    onDown: startReveal,
    husk: stepReveal,
  },
};

function stepFold(W, b, dt) {
  const S = W.S, f = S.fold; if (!f) return; f.t += dt; const P = W.P, end = f.wind + f.hold + f.out;
  f.r = f.t < f.wind ? f.r0 + (f.r1 - f.r0) * (1 - (1 - f.t / f.wind) ** 2) : f.t < f.wind + f.hold ? f.r1 : f.r1 + (f.r0 - f.r1) * Math.min(1, (f.t - f.wind - f.hold) / f.out);
  if (f.t >= end || b.act === 'stagger') { S.fold = null; W.emit({ t: 'fold', on: false, x: f.x, z: f.z }); return; }
  const dx = P.x - f.x, dz = P.z - f.z, d = Math.hypot(dx, dz) || 1;
  if (d > f.r && P.hp > 0) { if (P.action !== 'dash') { W.dragX -= dx / d * Math.min(6, (d - f.r) * 4); W.dragZ -= dz / d * Math.min(6, (d - f.r) * 4); } if ((f.k = (f.k || 0) - dt) <= 0) { f.k = 0.4; W.hurtPlayer(10 * b.dmg, { dot: true, name: b.kind }); } }
}
// A standing wall is solid to you: you are pushed out of it along its short side.
const wsh = { shape: 'line', x: 0, z: 0, yaw: 0, len: 0, w: 0 };
function stepWalls(W, dt) {
  const S = W.S, L = S.walls; if (!L?.length) return; const P = W.P;
  for (const w of L) { w.t += dt; if (w.t < w.wind || P.action === 'dash') continue; wsh.x = w.x; wsh.z = w.z; wsh.yaw = w.yaw; wsh.len = w.len; wsh.w = w.w;
    if (touches(wsh, P.x, P.z, P.r)) { const s = Math.sin(w.yaw), c = Math.cos(w.yaw), q = (P.x - w.x) * c - (P.z - w.z) * s, push = (w.w / 2 + P.r - Math.abs(q)) * (q < 0 ? -1 : 1); P.x += c * push; P.z -= s * push; } }
  let n = 0; for (const w of L) if (w.t < w.wind + w.live) L[n++] = w; L.length = n;
}

function clearArena(W) { const S = W.S; S.hazards.length = 0; S.safe = null; S.tether = null; S.strobe = 0; S.fold = null; S.walls = []; W.pull = null; }
function startReveal(W, b) {
  const S = W.S; b.dead = false; b.hp = 0.0001; b.act = 'husk'; b.t = 0; b.immune = true; b.ghost = true; b.open = false; b.lift = 0; b.move = null; b.wx = b.wz = 0; b.hidden = false; b.mirror = 0;
  clearArena(W); for (const e of S.foes) if (e !== b && !e.boss) W.killFoe(e, { purify: true });
  W.P.inv = 99; S.run.kills[b.kind] = 1; S.reveal = { t: 0, dur: REVEAL.dur, li: 0, step: 0, skip: false, x: b.x, z: b.z, husk: b, mimic: null };
  S.cine = { kind: 'reveal', t: 0, dur: 1e9, x: b.x, z: b.z - 2, name: '', title: '' };
  W.emit({ t: 'reveal', on: true, x: b.x, z: b.z, dur: REVEAL.dur });
  return true;
}
function stepReveal(W, b, dt) {
  const S = W.S, R = S.reveal; if (!R) return; R.t += dt; const t = R.t;
  if (R.skip && t < REVEAL.end) { if (R.step < 3) rise(W, b, R); R.t = REVEAL.end; W.emit({ t: 'revealSkip' }); }
  if (R.step === 0 && t >= REVEAL.glitch[0]) { R.step = 1; W.emit({ t: 'freeze', id: b.id, x: b.x, z: b.z }); }
  if (R.step >= 1 && R.step < 2 && t < REVEAL.glitch[1] && (R.g = (R.g || 0) - dt) <= 0) { R.g = 0.32; W.emit({ t: 'glitch', x: b.x + W.R.range(-2, 2), z: b.z, k: t / REVEAL.glitch[1] }); }
  if (R.step === 1 && t >= REVEAL.peel) { R.step = 2; b.peeled = 1; W.emit({ t: 'peel', x: b.x, z: b.z }); dropLoot(W, b, 'lt10'); }
  if (R.step === 2 && t >= REVEAL.rise) rise(W, b, R);
  while (R.li < REVEAL.lines.length && t >= REVEAL.lines[R.li][0]) { const [, who, text] = REVEAL.lines[R.li++]; if (!R.skip) line(W, b, text, who, 2.7); }
  const m = R.mimic; if (m && R.step === 3) { const k = clamp((t - REVEAL.rise) / 2.2, 0, 1); m.y = -3.5 * (1 - k) + Math.sin(k * 3.14) * 1.2; m.z = m.pz = b.z + 1.4 * k; m.yaw = t < REVEAL.turn ? Math.PI + Math.sin(t * 3) * 0.3 : Math.PI + clamp((t - REVEAL.turn) / 1.2, 0, 1) * Math.PI; m.pose = t > REVEAL.turn + 4 ? 'cast' : 'idle'; m.pt = t - REVEAL.turn - 4; m.pdur = 3; }
  if (t >= REVEAL.end && R.step < 4) {
    R.step = 4; const mm = R.mimic; mm.y = 0; mm.z = mm.pz = b.z + 2; mm.yaw = 0; mm.act = 'intro'; mm.t = 0; mm.dur = 2.2; mm.pose = 'idle'; S.reveal = null;
    S.cine = { kind: 'boss', t: 0, dur: 2.2, x: mm.x, z: mm.z, name: mm.def.name, title: mm.def.title }; W.P.inv = 1;
    W.emit({ t: 'reveal', on: false, x: b.x, z: b.z }); W.emit({ t: 'bossIntro', id: mm.kind, x: mm.x, z: mm.z, name: mm.def.name, title: mm.def.title, line: mm.def.line, mini: false, dur: 2.2 });
  }
}
function rise(W, b, R) { R.step = 3; if (!b.peeled) { b.peeled = 1; W.emit({ t: 'peel', x: b.x, z: b.z }); dropLoot(W, b, 'lt10'); } const m = W.spawnBoss('mimic10', b.x, b.z + 0.2, { quiet: true, id: -3 }); m.act = 'emerge'; m.immune = true; m.y = -3.5; R.mimic = m; W.emit({ t: 'mimicRise', id: m.id, x: m.x, z: m.z }); }
function dropLoot(W, b, kind) { W.bossLoot(kind).forEach((it, i) => W.dropItem(it, b.x + (i % 2 ? 1 : -1) * (6 + (i >> 1) * 1.5), b.z + 4, true)); }

// ---- The Mimic: it fights with your weapon and your own recent moves ----
const MW = 1.7;
function swingHazard(W, b, s, wind) {
  const yaw = b.yaw, x = b.x, z = b.z, r = s.range * MW;
  if (s.shape === 'thrust') return H(W, b, { shape: 'line', x, z, yaw, len: r, w: s.w * MW, wind, dmg: s.heavy ? 26 : 18, knock: 8, fx: 'copy' });
  if (s.shape === 'slam') return H(W, b, { shape: 'circle', x: x + Math.sin(yaw) * s.fwd * MW, z: z + Math.cos(yaw) * s.fwd * MW, r: r * 0.9, wind, dmg: s.heavy ? 28 : 20, knock: 12, fx: 'copy', shake: 0.4 });
  if (s.shape === 'shot') { for (let i = 0; i < s.count; i++) H(W, b, { shape: 'line', x, z, yaw: yaw + (i - (s.count - 1) / 2) * s.spread, len: Math.min(14, r), w: 0.6, wind, dmg: 0 }); b.shots = { at: W.S.time + wind, s }; return null; }
  return H(W, b, { shape: 'cone', x, z, yaw, r: Math.min(7, r), arc: Math.min(5.5, s.arc * 1.1), wind, dmg: s.heavy ? 26 : 18, knock: 9, fx: 'copy' });
}
const swingsOf = (W) => { const E = W.S.echo, w = WEAPONS[W.P.weapon] || WEAPONS.sword; return E?.sw.length ? E.sw : w.swings.map((d, i) => ({ shape: d.shape, arc: d.arc, w: d.width, range: w.range * (d.reach || 1), fwd: d.fwd, heavy: !!d.heavy, combo: i, count: d.count || 1, spread: d.spread || 0 })); };
const copy = (n, gap, wind) => ({ dur: 0.3 + n * gap + wind + 0.4, cues: Array.from({ length: n }, (_, i) => [0.2 + i * gap, (W, b) => {
  const L = swingsOf(W), s = L[Math.max(0, L.length - n + i) % L.length]; b.yaw = T(W, b); swingHazard(W, b, s, wind); b.pose = 'slash'; b.pt = 0; b.pdur = wind + 0.25; b.combo = s.combo; b.shape = s.shape; b.pwind = wind / b.pdur; b.lunge = 0.15;
  W.emit({ t: 'mimicCopy', x: b.x, z: b.z, shape: s.shape, weapon: W.P.weapon }); }]),
  each(W, b) { if (b.lunge > 0) { b.lunge -= W.dt; go(b, b.yaw, 5); } else halt(b); if (b.shots && W.S.time >= b.shots.at) { const s = b.shots.s; b.shots = null; for (let i = 0; i < s.count; i++) W.shoot({ team: 'foe', kind: 'bolt', x: b.x, z: b.z, yaw: b.yaw + (i - (s.count - 1) / 2) * s.spread, speed: 17, life: 0.9, r: 0.5, dmg: 18 * b.dmg, owner: b, name: b.kind, knock: 4 }); } } });
// It walks the path you walked, and every step you took becomes a mark that goes off in order.
const echo = { dur: 3, rest: 0.9, cues: [[0, (W, b) => { halt(b); const L = (W.S.echo?.trail || []).slice(-12); if (L.length < 3) for (let i = 0; i < 6; i++) L.push({ x: W.P.x + Math.cos(i) * 2, z: W.P.z + Math.sin(i) * 2 });
  L.forEach((p, i) => H(W, b, { shape: 'circle', ...inArena(W, p.x, p.z, 1), r: 1.5, wind: 0.7 + i * 0.12, dmg: 16, knock: 5, fx: 'echo' })); b.pose = 'cast'; b.pt = 0; b.pdur = 1.4; W.emit({ t: 'mimicEcho', x: b.x, z: b.z, n: L.length }); }]], each: halt };
// Your last dash, taken back at you.
const dash = { dur: 2, rest: 0.8, cues: [[0, (W, b) => { halt(b); b.yaw = T(W, b); b.dl = Math.min(13, Math.hypot(W.P.x - b.x, W.P.z - b.z) + 3); H(W, b, { shape: 'line', x: b.x, z: b.z, yaw: b.yaw, len: b.dl, w: 2.2, wind: 0.75, dmg: 24, knock: 12, fx: 'copy', shake: 0.4 }); b.pose = 'idle'; }],
  [0.75, (W, b) => { b.pose = 'dash'; b.pt = 0; b.pdur = 0.45; W.emit({ t: 'dash', x: b.x, z: b.z, yaw: b.yaw, mimic: true }); }],
  [1.2, (W, b) => { if ((W.S.echo?.dash.length || 0) < 2) return; b.yaw = T(W, b); H(W, b, { shape: 'line', x: b.x, z: b.z, yaw: b.yaw, len: 10, w: 2.2, wind: 0.5, dmg: 20, knock: 10, fx: 'copy' }); b.redash = 1; }]],
  each(W, b, t) { if (t > 0.75 && t < 0.75 + b.dl / 30) go(b, b.yaw, 30); else if (b.redash && t > 1.7 && t < 1.7 + 0.3) go(b, b.yaw, 30); else halt(b); if (t > 1.95) b.redash = 0; } };
// Your first skill, copied.
const skill = { dur: 1.8, rest: 0.9, cues: [[0, (W, b) => { halt(b); b.pose = 'cast'; b.pt = 0; b.pdur = 1; const id = W.P.skills[0]?.id || 'pulse'; b.copied = id;
  if (id === 'swallows' || id === 'volley') { b.yaw = T(W, b); for (let i = 0; i < 6; i++) H(W, b, { shape: 'line', x: b.x, z: b.z, yaw: b.yaw + (i / 5 - 0.5) * 1.4, len: 12, w: 0.6, wind: 0.8, dmg: 0 }); }
  else H(W, b, { shape: 'circle', x: b.x, z: b.z, r: 6, wind: 0.9, dmg: 26, knock: 16, fx: 'copy', shake: 0.6 }); W.emit({ t: 'mimicSkill', id, x: b.x, z: b.z }); }],
  [0.8, (W, b) => { if (b.copied === 'swallows' || b.copied === 'volley') for (let i = 0; i < 6; i++) W.shoot({ team: 'foe', kind: 'blade', x: b.x, z: b.z, yaw: b.yaw + (i / 5 - 0.5) * 1.4, speed: 14, life: 0.9, r: 0.5, dmg: 16 * b.dmg, owner: b, name: b.kind, knock: 3 }); }]], each: halt };

export const MIMIC = {
  mimic10: { ...base, name: 'The Mimic', title: 'What was wearing him', obj: 'Break the Mimic', hp: 14000, hpK: 0.008, dmgK: 0.12, r: 1.3, h: 5.6, speed: 5.4, intro: 2.2, stagger: 1.6, death: 4.2, enrage: 70, solid: true, body: 'mimic10', small: true, final: true, guard,
    line: 'It wears your face now. It is holding your weapon.', phaseLines: ['', 'It has learned your rhythm'],
    phases: [
      { at: 0.5, rest: 0.85, speed: 1, moves: [['copy', 3], ['echo', 2], ['dash', 2], ['skill', 1.5]] },
      { at: 0, rest: 0.6, speed: 1.25, moves: [['copy2', 3], ['echo', 2], ['dash', 2], ['skill', 1.5]] }],
    moves: { copy: copy(3, 0.55, 0.5), copy2: copy(5, 0.42, 0.42), echo, dash, skill },
    tick(W, b) { record(W); capBurn(W, b); b.pt = (b.pt || 0) + W.dt; b.walk = (b.walk || 0) + (b.moved || 0) * W.dt * 1.75; if (b.act !== 'move' && b.pose !== 'idle' && b.pt > (b.pdur || 0)) b.pose = 'idle'; },
    onGone(W, b) { W.emit({ t: 'unfold', x: b.x, z: b.z }); },
  },
};

for (const D of [CHOROCH, MIMIC]) for (const id in D) for (const m of Object.values(D[id].moves)) m.cues.sort((p, q) => p[0] - q[0]);

export const FINAL_LOOT = {
  lt10: { uniques: ['foldedSceptre', 'emptyCrown'], sets: ['regalia'] },
  mimic10: { uniques: ['mimicsGrin', 'secondSkin'], sets: ['regalia'] },
};
// The full clear, kept in meta. The title is worn for good; lane 9 owns the rest of the titles.
export const FINAL = { title: { id: 'mimicBreaker', name: 'Mimic-Breaker', text: '+6% damage, +6% life. You broke the thing that wore him.', mods: () => [{ s: 'dmg', inc: 0.06 }, { s: 'maxHp', inc: 0.06 }] }, reward: 'mimicsGrin' };
