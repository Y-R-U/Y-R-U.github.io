// The lieutenants of Dimensions 5-7. Same script shape as lieutenants.js (js/sim/boss.js runs them).
import { T, ahead, clamp, inArena, H, lead, halt, base, onIsland } from './lieutenants.js';
import { touches } from '../sim/combat.js';
const PI2 = Math.PI / 2;
// Their adds are scaled with them (def.dmgK, def.addHp): the zone curve alone would make a summoned wheelchair a one-shot.
const add = (W, b, kind, x, z, o = {}) => { const e = W.spawnFoe(kind, x, z, o); if (e) { e.hp = e.maxHp = e.maxHp * (b.def.addHp || 1); e.dmg *= b.def.dmgK || 1; } return e; };
const call = (W, b, kinds, r = 5) => { if (W.S.foes.length > 30) return; kinds.forEach((k, i) => { const a = b.yaw + (i - (kinds.length - 1) / 2) * 0.8, p = inArena(W, b.x + Math.sin(a) * r, b.z + Math.cos(a) * r, 1); add(W, b, k, p.x, p.z, { pop: true, from: { x: b.x, z: b.z, y: 5 } }); }); };
const go = (b, yaw, v) => { b.wx = Math.sin(yaw) * v; b.wz = Math.cos(yaw) * v; };
const railTo = (W, b, yaw) => { const a = W.zd.arena, sx = Math.sin(yaw), sz = Math.cos(yaw), tx = sx > 0.01 ? (a.x1 - b.x) / sx : sx < -0.01 ? (a.x0 - b.x) / sx : 99, tz = sz > 0.01 ? (a.z1 - b.z) / sz : sz < -0.01 ? (a.z0 - b.z) / sz : 99; return Math.max(6, Math.min(30, Math.min(tx, tz) + 3)); };

// ---- Dimension 5: The 00:00 ----
// Rails light up, then a train runs them. His own rail is the line he charges down; the others carry ghost expresses.
const rail = (W, b, x, z, yaw, len, wind, dmg, ghost) => H(W, b, { shape: 'line', x, z, yaw, len, w: 3, wind, dmg, knock: 16, status: ['chill', 2], fx: ghost ? 'express' : 'rail', shake: ghost ? 0.4 : 0.7 });
const ghostRail = (W, b, dz, wind) => { const a = W.zd.arena, z = clamp(W.P.z + dz, a.z0 + 1.5, a.z1 - 1.5); rail(W, b, a.x0 - 2, z, PI2, a.x1 - a.x0 + 4, wind, 24, true); };
const rails = (n, twice) => ({ dur: twice ? 4.6 : 2.9, rest: 1.1, cues: [
  [0, (W, b) => { halt(b); b.yaw = T(W, b); b.rl = railTo(W, b, b.yaw); rail(W, b, b.x, b.z, b.yaw, b.rl, 1.3, 30); W.emit({ t: 'rail', x: b.x, z: b.z, yaw: b.yaw, len: b.rl, wind: 1.3 }); for (let i = 1; i < n; i++) ghostRail(W, b, (i % 2 ? 1 : -1) * (2.6 + 2.2 * (i >> 1)) + W.R.range(-0.6, 0.6), 1.5 + i * 0.25); }],
  ...(twice ? [[2.4, (W, b) => { halt(b); b.yaw = T(W, b); b.rl = railTo(W, b, b.yaw); rail(W, b, b.x, b.z, b.yaw, b.rl, 0.95, 30); W.emit({ t: 'rail', x: b.x, z: b.z, yaw: b.yaw, len: b.rl, wind: 0.95 }); ghostRail(W, b, W.R.range(-3, 3), 1.2); }]] : [])],
  each(W, b, t) { const run = (t0) => t > t0 && t < t0 + 0.9; if (run(1.3) || twice && run(3.35)) { go(b, b.yaw, 30); b.lift = 1; } else { halt(b); b.lift = 0; } } });
const legs = (n) => ({ dur: 0.9 + n * 0.32, turn: 1.5, cues: Array.from({ length: n }, (_, i) => [0.15 + i * 0.32, (W, b) => { b.leg = i; const p = i % 2 ? lead(W, 0.5) : { x: W.P.x, z: W.P.z }; H(W, b, { shape: 'circle', ...p, r: 1.8, wind: 0.75, dmg: 18, knock: 8, status: ['chill', 1], fx: 'leg', shake: 0.25 }); }]), each: halt });
// The departure board counts down; at 00:00 expresses run every platform but the one it named.
const board = (lanes, secs) => ({ dur: secs + 2, rest: 1, cues: [
  [0, (W, b) => { halt(b); const a = W.zd.arena, w = (a.x1 - a.x0) / lanes, k = W.R.int(0, lanes - 1), S = W.S; b.lanes = [];
    for (let i = 0; i < lanes; i++) { const x = a.x0 + w * (i + 0.5); if (i === k) { S.safe = [{ x, z: (a.z0 + a.z1) / 2, r: w * 0.42 }]; W.hazard({ team: 'player', shape: 'line', x, z: a.z0, yaw: 0, len: a.z1 - a.z0, w: w - 1, wind: secs, dmg: 0, safe: true, owner: b }); } else b.lanes.push(H(W, b, { shape: 'line', x, z: a.z0 - 2, yaw: 0, len: a.z1 - a.z0 + 4, w: w - 0.6, wind: secs, dmg: 34, knock: 14, status: ['chill', 3], fx: 'express', shake: 1 })); }
    b.open = true; W.emit({ t: 'board', on: true, x: b.x, z: b.z, lane: k, lanes, secs, x0: a.x0, w }); }],
  ...Array.from({ length: Math.ceil(secs) }, (_, i) => [secs - Math.ceil(secs) + i, (W, b) => W.emit({ t: 'countdown', n: Math.ceil(secs) - i, x: b.x, z: b.z })]),
  [secs, (W, b) => W.emit({ t: 'countdown', n: 0, x: b.x, z: b.z })],
  [secs + 1.2, (W, b) => { W.S.safe = null; W.emit({ t: 'board', on: false, x: b.x, z: b.z }); }]], each: halt });
const uncouple = (n) => ({ dur: 3.2, rest: 1, need: (W) => W.S.foes.length < 22, cues: [
  [0.4, (W, b) => { b.open = true; b.cars = []; for (let i = 0; i < n; i++) { const p = inArena(W, ...(i ? [W.P.x + W.R.range(-6, 6), W.P.z + W.R.range(-3, 3)] : [W.P.x + W.P.vx * 0.6, W.P.z + W.P.vz * 0.6]), 2.5); b.cars.push(p);
    H(W, b, { shape: 'circle', ...p, r: 2.6, wind: 1.4 + i * 0.2, dmg: 24, knock: 12, lob: 'carriage', from: { x: b.x, z: b.z - 2, y: 6 }, shake: 0.6, pool: { live: 5, dps: 5, fx: 'ice' } }); } W.emit({ t: 'uncouple', x: b.x, z: b.z, n }); }],
  [2.1, (W, b) => { for (const p of b.cars || []) { if (W.S.foes.length > 26) break; for (const k of ['commuter', 'luggage', 'luggage']) add(W, b, k, p.x + W.R.range(-1.2, 1.2), p.z + W.R.range(-1, 1), { pop: true }); } b.cars = null; }]], each: halt });
const frost = (n) => ({ dur: 2.4, turn: 2, cues: [[0, (W, b) => { b.yaw = T(W, b); H(W, b, { shape: 'cone', x: b.x, z: b.z, yaw: b.yaw, r: 9.5, arc: 1.25, wind: 1.05, dmg: 22, knock: 10, status: ['chill', 3], fx: 'frost' }); }],
  [1.05, (W, b) => { W.emit({ t: 'whistle', x: b.x, z: b.z, yaw: b.yaw }); for (let i = 0; i < n; i++) { const a = b.yaw + (i / (n - 1) - 0.5) * 1.1, d = 4 + (i % 2) * 3; H(W, b, { shape: 'circle', ...ahead(b, d, a), r: 1.8, live: 5, dps: 5, fx: 'ice', quiet: true, drag: 0 }); } }]], each: halt });

export const LIEUTENANTS_B = {
  lt5: { ...base, name: 'The 00:00', title: 'Lieutenant of Last Platform', line: 'Mind the gap. Cho’roch sold every ticket in the city, and none of them go home.',
    obj: 'Derail The 00:00', hp: 14000, hpK: 0.29, dmgK: 0.95, addHp: 0.6, r: 3.6, h: 12, speed: 2.2, phaseLines: ['', 'It unfolds another pair of legs', 'Last call: the carriages come loose'],
    phases: [
      { at: 0.67, rest: 1.2, speed: 1, moves: [['legs', 3], ['rails', 3], ['frost', 2]] },
      { at: 0.34, rest: 1, speed: 1.2, moves: [['legs', 2], ['rails', 2], ['frost', 2], ['board', 3], ['uncouple', 2]] },
      { at: 0, rest: 0.8, speed: 1.35, moves: [['legs2', 2], ['rails2', 3], ['frost', 1], ['board2', 2], ['uncouple2', 2]] }],
    moves: { legs: legs(4), legs2: legs(6), rails: rails(2), rails2: rails(3, true), frost: frost(4), board: board(3, 5), board2: board(4, 3.6), uncouple: uncouple(1), uncouple2: uncouple(2) },
    onPhase(W, b) { call(W, b, b.phase === 1 ? ['commuter', 'luggage', 'commuter'] : ['commuter', 'rime', 'commuter']); },
    tick(W, b) { if (b.act !== 'move' && W.S.safe) { W.S.safe = null; W.emit({ t: 'board', on: false, x: b.x, z: b.z }); } },
  },
};

// ---- Dimension 6: Foreman Crucible ----
const pour = (n) => ({ dur: 2.6, turn: 1.5, cues: [[0, (W, b) => { b.yaw = T(W, b); b.pours = []; for (let i = 0; i < n; i++) { const y = b.yaw + (i - (n - 1) / 2) * 0.5; b.pours.push(y); H(W, b, { shape: 'line', x: b.x, z: b.z, yaw: y, len: 14, w: 2.2, wind: 1.15, dmg: 22, knock: 8, status: ['burn', 4], fx: 'pour' }); } }],
  [1.15, (W, b) => { W.emit({ t: 'pour', x: b.x, z: b.z, yaw: b.yaw, n: b.pours.length }); for (const y of b.pours) for (let d = 4; d <= 13; d += 3) { const p = inArena(W, b.x + Math.sin(y) * d, b.z + Math.cos(y) * d, 0.5); H(W, b, { shape: 'circle', ...p, r: 1.5, live: 7, dps: 10, fx: 'slag', quiet: true }); } }]], each: halt });
// Two belts through where you stand carry you toward a press at their far end.
const belts = { dur: 3, rest: 0.9, cues: [[0, (W, b) => { halt(b); const a = W.zd.arena, dir = W.P.x > 0 ? 1 : -1, zs = [W.P.z, W.P.z + (W.P.z > (a.z0 + a.z1) / 2 ? -5 : 5)];
  for (const [i, z0] of zs.entries()) { const z = clamp(z0, a.z0 + 1.6, a.z1 - 1.6), d = i ? -dir : dir, x0 = d > 0 ? a.x0 : a.x1;
    W.hazard({ team: 'foe', shape: 'line', x: x0, z, yaw: d * PI2, len: a.x1 - a.x0 - 3, w: 3, wind: 1, live: 6.5, dmg: 0, belt: d * 5.2, owner: b, name: b.kind, fx: 'belt' });
    b[i ? 'pressB' : 'pressA'] = { x: d > 0 ? a.x1 - 2.4 : a.x0 + 2.4, z }; }
  W.emit({ t: 'belt', on: true, x: b.x, z: b.z }); }],
  ...[1.6, 2.9].flatMap((t) => [[t, (W, b) => { for (const k of ['pressA', 'pressB']) H(W, b, { shape: 'circle', ...b[k], r: 2.6, wind: 0.9, dmg: 30, knock: 12, fx: 'press', shake: 0.5, status: ['burn', 2] }); }]])], each: halt };
const hook = (n) => ({ dur: 1.4 + n * 0.75, cues: [...Array.from({ length: n }, (_, i) => [i * 0.75, (W, b) => { const p = i === n - 1 ? { x: W.P.x, z: W.P.z } : lead(W, 0.6); b.hk = p; H(W, b, { shape: 'circle', ...p, r: 2.3, wind: 1.15, dmg: 24, knock: 10, fx: 'hook', shake: 0.6 }); }]),
  [(n - 1) * 0.75 + 1.2, (W, b) => { const p = b.hk, yaw = Math.atan2(b.x - p.x, b.z - p.z), d = Math.hypot(b.x - p.x, b.z - p.z); H(W, b, { shape: 'line', x: p.x, z: p.z, yaw, len: Math.max(2, d - b.r), w: 1.6, wind: 0.35, dmg: 10, knock: -16, fx: 'chain' }); }]], each: halt });
// He pours himself into three moulds and reforms from the fullest one; whatever survives in them heals him.
const moulds = { dur: 7.4, rest: 0.8, need: (W, b) => W.S.foes.length < 24 && W.S.time - (b.meltAt ?? -99) > 24, cues: [
  [0, (W, b) => { halt(b); b.meltAt = W.S.time; b.immune = true; b.hidden = true; b.melt = 1; const a = W.zd.arena; b.moulds = [];
    for (let i = 0; i < 3; i++) { const p = inArena(W, clamp(W.P.x, -9, 9) + (i - 1) * 9 + W.R.range(-1.5, 1.5), i === 1 ? (W.P.z < 5 ? a.z1 - 3 : a.z0 + 3) : W.R.range(a.z0 + 3, a.z1 - 3), 3);
      const e = W.spawnFoe('slag', p.x, p.z, { pop: true }); if (!e) continue; e.body = 'mould'; e.mould = b; e.stun = 99; e.mass = 99; e.r = 1.3; e.hp = e.maxHp = b.maxHp * 0.022; e.armour = 4; b.moulds.push(e); }
    W.emit({ t: 'melt', x: b.x, z: b.z, to: b.moulds.map((e) => ({ x: e.x, z: e.z, id: e.id })) }); }],
  [6.2, (W, b) => { const live = b.moulds.filter((e) => !e.dead && e.hp > 0), at = live.sort((p, q) => q.hp - p.hp)[0] || b.moulds[0] || b; let heal = 0;
    for (const e of live) { heal += e.hp / e.maxHp; e.dead = true; e.hp = 0; e.act = 'dead'; } b.hp = Math.min(b.maxHp, b.hp + b.maxHp * 0.025 * heal);
    W.emit({ t: 'hop', id: b.id, x0: b.x, z0: b.z, x: at.x, z: at.z, q: true }); b.x = b.px = at.x; b.z = b.pz = at.z; b.hidden = false; b.melt = 0; b.immune = false; b.cracked = live.length ? 0 : 1;
    W.emit({ t: 'reform', x: b.x, z: b.z, n: live.length, heal: +heal.toFixed(2) }); H(W, b, { shape: 'ring', x: b.x, z: b.z, r: 3, w: 1.4, grow: 9, live: 1.1, dmg: 18, knock: 10, status: ['burn', 3] });
    b.moulds = []; }]],
  each(W, b, t) { halt(b); if (t > 6.2 && b.cracked) b.open = true; } };
const rain = { dur: 3.4, turn: 1, cues: Array.from({ length: 10 }, (_, i) => [0.3 + i * 0.24, (W, b) => { const a = W.R.range(0, 6.283), d = i % 3 === 0 ? 0 : W.R.range(1.5, 6); H(W, b, { shape: 'circle', x: W.P.x + Math.cos(a) * d, z: W.P.z + Math.sin(a) * d, r: 1.7, wind: 1.1, dmg: 14, knock: 4, lob: 'ember', from: { x: b.x, z: b.z, y: 11 }, status: ['burn', 3], pool: { live: 4, dps: 7, fx: 'slag' }, shake: 0.1 }); }]) };
const stamp = { dur: 2.4, need: (W, b, d) => d < 9, cues: [[0, (W, b) => { b.yaw = T(W, b); H(W, b, { shape: 'circle', ...ahead(b, 2), r: 4.6, wind: 1, dmg: 30, knock: 15, shake: 0.8, status: ['burn', 2] }); }],
  [1, (W, b) => H(W, b, { shape: 'ring', ...ahead(b, 2), r: 4.6, w: 1.2, grow: 10, live: 1.2, dmg: 14, knock: 7 })]], each: halt };

LIEUTENANTS_B.lt6 = { ...base, name: 'Foreman Crucible', title: 'Lieutenant of the Slagworks', line: 'Shift’s not over. Cho’roch wants the whole city melted down and poured again. You first.',
  obj: 'Crack Foreman Crucible', hp: 14000, hpK: 0.068, dmgK: 0.42, addHp: 0.6, r: 3.6, h: 12.5, speed: 1.9, drop: true, phaseLines: ['', 'He pours himself into the moulds', 'The whole works runs hot'],
  phases: [
    { at: 0.67, rest: 1.25, speed: 1, moves: [['pour', 3], ['stamp', 2], ['hook', 2], ['belts', 2]] },
    { at: 0.34, rest: 1.05, speed: 1.15, moves: [['pour', 2], ['stamp', 2], ['hook', 2], ['belts', 2], ['moulds', 2]] },
    { at: 0, rest: 0.8, speed: 1.3, moves: [['pour3', 3], ['hook2', 2], ['belts', 2], ['moulds', 2], ['rain', 2], ['stamp', 1]] }],
  moves: { pour: pour(1), pour3: pour(3), belts, hook: hook(2), hook2: hook(3), moulds, rain, stamp },
  onPhase(W, b) { call(W, b, ['belt', 'swift6', 'belt']); },
  tick(W, b) {
    const P = W.P; if (P.action !== 'dash') for (const h of W.S.hazards) if (h.belt && h.fired && !h.off && touches(h, P.x, P.z, 0.2)) { W.dragX += Math.sign(h.belt) * Math.abs(h.belt); }
    if (b.moulds?.length) for (const e of b.moulds) if (!e.dead) e.stun = 99;
    if (b.act !== 'move' && b.hidden) { b.hidden = false; b.immune = b.act === 'stagger' || b.act === 'dying'; b.melt = 0; for (const e of b.moulds || []) if (!e.dead) { e.dead = true; e.hp = 0; e.act = 'dead'; } b.moulds = []; }
    if (b.act !== 'move') b.cracked = 0;
  },
};

// ---- Dimension 7: Sister Suture ----
const needles = (n, spread) => ({ dur: 2, turn: 2, cues: [[0, (W, b) => { b.yaw = T(W, b); for (let i = 0; i < n; i++) H(W, b, { shape: 'line', x: b.x, z: b.z, yaw: b.yaw + (i / (n - 1) - 0.5) * spread, len: 13, w: 0.5, wind: 0.85, dmg: 0 }); }],
  [0.85, (W, b) => { for (let i = 0; i < n; i++) W.shoot({ team: 'foe', kind: 'needle', x: b.x, z: b.z, yaw: b.yaw + (i / (n - 1) - 0.5) * spread, speed: 15, life: 1.1, r: 0.45, dmg: 16 * b.dmg, owner: b, name: b.kind, status: ['bleed', 1], knock: 3 }); }]] });
// Pins go in round you; the nearest one ties you to it with thread for a few seconds.
const stitch = (n) => ({ dur: 2.2, cues: [[0, (W, b) => { halt(b); b.pins = []; const a0 = W.R.range(0, 6.283); for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283, p = inArena(W, W.P.x + Math.cos(a) * 3.4, W.P.z + Math.sin(a) * 3.4, 1); b.pins.push(p); H(W, b, { shape: 'circle', ...p, r: 1.3, wind: 1, dmg: 14, knock: 4, status: ['bleed', 1], fx: 'pin' }); } }],
  [1, (W, b) => { let best = null, bd = 1e9; for (const p of b.pins) { const d = Math.hypot(p.x - W.P.x, p.z - W.P.z); if (d < bd) { bd = d; best = p; } } W.S.tether = { x: best.x, z: best.z, len: 3, t: b.phase === 2 ? 5 : 4.2, by: b }; W.emit({ t: 'tether', on: true, x: best.x, z: best.z, len: 3 }); }]], each: halt });
const beam = (n) => ({ dur: 4.4, rest: 1, cues: [[0, (W, b) => { halt(b); const y = T(W, b); b.sweep = W.R.chance(0.5) ? 1 : -1; b.beams = [];
  for (let i = 0; i < n; i++) { const s = i ? -b.sweep : b.sweep, y0 = y - s * 1.25; H(W, b, { shape: 'cone', x: b.x, z: b.z, yaw: y, r: 17, arc: 2.6, wind: 1.3, dmg: 0, fx: 'glass' }); b.beams.push(H(W, b, { shape: 'line', x: b.x, z: b.z, yaw: y0, len: 17, w: 2.4, wind: 1.3, live: 2.6, dps: 40, fx: 'beam', y0, s, quiet: true })); }
  W.emit({ t: 'beam', on: true, x: b.x, z: b.z, yaw: y, n }); }],
  [4, (W, b) => W.emit({ t: 'beam', on: false, x: b.x, z: b.z })]],
  each(W, b, t) { halt(b); if (t < 1.3 || !b.beams) return; const k = clamp((t - 1.3) / 2.6, 0, 1); for (const h of b.beams) { h.yaw = h.y0 + h.s * 2.5 * k; h.x = b.x; h.z = b.z; } } });
// She unpicks parts of herself; while they live she knits back.
const unstitch = { dur: 2.6, rest: 1, need: (W, b) => !(b.parts || []).some((e) => !e.dead) && W.S.foes.length < 24, cues: [[0.8, (W, b) => { b.parts = []; const k = b.phase === 2 ? ['choir', 'brute7', 'choir'] : ['choir', 'choir', 'acolyte'];
  for (let i = 0; i < 3; i++) { const a = b.yaw + (i - 1) * 2.1, p = inArena(W, b.x + Math.sin(a) * 5, b.z + Math.cos(a) * 5, 1.5), e = add(W, b, k[i], p.x, p.z, { pop: true, from: { x: b.x, z: b.z, y: 6 } }); if (e) { e.suture = b; e.hp = e.maxHp = b.maxHp * 0.03; b.parts.push(e); } }
  b.unpicked = b.parts.length; W.emit({ t: 'unstitch', x: b.x, z: b.z, ids: b.parts.map((e) => e.id) }); }]], each: halt };
const gurneys = (n) => ({ dur: 2.6, rest: 1.1, need: (W) => W.S.foes.length < 22, cues: [[0, (W, b) => { halt(b); b.gs = []; const a = W.zd.arena; for (let i = 0; i < n; i++) { const p = inArena(W, W.R.range(a.x0 + 3, a.x1 - 3), W.R.chance(0.5) ? a.z0 + 2 : a.z1 - 2, 2); b.gs.push(p); H(W, b, { shape: 'circle', ...p, r: 2, wind: 1.2, dmg: 16, knock: 8, fx: 'gurney' }); } W.emit({ t: 'gurney', at: b.gs, x: b.x, z: b.z }); }],
  [1.4, (W, b) => { for (const [i, p] of b.gs.entries()) add(W, b, i % 2 ? 'chair' : 'choir', p.x, p.z, { pop: true }); }]], each: halt });
const hem = { dur: 2.4, cues: [0, 0.7].map((t0, i) => [t0, (W, b) => H(W, b, { shape: 'cross', x: W.P.x, z: W.P.z, yaw: i ? 0.785 : 0, len: 10, w: 1.5, wind: 0.95, dmg: 22, knock: 8, status: ['bleed', 2], fx: 'thread' })]) };

LIEUTENANTS_B.lt7 = { ...base, name: 'Sister Suture', title: 'Lieutenant of Saint Vesper’s', line: 'Lie still. Cho’roch wants you kept, so I will sew you into the congregation.',
  obj: 'Unpick Sister Suture', hp: 14000, hpK: 0.095, dmgK: 0.24, addHp: 0.6, r: 3.3, h: 13, speed: 2.1, rise: true, phaseLines: ['', 'She unpicks herself', 'The glass bleeds light'],
  phases: [
    { at: 0.67, rest: 1.2, speed: 1, moves: [['needles', 3], ['stitch', 2], ['beam', 2], ['gurneys', 1.5]] },
    { at: 0.34, rest: 1.05, speed: 1.15, moves: [['needles', 2], ['stitch', 2], ['beam', 2], ['gurneys', 1.5], ['unstitch', 3]] },
    { at: 0, rest: 0.8, speed: 1.3, moves: [['needles2', 2], ['stitch2', 2], ['beam2', 3], ['unstitch', 2], ['hem', 2], ['gurneys', 1]] }],
  moves: { needles: needles(5, 0.9), needles2: needles(8, 1.5), stitch: stitch(3), stitch2: stitch(5), beam: beam(1), beam2: beam(2), unstitch, gurneys: gurneys(2), hem },
  onPhase(W, b) { call(W, b, ['choir', 'chair', 'choir']); },
  tick(W, b, dt) {
    const S = W.S, P = W.P, tt = S.tether;
    if (tt) { tt.t -= dt; const dx = tt.x - P.x, dz = tt.z - P.z, d = Math.hypot(dx, dz) || 1;
      if (tt.t <= 0 || b.act === 'stagger') { S.tether = null; W.pull = null; W.emit({ t: 'tether', on: false, x: tt.x, z: tt.z }); }
      else if (d > tt.len) { const k = Math.min(11, (d - tt.len) * 7); W.pull = { x: dx / d * k, z: dz / d * k }; if ((tt.k = (tt.k || 0) - dt) <= 0 && d > tt.len + 0.8) { tt.k = 0.5; W.hurtPlayer(4 * b.dmg, { dot: true, name: b.kind }); } } else W.pull = null; }
    const live = (b.parts || []).filter((e) => !e.dead && e.hp > 0).length; b.mending = live;
    if (live && b.act !== 'dying') { b.hp = Math.min(b.maxHp, b.hp + b.maxHp * 0.0015 * live * dt); if ((b.mk = (b.mk || 0) - dt) <= 0) { b.mk = 1; W.emit({ t: 'suture', x: b.x, z: b.z, n: live }); } }
  },
};
export const onPlatform = onIsland;
export const LT_LOOT_B = {
  lt5: { uniques: ['lastTrain', 'rimefang', 'frostWalkers', 'helmOfHours', 'quickstep'], sets: ['platform'] },
  lt6: { uniques: ['foremansLadle', 'cinderwake', 'hearthplate', 'crownOfAsh', 'stormKnuckles'], sets: ['foundry'] },
  lt7: { uniques: ['sutureThread', 'lastLight', 'lampRobe', 'nightveil', 'spiritLocket'], sets: ['congregation'] },
};
