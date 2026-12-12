// The lieutenants of Dimensions 2-4. Script shape: js/sim/boss.js. Ids stay lt<N> so zones, loot and saves keep working.
// DJ Flatline counts in beats: def.beat(b) is the beat length, his cue times, durations and wind-ups are in beats, and
// boss.js only lets him start a move on a beat, so everything he does lands on the pulse.
export const T = (W, b) => Math.atan2(W.P.x - b.x, W.P.z - b.z);
export const ahead = (b, d, yaw = b.yaw) => ({ x: b.x + Math.sin(yaw) * d, z: b.z + Math.cos(yaw) * d });
export const clamp = (v, a, c) => Math.max(a, Math.min(c, v));
export const inArena = (W, x, z, m = 2) => { const a = W.zd.arena; return { x: clamp(x, a.x0 + m, a.x1 - m), z: clamp(z, a.z0 + m, a.z1 - m) }; };
export const H = (W, b, o) => W.hazard({ team: 'foe', owner: b, name: b.kind, knock: 7, ...o, dmg: (o.dmg || 0) * b.dmg, dps: (o.dps || 0) * b.dmg * 0.75 });
export const lead = (W, k) => ({ x: W.P.x + W.P.vx * k, z: W.P.z + W.P.vz * k });
export const toward = (W, b, k) => { const dx = b.x - W.P.x, dz = b.z - W.P.z, d = Math.hypot(dx, dz) || 1; return d < 18 ? { x: dx / d * k, z: dz / d * k } : null; };
export const halt = (b) => { b.wx = b.wz = 0; };
export const call = (W, b, kinds, r = 5) => { if (W.S.foes.length > 30) return; kinds.forEach((k, i) => { const a = b.yaw + (i - (kinds.length - 1) / 2) * 0.8, p = inArena(W, b.x + Math.sin(a) * r, b.z + Math.cos(a) * r, 1); W.spawnFoe(k, p.x, p.z, { pop: true, from: { x: b.x, z: b.z, y: 5 } }); }); };
export const onIsland = (W) => !!W.S.safe?.some((s) => Math.hypot(W.P.x - s.x, W.P.z - s.z) < s.r);
export const base = { armour: 10, drop: false, arena: true, flat: true, hpK: 0.8, intro: 3.8, death: 5, stagger: 2.2, enrage: 150 };

// ---- Dimension 2 ----
const lash = (n, gap) => ({ dur: 1.9 + gap, turn: 3, cues: [0, gap].filter((t, i) => i === 0 || gap).map((t0, k) => [t0, (W, b) => { b.yaw = T(W, b); for (let i = 0; i < n; i++) H(W, b, { shape: 'line', x: b.x, z: b.z, yaw: b.yaw + (i - (n - 1) / 2) * 0.36 + k * 0.18, len: 12, w: 1.3, wind: 0.9, dmg: 16, knock: -10, fx: 'hose' }); }]) });
const hands = (n) => ({ dur: 0.8 + n * 0.28, turn: 1, cues: Array.from({ length: n }, (_, i) => [0.2 + i * 0.28, (W, b) => { const p = i % 2 ? lead(W, 0.45) : { x: W.P.x, z: W.P.z }; H(W, b, { shape: 'circle', ...p, r: 1.5, wind: 0.85, dmg: 15, knock: 5, status: ['chill', 1], hand: true, pool: { live: 2.4, dps: 4, drag: 3.2, fx: 'water' } }); }]) });
const tide = (n) => ({ dur: 6.6, rest: 1.2, cues: [
  [0, (W, b) => { const a = W.zd.arena, S = W.S, L = []; for (let k = 0; k < 40 && L.length < n; k++) { const x = W.R.range(a.x0 + 4, a.x1 - 4), z = W.R.range(a.z0 + 3, a.z1 - 3); if (L.every((s) => Math.hypot(s.x - x, s.z - z) > 9) && Math.hypot(x - b.x, z - b.z) > 6) L.push({ x, z, r: 2.6 }); }
    S.safe = L; for (const s of L) W.hazard({ team: 'player', shape: 'circle', x: s.x, z: s.z, r: s.r, wind: 2.6, dmg: 0, safe: true, owner: b }); b.open = true; halt(b); W.emit({ t: 'tide', on: true, x: b.x, z: b.z, wind: 2.6, islands: L }); }],
  [2.6, (W, b) => { W.emit({ t: 'flood', x: b.x, z: b.z }); if (!onIsland(W)) W.hurtPlayer(24 * b.dmg, { by: b, name: b.kind, x: b.x, z: b.z, knock: 6, status: ['chill', 2] }); }],
  [3.5, (W, b) => H(W, b, { shape: 'circle', x: W.P.x, z: W.P.z, r: 1.4, wind: 0.8, dmg: 12, knock: 4, hand: true })],
  [4.7, (W, b) => H(W, b, { shape: 'circle', ...lead(W, 0.4), r: 1.4, wind: 0.8, dmg: 12, knock: 4, hand: true })],
  [6.2, (W, b) => { W.S.safe = null; W.pull = null; W.emit({ t: 'tide', on: false, x: b.x, z: b.z }); }]],
  each(W, b, t) { halt(b); if (t < 2.6 || t > 6.2) return; const wet = !onIsland(W); W.pull = wet ? toward(W, b, 1.6) : null; if (wet && (b.tk = (b.tk || 0) - W.dt) <= 0) { b.tk = 0.5; W.hurtPlayer(5 * b.dmg, { dot: true, name: b.kind }); } } });

export const LIEUTENANTS_A = {
  lt2: { ...base, name: 'Mother Undertow', title: 'Lieutenant of the Drowned Quarter', line: 'Hush now. Cho’roch folded the tide in with us. Come and lie down in it.',
    obj: 'Surface Mother Undertow', hp: 14000, r: 3.4, h: 10.5, speed: 1.9, rise: true, phaseLines: ['', 'The tide is coming in', 'She is all hoses now'],
    phases: [
      { at: 0.67, rest: 1.3, speed: 1, moves: [['lash', 3], ['hands', 3], ['bell', 2]] },
      { at: 0.34, rest: 1.05, speed: 1.15, moves: [['lash', 2], ['hands', 2], ['bell', 2], ['tide', 3], ['current', 2]] },
      { at: 0, rest: 0.8, speed: 1.3, moves: [['lash2', 2], ['hands2', 2], ['bell', 2], ['tide2', 2], ['current', 2], ['spray', 3]] }],
    moves: {
      lash: lash(3, 0), lash2: lash(4, 0.85), hands: hands(5), hands2: hands(7), tide: tide(3), tide2: tide(2),
      bell: { dur: 2.7, cues: [[0, (W, b) => { const p = inArena(W, W.P.x + W.P.vx * 0.3, W.P.z + W.P.vz * 0.3, 3.5); b.jx = p.x; b.jz = p.z; b.jx0 = b.x; b.jz0 = b.z; H(W, b, { shape: 'circle', ...p, r: 4.2, wind: 1.3, dmg: 26, knock: 15, shake: 0.8 }); }],
        [1.3, (W, b) => { W.emit({ t: 'splash', x: b.x, z: b.z, r: 4.2 }); H(W, b, { shape: 'ring', x: b.x, z: b.z, r: 4.2, w: 1.2, grow: 9, live: 1.2, dmg: 12, knock: 7 }); }]],
        each(W, b, t) { if (t > 0.25 && t < 1.3) { const k = (t - 0.25) / 1.05, x = b.jx0 + (b.jx - b.jx0) * k, z = b.jz0 + (b.jz - b.jz0) * k; b.wx = (x - b.x) / W.dt; b.wz = (z - b.z) / W.dt; b.y = Math.sin(k * Math.PI) * 7; } else { halt(b); b.y = 0; } } },
      current: { dur: 4, rest: 0.9, cues: [[0, (W, b) => { b.yaw = T(W, b); H(W, b, { shape: 'cone', x: b.x, z: b.z, yaw: b.yaw, r: 7, arc: 1.7, wind: 2.1, dmg: 30, knock: 18, shake: 0.7 }); }], [0.3, (W, b) => W.emit({ t: 'current', on: true, x: b.x, z: b.z, yaw: b.yaw })],
        [2.1, (W, b) => { W.pull = null; b.open = true; W.emit({ t: 'current', on: false, x: b.x, z: b.z, yaw: b.yaw }); }]],
        each(W, b, t) { halt(b); if (t > 0.3 && t < 2.05) W.pull = toward(W, b, 4); } },
      spray: { dur: 2.8, cues: [0, 0.8, 1.6].map((t0, k) => [t0, (W, b) => { for (let i = 0; i < 8; i++) H(W, b, { shape: 'line', x: b.x, z: b.z, yaw: i * 0.785 + (k & 1) * 0.39 + b.yaw, len: 13, w: 1.2, wind: 0.85, dmg: 16, knock: 6, fx: 'hose' }); }]), each: halt },
    },
    onPhase(W, b) { call(W, b, b.phase === 1 ? ['drowner', 'eel', 'drowner'] : ['drowner', 'eel', 'drowner', 'eel']); },
    tick(W, b) { if (b.act !== 'move' && W.S.safe) { W.S.safe = null; W.emit({ t: 'tide', on: false, x: b.x, z: b.z }); } },
  },
};

// ---- Dimension 3 ---- (cue times, durations and winds in beats)
const BT = [0.5, 0.46, 0.4];
const kicks = (n) => ({ dur: n + 3, cues: Array.from({ length: n }, (_, i) => [i, (W, b) => H(W, b, { shape: 'circle', ...lead(W, 0.25), r: 2.2, wind: 2 * b.sc, dmg: 15, knock: 6, beat: true })]) });
const lasers = (n) => ({ dur: n + 3, cues: Array.from({ length: n }, (_, i) => [i, (W, b) => { const a = W.zd.arena, v = i % 2 === 0, o = (i >> 1) % 2 ? 1.8 : -1.8;
  H(W, b, v ? { shape: 'line', x: W.P.x + o, z: a.z0, yaw: 0, len: a.z1 - a.z0, w: 2, wind: 2 * b.sc, dmg: 14, knock: 5, fx: 'laser' } : { shape: 'line', x: a.x0, z: W.P.z + o, yaw: Math.PI / 2, len: a.x1 - a.x0, w: 2, wind: 2 * b.sc, dmg: 14, knock: 5, fx: 'laser' }); }]) });
LIEUTENANTS_A.lt3 = { ...base, name: 'DJ Flatline', title: 'Lieutenant of Neon Mortuary', line: 'One more track for the man upstairs. Cho’roch never lets the music stop.',
  obj: 'Kill the music', hp: 14000, r: 3.3, h: 10.5, speed: 1.7, drop: true, beat: (b) => BT[b.phase], phaseLines: ['', 'The lights go out', 'He picks up the tempo'],
  phases: [
    { at: 0.67, rest: 1.2, speed: 1, moves: [['kicks', 3], ['sub', 2], ['scratch', 3]] },
    { at: 0.34, rest: 1, speed: 1.15, moves: [['kicks', 2], ['sub', 2], ['scratch', 2], ['strobe', 3], ['drop', 2], ['crowd', 1]] },
    { at: 0, rest: 0.75, speed: 1.3, moves: [['kicks2', 2], ['scratch', 2], ['strobe', 2], ['drop', 2], ['lasers', 3], ['sub', 1]] }],
  moves: {
    kicks: kicks(4), kicks2: kicks(6), lasers: lasers(8),
    sub: { dur: 8, cues: [0, 2, 4].flatMap((k) => [[k, (W, b) => H(W, b, { shape: 'circle', x: b.x, z: b.z, r: 3.2, wind: 2 * b.sc, dmg: 18, knock: 12, beat: true })], [k + 2, (W, b) => H(W, b, { shape: 'ring', x: b.x, z: b.z, r: 3.2, w: 1.1, grow: 9, live: 1.2, dmg: 12, knock: 7 })]]).sort((a, c) => a[0] - c[0]), each: halt },
    scratch: { dur: 6, turn: 2, cues: [0, 0.55, -0.55].map((o, i) => [i, (W, b) => { b.yaw = T(W, b); H(W, b, { shape: 'line', x: b.x, z: b.z, yaw: b.yaw + o, len: 14, w: 2.2, wind: 2 * b.sc, dmg: 18, knock: 9, fx: 'scratch' }); }]) },
    strobe: { dur: 12, rest: 0.8, cues: [[0, (W, b) => { W.S.strobe = 1; b.hidden = true; W.emit({ t: 'strobe', on: true, x: b.x, z: b.z, beat: b.sc }); }],
      ...Array.from({ length: 8 }, (_, i) => [1 + i, (W, b) => H(W, b, { shape: 'circle', ...lead(W, 0.3), r: 2.4, wind: 2 * b.sc, dmg: 16, knock: 6, strobe: true })]),
      [10, (W, b) => { const a = W.zd.arena, p = inArena(W, W.R.range(a.x0, a.x1), W.R.range(a.z0, a.z1), 4); W.emit({ t: 'hop', id: b.id, x0: b.x, z0: b.z, x: p.x, z: p.z, q: true }); b.x = b.px = p.x; b.z = b.pz = p.z; }],
      [11, (W, b) => { W.S.strobe = 0; b.hidden = false; W.emit({ t: 'strobe', on: false, x: b.x, z: b.z }); }]], each: halt },
    drop: { dur: 12, rest: 1.1, cues: [[0, (W, b) => { W.emit({ t: 'riser', x: b.x, z: b.z, dur: 8 * b.sc }); H(W, b, { shape: 'circle', x: b.x, z: b.z, r: 9.5, wind: 8 * b.sc, dmg: 34, knock: 22, shake: 1, fx: 'drop' }); }],
      [8, (W, b) => { W.emit({ t: 'bassDrop', x: b.x, z: b.z }); H(W, b, { shape: 'ring', x: b.x, z: b.z, r: 9.5, w: 1.4, grow: 13, live: 1.5, dmg: 16, knock: 9 }); }]], each: halt },
    crowd: { dur: 4, rest: 1.2, need: (W) => W.S.foes.length < 14, cues: [[1, (W, b) => call(W, b, ['flicker', 'swift3', 'flicker'])]] },
  },
  onPhase(W, b) { call(W, b, ['flicker', 'swift3']); },
  tick(W, b) { if (b.act !== 'move' && W.S.strobe) { W.S.strobe = 0; b.hidden = false; W.emit({ t: 'strobe', on: false, x: b.x, z: b.z }); } },
};

// ---- Dimension 4 ----
const shears = { dur: 2.2, cues: [[0, -0.3], [0.55, 0.3]].map(([t0, o]) => [t0, (W, b) => { b.yaw = T(W, b); b.snip = (b.snip || 0) + 1; H(W, b, { shape: 'cone', x: b.x, z: b.z, yaw: b.yaw + o, r: 6.5, arc: 1, wind: t0 ? 0.7 : 0.85, dmg: 20, knock: 9, status: ['bleed', 2], fx: 'shears' }); }]),
  each(W, b, t) { const k = t % 0.55; if (t < 1.3 && k > 0.05 && k < 0.3) { b.wx = Math.sin(b.yaw) * 2.6; b.wz = Math.cos(b.yaw) * 2.6; } else halt(b); } };
const wall = (W, b, x, z, yaw, len) => H(W, b, { shape: 'line', x, z, yaw, len, w: 1.3, wind: 1.1, dmg: 18, knock: 10, live: 6, dps: 8, fx: 'root', shake: 0.3 });
LIEUTENANTS_A.lt4 = { ...base, name: 'The Gardener', title: 'Lieutenant of the Overgrowth', line: 'Cho’roch asked for a garden that never ends. Hold still while I prune you.',
  obj: 'Uproot the Gardener', hp: 14000, r: 3.2, h: 11, speed: 2, rise: true, phaseLines: ['', 'She is grafting them on', 'The whole garden is her'],
  phases: [
    { at: 0.67, rest: 1.3, speed: 1, moves: [['shears', 3], ['spores', 2], ['sow', 2], ['hedge', 2]] },
    { at: 0.34, rest: 1.05, speed: 1.15, moves: [['shears', 2], ['spores', 2], ['sow', 2], ['hedge', 2], ['graft', 2]] },
    { at: 0, rest: 0.8, speed: 1.3, moves: [['shears', 2], ['sow', 2], ['hedge', 2], ['graft', 2], ['thicket', 3], ['spores', 1]] }],
  moves: {
    shears,
    spores: { dur: 2.3, turn: 2, cues: Array.from({ length: 5 }, (_, i) => [0.3 + i * 0.25, (W, b) => { const a = W.R.range(0, 6.283), d = i ? W.R.range(1.5, 4.5) : 0; H(W, b, { shape: 'circle', x: W.P.x + Math.cos(a) * d, z: W.P.z + Math.sin(a) * d, r: 2.4, wind: 1.1, dmg: 10, knock: 4, lob: 'seed', from: { x: b.x, z: b.z, y: 9 }, status: ['wither', 1], pool: { live: 5, dps: 6, fx: 'spore' } }); }]) },
    sow: { dur: 3, cues: [[0, (W, b) => { b.yaw = T(W, b); b.open = true; halt(b); }], ...Array.from({ length: 8 }, (_, i) => [0.4 + i * 0.16, (W, b) => { const y = T(W, b), p = ahead(b, 2.4 + i * 1.9, b.yaw * 0.6 + y * 0.4); H(W, b, { shape: 'circle', ...p, r: 1.6, wind: 0.7, dmg: 18, knock: 9, fx: 'root', root: true }); }])], each: halt },
    hedge: { dur: 2.4, cues: [[0, (W, b) => { const c = { x: W.P.x, z: W.P.z }, y = Math.round(T(W, b) / 1.5708) * 1.5708, s = Math.sin(y), co = Math.cos(y), L = 8, h = L / 2;
      // three walls of thorns round you: her side and both flanks
      const P = (f, q) => ({ x: c.x + s * f + co * q, z: c.z + co * f - s * q });
      const a = P(-h, -h), c2 = P(-h, h); wall(W, b, a.x, a.z, y, L); wall(W, b, c2.x, c2.z, y, L); wall(W, b, a.x, a.z, y + 1.5708, L); }]], each: halt },
    graft: { dur: 6, rest: 0.8, need: (W) => W.S.foes.length < 30, cues: [[0.6, (W, b) => { b.open = true; const k = ['puppet', 'stag', 'puppet']; for (let i = 0; i < 3; i++) { const a = b.yaw + (i - 1) * 2.09, p = inArena(W, b.x + Math.sin(a) * 4.6, b.z + Math.cos(a) * 4.6, 1); const e = W.spawnFoe(k[i], p.x, p.z, { pop: true }); if (e) { e.graft = b; e.stun = 5.2; } } W.emit({ t: 'graftCall', x: b.x, z: b.z }); }],
      [5.6, (W, b) => { for (const e of W.S.foes) { if (e.graft !== b || e.dead || e.hp <= 0) continue; e.dead = true; e.hp = 0; e.act = 'dead'; b.grafts = Math.min(4, (b.grafts || 0) + 1); b.hp = Math.min(b.maxHp, b.hp + b.maxHp * 0.012); b.dmg *= 1.04; W.emit({ t: 'graft', id: e.id, kind: e.kind, x: e.x, z: e.z, bx: b.x, bz: b.z, n: b.grafts }); } }]], each: halt },
    thicket: { dur: 3, cues: [[0, (W, b) => H(W, b, { shape: 'cross', x: W.P.x, z: W.P.z, yaw: W.R.chance(0.5) ? 0 : 0.785, len: 9, w: 1.5, wind: 1.1, dmg: 20, knock: 9, live: 5, dps: 8, fx: 'root' })], ...shears.cues.map(([t, f]) => [t + 1.3, f])], each: halt },
  },
  onPhase(W, b) { call(W, b, ['puppet', 'puppet', 'puppet']); },
};
export const LT_LOOT = {
  lt2: { uniques: ['tidebreaker', 'drownedHands', 'rimefang', 'frostWalkers', 'gravebell'], sets: ['undertow'] },
  lt3: { uniques: ['bassDrop', 'listeningMask', 'stormspire', 'stormKnuckles', 'glassHeart'], sets: ['nightShift'] },
  lt4: { uniques: ['pruningShears', 'antlerCrown', 'harvestMoon', 'shepherd', 'leechRing'], sets: ['lamplighter'] },
};
