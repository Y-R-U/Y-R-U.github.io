// The lieutenants of Dimensions 8-9. Same script shape as lieutenants.js (js/sim/boss.js runs them).
import { T, ahead, clamp, inArena, H, lead, halt, base } from './lieutenants.js';
import { touches } from '../sim/combat.js';
const PI2 = Math.PI / 2, TAU = Math.PI * 2, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const add = (W, b, kind, x, z, o = {}) => { const e = W.spawnFoe(kind, x, z, o); if (e) { e.hp = e.maxHp = e.maxHp * (b.def.addHp || 1); e.dmg *= b.def.dmgK || 1; } return e; };
const call = (W, b, kinds, r = 5) => { if (W.S.foes.length > 30) return; kinds.forEach((k, i) => { const a = b.yaw + (i - (kinds.length - 1) / 2) * 0.8, p = inArena(W, b.x + Math.sin(a) * r, b.z + Math.cos(a) * r, 1); add(W, b, k, p.x, p.z, { pop: true, from: { x: b.x, z: b.z, y: 5 } }); }); };

// The bot fights what is on it, then goes for the boss (or the shadow it believes is real) rather than chasing adds off.
const close = (W) => { const e = W.nearFoe(W.P.x, W.P.z, 3.5); return e && !e.boss && e.kind !== 'nshadow' ? e : null; };
// Hazards that travel (hoops, shredder walls) hit once each on contact; boss.js hazards only hit where they land.
function movers(W, b, dt) {
  const P = W.P;
  for (const h of W.S.hazards) {
    if (h.owner !== b || h.off || !h.fired || !(h.vx || h.vz)) continue;
    h.x += h.vx * dt; h.z += h.vz * dt;
    if (!h.hitP && touches(h, P.x, P.z, P.r * 0.6) && W.hurtPlayer(h.once * b.dmg, { by: b, name: b.kind, x: h.x - h.vx, z: h.z - h.vz, knock: h.knock, status: h.status })) h.hitP = true;
  }
}

// ---- Dimension 8: Ringmaster Nobody ----
// The costume cannot be hurt. Its shadows can, and only the real one carries the blow to it; they swap places like
// a shell game. The real shadow is lit by the costume's spotlight before every shuffle and every few seconds.
const RING = 5.2;
function shadow(W, b, fake, life = 0) {
  const e = W.spawnFoe('nshadow', b.x, b.z, { pop: true }); if (!e) return null;
  Object.assign(e, { stun: 99, mass: 99, r: 1.15, armour: b.armour, ring: b, fake, life, ang: b.spin || 0, slot: 0, sw: null });
  if (fake) e.hp = e.maxHp = 1e6; else { e.hp = b.hp; e.maxHp = b.maxHp; e.link = b; }
  b.sh.push(e); return e;
}
const reslot = (b) => { b.sh.sort((p, q) => wrap(p.ang - b.spin) - wrap(q.ang - b.spin)).forEach((e, i) => { e.slot = i; }); };
const real = (b) => b.sh?.find((e) => !e.fake);
const spot = (W, b, dur) => { const e = real(b); if (e) W.emit({ t: 'spotlight', id: e.id, x: e.x, z: e.z, dur }); };
function swap(W, b, gap) {
  const L = b.sh, n = L.length; if (n < 2) return; const t = L.indexOf(real(b));
  const i = t >= 0 && W.R.chance(0.65) ? t : W.R.int(0, n - 1), j = (i + 1 + W.R.int(0, n - 2)) % n;
  [L[i].slot, L[j].slot] = [L[j].slot, L[i].slot]; L[i].sw = { t: 0, dur: gap * 0.95, s: 1 }; L[j].sw = { t: 0, dur: gap * 0.95, s: -1 };
  W.emit({ t: 'swap', a: L[i].id, b: L[j].id, x: b.x, z: b.z });
}
const shuffle = (n, gap) => ({ dur: 1.4 + n * gap + 0.4, rest: 0.9, cues: [
  [0, (W, b) => { halt(b); b.open = true; spot(W, b, 1.3); W.emit({ t: 'shuffle', on: true, n, x: b.x, z: b.z }); }],
  ...Array.from({ length: n }, (_, i) => [1.4 + i * gap, (W, b) => { b.swapK = 3.2 / gap; swap(W, b, gap); }]),
  [1.4 + n * gap, (W, b) => { b.swapK = 0; W.emit({ t: 'shuffle', on: false, x: b.x, z: b.z }); }]], each: halt });
const whip = (n, fan) => ({ dur: 1 + n * 0.75, turn: 2.5, cues: Array.from({ length: n }, (_, i) => [i * 0.75, (W, b) => { b.yaw = T(W, b); b.crack = i;
  for (const a of fan && i === n - 1 ? [-0.38, 0, 0.38] : [0]) H(W, b, { shape: 'line', x: b.x, z: b.z, yaw: b.yaw + a, len: 15, w: 1.3, wind: 0.8, dmg: 22, knock: 10, fx: 'whip', shake: 0.35 }); }]), each: halt });
// Hoops of fire roll across the ring on lit tracks.
const hoops = (n) => ({ dur: 2.3, rest: 1, cues: [[0, (W, b) => { halt(b); const a = W.zd.arena, len = a.x1 - a.x0 + 4, v = 11;
  for (let i = 0; i < n; i++) { const left = (i % 2 === 0) === (W.P.x > 0), z = clamp(W.P.z + (i - (n - 1) / 2) * 3.4 + W.R.range(-0.5, 0.5), a.z0 + 1.5, a.z1 - 1.5), x0 = left ? a.x0 - 2 : a.x1 + 2, yaw = left ? PI2 : -PI2, wind = 1.4 + i * 0.4;
    H(W, b, { shape: 'line', x: x0, z, yaw, len, w: 2.6, wind, dmg: 0, fx: 'track' });
    H(W, b, { shape: 'circle', x: x0, z, r: 1.3, wind, live: len / v, once: 20, vx: Math.sin(yaw) * v, vz: 0, knock: 10, status: ['burn', 3], fx: 'hoop', quiet: true }); }
  W.emit({ t: 'hoops', n, x: b.x, z: b.z }); }]], each: halt });
// The big top comes down on you. Only the circle round the king pole stays clear.
const canopy = (n) => ({ dur: 2.6 + (n - 1) * 1, rest: 1.1, cues: [...Array.from({ length: n }, (_, i) => [i * 1, (W, b) => { halt(b); const p = i ? lead(W, 0.7) : { x: W.P.x, z: W.P.z }, q = inArena(W, p.x, p.z, 3.5);
  b.tent = q; H(W, b, { shape: 'ring', x: q.x, z: q.z, r: 5, w: 6.4, wind: 1.8, dmg: 30, knock: 12, fx: 'canopy', shake: 0.9 }); W.emit({ t: 'canopy', x: q.x, z: q.z, r: 8.2, pole: 1.8, wind: 1.8 }); }]),
  [(n - 1) + 2.1, (W, b) => { if (b.phase < 1 || W.S.foes.length > 24) return; const q = b.tent; for (const s of [-1, 1]) add(W, b, 'clown', q.x + s * 6, q.z, { pop: true }); }]], each: halt });
const clowns = (n) => ({ dur: 2.4, rest: 1.1, need: (W) => W.S.foes.length < 24, cues: [[0.3, (W, b) => { b.open = true; W.emit({ t: 'clownCar', x: b.x, z: b.z, n }); }],
  [1, (W, b) => { for (let i = 0; i < n; i++) { const a = b.yaw + (i - (n - 1) / 2) * 0.9, p = inArena(W, b.x + Math.sin(a) * 4.5, b.z + Math.cos(a) * 4.5, 1); add(W, b, 'clown', p.x, p.z, { pop: true, from: { x: b.x, z: b.z + 1, y: 2 } }); } }]], each: halt });
// The hall of mirrors: glass stands up round you and flashes, and every pane throws a shadow of its own.
const mirrors = (k) => ({ dur: 3.4, rest: 1, need: (W, b) => !b.sh?.some((e) => e.life > 0), cues: [
  [0, (W, b) => { halt(b); b.mirrors = []; const a0 = W.R.range(0, TAU); for (let i = 0; i < 4; i++) { const a = a0 + i * PI2, m = inArena(W, W.P.x + Math.cos(a) * 7, W.P.z + Math.sin(a) * 6, 1); b.mirrors.push(m);
    H(W, b, { shape: 'line', x: m.x, z: m.z, yaw: Math.atan2(W.P.x - m.x, W.P.z - m.z), len: 15, w: 1.2, wind: 1.5 + i * 0.15, dmg: 18, knock: 8, fx: 'glint' }); }
    W.emit({ t: 'mirrors', on: true, at: b.mirrors, x: b.x, z: b.z }); }],
  [0.9, (W, b) => { for (let i = 0; i < k; i++) shadow(W, b, true, 14); reslot(b); spot(W, b, 1.2); }],
  [3.2, (W, b) => W.emit({ t: 'mirrors', on: false, x: b.x, z: b.z })]], each: halt });

export const LIEUTENANTS_C = {
  lt8: { ...base, name: 'Ringmaster Nobody', title: 'Lieutenant of the Carnival That Stayed', line: 'Roll up! Qettarak bought the whole show and sold you a seat. Find me, if you can tell which of me is real.',
    obj: 'Strike Nobody’s real shadow', hp: 14000, hpK: 0.036, dmgK: 0.36, addHp: 0.6, r: 2.6, h: 13, speed: 2.3, intro: 4.4, shell: true, phaseLines: ['', 'The big top is coming down', 'Every mirror has a shadow in it'],
    phases: [
      { at: 0.67, rest: 1.2, speed: 1, moves: [['whip', 3], ['hoops', 2], ['shuffle', 2], ['clowns', 1.5]] },
      { at: 0.34, rest: 1.05, speed: 1.15, moves: [['whip', 2], ['hoops', 2], ['canopy', 3], ['shuffle', 2], ['mirrors', 2], ['clowns', 1]] },
      { at: 0, rest: 0.85, speed: 1.3, moves: [['whip2', 3], ['hoops2', 2], ['canopy2', 2], ['mirrors', 2], ['shuffle2', 2], ['clowns', 1]] }],
    moves: { whip: whip(2), whip2: whip(3, true), hoops: hoops(2), hoops2: hoops(3), canopy: canopy(1), canopy2: canopy(2), clowns: clowns(3), mirrors: mirrors(3), shuffle: shuffle(3, 0.65), shuffle2: shuffle(5, 0.5) },
    introStep(W, b) { if (!b.sh && b.t > 2.4) { b.sh = []; b.spin = 0; b.spinDir = 1; for (let i = 0; i < 3; i++) { const e = shadow(W, b, i > 0); if (e) e.ang = i / 3 * TAU; } reslot(b); W.emit({ t: 'shadows', x: b.x, z: b.z, n: 3 }); } },
    onPhase(W, b) { call(W, b, ['clown', 'clown', 'balloon']); b.spinDir = -b.spinDir; },
    // The bot is told which shadow to chase; it guesses right after a shuffle only two times in three.
    aim(W, b) { const c = close(W); if (c) return c; const L = b.sh?.filter((e) => !e.dead && e.hp > 0); if (!L?.length) return null; if (!b.pick || b.pick.dead || !L.includes(b.pick) || b.swapK) b.pick = W.R.chance(0.67) || L.length === 1 ? real(b) || L[0] : L[W.R.int(0, L.length - 1)]; return b.pick; },
    tick(W, b, dt) {
      const S = W.S; b.immune = true; if (!b.sh) return; movers(W, b, dt);
      b.sh = b.sh.filter((e) => !e.dead && e.hp > 0); if (!real(b)) { shadow(W, b, false); reslot(b); }
      let gone = false; for (const e of b.sh) if (e.life > 0 && (e.life -= dt) <= 0) { W.killFoe(e, { silent: true, purify: true }); gone = true; }
      if (gone) { b.sh = b.sh.filter((e) => !e.dead); reslot(b); }
      const n = b.sh.length, a = W.zd.arena, lock = b.act === 'stagger'; b.spin += dt * (0.2 + 0.07 * b.phase) * b.spinDir;
      for (const e of b.sh) {
        const ta = b.spin + e.slot / n * TAU; e.ang += wrap(ta - e.ang) * Math.min(1, dt * (b.swapK || 2.5)); let rad = RING;
        if (e.sw) { e.sw.t += dt; const k = Math.min(1, e.sw.t / e.sw.dur); rad += e.sw.s * 2 * Math.sin(k * Math.PI); if (k >= 1) e.sw = null; }
        e.x = clamp(b.x + Math.sin(e.ang) * rad, a.x0 + 1, a.x1 - 1); e.z = clamp(b.z + Math.cos(e.ang) * rad * 0.85, a.z0 + 1, a.z1 - 1); e.yaw = e.ang; e.stun = 99; e.kx = e.kz = 0; e.immune = lock;
        if (!e.fake) { e.hp = b.hp; e.maxHp = b.maxHp; continue; }
        if (e.hp < e.maxHp) { const d = e.maxHp - e.hp; e.hp = e.maxHp; b.hp = Math.max(1, b.hp - d * 0.12); if (S.time - (b.honk || -9) > 0.45) { b.honk = S.time; W.emit({ t: 'honk', id: e.id, x: e.x, z: e.z }); } }
      }
      if (b.hp < (b.lastHp ?? b.hp)) b.flash = 0.55; b.lastHp = b.hp;
      if (b.move !== 'shuffle' && b.move !== 'shuffle2' && (b.spotT = (b.spotT ?? 3) - dt) <= 0) { b.spotT = 6.5 - b.phase; spot(W, b, 0.8); }
    },
  },
};

// ---- Dimension 9: The Auditor ----
// He counts what you carry. Every item you wear, and a third of your bag, adds to the count (capped at 12), and the count
// sets how many ledger columns fall. His fine freezes a share of your coins on the floor; walk over them to take them back.
const counted = (W) => { const g = W.inv?.gear || 0, bag = W.inv?.bag || 0; return { items: g + bag, n: Math.min(12, g + Math.ceil(bag / 3)) }; };
const columns = (extra) => ({ dur: 2.4, rest: 1, cues: [[0, (W, b) => { halt(b); const a = W.zd.arena, c = counted(W), n = Math.min(7, 2 + Math.floor(c.n / 3) + extra), xs = [clamp(W.P.x, a.x0 + 1.5, a.x1 - 1.5)];
  for (let k = 0; k < 60 && xs.length < n; k++) { const x = W.R.range(a.x0 + 1.5, a.x1 - 1.5); if (xs.every((q) => Math.abs(q - x) > 3.6)) xs.push(x); }
  xs.forEach((x, i) => H(W, b, { shape: 'line', x, z: a.z0 - 1, yaw: 0, len: a.z1 - a.z0 + 2, w: 2.4, wind: 1.3 + i * 0.12, dmg: 26, knock: 9, fx: 'column', shake: 0.5 }));
  W.emit({ t: 'audit', items: c.items, n: xs.length, x: b.x, z: b.z }); }]], each: halt });
const paper = (n, spread, waves) => ({ dur: 1.6 + waves * 0.5, turn: 2, cues: [[0, (W, b) => { b.yaw = T(W, b); for (let i = 0; i < n; i++) H(W, b, { shape: 'line', x: b.x, z: b.z, yaw: b.yaw + (i / (n - 1) - 0.5) * spread, len: 13, w: 0.5, wind: 0.85, dmg: 0 }); }],
  ...Array.from({ length: waves }, (_, w) => [0.85 + w * 0.5, (W, b) => { W.emit({ t: 'paperStorm', x: b.x, z: b.z, n }); for (let i = 0; i < n; i++) W.shoot({ team: 'foe', kind: 'paper', x: b.x, z: b.z, yaw: b.yaw + (i / (n - 1) - 0.5) * spread + (w % 2) * spread / (n - 1) / 2, speed: 13, life: 1.3, r: 0.45, dmg: 15 * b.dmg, owner: b, name: b.kind, status: ['bleed', 1], knock: 3 }); }])] });
const stamp = (n) => ({ dur: 1.6 + n * 0.55, cues: Array.from({ length: n }, (_, i) => [i * 0.55, (W, b) => { b.yaw = T(W, b); const p = i === 1 ? lead(W, 0.6) : i === 2 ? inArena(W, W.P.x + W.R.range(-4, 4), W.P.z + W.R.range(-3, 3)) : { x: W.P.x, z: W.P.z };
  H(W, b, { shape: 'circle', ...p, r: 3.2, wind: 1.15, dmg: 30, knock: 14, fx: 'stamp', shake: 0.8 });
  b.stamps = [...(b.stamps || []).slice(-3), { ...p, at: W.S.time + 1.15 }]; }]), each: halt });
// The fine: a share of your coins (6%, at most 150) freezes onto the floor for 9 s. Nothing to fine: he stamps you instead.
const fine = { dur: 2.2, rest: 1, cues: [[0, (W, b) => { halt(b); H(W, b, { shape: 'circle', x: W.P.x, z: W.P.z, r: 2.4, wind: 1.1, dmg: 12, knock: 6, fx: 'fine' }); }],
  [1.1, (W, b) => { const P = W.P, amount = Math.min(150, Math.round(P.coins * 0.06)); if (amount < 5) { W.emit({ t: 'fine', amount: 0, n: 0, x: P.x, z: P.z }); H(W, b, { shape: 'circle', x: P.x, z: P.z, r: 3.4, wind: 1, dmg: 24, knock: 12, fx: 'stamp', shake: 0.7 }); return; }
    P.coins -= amount; const n = Math.min(6, Math.max(3, Math.round(amount / 10))); for (let i = 0; i < n; i++) { const a = i / n * TAU + W.R.range(0, 0.5), p = inArena(W, P.x + Math.cos(a) * 3.5, P.z + Math.sin(a) * 3, 1.2); W.S.pickups.push({ id: ++W.pid, kind: 'coin', v: amount / n, x: p.x, z: p.z, y: 0.6, vx: 0, vz: 0, vy: 3, t: 0, pull: false, off: false, ice: 9, raw: true }); }
    W.emit({ t: 'fine', amount, n, secs: 9, x: P.x, z: P.z }); }]], each: halt };
// The shredder: a wall of blades crosses the floor with one gap in it.
const shredder = (twice) => ({ dur: 2, rest: 1.1, cues: [[0, (W, b) => { halt(b); const a = W.zd.arena, v = 5.2, len = a.z1 - a.z0 + 3;
  for (const s of twice ? [1, -1] : [W.P.z > (a.z0 + a.z1) / 2 ? 1 : -1]) { const z0 = s > 0 ? a.z0 - 1 : a.z1 + 1, gap = clamp(W.P.x + W.R.range(-7, 7), a.x0 + 3, a.x1 - 3), g = 1.6;
    for (const [x0, x1] of [[a.x0 - 1, gap - g], [gap + g, a.x1 + 1]]) H(W, b, { shape: 'line', x: x0, z: z0, yaw: PI2, len: x1 - x0, w: 1.4, wind: 1.5, live: len / v, once: 24, vz: s * v, knock: 12, status: ['bleed', 2], fx: 'shred', shake: 0.3 });
    W.emit({ t: 'shred', x: gap, z: z0, dir: s, gap: g * 2, wind: 1.5 }); } }]], each: halt });
// The adjustment: a clear three-count, then left is right and up is down for a few seconds. He only stamps, slowly.
const adjust = (secs) => ({ dur: 2.1 + secs, rest: 1.2, need: (W) => !(W.S.invert > 0), cues: [
  ...[0, 0.7, 1.4].map((t, i) => [t, (W, b) => { halt(b); W.emit({ t: 'adjust', n: 3 - i, x: W.P.x, z: W.P.z, wind: 2.1 - t }); }]),
  [2.1, (W, b) => { W.S.invert = secs; W.emit({ t: 'invert', on: true, secs, x: W.P.x, z: W.P.z }); }],
  [2.1 + secs * 0.35, (W, b) => H(W, b, { shape: 'circle', x: W.P.x, z: W.P.z, r: 2.8, wind: 1.6, dmg: 20, knock: 10, fx: 'stamp', shake: 0.6 })]], each: halt });
const clerks = { dur: 2.2, rest: 1, need: (W) => W.S.foes.length < 22 && !W.S.foes.some((e) => e.kind === 'clerk' && e.hp > 0), cues: [[0.8, (W, b) => { b.open = true; call(W, b, ['paper', 'clerk', 'paper']); }]], each: halt };

LIEUTENANTS_C.lt9 = { ...base, name: 'The Auditor', title: 'Lieutenant of Inverted Heights', line: 'Item by item. Qettarak keeps the books on every soul in his city, and yours do not balance.',
  obj: 'Close the Auditor’s books', hp: 14000, hpK: 0.042, dmgK: 0.23, addHp: 0.6, r: 3, h: 13.5, speed: 2, rise: true, phaseLines: ['', 'He opens the second ledger', 'Final reconciliation'],
  phases: [
    { at: 0.67, rest: 1.2, speed: 1, moves: [['paper', 3], ['stamp', 3], ['columns', 2], ['fine', 2]] },
    { at: 0.34, rest: 1.05, speed: 1.15, moves: [['paper', 2], ['stamp', 2], ['columns', 2], ['fine', 1.5], ['shredder', 3], ['adjust', 2], ['clerks', 1.5]] },
    { at: 0, rest: 0.85, speed: 1.3, moves: [['paper2', 3], ['stamp2', 2], ['columns2', 2], ['shredder2', 2], ['adjust2', 2], ['fine', 1.5], ['clerks', 1]] }],
  moves: { paper: paper(6, 1, 1), paper2: paper(8, 1.5, 2), stamp: stamp(1), stamp2: stamp(3), columns: columns(0), columns2: columns(1), fine, shredder: shredder(false), shredder2: shredder(true), adjust: adjust(3), adjust2: adjust(3.5), clerks },
  aim(W, b) { return close(W) || b; },
  introStep(W, b) { if (!b.counted && b.t > 2.6) { b.counted = true; const c = counted(W); W.emit({ t: 'audit', items: c.items, n: 2 + Math.floor(c.n / 3), x: b.x, z: b.z }); } },
  onPhase(W, b) { if (W.S.invert > 0) { W.S.invert = 0; W.emit({ t: 'invert', on: false, x: W.P.x, z: W.P.z }); } call(W, b, ['paper', 'hanged', 'paper']); },
  tick(W, b, dt) { movers(W, b, dt); if (b.wasInv && !(W.S.invert > 0)) W.emit({ t: 'invert', on: false, x: W.P.x, z: W.P.z }); b.wasInv = W.S.invert > 0; },
};

export const LT_LOOT_C = {
  lt8: { uniques: ['ringmastersCane', 'thiefHands', 'mothwing', 'twinfang', 'listeningMask'], sets: ['bigtop'] },
  lt9: { uniques: ['redInk', 'ledger', 'borrowedTime', 'cinderCount', 'smallMoons'], sets: ['audit'] },
};
